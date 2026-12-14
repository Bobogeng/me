import { validateSafeHttpsWebhookUrl } from "../security/ssrf.ts";

export interface InquiryAutoReplyInput {
  ticketId: string;
  name: string;
  email: string;
  projectType: string;
  locale: "en" | "id";
}

export interface EmailAutoReplyStatus {
  configured: boolean;
  status: "operational" | "standby";
  provider: "Resend API" | "Email Webhook" | "Standby (Optional)";
}

export function getEmailAutoReplyStatus(
  env: Record<string, string | undefined> = process.env
): EmailAutoReplyStatus {
  if (env.RESEND_API_KEY?.trim()) {
    return { configured: true, status: "operational", provider: "Resend API" };
  }
  if (env.EMAIL_WEBHOOK_URL?.trim()) {
    return { configured: true, status: "operational", provider: "Email Webhook" };
  }
  return { configured: false, status: "standby", provider: "Standby (Optional)" };
}

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildInquiryAutoReplyMessage(input: InquiryAutoReplyInput): {
  subject: string;
  text: string;
  html: string;
} {
  const isId = input.locale === "id";
  const safeName = escapeHtml(input.name);
  const safeTicket = escapeHtml(input.ticketId);
  const safeType = escapeHtml(input.projectType);
  const siteLinkHtml =
    '<a href="https://bobogeng.com" target="_blank" rel="noopener noreferrer" style="color:#ff6600;text-decoration:none;font-weight:600;"><span style="color:#ff6600;text-decoration:none;">bobogeng.com</span></a>';
  const emailHead = `<head>
    <meta charset="utf-8" />
    <meta name="color-scheme" content="dark" />
    <meta name="supported-color-schemes" content="dark" />
    <style>
      a, a:visited, a[x-apple-data-detectors], u + .body a, .ii a[href] {
        color: #ff6600 !important;
        text-decoration: none !important;
      }
    </style>
  </head>`;

  if (isId) {
    const subject = `[${input.ticketId}] Brief Proyek Diterima — Irsal Fathi Farhat (Bobogeng)`;
    const text = [
      `Halo ${input.name},`,
      "",
      `Terima kasih telah mengirimkan brief proyek Anda melalui bobogeng.com.`,
      `Nomor Referensi : ${input.ticketId}`,
      `Kategori Sistem : ${input.projectType}`,
      "",
      `Saya telah menerima pesan Anda dan biasanya merespons langsung dalam 1x24 jam kerja (UTC+7).`,
      `Jika ada detail tambahan (dokumen arsitektur, tautan Figma, atau target jadwal), Anda cukup membalas email ini.`,
      "",
      `Salam hangat,`,
      `Irsal Fathi Farhat, S. Kom.`,
      `Full-Stack, Mobile & ERP Engineer — https://bobogeng.com`,
    ].join("\n");

    const html = `<!doctype html>
<html lang="id">
  ${emailHead}
  <body class="body" style="margin:0;padding:24px;background:#11100e;color:#f5f0e6;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;border:1px solid #35312c;background:#181613;">
      <tr>
        <td style="padding:14px 20px;border-bottom:2px solid #ff6600;font-size:11px;letter-spacing:0.08em;color:#ff6600;text-transform:uppercase;">
          BOBOGENG // KONFIRMASI BRIEF PROYEK · ${safeTicket}
        </td>
      </tr>
      <tr>
        <td style="padding:24px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;line-height:1.65;color:#e7e1d5;">
          <p style="margin:0 0 14px;">Halo <strong>${safeName}</strong>,</p>
          <p style="margin:0 0 16px;">Terima kasih telah mengirimkan brief proyek Anda melalui ${siteLinkHtml}. Pesan Anda sudah tercatat di kotak masuk prioritas saya.</p>
          <div style="border:1px solid #35312c;background:#11100e;padding:12px 14px;margin:0 0 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;">
            <div><span style="color:#9e978b;">REFERENSI:</span> <strong style="color:#ff6600;">${safeTicket}</strong></div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">KATEGORI :</span> ${safeType}</div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">SLA BALAS:</span> &lt; 24 Jam Kerja (UTC+7)</div>
          </div>
          <p style="margin:0 0 16px;">Jika ada dokumen tambahan atau tautan referensi, silakan balas langsung ke email ini.</p>
          <p style="margin:0;color:#bdb5a8;">Salam hangat,<br/><strong style="color:#f5f0e6;">Irsal Fathi Farhat, S. Kom.</strong><br/>Full-Stack, Mobile &amp; ERP Engineer · ${siteLinkHtml}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

    return { subject, text, html };
  }

  const subject = `[${input.ticketId}] Project Brief Received — Irsal Fathi Farhat (Bobogeng)`;
  const text = [
    `Hi ${input.name},`,
    "",
    `Thank you for reaching out via bobogeng.com. Your project brief has been logged.`,
    `Reference ID : ${input.ticketId}`,
    `Project Scope: ${input.projectType}`,
    "",
    `I review every inquiry personally and typically reply within 24 business hours (UTC+7).`,
    `If you'd like to share additional specs, Figma links, or timeline notes, feel free to reply directly to this email.`,
    "",
    `Best regards,`,
    `Irsal Fathi Farhat, S. Kom.`,
    `Full-Stack, Mobile & ERP Engineer — https://bobogeng.com`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  ${emailHead}
  <body class="body" style="margin:0;padding:24px;background:#11100e;color:#f5f0e6;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;border:1px solid #35312c;background:#181613;">
      <tr>
        <td style="padding:14px 20px;border-bottom:2px solid #ff6600;font-size:11px;letter-spacing:0.08em;color:#ff6600;text-transform:uppercase;">
          BOBOGENG // PROJECT BRIEF LOGGED · ${safeTicket}
        </td>
      </tr>
      <tr>
        <td style="padding:24px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;line-height:1.65;color:#e7e1d5;">
          <p style="margin:0 0 14px;">Hi <strong>${safeName}</strong>,</p>
          <p style="margin:0 0 16px;">Thank you for submitting your project brief through ${siteLinkHtml}. Your inquiry has been recorded in my direct engineering inbox.</p>
          <div style="border:1px solid #35312c;background:#11100e;padding:12px 14px;margin:0 0 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;">
            <div><span style="color:#9e978b;">TICKET ID:</span> <strong style="color:#ff6600;">${safeTicket}</strong></div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">SCOPE    :</span> ${safeType}</div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">RESPONSE :</span> &lt; 24 Business Hours (UTC+7)</div>
          </div>
          <p style="margin:0 0 16px;">If you have supporting architecture docs, Figma files, or timeline constraints, simply reply directly to this email.</p>
          <p style="margin:0;color:#bdb5a8;">Best regards,<br/><strong style="color:#f5f0e6;">Irsal Fathi Farhat, S. Kom.</strong><br/>Full-Stack, Mobile &amp; ERP Engineer · ${siteLinkHtml}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export async function sendInquiryAutoReply(
  input: InquiryAutoReplyInput
): Promise<{ sent: boolean; provider: string; skipped?: boolean }> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const webhookUrl = process.env.EMAIL_WEBHOOK_URL?.trim();
  if (!resendKey && !webhookUrl) {
    return { sent: false, provider: "unconfigured", skipped: true };
  }

  const fromAddress =
    process.env.CONTACT_FROM_EMAIL?.trim() || "Irsal Fathi Farhat <hello@bobogeng.com>";
  const replyToAddress = process.env.CONTACT_REPLY_TO_EMAIL?.trim() || "irsalfathifarhat@gmail.com";
  const message = buildInquiryAutoReplyMessage(input);

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [input.email],
          reply_to: replyToAddress,
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
        signal: AbortSignal.timeout(8000),
      });
      return { sent: res.ok, provider: "resend" };
    } catch {
      return { sent: false, provider: "resend" };
    }
  }

  if (webhookUrl) {
    const safeUrl = validateSafeHttpsWebhookUrl(webhookUrl);
    if (!safeUrl) {
      return { sent: false, provider: "webhook", skipped: true };
    }
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "User-Agent": "Bobogeng-Portfolio-Mailer/1.0",
      };
      const secret = process.env.EMAIL_WEBHOOK_SECRET?.trim();
      if (secret) {
        headers["X-Webhook-Secret"] = secret;
      }
      const res = await fetch(safeUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          from: fromAddress,
          to: input.email,
          replyTo: replyToAddress,
          ticketId: input.ticketId,
          locale: input.locale,
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
        signal: AbortSignal.timeout(8000),
      });
      return { sent: res.ok, provider: "webhook" };
    } catch {
      return { sent: false, provider: "webhook" };
    }
  }

  return { sent: false, provider: "unconfigured", skipped: true };
}
