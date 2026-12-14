import { NextResponse } from "next/server";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";
import { sendDirectInquiryReplyEmail } from "@/lib/notifications/email";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();

  let payload: {
    inquiryId?: unknown;
    subject?: unknown;
    body?: unknown;
    locale?: unknown;
  };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const inquiryId = typeof payload.inquiryId === "string" ? payload.inquiryId.trim() : "";
  const subject = typeof payload.subject === "string" ? payload.subject.trim() : "";
  const bodyText = typeof payload.body === "string" ? payload.body.trim() : "";
  const locale: "en" | "id" = payload.locale === "id" ? "id" : "en";

  if (!/^\d+$/.test(inquiryId)) {
    return NextResponse.json({ error: "Valid inquiryId is required." }, { status: 400 });
  }
  if (subject.length < 3 || subject.length > 200) {
    return NextResponse.json(
      { error: "Subject must be between 3 and 200 characters." },
      { status: 400 }
    );
  }
  if (bodyText.length < 10 || bodyText.length > 8000) {
    return NextResponse.json(
      { error: "Reply body must be between 10 and 8,000 characters." },
      { status: 400 }
    );
  }

  const pool = getDbPool();
  const inqRes = await pool.query<{
    id: string;
    name: string;
    email: string;
    project_type: string;
  }>(
    `SELECT id::text AS id, name, email, project_type
     FROM inquiries
     WHERE id = $1::bigint
     LIMIT 1`,
    [inquiryId]
  );

  const inquiry = inqRes.rows[0];
  if (!inquiry) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }

  const ticketId = `INQ-${inquiry.id.padStart(4, "0")}`;
  const result = await sendDirectInquiryReplyEmail({
    ticketId,
    recipientName: inquiry.name,
    recipientEmail: inquiry.email,
    subject,
    bodyText,
    locale,
  });

  if (result.skipped) {
    return NextResponse.json(
      { error: "Email delivery is not configured (set RESEND_API_KEY in .env)." },
      { status: 503 }
    );
  }
  if (!result.sent) {
    return NextResponse.json(
      { error: result.error ?? "Failed to dispatch email via configured provider." },
      { status: 502 }
    );
  }

  const inserted = await pool.query<{
    id: string;
    inquiry_id: string;
    actor_email: string;
    recipient_email: string;
    subject: string;
    body: string;
    provider: string;
    provider_message_id: string;
    sent_at: Date;
  }>(
    `INSERT INTO inquiry_replies (
       inquiry_id, actor_email, recipient_email, subject, body, provider, provider_message_id
     )
     VALUES ($1::bigint, $2, $3, $4, $5, $6, $7)
     RETURNING id::text AS id,
               inquiry_id::text AS inquiry_id,
               actor_email,
               recipient_email,
               subject,
               body,
               provider,
               provider_message_id,
               sent_at`,
    [
      inquiry.id,
      session.email,
      inquiry.email,
      subject,
      bodyText,
      result.provider,
      result.messageId ?? "",
    ]
  );

  await pool.query(
    `UPDATE inquiries SET status = 'replied', updated_at = now() WHERE id = $1::bigint`,
    [inquiry.id]
  );

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "inquiry.replied_email",
    entityType: "inquiry",
    entityId: inquiry.id,
    metadata: {
      ticketId,
      provider: result.provider,
      messageId: result.messageId ?? null,
    },
  });

  const row = inserted.rows[0]!;
  return NextResponse.json(
    {
      ok: true,
      status: "replied",
      reply: {
        id: row.id,
        inquiryId: row.inquiry_id,
        actorEmail: row.actor_email,
        recipientEmail: row.recipient_email,
        subject: row.subject,
        body: row.body,
        provider: row.provider,
        providerMessageId: row.provider_message_id,
        sentAt: row.sent_at.toISOString(),
      },
    },
    { status: 201 }
  );
}
