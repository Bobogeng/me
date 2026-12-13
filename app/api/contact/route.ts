import { NextResponse } from "next/server";
import { recordAnalyticsEvent } from "@/lib/analytics/telemetry";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";
import { sendInquiryAutoReply } from "@/lib/notifications/email";
import { sendTelegramInquiryAlert } from "@/lib/notifications/telegram";
import { checkRateLimit, extractClientIp, hashClientIp } from "@/lib/security/rate-limit";
import { postSafeWebhook } from "@/lib/security/ssrf";

const ALLOWED_PROJECT_TYPES = new Set([
  "Fullstack Web / SaaS",
  "Flutter Mobile App",
  "Odoo 19 ERP",
  "Unity 6 Game / Interactive",
  "Architecture / Consulting",
  "Other",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  company?: unknown;
  projectType?: unknown;
  budgetRange?: unknown;
  message?: unknown;
  locale?: unknown;
  website?: unknown; // honeypot
  startedAt?: unknown;
}

export async function POST(request: Request): Promise<NextResponse> {
  const ip = extractClientIp(request.headers);
  const ipHash = hashClientIp(ip);

  // 5 inquiries per 15 minutes per IP
  const limit = checkRateLimit(`contact:${ipHash}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many inquiry submissions. Please wait before trying again.",
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: ContactPayload;
  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  // Silent honeypot discard for automated bots
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true, ticketId: "INQ-0000" }, { status: 202 });
  }

  // Minimum human form fill check (>= 1.2s)
  if (typeof body.startedAt === "number" && Date.now() - body.startedAt < 1200) {
    return NextResponse.json(
      { error: "Submission was too fast. Please review your brief and submit again." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const company = typeof body.company === "string" ? body.company.trim().slice(0, 120) : "";
  const rawType = typeof body.projectType === "string" ? body.projectType.trim() : "";
  const projectType = ALLOWED_PROJECT_TYPES.has(rawType) ? rawType : "Fullstack Web / SaaS";
  const budgetRange =
    typeof body.budgetRange === "string" ? body.budgetRange.trim().slice(0, 80) : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const locale: "en" | "id" = body.locale === "id" ? "id" : "en";

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json(
      { error: "Please enter your name (2–100 characters)." },
      { status: 400 }
    );
  }
  if (!EMAIL_RE.test(email) || email.length > 160) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }
  if (message.length < 15 || message.length > 4000) {
    return NextResponse.json(
      { error: "Please describe your project brief (15–4000 characters)." },
      { status: 400 }
    );
  }

  const dbReady = await ensureDbReady();
  if (!dbReady) {
    return NextResponse.json(
      {
        error:
          "Direct inbox storage is temporarily unavailable. Please email irsalfathifarhat@gmail.com directly.",
      },
      { status: 503 }
    );
  }

  const pool = getDbPool();
  const userAgent = (request.headers.get("user-agent") ?? "").slice(0, 240);
  const inserted = await pool.query<{ id: string; created_at: Date }>(
    `INSERT INTO inquiries (name, email, company, project_type, budget_range, message, status, ip_hash, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, 'new', $7, $8)
     RETURNING id::text AS id, created_at`,
    [name, email, company, projectType, budgetRange, message, ipHash, userAgent]
  );

  const row = inserted.rows[0];
  const ticketId = `INQ-${String(row?.id ?? "1").padStart(4, "0")}`;

  void recordAnalyticsEvent("inquiry_submit", "/api/contact");

  // Direct real-time Telegram Bot alert (non-blocking)
  void sendTelegramInquiryAlert({
    ticketId,
    name,
    email,
    company,
    projectType,
    budgetRange,
    message,
  });

  // Optional bilingual confirmation auto-reply email to sender (non-blocking)
  void sendInquiryAutoReply({
    ticketId,
    name,
    email,
    projectType,
    locale,
  });

  // Optional SSRF-safe webhook alert (e.g. n8n/Discord bridge)
  if (process.env.INQUIRY_WEBHOOK_URL) {
    void postSafeWebhook(process.env.INQUIRY_WEBHOOK_URL, {
      event: "bobogeng.inquiry.created",
      ticketId,
      name,
      email,
      company,
      projectType,
      budgetRange,
      messagePreview: message.slice(0, 400),
      createdAt: row?.created_at?.toISOString() ?? new Date().toISOString(),
    });
  }

  return NextResponse.json(
    {
      ok: true,
      ticketId,
      createdAt: row?.created_at?.toISOString() ?? new Date().toISOString(),
    },
    { status: 201 }
  );
}
