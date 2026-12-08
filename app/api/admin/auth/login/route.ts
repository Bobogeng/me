import { NextResponse } from "next/server";
import { generateOpaqueToken, hashSessionToken, verifyPassword } from "@/lib/auth/crypto";
import {
  assertSameOrigin,
  createAdminSession,
  isRequestHttps,
  writeAdminAuditLog,
} from "@/lib/auth/session";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";
import { checkRateLimit, extractClientIp, hashClientIp } from "@/lib/security/rate-limit";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = extractClientIp(request.headers);
  const ipHash = hashClientIp(ip);

  const limit = checkRateLimit(`admin-login:${ipHash}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many authentication attempts. Please try again later.",
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const ready = await ensureDbReady();
  if (!ready) {
    return NextResponse.json(
      { error: "PostgreSQL database is not configured on this instance." },
      { status: 503 }
    );
  }

  const pool = getDbPool();
  const res = await pool.query<{
    id: string;
    email: string;
    password_hash: string;
    failed_attempts: number;
    locked_until: Date | null;
    totp_enabled: boolean;
  }>(
    `SELECT id::text AS id, email, password_hash, failed_attempts, locked_until, totp_enabled
     FROM admin_users
     WHERE email = $1
     LIMIT 1`,
    [email]
  );

  const user = res.rows[0];
  if (!user) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  if (user.locked_until && user.locked_until.getTime() > Date.now()) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((user.locked_until.getTime() - Date.now()) / 1000)
    );
    return NextResponse.json(
      {
        error: `Account temporarily locked due to repeated failed attempts. Retry in ${Math.ceil(retryAfterSeconds / 60)} min.`,
        retryAfterSeconds,
      },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } }
    );
  }

  const valid = verifyPassword(password, user.password_hash);
  if (!valid) {
    const nextAttempts = user.failed_attempts + 1;
    const lockedUntil =
      nextAttempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS) : null;
    await pool.query(
      `UPDATE admin_users
       SET failed_attempts = $1, locked_until = $2::timestamptz, updated_at = now()
       WHERE id = $3::bigint`,
      [nextAttempts, lockedUntil ? lockedUntil.toISOString() : null, user.id]
    );
    await writeAdminAuditLog({
      actorEmail: email,
      action: "auth.login_failed",
      entityType: "admin_user",
      entityId: user.id,
      metadata: { ipHash, failedAttempts: nextAttempts },
    });
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  await pool.query(
    `UPDATE admin_users
     SET failed_attempts = 0, locked_until = NULL, updated_at = now()
     WHERE id = $1::bigint`,
    [user.id]
  );

  if (user.totp_enabled) {
    const challengeToken = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);
    await pool.query(
      `INSERT INTO admin_login_challenges (token_hash, user_id, expires_at)
       VALUES ($1, $2::bigint, $3::timestamptz)`,
      [hashSessionToken(challengeToken), user.id, expiresAt.toISOString()]
    );
    await pool
      .query("DELETE FROM admin_login_challenges WHERE expires_at < now()")
      .catch(() => undefined);

    return NextResponse.json({ ok: true, requiresTotp: true, challengeToken });
  }

  await createAdminSession({
    userId: user.id,
    ipHash,
    userAgent: request.headers.get("user-agent") ?? "",
    secureCookie: isRequestHttps(request),
  });

  await writeAdminAuditLog({
    actorEmail: user.email,
    action: "auth.login_succeeded",
    entityType: "admin_user",
    entityId: user.id,
    metadata: { ipHash, aal: "aal1" },
  });

  return NextResponse.json({ ok: true, email: user.email });
}
