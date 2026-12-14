import { validateSafeHttpsWebhookUrl } from "../security/ssrf.ts";

export interface InquiryAutoReplyInput {
  ticketId: string;
  name: string;
  email: string;
  projectType: string;
  locale: "en" | "id";
}

export interface DirectInquiryReplyInput {
  ticketId: string;
  recipientName: string;
  recipientEmail: string;
  subject: string;
  bodyText: string;
  locale: "en" | "id";
}

export interface NoteSubscriptionConfirmInput {
  email: string;
  confirmUrl: string;
  locale: "en" | "id";
}

export interface NewNoteBroadcastInput {
  email: string;
  noteTitle: string;
  noteExcerpt: string;
  noteUrl: string;
  unsubscribeUrl: string;
  readingMinutes: number;
  category: string;
  locale: "en" | "id";
}

export interface EmailAutoReplyStatus {
  configured: boolean;
  status: "operational" | "standby";
  provider: "Resend API" | "Email Webhook" | "Standby (Optional)";
}

export interface EmailDispatchResult {
  sent: boolean;
  provider: string;
  messageId?: string;
  error?: string;
  skipped?: boolean;
}

const SITE_LINK_HTML =
  '<a href="https://bobogeng.com" target="_blank" rel="noopener noreferrer" style="color:#ff6600;text-decoration:none;font-weight:600;"><span style="color:#ff6600;text-decoration:none;">bobogeng.com</span></a>';

const EMAIL_HEAD_HTML = `<head>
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

function wrapEmailShell(params: {
  lang: "en" | "id";
  headerLabel: string;
  bodyInnerHtml: string;
  footerExtraHtml?: string;
}): string {
  return `<!doctype html>
<html lang="${params.lang}">
  ${EMAIL_HEAD_HTML}
  <body class="body" style="margin:0;padding:24px;background:#11100e;color:#f5f0e6;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;border:1px solid #35312c;background:#181613;">
      <tr>
        <td style="padding:14px 20px;border-bottom:2px solid #ff6600;font-size:11px;letter-spacing:0.08em;color:#ff6600;text-transform:uppercase;">
          ${params.headerLabel}
        </td>
      </tr>
      <tr>
        <td style="padding:24px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;line-height:1.65;color:#e7e1d5;">
          ${params.bodyInnerHtml}
        </td>
      </tr>
      ${
        params.footerExtraHtml
          ? `<tr>
        <td style="padding:14px 20px;border-top:1px solid #2b2824;background:#141210;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#9e978b;">
          ${params.footerExtraHtml}
        </td>
      </tr>`
          : ""
      }
    </table>
  </body>
</html>`;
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

    const html = wrapEmailShell({
      lang: "id",
      headerLabel: `BOBOGENG // KONFIRMASI BRIEF PROYEK · ${safeTicket}`,
      bodyInnerHtml: `<p style="margin:0 0 14px;">Halo <strong>${safeName}</strong>,</p>
          <p style="margin:0 0 16px;">Terima kasih telah mengirimkan brief proyek Anda melalui ${SITE_LINK_HTML}. Pesan Anda sudah tercatat di kotak masuk prioritas saya.</p>
          <div style="border:1px solid #35312c;background:#11100e;padding:12px 14px;margin:0 0 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;">
            <div><span style="color:#9e978b;">REFERENSI:</span> <strong style="color:#ff6600;">${safeTicket}</strong></div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">KATEGORI :</span> ${safeType}</div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">SLA BALAS:</span> &lt; 24 Jam Kerja (UTC+7)</div>
          </div>
          <p style="margin:0 0 16px;">Jika ada dokumen tambahan atau tautan referensi, silakan balas langsung ke email ini.</p>
          <p style="margin:0;color:#bdb5a8;">Salam hangat,<br/><strong style="color:#f5f0e6;">Irsal Fathi Farhat, S. Kom.</strong><br/>Full-Stack, Mobile &amp; ERP Engineer · ${SITE_LINK_HTML}</p>`,
    });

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

  const html = wrapEmailShell({
    lang: "en",
    headerLabel: `BOBOGENG // PROJECT BRIEF LOGGED · ${safeTicket}`,
    bodyInnerHtml: `<p style="margin:0 0 14px;">Hi <strong>${safeName}</strong>,</p>
          <p style="margin:0 0 16px;">Thank you for submitting your project brief through ${SITE_LINK_HTML}. Your inquiry has been recorded in my direct engineering inbox.</p>
          <div style="border:1px solid #35312c;background:#11100e;padding:12px 14px;margin:0 0 16px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;">
            <div><span style="color:#9e978b;">TICKET ID:</span> <strong style="color:#ff6600;">${safeTicket}</strong></div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">SCOPE    :</span> ${safeType}</div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">RESPONSE :</span> &lt; 24 Business Hours (UTC+7)</div>
          </div>
          <p style="margin:0 0 16px;">If you have supporting architecture docs, Figma files, or timeline constraints, simply reply directly to this email.</p>
          <p style="margin:0;color:#bdb5a8;">Best regards,<br/><strong style="color:#f5f0e6;">Irsal Fathi Farhat, S. Kom.</strong><br/>Full-Stack, Mobile &amp; ERP Engineer · ${SITE_LINK_HTML}</p>`,
  });

  return { subject, text, html };
}

export function buildDirectInquiryReplyMessage(input: DirectInquiryReplyInput): {
  subject: string;
  text: string;
  html: string;
} {
  const isId = input.locale === "id";
  const safeTicket = escapeHtml(input.ticketId);
  const safeBodyParagraphs = input.bodyText
    .trim()
    .split(/\n{2,}/)
    .map((para) => `<p style="margin:0 0 14px;">${escapeHtml(para).replaceAll("\n", "<br/>")}</p>`)
    .join("");

  const text = [
    input.bodyText.trim(),
    "",
    "--",
    "Irsal Fathi Farhat, S. Kom.",
    "Full-Stack, Mobile & ERP Engineer — https://bobogeng.com",
    `Ref: ${input.ticketId}`,
  ].join("\n");

  const html = wrapEmailShell({
    lang: input.locale,
    headerLabel: isId
      ? `BOBOGENG // BALASAN LANGSUNG · ${safeTicket}`
      : `BOBOGENG // DIRECT REPLY · ${safeTicket}`,
    bodyInnerHtml: `${safeBodyParagraphs}
          <div style="border-top:1px solid #35312c;margin-top:20px;padding-top:16px;color:#bdb5a8;">
            <strong style="color:#f5f0e6;">Irsal Fathi Farhat, S. Kom.</strong><br/>
            Full-Stack, Mobile &amp; ERP Engineer · ${SITE_LINK_HTML}
          </div>`,
    footerExtraHtml: isId
      ? `Balas langsung email ini untuk melanjutkan diskusi · Ref ${safeTicket}`
      : `Reply directly to this email to continue the conversation · Ref ${safeTicket}`,
  });

  return { subject: input.subject.trim(), text, html };
}

export function buildTestOpsEmailMessage(): {
  subject: string;
  text: string;
  html: string;
} {
  const timestamp = new Date().toISOString();
  const subject = "[Bobogeng Ops] Resend Email Delivery Check OK";
  const text = [
    "Bobogeng Admin Console triggered a live transactional email diagnostic.",
    `Timestamp (UTC): ${timestamp}`,
    "Site: https://bobogeng.com/admin/security",
  ].join("\n");

  const html = wrapEmailShell({
    lang: "en",
    headerLabel: "BOBOGENG // OPS EMAIL DIAGNOSTIC",
    bodyInnerHtml: `<p style="margin:0 0 14px;">Transactional email delivery from ${SITE_LINK_HTML} is verified and operational.</p>
          <div style="border:1px solid #35312c;background:#11100e;padding:12px 14px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;">
            <div><span style="color:#9e978b;">STATUS   :</span> <strong style="color:#4cc38a;">OPERATIONAL</strong></div>
            <div style="margin-top:4px;"><span style="color:#9e978b;">CHECKED  :</span> ${escapeHtml(timestamp)}</div>
          </div>`,
  });

  return { subject, text, html };
}

export function buildNoteSubscriptionConfirmMessage(input: NoteSubscriptionConfirmInput): {
  subject: string;
  text: string;
  html: string;
} {
  const isId = input.locale === "id";
  const safeUrl = escapeHtml(input.confirmUrl);

  if (isId) {
    const subject = "Konfirmasi Langganan Catatan Teknis — Bobogeng";
    const text = [
      "Halo,",
      "",
      "Anda meminta untuk berlangganan catatan teknis baru di bobogeng.com (Odoo 19, Flutter, Rust/Tauri, Next.js, dan arsitektur produksi).",
      "",
      `Konfirmasi langganan Anda di sini (berlaku 72 jam):`,
      input.confirmUrl,
      "",
      "Jika Anda tidak pernah mendaftar, abaikan saja email ini.",
    ].join("\n");

    const html = wrapEmailShell({
      lang: "id",
      headerLabel: "BOBOGENG // KONFIRMASI LANGGANAN CATATAN TEKNIS",
      bodyInnerHtml: `<p style="margin:0 0 14px;">Halo,</p>
          <p style="margin:0 0 18px;">Klik tombol di bawah untuk mengonfirmasi langganan artikel teknis terbaru dari ${SITE_LINK_HTML}. Hanya artikel produksi pilihan — tanpa spam, dan bisa berhenti kapan saja dengan 1 klik.</p>
          <p style="margin:0 0 20px;">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 18px;background:#ff6600;color:#11100e;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;text-decoration:none;"><span style="color:#11100e;text-decoration:none;">Konfirmasi Langganan →</span></a>
          </p>
          <p style="margin:0;color:#9e978b;font-size:12px;">Tautan berlaku 72 jam. Jika Anda tidak merasa mendaftar, cukup abaikan email ini.</p>`,
    });
    return { subject, text, html };
  }

  const subject = "Confirm your Engineering Notes subscription — Bobogeng";
  const text = [
    "Hi,",
    "",
    "You requested email updates when new engineering notes are published on bobogeng.com (Odoo 19, Flutter, Tauri/Rust, Next.js, and production systems).",
    "",
    "Confirm your subscription here (valid for 72 hours):",
    input.confirmUrl,
    "",
    "If you didn't request this, you can safely ignore this email.",
  ].join("\n");

  const html = wrapEmailShell({
    lang: "en",
    headerLabel: "BOBOGENG // CONFIRM ENGINEERING NOTES SUBSCRIPTION",
    bodyInnerHtml: `<p style="margin:0 0 14px;">Hi,</p>
          <p style="margin:0 0 18px;">Confirm your subscription to receive new production engineering write-ups from ${SITE_LINK_HTML}. Zero fluff, zero spam, and 1-click unsubscribe anytime.</p>
          <p style="margin:0 0 20px;">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 18px;background:#ff6600;color:#11100e;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;text-decoration:none;"><span style="color:#11100e;text-decoration:none;">Confirm Subscription →</span></a>
          </p>
          <p style="margin:0;color:#9e978b;font-size:12px;">This link expires in 72 hours. If you didn&apos;t sign up, simply ignore this email.</p>`,
  });
  return { subject, text, html };
}

export function buildNewNoteBroadcastMessage(input: NewNoteBroadcastInput): {
  subject: string;
  text: string;
  html: string;
} {
  const isId = input.locale === "id";
  const safeTitle = escapeHtml(input.noteTitle);
  const safeExcerpt = escapeHtml(input.noteExcerpt);
  const safeUrl = escapeHtml(input.noteUrl);
  const safeUnsub = escapeHtml(input.unsubscribeUrl);
  const safeCategory = escapeHtml(input.category.toUpperCase());

  const subject = isId
    ? `Catatan Teknis Baru: ${input.noteTitle}`
    : `New Engineering Note: ${input.noteTitle}`;

  const text = isId
    ? [
        `Catatan Teknis Baru di bobogeng.com (${input.category} · ${input.readingMinutes} menit baca)`,
        "",
        input.noteTitle,
        "",
        input.noteExcerpt,
        "",
        `Baca selengkapnya: ${input.noteUrl}`,
        "",
        `Berhenti berlangganan: ${input.unsubscribeUrl}`,
      ].join("\n")
    : [
        `New Engineering Note on bobogeng.com (${input.category} · ${input.readingMinutes} min read)`,
        "",
        input.noteTitle,
        "",
        input.noteExcerpt,
        "",
        `Read the full write-up: ${input.noteUrl}`,
        "",
        `Unsubscribe anytime: ${input.unsubscribeUrl}`,
      ].join("\n");

  const html = wrapEmailShell({
    lang: input.locale,
    headerLabel: isId
      ? `BOBOGENG // CATATAN TEKNIS BARU · ${safeCategory}`
      : `BOBOGENG // NEW ENGINEERING NOTE · ${safeCategory}`,
    bodyInnerHtml: `<p style="margin:0 0 8px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#ff6600;text-transform:uppercase;">${safeCategory} · ${input.readingMinutes} ${isId ? "MENIT BACA" : "MIN READ"}</p>
          <h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:#f5f0e6;">${safeTitle}</h1>
          <p style="margin:0 0 20px;color:#d6cfc2;">${safeExcerpt}</p>
          <p style="margin:0 0 16px;">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 18px;background:#ff6600;color:#11100e;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;text-decoration:none;"><span style="color:#11100e;text-decoration:none;">${isId ? "Baca Catatan Lengkap →" : "Read Full Note →"}</span></a>
          </p>`,
    footerExtraHtml: isId
      ? `Anda menerima ini karena berlangganan catatan teknis ${SITE_LINK_HTML}. <a href="${safeUnsub}" style="color:#ff6600;text-decoration:none;"><span style="color:#ff6600;text-decoration:none;">Berhenti berlangganan</span></a>.`
      : `You are receiving this because you subscribed to ${SITE_LINK_HTML} engineering notes. <a href="${safeUnsub}" style="color:#ff6600;text-decoration:none;"><span style="color:#ff6600;text-decoration:none;">Unsubscribe</span></a>.`,
  });

  return { subject, text, html };
}

export async function dispatchTransactionalEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  headers?: Record<string, string>;
}): Promise<EmailDispatchResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const webhookUrl = process.env.EMAIL_WEBHOOK_URL?.trim();
  if (!resendKey && !webhookUrl) {
    return { sent: false, provider: "unconfigured", skipped: true };
  }

  const fromAddress =
    process.env.CONTACT_FROM_EMAIL?.trim() || "Irsal Fathi Farhat <hello@bobogeng.com>";
  const replyToAddress =
    params.replyTo?.trim() ||
    process.env.CONTACT_REPLY_TO_EMAIL?.trim() ||
    "irsalfathifarhat@gmail.com";

  if (resendKey) {
    try {
      const payload: Record<string, unknown> = {
        from: fromAddress,
        to: [params.to],
        reply_to: replyToAddress,
        subject: params.subject,
        text: params.text,
        html: params.html,
      };
      if (params.headers && Object.keys(params.headers).length > 0) {
        payload.headers = params.headers;
      }
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });
      const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      return {
        sent: res.ok,
        provider: "resend",
        messageId: typeof json.id === "string" ? json.id : undefined,
        error: !res.ok ? (json.message ?? `HTTP ${res.status}`) : undefined,
      };
    } catch (err) {
      return {
        sent: false,
        provider: "resend",
        error: err instanceof Error ? err.message : "Network error",
      };
    }
  }

  if (webhookUrl) {
    const safeUrl = validateSafeHttpsWebhookUrl(webhookUrl);
    if (!safeUrl) {
      return { sent: false, provider: "webhook", skipped: true, error: "Unsafe webhook URL" };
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
          to: params.to,
          replyTo: replyToAddress,
          subject: params.subject,
          text: params.text,
          html: params.html,
          headers: params.headers,
        }),
        signal: AbortSignal.timeout(10000),
      });
      return {
        sent: res.ok,
        provider: "webhook",
        error: !res.ok ? `HTTP ${res.status}` : undefined,
      };
    } catch (err) {
      return {
        sent: false,
        provider: "webhook",
        error: err instanceof Error ? err.message : "Network error",
      };
    }
  }

  return { sent: false, provider: "unconfigured", skipped: true };
}

export async function sendInquiryAutoReply(
  input: InquiryAutoReplyInput
): Promise<EmailDispatchResult> {
  const message = buildInquiryAutoReplyMessage(input);
  return dispatchTransactionalEmail({
    to: input.email,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
}

export async function sendDirectInquiryReplyEmail(
  input: DirectInquiryReplyInput
): Promise<EmailDispatchResult> {
  const message = buildDirectInquiryReplyMessage(input);
  return dispatchTransactionalEmail({
    to: input.recipientEmail,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
}

export async function sendTestOpsEmail(recipientEmail: string): Promise<EmailDispatchResult> {
  const message = buildTestOpsEmailMessage();
  return dispatchTransactionalEmail({
    to: recipientEmail,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
}

export async function sendNoteSubscriptionConfirmEmail(
  input: NoteSubscriptionConfirmInput
): Promise<EmailDispatchResult> {
  const message = buildNoteSubscriptionConfirmMessage(input);
  return dispatchTransactionalEmail({
    to: input.email,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
}

export async function sendNewNoteBroadcastEmail(
  input: NewNoteBroadcastInput
): Promise<EmailDispatchResult> {
  const message = buildNewNoteBroadcastMessage(input);
  return dispatchTransactionalEmail({
    to: input.email,
    subject: message.subject,
    text: message.text,
    html: message.html,
    headers: {
      "List-Unsubscribe": `<${input.unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}
