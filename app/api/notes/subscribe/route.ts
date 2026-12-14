import { NextResponse } from "next/server";
import {
  createSubscriberToken,
  isValidSubscriberEmail,
  normalizeSubscriberEmail,
} from "@/lib/auth/subscriber-token";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import {
  getEmailAutoReplyStatus,
  sendNoteSubscriptionConfirmEmail,
} from "@/lib/notifications/email";
import { checkRateLimit, extractClientIp, hashClientIp } from "@/lib/security/rate-limit";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  let body: { email?: unknown; locale?: unknown; website?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  // Silent honeypot against automated bots
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true, status: "pending" }, { status: 201 });
  }

  const rawEmail = typeof body.email === "string" ? body.email : "";
  if (!isValidSubscriberEmail(rawEmail)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  const email = normalizeSubscriberEmail(rawEmail);
  const locale: "en" | "id" = body.locale === "id" ? "id" : "en";

  const ipHash = hashClientIp(extractClientIp(request.headers));
  const rl = checkRateLimit(`note-subscribe:${ipHash}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many subscription attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isDatabaseConfigured() || !getEmailAutoReplyStatus().configured) {
    return NextResponse.json(
      { error: "Email subscriptions are currently offline. You can follow the RSS feed instead." },
      { status: 503 }
    );
  }

  await ensureDbReady();
  const pool = getDbPool();

  const existing = await pool.query<{ status: string }>(
    `SELECT status FROM note_subscribers WHERE email = $1 LIMIT 1`,
    [email]
  );

  if (existing.rows[0]?.status === "confirmed") {
    await pool.query(
      `UPDATE note_subscribers SET locale = $2, updated_at = now() WHERE email = $1`,
      [email, locale]
    );
    return NextResponse.json({ ok: true, status: "confirmed", alreadyConfirmed: true });
  }

  await pool.query(
    `INSERT INTO note_subscribers (email, locale, status, subscribed_at, unsubscribed_at, updated_at)
     VALUES ($1, $2, 'pending', now(), NULL, now())
     ON CONFLICT (email)
     DO UPDATE SET locale = EXCLUDED.locale, status = 'pending', unsubscribed_at = NULL, updated_at = now()`,
    [email, locale]
  );

  const { token } = createSubscriberToken(email, "confirm", locale);
  const confirmUrl = `${SITE_URL}/api/notes/subscribe/confirm?token=${encodeURIComponent(token)}`;
  const dispatch = await sendNoteSubscriptionConfirmEmail({
    email,
    confirmUrl,
    locale,
  });

  if (!dispatch.sent) {
    return NextResponse.json(
      { error: "Could not send confirmation email right now. Please try again shortly." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, status: "pending" }, { status: 201 });
}
