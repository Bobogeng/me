import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { verifyPassword } from "@/lib/auth/crypto";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import {
  buildTotpUri,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from "@/lib/auth/totp";
import { getDbPool } from "@/lib/db/pool";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { action?: unknown; code?: unknown; currentPassword?: unknown };
  try {
    body = (await request.json()) as {
      action?: unknown;
      code?: unknown;
      currentPassword?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  const pool = getDbPool();

  if (action === "setup") {
    const secret = generateTotpSecret();
    const otpauthUri = buildTotpUri({ secret, accountEmail: session.email });
    const qrSvg = await QRCode.toString(otpauthUri, {
      type: "svg",
      width: 220,
      margin: 1,
      color: { dark: "#11100e", light: "#f5f0e6" },
    });

    await pool.query(
      "UPDATE admin_users SET totp_secret = $1, totp_enabled = false, updated_at = now() WHERE id = $2::bigint",
      [secret, session.userId]
    );

    return NextResponse.json({ ok: true, secret, otpauthUri, qrSvg });
  }

  if (action === "enable") {
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const userRes = await pool.query<{ totp_secret: string | null }>(
      "SELECT totp_secret FROM admin_users WHERE id = $1::bigint LIMIT 1",
      [session.userId]
    );
    const secret = userRes.rows[0]?.totp_secret;
    if (!secret) {
      return NextResponse.json({ error: "Initialize 2FA setup first." }, { status: 400 });
    }
    if (!verifyTotpCode(secret, code)) {
      return NextResponse.json(
        { error: "6-digit code did not match. Check device clock and try again." },
        { status: 400 }
      );
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "UPDATE admin_users SET totp_enabled = true, updated_at = now() WHERE id = $1::bigint",
        [session.userId]
      );
      await client.query("DELETE FROM admin_recovery_codes WHERE user_id = $1::bigint", [
        session.userId,
      ]);
      for (const rc of recoveryCodes) {
        await client.query(
          "INSERT INTO admin_recovery_codes (user_id, code_hash) VALUES ($1::bigint, $2)",
          [session.userId, hashRecoveryCode(rc)]
        );
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }

    await writeAdminAuditLog({
      actorEmail: session.email,
      action: "auth.2fa_enabled",
      entityType: "admin_user",
      entityId: session.userId,
    });

    return NextResponse.json({ ok: true, recoveryCodes });
  }

  if (action === "disable" || action === "regenerate-codes") {
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const userRes = await pool.query<{ password_hash: string; totp_enabled: boolean }>(
      "SELECT password_hash, totp_enabled FROM admin_users WHERE id = $1::bigint LIMIT 1",
      [session.userId]
    );
    const user = userRes.rows[0];
    if (!user || !verifyPassword(currentPassword, user.password_hash)) {
      return NextResponse.json({ error: "Current passphrase is incorrect." }, { status: 401 });
    }

    if (action === "disable") {
      await pool.query(
        "UPDATE admin_users SET totp_enabled = false, totp_secret = NULL, updated_at = now() WHERE id = $1::bigint",
        [session.userId]
      );
      await pool.query("DELETE FROM admin_recovery_codes WHERE user_id = $1::bigint", [
        session.userId,
      ]);
      await writeAdminAuditLog({
        actorEmail: session.email,
        action: "auth.2fa_disabled",
        entityType: "admin_user",
        entityId: session.userId,
      });
      return NextResponse.json({ ok: true });
    }

    const recoveryCodes = generateRecoveryCodes(8);
    await pool.query("DELETE FROM admin_recovery_codes WHERE user_id = $1::bigint", [
      session.userId,
    ]);
    for (const rc of recoveryCodes) {
      await pool.query(
        "INSERT INTO admin_recovery_codes (user_id, code_hash) VALUES ($1::bigint, $2)",
        [session.userId, hashRecoveryCode(rc)]
      );
    }
    await writeAdminAuditLog({
      actorEmail: session.email,
      action: "auth.recovery_codes_regenerated",
      entityType: "admin_user",
      entityId: session.userId,
    });
    return NextResponse.json({ ok: true, recoveryCodes });
  }

  return NextResponse.json({ error: "Unsupported TOTP action." }, { status: 400 });
}
