import { NextResponse } from "next/server";
import { hashSessionToken } from "@/lib/auth/crypto";
import {
  assertSameOrigin,
  createAdminSession,
  isRequestHttps,
  writeAdminAuditLog,
} from "@/lib/auth/session";
import { hashRecoveryCode, verifyTotpCode } from "@/lib/auth/totp";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";
import { checkRateLimit, extractClientIp, hashClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = extractClientIp(request.headers);
  const ipHash = hashClientIp(ip);
  const limit = checkRateLimit(`admin-2fa:${ipHash}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many 2FA attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  let body: { challengeToken?: unknown; code?: unknown; mode?: unknown };
  try {
    body = (await request.json()) as { challengeToken?: unknown; code?: unknown; mode?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const challengeToken = typeof body.challengeToken === "string" ? body.challengeToken.trim() : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const mode = body.mode === "recovery" ? "recovery" : "totp";

  if (!challengeToken || !code) {
    return NextResponse.json({ error: "Challenge token and code are required." }, { status: 400 });
  }

  const ready = await ensureDbReady();
  if (!ready) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const pool = getDbPool();
  const challengeRes = await pool.query<{
    challenge_id: string;
    user_id: string;
    email: string;
    totp_secret: string | null;
    totp_enabled: boolean;
  }>(
    `SELECT c.id::text AS challenge_id, u.id::text AS user_id, u.email, u.totp_secret, u.totp_enabled
     FROM admin_login_challenges c
     JOIN admin_users u ON u.id = c.user_id
     WHERE c.token_hash = $1 AND c.expires_at > now()
     LIMIT 1`,
    [hashSessionToken(challengeToken)]
  );

  const row = challengeRes.rows[0];
  if (!row || !row.totp_enabled || !row.totp_secret) {
    return NextResponse.json(
      { error: "Verification session expired. Please sign in again." },
      { status: 401 }
    );
  }

  let verified = false;
  if (mode === "recovery") {
    const codeHash = hashRecoveryCode(code);
    // Atomic single-use recovery code consumption
    const consumed = await pool.query<{ id: string }>(
      `UPDATE admin_recovery_codes
       SET used_at = now()
       WHERE user_id = $1::bigint AND code_hash = $2 AND used_at IS NULL
       RETURNING id::text AS id`,
      [row.user_id, codeHash]
    );
    verified = (consumed.rowCount ?? 0) > 0;
  } else {
    verified = verifyTotpCode(row.totp_secret, code);
  }

  if (!verified) {
    await writeAdminAuditLog({
      actorEmail: row.email,
      action: "auth.2fa_failed",
      entityType: "admin_user",
      entityId: row.user_id,
      metadata: { mode, ipHash },
    });
    return NextResponse.json({ error: "Invalid verification code." }, { status: 401 });
  }

  await pool.query("DELETE FROM admin_login_challenges WHERE id = $1::bigint", [row.challenge_id]);

  await createAdminSession({
    userId: row.user_id,
    ipHash,
    userAgent: request.headers.get("user-agent") ?? "",
    secureCookie: isRequestHttps(request),
  });

  await writeAdminAuditLog({
    actorEmail: row.email,
    action: "auth.login_succeeded",
    entityType: "admin_user",
    entityId: row.user_id,
    metadata: { ipHash, aal: "aal2", mode },
  });

  return NextResponse.json({ ok: true, email: row.email });
}
