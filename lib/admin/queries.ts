import { getLocale } from "next-intl/server";
import type {
  AdminAuditLogItem,
  AdminInquiryItem,
  AdminInquiryReplyItem,
  AdminSubscriberItem,
} from "@/components/admin/admin-types";
import { redirect } from "@/i18n/navigation";
import { getAnalyticsSummary, type AnalyticsSummary } from "@/lib/analytics/telemetry";
import { getCurrentAdminSession, type AdminSession } from "@/lib/auth/session";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import type {
  CareerEntry,
  ConfidentialProject,
  PortfolioProject,
  SiteProfile,
} from "@/lib/content/schema";
import { SITE_PROFILE_SEED } from "@/lib/content/seed";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";
import { getEmailAutoReplyStatus } from "@/lib/notifications/email";
import { isTelegramConfigured } from "@/lib/notifications/telegram";
import { isR2Configured } from "@/lib/storage/r2";

export interface AdminShellStats {
  newInquiries: number;
  projects: number;
  nda: number;
  careers: number;
  notes: number;
  deletedRevisions: number;
  confirmedSubscribers: number;
  totpEnabled: boolean;
  r2Configured: boolean;
  telegramConfigured: boolean;
  emailConfigured: boolean;
  emailProvider: string;
}

export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getCurrentAdminSession();
  if (!session) {
    const locale = await getLocale();
    return redirect({ href: "/admin/login", locale });
  }
  await ensureDbReady();
  return session;
}

export async function getAdminShellStats(userId: string): Promise<AdminShellStats> {
  const pool = getDbPool();
  const res = await pool.query<{
    new_inquiries: string;
    projects: string;
    nda: string;
    careers: string;
    notes: string;
    deleted_revisions: string;
    confirmed_subscribers: string;
    totp_enabled: boolean | null;
  }>(
    `SELECT
       (SELECT count(*)::text FROM inquiries WHERE status = 'new') AS new_inquiries,
       (SELECT count(*)::text FROM projects) AS projects,
       (SELECT count(*)::text FROM confidential_projects) AS nda,
       (SELECT count(*)::text FROM careers) AS careers,
       (SELECT count(*)::text FROM notes) AS notes,
       (SELECT count(*)::text FROM content_revisions WHERE reason = 'before_delete') AS deleted_revisions,
       (SELECT count(*)::text FROM note_subscribers WHERE status = 'confirmed') AS confirmed_subscribers,
       (SELECT totp_enabled FROM admin_users WHERE id = $1::bigint LIMIT 1) AS totp_enabled`,
    [userId]
  );

  const row = res.rows[0];
  const emailStatus = getEmailAutoReplyStatus();
  return {
    newInquiries: Number.parseInt(row?.new_inquiries ?? "0", 10) || 0,
    projects: Number.parseInt(row?.projects ?? "0", 10) || 0,
    nda: Number.parseInt(row?.nda ?? "0", 10) || 0,
    careers: Number.parseInt(row?.careers ?? "0", 10) || 0,
    notes: Number.parseInt(row?.notes ?? "0", 10) || 0,
    deletedRevisions: Number.parseInt(row?.deleted_revisions ?? "0", 10) || 0,
    confirmedSubscribers: Number.parseInt(row?.confirmed_subscribers ?? "0", 10) || 0,
    totpEnabled: Boolean(row?.totp_enabled),
    r2Configured: isR2Configured(),
    telegramConfigured: isTelegramConfigured(),
    emailConfigured: emailStatus.configured,
    emailProvider: emailStatus.provider,
  };
}

export async function getAdminOverviewData(): Promise<{
  analytics: AnalyticsSummary;
  recentInquiries: AdminInquiryItem[];
}> {
  const [analytics, inquiries] = await Promise.all([
    getAnalyticsSummary(30),
    listAdminInquiries(5),
  ]);
  return { analytics, recentInquiries: inquiries };
}

export async function listAdminInquiries(limit = 200): Promise<AdminInquiryItem[]> {
  const pool = getDbPool();
  const res = await pool.query<{
    id: string;
    name: string;
    email: string;
    company: string;
    project_type: string;
    budget_range: string;
    message: string;
    status: "new" | "replied" | "archived";
    created_at: Date;
  }>(
    `SELECT id::text AS id, name, email, company, project_type, budget_range, message, status, created_at
     FROM inquiries
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );

  return res.rows.map((r) => ({
    id: r.id,
    ticketId: `INQ-${r.id.padStart(4, "0")}`,
    name: r.name,
    email: r.email,
    company: r.company,
    projectType: r.project_type,
    budgetRange: r.budget_range,
    message: r.message,
    status: r.status,
    createdAt: r.created_at.toISOString(),
  }));
}

export async function getAdminInquiryById(id: string): Promise<AdminInquiryItem | null> {
  if (!/^\d+$/.test(id)) return null;
  const pool = getDbPool();
  const res = await pool.query<{
    id: string;
    name: string;
    email: string;
    company: string;
    project_type: string;
    budget_range: string;
    message: string;
    status: "new" | "replied" | "archived";
    created_at: Date;
  }>(
    `SELECT id::text AS id, name, email, company, project_type, budget_range, message, status, created_at
     FROM inquiries
     WHERE id = $1::bigint
     LIMIT 1`,
    [id]
  );

  const r = res.rows[0];
  if (!r) return null;
  return {
    id: r.id,
    ticketId: `INQ-${r.id.padStart(4, "0")}`,
    name: r.name,
    email: r.email,
    company: r.company,
    projectType: r.project_type,
    budgetRange: r.budget_range,
    message: r.message,
    status: r.status,
    createdAt: r.created_at.toISOString(),
  };
}

export async function listInquiryReplies(inquiryId: string): Promise<AdminInquiryReplyItem[]> {
  if (!/^\d+$/.test(inquiryId)) return [];
  const pool = getDbPool();
  const res = await pool.query<{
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
    `SELECT id::text AS id,
            inquiry_id::text AS inquiry_id,
            actor_email,
            recipient_email,
            subject,
            body,
            provider,
            provider_message_id,
            sent_at
     FROM inquiry_replies
     WHERE inquiry_id = $1::bigint
     ORDER BY sent_at ASC`,
    [inquiryId]
  );

  return res.rows.map((r) => ({
    id: r.id,
    inquiryId: r.inquiry_id,
    actorEmail: r.actor_email,
    recipientEmail: r.recipient_email,
    subject: r.subject,
    body: r.body,
    provider: r.provider,
    providerMessageId: r.provider_message_id,
    sentAt: r.sent_at.toISOString(),
  }));
}

export async function countConfirmedNoteSubscribers(): Promise<number> {
  const pool = getDbPool();
  const res = await pool.query<{ cnt: string }>(
    `SELECT count(*)::text AS cnt FROM note_subscribers WHERE status = 'confirmed'`
  );
  return Number.parseInt(res.rows[0]?.cnt ?? "0", 10) || 0;
}

export async function listAdminSubscribers(limit = 500): Promise<AdminSubscriberItem[]> {
  const pool = getDbPool();
  const res = await pool.query<{
    id: string;
    email: string;
    locale: "en" | "id";
    status: "pending" | "confirmed" | "unsubscribed";
    subscribed_at: Date;
    confirmed_at: Date | null;
    unsubscribed_at: Date | null;
    updated_at: Date;
  }>(
    `SELECT id::text AS id,
            email,
            locale,
            status,
            subscribed_at,
            confirmed_at,
            unsubscribed_at,
            updated_at
     FROM note_subscribers
     ORDER BY updated_at DESC, id DESC
     LIMIT $1`,
    [limit]
  );

  return res.rows.map((r) => ({
    id: r.id,
    email: r.email,
    locale: r.locale === "id" ? "id" : "en",
    status: r.status,
    subscribedAt: r.subscribed_at.toISOString(),
    confirmedAt: r.confirmed_at ? r.confirmed_at.toISOString() : null,
    unsubscribedAt: r.unsubscribed_at ? r.unsubscribed_at.toISOString() : null,
    updatedAt: r.updated_at.toISOString(),
  }));
}

export async function listAdminProjects(): Promise<PortfolioProject[]> {
  const pool = getDbPool();
  const res = await pool.query<{ payload: PortfolioProject; updated_at: Date }>(
    `SELECT payload, updated_at FROM projects ORDER BY sort_order ASC, year DESC`
  );
  return res.rows.map((r) => ({
    ...r.payload,
    updatedAt: r.updated_at.toISOString(),
  }));
}

export async function getAdminProjectById(idOrSlug: string): Promise<PortfolioProject | null> {
  const pool = getDbPool();
  const res = await pool.query<{ payload: PortfolioProject; updated_at: Date }>(
    `SELECT payload, updated_at
     FROM projects
     WHERE id = $1 OR slug = $1
     LIMIT 1`,
    [idOrSlug]
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    ...row.payload,
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function listAdminNotes(): Promise<EngineeringNote[]> {
  const pool = getDbPool();
  const res = await pool.query<{
    id: string;
    slug: string;
    title: string;
    title_id: string | null;
    excerpt: string;
    excerpt_id: string | null;
    category: EngineeringNote["category"];
    tags: string[];
    content_md: string;
    content_md_id: string | null;
    reading_minutes: number;
    status: "published" | "draft";
    scheduled_publish_at: Date | null;
    published_at: Date;
    updated_at: Date;
  }>(`SELECT * FROM notes ORDER BY published_at DESC`);

  return res.rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    titleId: r.title_id ?? undefined,
    excerpt: r.excerpt,
    excerptId: r.excerpt_id ?? undefined,
    category: r.category,
    tags: Array.isArray(r.tags) ? r.tags : [],
    contentMd: r.content_md,
    contentMdId: r.content_md_id ?? undefined,
    readingMinutes: r.reading_minutes,
    status: r.status,
    scheduledPublishAt: r.scheduled_publish_at ? r.scheduled_publish_at.toISOString() : null,
    publishedAt: r.published_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  }));
}

export async function getAdminNoteById(idOrSlug: string): Promise<EngineeringNote | null> {
  const pool = getDbPool();
  const res = await pool.query<{
    id: string;
    slug: string;
    title: string;
    title_id: string | null;
    excerpt: string;
    excerpt_id: string | null;
    category: EngineeringNote["category"];
    tags: string[];
    content_md: string;
    content_md_id: string | null;
    reading_minutes: number;
    status: "published" | "draft";
    scheduled_publish_at: Date | null;
    published_at: Date;
    updated_at: Date;
  }>(`SELECT * FROM notes WHERE id = $1 OR slug = $1 LIMIT 1`, [idOrSlug]);

  const r = res.rows[0];
  if (!r) return null;
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    titleId: r.title_id ?? undefined,
    excerpt: r.excerpt,
    excerptId: r.excerpt_id ?? undefined,
    category: r.category,
    tags: Array.isArray(r.tags) ? r.tags : [],
    contentMd: r.content_md,
    contentMdId: r.content_md_id ?? undefined,
    readingMinutes: r.reading_minutes,
    status: r.status,
    scheduledPublishAt: r.scheduled_publish_at ? r.scheduled_publish_at.toISOString() : null,
    publishedAt: r.published_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function listAdminNda(): Promise<ConfidentialProject[]> {
  const pool = getDbPool();
  const res = await pool.query<{ payload: ConfidentialProject }>(
    `SELECT payload FROM confidential_projects ORDER BY sort_order ASC`
  );
  return res.rows.map((r) => r.payload);
}

export async function getAdminNdaById(idOrSlug: string): Promise<ConfidentialProject | null> {
  const pool = getDbPool();
  const res = await pool.query<{ payload: ConfidentialProject }>(
    `SELECT payload FROM confidential_projects WHERE id = $1 OR slug = $1 LIMIT 1`,
    [idOrSlug]
  );
  return res.rows[0]?.payload ?? null;
}

export async function listAdminCareers(): Promise<CareerEntry[]> {
  const pool = getDbPool();
  const res = await pool.query<{ payload: CareerEntry; updated_at: Date }>(
    `SELECT payload, updated_at FROM careers ORDER BY sort_order ASC`
  );
  return res.rows.map((r) => ({
    ...r.payload,
    updatedAt: r.updated_at.toISOString(),
  }));
}

export async function getAdminCareerById(idOrSlug: string): Promise<CareerEntry | null> {
  const pool = getDbPool();
  const res = await pool.query<{ payload: CareerEntry; updated_at: Date }>(
    `SELECT payload, updated_at FROM careers WHERE id = $1 OR slug = $1 LIMIT 1`,
    [idOrSlug]
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    ...row.payload,
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function getAdminProfile(): Promise<SiteProfile> {
  const pool = getDbPool();
  const res = await pool.query<{ payload: SiteProfile; updated_at: Date }>(
    `SELECT payload, updated_at FROM site_profile WHERE id = 1 LIMIT 1`
  );
  const row = res.rows[0];
  return row
    ? {
        ...SITE_PROFILE_SEED,
        ...row.payload,
        updatedAt: row.updated_at.toISOString(),
      }
    : SITE_PROFILE_SEED;
}

export async function getAdminSecurityData(userId: string): Promise<{
  totpEnabled: boolean;
  recoveryRemaining: number;
  auditLogs: AdminAuditLogItem[];
  fullName: string;
}> {
  const pool = getDbPool();
  const [userRes, recoveryRes, auditRes, profile] = await Promise.all([
    pool.query<{ totp_enabled: boolean }>(
      "SELECT totp_enabled FROM admin_users WHERE id = $1::bigint LIMIT 1",
      [userId]
    ),
    pool.query<{ cnt: string }>(
      "SELECT count(*)::text AS cnt FROM admin_recovery_codes WHERE user_id = $1::bigint AND used_at IS NULL",
      [userId]
    ),
    pool.query<{
      id: string;
      actor_email: string;
      action: string;
      entity_type: string;
      entity_id: string;
      created_at: Date;
    }>(
      `SELECT id::text AS id, actor_email, action, entity_type, entity_id, created_at
       FROM admin_audit_logs
       ORDER BY created_at DESC
       LIMIT 200`
    ),
    getAdminProfile(),
  ]);

  return {
    totpEnabled: Boolean(userRes.rows[0]?.totp_enabled),
    recoveryRemaining: Number.parseInt(recoveryRes.rows[0]?.cnt ?? "0", 10) || 0,
    fullName: profile.fullName,
    auditLogs: auditRes.rows.map((r) => ({
      id: r.id,
      actorEmail: r.actor_email,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      createdAt: r.created_at.toISOString(),
    })),
  };
}
