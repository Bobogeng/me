import { NextResponse } from "next/server";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import {
  generateWebAuthnChallenge,
  resolveWebAuthnRp,
  toBase64Url,
  verifyRegistrationAttestation,
} from "@/lib/auth/webauthn";
import { getDbPool } from "@/lib/db/pool";

export interface AdminPasskeyItem {
  id: string;
  credentialId: string;
  label: string;
  algorithm: number;
  lastUsedAt: string | null;
  createdAt: string;
}

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pool = getDbPool();
  const res = await pool.query<{
    id: string;
    credential_id: string;
    label: string;
    algorithm: number;
    last_used_at: Date | null;
    created_at: Date;
  }>(
    `SELECT id::text AS id, credential_id, label, algorithm, last_used_at, created_at
     FROM admin_passkeys
     WHERE user_id = $1::bigint
     ORDER BY created_at DESC`,
    [session.userId]
  );

  return NextResponse.json({
    passkeys: res.rows.map((r) => ({
      id: r.id,
      credentialId: r.credential_id,
      label: r.label,
      algorithm: r.algorithm,
      lastUsedAt: r.last_used_at ? r.last_used_at.toISOString() : null,
      createdAt: r.created_at.toISOString(),
    })),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as {
    action?: unknown;
    label?: unknown;
    transports?: unknown;
    response?: { clientDataJSON?: unknown; attestationObject?: unknown };
  };

  const pool = getDbPool();
  const rp = resolveWebAuthnRp(request);

  if (body.action === "register-options") {
    const challenge = generateWebAuthnChallenge();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    await pool.query("DELETE FROM admin_webauthn_challenges WHERE expires_at < now()");
    await pool.query(
      `INSERT INTO admin_webauthn_challenges (challenge, purpose, user_id, expires_at)
       VALUES ($1, 'register', $2::bigint, $3::timestamptz)`,
      [challenge, session.userId, expiresAt]
    );

    const existingRes = await pool.query<{ credential_id: string }>(
      "SELECT credential_id FROM admin_passkeys WHERE user_id = $1::bigint",
      [session.userId]
    );

    return NextResponse.json({
      ok: true,
      options: {
        challenge,
        rp: { id: rp.rpId, name: rp.rpName },
        user: {
          id: toBase64Url(Buffer.from(`admin:${session.userId}`, "utf8")),
          name: session.email,
          displayName: session.email,
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        excludeCredentials: existingRes.rows.map((r) => ({
          id: r.credential_id,
          type: "public-key",
        })),
        authenticatorSelection: {
          residentKey: "preferred",
          userVerification: "preferred",
        },
        timeout: 60_000,
        attestation: "none",
      },
    });
  }

  if (body.action === "register-verify") {
    const clientDataJSON =
      typeof body.response?.clientDataJSON === "string" ? body.response.clientDataJSON : "";
    const attestationObject =
      typeof body.response?.attestationObject === "string" ? body.response.attestationObject : "";
    const label =
      typeof body.label === "string" && body.label.trim()
        ? body.label.trim().slice(0, 64)
        : "Operator Passkey";
    const transports = Array.isArray(body.transports)
      ? body.transports.map((t) => String(t).slice(0, 32)).slice(0, 6)
      : [];

    if (!clientDataJSON || !attestationObject) {
      return NextResponse.json({ error: "Missing attestation response." }, { status: 400 });
    }

    let parsedChallenge = "";
    try {
      const clientData = JSON.parse(Buffer.from(clientDataJSON, "base64url").toString("utf8")) as {
        challenge?: string;
      };
      parsedChallenge = clientData.challenge ?? "";
    } catch {
      return NextResponse.json({ error: "Invalid clientDataJSON." }, { status: 400 });
    }

    const challengeRes = await pool.query<{ id: string }>(
      `DELETE FROM admin_webauthn_challenges
       WHERE challenge = $1 AND purpose = 'register' AND user_id = $2::bigint AND expires_at > now()
       RETURNING id::text AS id`,
      [parsedChallenge, session.userId]
    );
    if (challengeRes.rowCount === 0) {
      return NextResponse.json(
        { error: "Passkey registration challenge expired or invalid." },
        { status: 400 }
      );
    }

    let verified;
    try {
      verified = verifyRegistrationAttestation({
        clientDataJSON,
        attestationObject,
        expectedChallenge: parsedChallenge,
        expectedOrigin: rp.origin,
        expectedRpId: rp.rpId,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Passkey verification failed." },
        { status: 400 }
      );
    }

    try {
      await pool.query(
        `INSERT INTO admin_passkeys
           (user_id, credential_id, public_key_spki, algorithm, counter, label, transports)
         VALUES ($1::bigint, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          session.userId,
          verified.credentialId,
          verified.publicKeySpki,
          verified.algorithm,
          verified.counter,
          label,
          JSON.stringify(transports),
        ]
      );
    } catch (err) {
      if ((err as { code?: string }).code === "23505") {
        return NextResponse.json({ error: "This passkey is already registered." }, { status: 409 });
      }
      throw err;
    }

    await writeAdminAuditLog({
      actorEmail: session.email,
      action: "passkey.enrolled",
      entityType: "admin_passkey",
      entityId: verified.credentialId.slice(0, 24),
      metadata: { label, algorithm: verified.algorithm },
    });

    return NextResponse.json({ ok: true, label }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported passkey action." }, { status: 400 });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Valid passkey id is required." }, { status: 400 });
  }

  const pool = getDbPool();
  const del = await pool.query<{ label: string }>(
    "DELETE FROM admin_passkeys WHERE id = $1::bigint AND user_id = $2::bigint RETURNING label",
    [id, session.userId]
  );
  if (del.rowCount === 0) {
    return NextResponse.json({ error: "Passkey not found." }, { status: 404 });
  }

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "passkey.removed",
    entityType: "admin_passkey",
    entityId: id,
    metadata: { label: del.rows[0]?.label },
  });

  return NextResponse.json({ ok: true, id });
}
