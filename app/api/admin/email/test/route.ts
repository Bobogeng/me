import { NextResponse } from "next/server";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { getEmailAutoReplyStatus, sendTestOpsEmail } from "@/lib/notifications/email";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`email-test:${session.userId}`, 3, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const emailStatus = getEmailAutoReplyStatus();
  if (!emailStatus.configured) {
    return NextResponse.json(
      {
        ok: false,
        emailConfigured: false,
        error:
          "RESEND_API_KEY (or EMAIL_WEBHOOK_URL) is not set in .env yet. Configure it and restart the app.",
      },
      { status: 503 }
    );
  }

  const recipient = process.env.CONTACT_REPLY_TO_EMAIL?.trim() || session.email;
  const result = await sendTestOpsEmail(recipient);

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "email.test_sent",
    entityType: "notification",
    entityId: result.provider,
    metadata: {
      recipient,
      sent: result.sent,
      messageId: result.messageId ?? null,
      error: result.error ?? null,
    },
  });

  if (!result.sent) {
    return NextResponse.json(
      {
        ok: false,
        emailConfigured: true,
        provider: result.provider,
        error: result.error ?? "Email provider rejected the test message.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    emailConfigured: true,
    recipient,
    provider: result.provider,
    messageId: result.messageId ?? null,
  });
}
