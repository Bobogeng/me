import { NextResponse } from "next/server";
import { hashPassword, verifyPassword } from "@/lib/auth/crypto";
import { checkHibpPwned, evaluatePasswordPolicy } from "@/lib/auth/password-policy";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { getDbPool } from "@/lib/db/pool";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const session = await getCurrentAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { currentPassword?: unknown; newPassword?: unknown };
  try {
    body = (await request.json()) as { currentPassword?: unknown; newPassword?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { error: "Current password and new password are required." },
      { status: 400 }
    );
  }

  const pool = getDbPool();
  const userRes = await pool.query<{ password_hash: string }>(
    "SELECT password_hash FROM admin_users WHERE id = $1::bigint LIMIT 1",
    [session.userId]
  );

  const storedHash = userRes.rows[0]?.password_hash;
  if (!storedHash || !verifyPassword(currentPassword, storedHash)) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  const policy = evaluatePasswordPolicy(newPassword, {
    email: session.email,
    name: "Irsal Farhat",
  });
  if (!policy.valid) {
    return NextResponse.json(
      { error: policy.errors[0] ?? "New password does not meet security policy." },
      { status: 400 }
    );
  }

  const hibp = await checkHibpPwned(newPassword);
  if (hibp.status === "pwned") {
    return NextResponse.json(
      {
        error: `This password has appeared in ${hibp.count.toLocaleString("en-US")} known data breaches. Choose a unique password.`,
      },
      { status: 400 }
    );
  }

  await pool.query(
    `UPDATE admin_users
     SET password_hash = $1, updated_at = now()
     WHERE id = $2::bigint`,
    [hashPassword(newPassword), session.userId]
  );

  // Revoke other active sessions while keeping the current session alive
  await pool.query(
    `DELETE FROM admin_sessions
     WHERE user_id = $1::bigint AND id <> $2::bigint`,
    [session.userId, session.sessionId]
  );

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "auth.password_rotated",
    entityType: "admin_user",
    entityId: session.userId,
    metadata: { hibpStatus: hibp.status },
  });

  return NextResponse.json({ ok: true });
}
