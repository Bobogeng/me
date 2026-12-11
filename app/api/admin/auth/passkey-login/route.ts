import { NextResponse } from "next/server";
import {
  assertSameOrigin,
  createAdminSession,
  isRequestHttps,
  writeAdminAuditLog,
} from "@/lib/auth/session";
import {
  generateWebAuthnChallenge,
  resolveWebAuthnRp,
  verifyAuthenticationAssertion,
} from "@/lib/auth/webauthn";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { checkRateLimit, extractClientIp, hashClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Admin database is not configured." }, { status: 503 });
  }

  const ipHash = hashClientIp(extractClientIp(request.headers));
  const limit = checkRateLimit(`admin:passkey:${ipHash}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many passkey sign-in attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  await ensureDbReady();
  const pool = getDbPool();
  const rp = resolveWebAuthnRp(request);

  const body = (await request.json().catch(() => ({}))) as {
    action?: unknown;
    email?: unknown;
    credentialId?: unknown;
    response?: {
      clientDataJSON?: unknown;
      authenticatorData?: unknown;
      signature?: unknown;
    };
  };

  if (body.action === "options") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const challenge = generateWebAuthnChallenge();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    await pool.query("DELETE FROM admin_webauthn_challenges WHERE expires_at < now()");
    await pool.query(
      `INSERT INTO admin_webauthn_challenges (challenge, purpose, user_id, expires_at)
       VALUES ($1, 'authenticate', NULL, $2::timestamptz)`,
      [challenge, expiresAt]
    );

    let allowCredentials: Array<{ id: string; type: "public-key" }> = [];
    if (email) {
      const credRes = await pool.query<{ credential_id: string }>(
        `SELECT p.credential_id
         FROM admin_passkeys p
         JOIN admin_users u ON u.id = p.user_id
         WHERE u.email = $1`,
        [email]
      );
      allowCredentials = credRes.rows.map((r) => ({ id: r.credential_id, type: "public-key" }));
    }

    return NextResponse.json({
      ok: true,
      options: {
        challenge,
        rpId: rp.rpId,
        timeout: 60_000,
        userVerification: "preferred",
        allowCredentials,
      },
    });
  }

  if (body.action === "verify") {
    const credentialId = typeof body.credentialId === "string" ? body.credentialId.trim() : "";
    const clientDataJSON =
      typeof body.response?.clientDataJSON === "string" ? body.response.clientDataJSON : "";
    const authenticatorData =
      typeof body.response?.authenticatorData === "string" ? body.response.authenticatorData : "";
    const signature = typeof body.response?.signature === "string" ? body.response.signature : "";

    if (!credentialId || !clientDataJSON || !authenticatorData || !signature) {
      return NextResponse.json({ error: "Incomplete passkey assertion." }, { status: 400 });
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
       WHERE challenge = $1 AND purpose = 'authenticate' AND expires_at > now()
       RETURNING id::text AS id`,
      [parsedChallenge]
    );
    if (challengeRes.rowCount === 0) {
      return NextResponse.json(
        { error: "Passkey challenge expired or already used. Please try again." },
        { status: 400 }
      );
    }

    const credRes = await pool.query<{
      passkey_id: string;
      user_id: string;
      email: string;
      public_key_spki: string;
      counter: string;
      label: string;
      locked_until: Date | null;
    }>(
      `SELECT p.id::text AS passkey_id, p.user_id::text AS user_id, u.email,
              p.public_key_spki, p.counter::text AS counter, p.label, u.locked_until
       FROM admin_passkeys p
       JOIN admin_users u ON u.id = p.user_id
       WHERE p.credential_id = $1
       LIMIT 1`,
      [credentialId]
    );

    const record = credRes.rows[0];
    if (!record) {
      return NextResponse.json(
        { error: "Passkey is not registered on this Admin Workstation." },
        { status: 401 }
      );
    }

    if (record.locked_until && record.locked_until.getTime() > Date.now()) {
      return NextResponse.json(
        { error: "Account is temporarily locked. Please wait before retrying." },
        { status: 423 }
      );
    }

    let verified;
    try {
      verified = verifyAuthenticationAssertion({
        clientDataJSON,
        authenticatorData,
        signature,
        publicKeySpki: record.public_key_spki,
        prevCounter: Number.parseInt(record.counter, 10) || 0,
        expectedChallenge: parsedChallenge,
        expectedOrigin: rp.origin,
        expectedRpId: rp.rpId,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Passkey signature verification failed." },
        { status: 401 }
      );
    }

    await pool.query(
      `UPDATE admin_passkeys SET counter = $1, last_used_at = now() WHERE id = $2::bigint`,
      [verified.nextCounter, record.passkey_id]
    );

    await createAdminSession({
      userId: record.user_id,
      ipHash,
      userAgent: request.headers.get("user-agent") ?? "",
      secureCookie: isRequestHttps(request),
    });

    await writeAdminAuditLog({
      actorEmail: record.email,
      action: "auth.passkey_login",
      entityType: "admin_passkey",
      entityId: record.passkey_id,
      metadata: { label: record.label },
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported passkey login action." }, { status: 400 });
}
