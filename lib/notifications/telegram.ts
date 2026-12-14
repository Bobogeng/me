function escHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim());
}

export async function sendTelegramInquiryAlert(params: {
  ticketId: string;
  name: string;
  email: string;
  company?: string;
  projectType: string;
  budgetRange?: string;
  message: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    return { sent: false, reason: "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured" };
  }

  const lines = [
    `<b>🟠 NEW PROJECT BRIEF · ${escHtml(params.ticketId)}</b>`,
    "",
    `<b>From:</b> ${escHtml(params.name)}${params.company ? ` (${escHtml(params.company)})` : ""}`,
    `<b>Email:</b> ${escHtml(params.email)}`,
    `<b>Scope:</b> ${escHtml(params.projectType)}`,
    params.budgetRange ? `<b>Timeline/Budget:</b> ${escHtml(params.budgetRange)}` : null,
    "",
    `<b>Brief:</b>`,
    escHtml(params.message.slice(0, 1200)),
    "",
    `<i>Open Admin Inbox: https://bobogeng.com/admin</i>`,
  ].filter((line): line is string => line !== null);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { sent: false, reason: `Telegram API HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, reason: err instanceof Error ? err.message : "Network error" };
  } finally {
    clearTimeout(timer);
  }
}

export async function sendTelegramOpsAlert(params: {
  title: string;
  lines: readonly string[];
}): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    return { sent: false, reason: "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured" };
  }

  const text = [`<b>🟠 ${escHtml(params.title)}</b>`, "", ...params.lines.map(escHtml)].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { sent: false, reason: `Telegram API HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, reason: err instanceof Error ? err.message : "Network error" };
  } finally {
    clearTimeout(timer);
  }
}
