import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  AdminConsole,
  type AdminAuditLogItem,
  type AdminInquiryItem,
} from "@/components/admin/admin-console";
import { SectionFrame } from "@/components/retro/section-frame";
import { getCurrentAdminSession } from "@/lib/auth/session";
import { getAnalyticsSummary } from "@/lib/analytics/telemetry";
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
import { isTelegramConfigured } from "@/lib/notifications/telegram";
import { isR2Configured } from "@/lib/storage/r2";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage(): Promise<React.JSX.Element> {
  const session = await getCurrentAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  await ensureDbReady();
  const pool = getDbPool();

  const [
    profileRes,
    projectsRes,
    ndaRes,
    careersRes,
    notesRes,
    inquiriesRes,
    auditRes,
    userSecurityRes,
    recoveryRes,
    initialAnalytics,
  ] = await Promise.all([
    pool.query<{ payload: SiteProfile; updated_at: Date }>(
      "SELECT payload, updated_at FROM site_profile WHERE id = 1 LIMIT 1"
    ),
    pool.query<{ payload: PortfolioProject; updated_at: Date }>(
      "SELECT payload, updated_at FROM projects ORDER BY sort_order ASC, year DESC"
    ),
    pool.query<{ payload: ConfidentialProject }>(
      "SELECT payload FROM confidential_projects ORDER BY sort_order ASC"
    ),
    pool.query<{ payload: CareerEntry; updated_at: Date }>(
      "SELECT payload, updated_at FROM careers ORDER BY sort_order ASC"
    ),
    pool.query<{
      id: string;
      slug: string;
      title: string;
      excerpt: string;
      category: EngineeringNote["category"];
      tags: string[];
      content_md: string;
      reading_minutes: number;
      status: "published" | "draft";
      published_at: Date;
      updated_at: Date;
    }>("SELECT * FROM notes ORDER BY published_at DESC"),
    pool.query<{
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
       LIMIT 100`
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
       LIMIT 40`
    ),
    pool.query<{ totp_enabled: boolean }>(
      "SELECT totp_enabled FROM admin_users WHERE id = $1::bigint LIMIT 1",
      [session.userId]
    ),
    pool.query<{ cnt: string }>(
      "SELECT count(*)::text AS cnt FROM admin_recovery_codes WHERE user_id = $1::bigint AND used_at IS NULL",
      [session.userId]
    ),
    getAnalyticsSummary(30),
  ]);

  const profileRow = profileRes.rows[0];
  const initialProfile: SiteProfile = profileRow
    ? {
        ...SITE_PROFILE_SEED,
        ...profileRow.payload,
        updatedAt: profileRow.updated_at.toISOString(),
      }
    : SITE_PROFILE_SEED;

  const initialProjects: PortfolioProject[] = projectsRes.rows.map((r) => ({
    ...r.payload,
    updatedAt: r.updated_at.toISOString(),
  }));

  const initialNda: ConfidentialProject[] = ndaRes.rows.map((r) => r.payload);

  const initialCareers: CareerEntry[] = careersRes.rows.map((r) => ({
    ...r.payload,
    updatedAt: r.updated_at.toISOString(),
  }));

  const initialNotes: EngineeringNote[] = notesRes.rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    category: r.category,
    tags: Array.isArray(r.tags) ? r.tags : [],
    contentMd: r.content_md,
    readingMinutes: r.reading_minutes,
    status: r.status,
    publishedAt: r.published_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  }));

  const initialInquiries: AdminInquiryItem[] = inquiriesRes.rows.map((r) => ({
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

  const initialAuditLogs: AdminAuditLogItem[] = auditRes.rows.map((r) => ({
    id: r.id,
    actorEmail: r.actor_email,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    createdAt: r.created_at.toISOString(),
  }));

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <SectionFrame
        surfaceClassName="bg-background"
        outerClassName="flex flex-1 flex-col pt-16"
        innerClassName="flex-1 px-6 py-10 sm:px-10"
      >
        <AdminConsole
          actorEmail={session.email}
          initialProfile={initialProfile}
          initialProjects={initialProjects}
          initialNda={initialNda}
          initialCareers={initialCareers}
          initialNotes={initialNotes}
          initialInquiries={initialInquiries}
          initialAuditLogs={initialAuditLogs}
          initialTotpEnabled={Boolean(userSecurityRes.rows[0]?.totp_enabled)}
          initialRecoveryRemaining={Number.parseInt(recoveryRes.rows[0]?.cnt ?? "0", 10) || 0}
          initialAnalytics={initialAnalytics}
          telegramConfigured={isTelegramConfigured()}
          r2Configured={isR2Configured()}
        />
      </SectionFrame>
    </main>
  );
}
