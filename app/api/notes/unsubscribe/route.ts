import { NextResponse } from "next/server";
import { verifySubscriberToken } from "@/lib/auth/subscriber-token";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { localizePath, SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

function resolveRedirectOrigin(request: Request): string {
  const fwdHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = fwdHost || request.headers.get("host")?.trim() || "";
  if (host && (host.startsWith("localhost:") || host.startsWith("127.0.0.1:"))) {
    return `http://${host}`;
  }
  return SITE_URL;
}

async function markUnsubscribed(email: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  await ensureDbReady();
  const pool = getDbPool();
  await pool.query(
    `UPDATE note_subscribers
     SET status = 'unsubscribed', unsubscribed_at = now(), updated_at = now()
     WHERE email = $1`,
    [email]
  );
}

export async function GET(request: Request): Promise<NextResponse> {
  const origin = resolveRedirectOrigin(request);
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const verified = verifySubscriberToken(token, "unsubscribe");

  if (!verified.valid || !verified.email) {
    return NextResponse.redirect(
      new URL(`${localizePath("en", "/notes")}?subscribe_error=invalid`, origin)
    );
  }

  await markUnsubscribed(verified.email);
  const locale = verified.locale ?? "en";
  return NextResponse.redirect(new URL(`${localizePath(locale, "/notes")}?unsubscribed=1`, origin));
}

/**
 * RFC 8058 One-Click Unsubscribe endpoint (used by Gmail/Apple Mail unsubscribe header).
 */
export async function POST(request: Request): Promise<NextResponse> {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const verified = verifySubscriberToken(token, "unsubscribe");

  if (!verified.valid || !verified.email) {
    return NextResponse.json({ ok: false, error: "Invalid unsubscribe token." }, { status: 400 });
  }

  await markUnsubscribed(verified.email);
  return NextResponse.json({ ok: true, unsubscribed: true });
}
