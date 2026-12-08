import { NextResponse } from "next/server";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { isTelegramConfigured, sendTelegramInquiryAlert } from "@/lib/notifications/telegram";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const configured = isTelegramConfigured();
  if (!configured) {
    return NextResponse.json(
      {
        ok: false,
        telegramConfigured: false,
        error:
          "TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are not set in VPS .env yet. Add them and restart bobogeng-me.",
      },
      { status: 400 }
    );
  }

  const res = await sendTelegramInquiryAlert({
    ticketId: "TEST-0000",
    name: "Bobogeng Admin Console",
    email: session.email,
    company: "System Health Check",
    projectType: "Alert Verification",
    message: "Test notification triggered from bobogeng.com/admin Security panel.",
  });

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "alerts.telegram_test",
    entityType: "notification",
    entityId: "telegram",
    metadata: { sent: res.sent, reason: res.reason ?? null },
  });

  if (!res.sent) {
    return NextResponse.json(
      { ok: false, telegramConfigured: true, error: res.reason ?? "Failed to send alert." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, telegramConfigured: true, sent: true });
}
