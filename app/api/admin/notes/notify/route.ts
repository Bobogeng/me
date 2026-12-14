import { NextResponse } from "next/server";
import { getAdminNoteById } from "@/lib/admin/queries";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { createSubscriberToken } from "@/lib/auth/subscriber-token";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { getEmailAutoReplyStatus, sendNewNoteBroadcastEmail } from "@/lib/notifications/email";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { localizePath, SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`note-notify:${session.userId}`, 5, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Broadcast limit reached. Retry in ${rl.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!getEmailAutoReplyStatus().configured) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is not configured in .env." },
      { status: 503 }
    );
  }

  let body: { noteId?: unknown };
  try {
    body = (await request.json()) as { noteId?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const noteId = typeof body.noteId === "string" ? body.noteId.trim() : "";
  if (!noteId) {
    return NextResponse.json({ error: "noteId is required." }, { status: 400 });
  }

  await ensureDbReady();
  const note = await getAdminNoteById(noteId);
  if (!note) {
    return NextResponse.json({ error: "Engineering note not found." }, { status: 404 });
  }

  if (note.status !== "published") {
    return NextResponse.json(
      { error: "Only published notes can be broadcast to subscribers." },
      { status: 400 }
    );
  }

  if (note.scheduledPublishAt && new Date(note.scheduledPublishAt).getTime() > Date.now()) {
    return NextResponse.json(
      { error: "This note is still scheduled for future publication." },
      { status: 400 }
    );
  }

  const pool = getDbPool();
  const subsRes = await pool.query<{ email: string; locale: "en" | "id" }>(
    `SELECT email, locale
     FROM note_subscribers
     WHERE status = 'confirmed'
     ORDER BY id ASC`
  );

  const subscribers = subsRes.rows;
  let sent = 0;
  let failed = 0;

  for (let i = 0; i < subscribers.length; i++) {
    const sub = subscribers[i]!;
    const loc: "en" | "id" = sub.locale === "id" ? "id" : "en";
    const { token } = createSubscriberToken(sub.email, "unsubscribe", loc);
    const unsubscribeUrl = `${SITE_URL}/api/notes/unsubscribe?token=${encodeURIComponent(token)}`;
    const noteUrl = `${SITE_URL}${localizePath(loc, `/notes/${note.slug}`)}`;

    const res = await sendNewNoteBroadcastEmail({
      email: sub.email,
      noteTitle: pickLocaleText(loc, note.title, note.titleId),
      noteExcerpt: pickLocaleText(loc, note.excerpt, note.excerptId),
      noteUrl,
      unsubscribeUrl,
      readingMinutes: note.readingMinutes,
      category: note.category,
      locale: loc,
    });

    if (res.sent) {
      sent += 1;
    } else {
      failed += 1;
    }

    // Respect Resend free-tier 2 req/s ceiling cleanly
    if (i < subscribers.length - 1) {
      await sleep(550);
    }
  }

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "note.subscribers_notified",
    entityType: "note",
    entityId: note.slug,
    metadata: {
      total: subscribers.length,
      sent,
      failed,
    },
  });

  return NextResponse.json({
    ok: true,
    total: subscribers.length,
    sent,
    failed,
  });
}
