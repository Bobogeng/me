import { cookies } from "next/headers";
import { generateOpaqueToken, hashSessionToken } from "@/lib/auth/crypto";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";

export const ADMIN_SESSION_COOKIE = "bobogeng_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface AdminSession {
  sessionId: string;
  userId: string;
  email: string;
  expiresAt: string;
}

export async function createAdminSession(params: {
  userId: string;
  ipHash: string;
  userAgent: string;
  secureCookie: boolean;
}): Promise<string> {
  await ensureDbReady();
  const pool = getDbPool();
  const token = generateOpaqueToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await pool.query(
    `INSERT INTO admin_sessions (token_hash, user_id, ip_hash, user_agent, expires_at)
     VALUES ($1, $2::bigint, $3, $4, $5::timestamptz)`,
    [
      tokenHash,
      params.userId,
      params.ipHash,
      params.userAgent.slice(0, 240),
      expiresAt.toISOString(),
    ]
  );

  // Opportunistic expired session cleanup
  await pool.query("DELETE FROM admin_sessions WHERE expires_at < now()").catch(() => undefined);

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: params.secureCookie,
    path: "/",
    expires: expiresAt,
  });

  return token;
}

export async function getCurrentAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;

  const ready = await ensureDbReady();
  if (!ready) return null;

  const pool = getDbPool();
  const tokenHash = hashSessionToken(token);
  const res = await pool.query<{
    session_id: string;
    user_id: string;
    email: string;
    expires_at: Date;
  }>(
    `SELECT s.id::text AS session_id, u.id::text AS user_id, u.email, s.expires_at
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()
     LIMIT 1`,
    [tokenHash]
  );

  const row = res.rows[0];
  if (!row) return null;

  return {
    sessionId: row.session_id,
    userId: row.user_id,
    email: row.email,
    expiresAt: row.expires_at.toISOString(),
  };
}

export async function revokeCurrentAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (token) {
    const ready = await ensureDbReady();
    if (ready) {
      const pool = getDbPool();
      await pool
        .query("DELETE FROM admin_sessions WHERE token_hash = $1", [hashSessionToken(token)])
        .catch(() => undefined);
    }
  }

  cookieStore.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function writeAdminAuditLog(params: {
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const ready = await ensureDbReady();
  if (!ready) return;
  const pool = getDbPool();
  await pool
    .query(
      `INSERT INTO admin_audit_logs (actor_email, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        params.actorEmail,
        params.action,
        params.entityType,
        params.entityId,
        JSON.stringify(params.metadata ?? {}),
      ]
    )
    .catch(() => undefined);
}

export function isRequestHttps(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0]?.trim() === "https";
  return request.url.startsWith("https://");
}

export function assertSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}
