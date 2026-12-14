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

export async function GET(request: Request): Promise<NextResponse> {
  const origin = resolveRedirectOrigin(request);
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") ?? "";
  const verified = verifySubscriberToken(token, "confirm");

  if (!verified.valid || !verified.email) {
    return NextResponse.redirect(
      new URL(`${localizePath("en", "/notes")}?subscribe_error=invalid`, origin)
    );
  }

  const locale = verified.locale ?? "en";

  if (isDatabaseConfigured()) {
    await ensureDbReady();
    const pool = getDbPool();
    await pool.query(
      `INSERT INTO note_subscribers (email, locale, status, confirmed_at, unsubscribed_at, updated_at)
       VALUES ($1, $2, 'confirmed', now(), NULL, now())
       ON CONFLICT (email)
       DO UPDATE SET
         locale = EXCLUDED.locale,
         status = 'confirmed',
         confirmed_at = COALESCE(note_subscribers.confirmed_at, now()),
         unsubscribed_at = NULL,
         updated_at = now()`,
      [verified.email, locale]
    );
  }

  return NextResponse.redirect(new URL(`${localizePath(locale, "/notes")}?subscribed=1`, origin));
}
