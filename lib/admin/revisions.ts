import {
  DEFAULT_MIN_REVISIONS_PER_ENTITY,
  parseRetentionDays,
} from "@/lib/admin/revision-retention";
import { writeAdminAuditLog } from "@/lib/auth/session";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import { revalidatePortfolioContent } from "@/lib/content/repository";
import type {
  CareerEntry,
  ConfidentialProject,
  PortfolioProject,
  SiteProfile,
} from "@/lib/content/schema";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";

export type RevisionEntityType = "project" | "note" | "nda" | "career" | "profile";
export type RevisionReason = "before_update" | "before_delete" | "before_restore";

export interface ContentRevisionItem {
  id: string;
  entityType: RevisionEntityType;
  entityId: string;
  entitySlug: string;
  entityTitle: string;
  reason: RevisionReason;
  actorEmail: string;
  snapshot: Record<string, unknown>;
  createdAt: string;
}

const MAX_REVISIONS_PER_ENTITY = 40;

export async function recordContentRevision(params: {
  entityType: RevisionEntityType;
  entityId: string;
  entitySlug?: string;
  entityTitle?: string;
  reason: RevisionReason;
  actorEmail: string;
  snapshot: unknown;
}): Promise<void> {
  const ready = await ensureDbReady();
  if (!ready) return;
  const pool = getDbPool();

  try {
    await pool.query(
      `INSERT INTO content_revisions
         (entity_type, entity_id, entity_slug, entity_title, reason, actor_email, snapshot)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [
        params.entityType,
        params.entityId,
        (params.entitySlug ?? "").slice(0, 180),
        (params.entityTitle ?? params.entityId).slice(0, 220),
        params.reason,
        params.actorEmail,
        JSON.stringify(params.snapshot),
      ]
    );

    // Keep revision history bounded per entity while retaining recent delete snapshots
    await pool.query(
      `DELETE FROM content_revisions
       WHERE id IN (
         SELECT id FROM content_revisions
         WHERE entity_type = $1 AND entity_id = $2
         ORDER BY created_at DESC
         OFFSET $3
       )`,
      [params.entityType, params.entityId, MAX_REVISIONS_PER_ENTITY]
    );
  } catch {
    // Revision logging is defensive; do not break mutations if it fails transiently
  }
}

export async function listContentRevisions(options?: {
  entityType?: RevisionEntityType;
  entityId?: string;
  reason?: RevisionReason;
  limit?: number;
}): Promise<ContentRevisionItem[]> {
  const ready = await ensureDbReady();
  if (!ready) return [];
  const pool = getDbPool();

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (options?.entityType) {
    values.push(options.entityType);
    conditions.push(`entity_type = $${values.length}`);
  }
  if (options?.entityId) {
    values.push(options.entityId);
    conditions.push(`entity_id = $${values.length}`);
  }
  if (options?.reason) {
    values.push(options.reason);
    conditions.push(`reason = $${values.length}`);
  }

  const limit = Math.min(200, Math.max(1, options?.limit ?? 100));
  values.push(limit);

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const res = await pool.query<{
    id: string;
    entity_type: RevisionEntityType;
    entity_id: string;
    entity_slug: string;
    entity_title: string;
    reason: RevisionReason;
    actor_email: string;
    snapshot: Record<string, unknown>;
    created_at: Date;
  }>(
    `SELECT id::text AS id, entity_type, entity_id, entity_slug, entity_title, reason, actor_email, snapshot, created_at
     FROM content_revisions
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${values.length}`,
    values
  );

  return res.rows.map((r) => ({
    id: r.id,
    entityType: r.entity_type,
    entityId: r.entity_id,
    entitySlug: r.entity_slug,
    entityTitle: r.entity_title,
    reason: r.reason,
    actorEmail: r.actor_email,
    snapshot: r.snapshot,
    createdAt: r.created_at.toISOString(),
  }));
}

export async function restoreContentRevision(
  revisionId: string,
  actorEmail: string
): Promise<{
  ok: boolean;
  entityType?: RevisionEntityType;
  entityId?: string;
  entityTitle?: string;
  error?: string;
}> {
  if (!/^\d+$/.test(revisionId)) {
    return { ok: false, error: "Invalid revision id." };
  }
  await ensureDbReady();
  const pool = getDbPool();

  const revRes = await pool.query<{
    id: string;
    entity_type: RevisionEntityType;
    entity_id: string;
    entity_slug: string;
    entity_title: string;
    snapshot: Record<string, unknown>;
  }>(
    `SELECT id::text AS id, entity_type, entity_id, entity_slug, entity_title, snapshot
     FROM content_revisions
     WHERE id = $1::bigint
     LIMIT 1`,
    [revisionId]
  );

  const rev = revRes.rows[0];
  if (!rev) return { ok: false, error: "Revision not found." };

  const nowIso = new Date().toISOString();

  if (rev.entity_type === "project") {
    const cur = await pool.query<{ payload: PortfolioProject }>(
      "SELECT payload FROM projects WHERE id = $1 LIMIT 1",
      [rev.entity_id]
    );
    if (cur.rows[0]?.payload) {
      await recordContentRevision({
        entityType: "project",
        entityId: rev.entity_id,
        entitySlug: cur.rows[0].payload.slug,
        entityTitle: cur.rows[0].payload.title,
        reason: "before_restore",
        actorEmail,
        snapshot: cur.rows[0].payload,
      });
    }
    const snap = { ...(rev.snapshot as unknown as PortfolioProject), updatedAt: nowIso };
    await pool.query(
      `INSERT INTO projects (id, slug, title, category, status, work_status, year, featured, sort_order, payload, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::timestamptz)
       ON CONFLICT (id) DO UPDATE
         SET slug = EXCLUDED.slug,
             title = EXCLUDED.title,
             category = EXCLUDED.category,
             status = EXCLUDED.status,
             work_status = EXCLUDED.work_status,
             year = EXCLUDED.year,
             featured = EXCLUDED.featured,
             sort_order = EXCLUDED.sort_order,
             payload = EXCLUDED.payload,
             updated_at = EXCLUDED.updated_at`,
      [
        snap.id,
        snap.slug,
        snap.title,
        snap.category,
        snap.status === "draft" ? "draft" : "published",
        snap.workStatus,
        snap.year,
        Boolean(snap.featured),
        snap.sortOrder ?? 1,
        JSON.stringify(snap),
        nowIso,
      ]
    );
    revalidatePortfolioContent("projects", snap.slug);
  } else if (rev.entity_type === "note") {
    const cur = await pool.query<{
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
    }>("SELECT * FROM notes WHERE id = $1 LIMIT 1", [rev.entity_id]);
    if (cur.rows[0]) {
      const r = cur.rows[0];
      await recordContentRevision({
        entityType: "note",
        entityId: r.id,
        entitySlug: r.slug,
        entityTitle: r.title,
        reason: "before_restore",
        actorEmail,
        snapshot: {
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
        },
      });
    }
    const snap = rev.snapshot as unknown as EngineeringNote;
    await pool.query(
      `INSERT INTO notes
         (id, slug, title, title_id, excerpt, excerpt_id, category, tags, content_md, content_md_id, reading_minutes, status, scheduled_publish_at, published_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13::timestamptz, $14::timestamptz, $15::timestamptz)
       ON CONFLICT (id) DO UPDATE
         SET slug = EXCLUDED.slug,
             title = EXCLUDED.title,
             title_id = EXCLUDED.title_id,
             excerpt = EXCLUDED.excerpt,
             excerpt_id = EXCLUDED.excerpt_id,
             category = EXCLUDED.category,
             tags = EXCLUDED.tags,
             content_md = EXCLUDED.content_md,
             content_md_id = EXCLUDED.content_md_id,
             reading_minutes = EXCLUDED.reading_minutes,
             status = EXCLUDED.status,
             scheduled_publish_at = EXCLUDED.scheduled_publish_at,
             updated_at = EXCLUDED.updated_at`,
      [
        snap.id,
        snap.slug,
        snap.title,
        snap.titleId ?? null,
        snap.excerpt,
        snap.excerptId ?? null,
        snap.category,
        JSON.stringify(Array.isArray(snap.tags) ? snap.tags : []),
        snap.contentMd,
        snap.contentMdId ?? null,
        snap.readingMinutes ?? 5,
        snap.status === "draft" ? "draft" : "published",
        snap.scheduledPublishAt ?? null,
        snap.publishedAt || nowIso,
        nowIso,
      ]
    );
    revalidatePortfolioContent("notes", snap.slug);
  } else if (rev.entity_type === "nda") {
    const cur = await pool.query<{ payload: ConfidentialProject }>(
      "SELECT payload FROM confidential_projects WHERE id = $1 LIMIT 1",
      [rev.entity_id]
    );
    if (cur.rows[0]?.payload) {
      await recordContentRevision({
        entityType: "nda",
        entityId: rev.entity_id,
        entitySlug: cur.rows[0].payload.slug,
        entityTitle: cur.rows[0].payload.title,
        reason: "before_restore",
        actorEmail,
        snapshot: cur.rows[0].payload,
      });
    }
    const snap = rev.snapshot as unknown as ConfidentialProject;
    await pool.query(
      `INSERT INTO confidential_projects (id, slug, status, sort_order, payload, updated_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::timestamptz)
       ON CONFLICT (id) DO UPDATE
         SET slug = EXCLUDED.slug,
             status = EXCLUDED.status,
             sort_order = EXCLUDED.sort_order,
             payload = EXCLUDED.payload,
             updated_at = EXCLUDED.updated_at`,
      [
        snap.id,
        snap.slug,
        snap.status === "draft" ? "draft" : "published",
        snap.sortOrder ?? 1,
        JSON.stringify(snap),
        nowIso,
      ]
    );
    revalidatePortfolioContent("projects");
  } else if (rev.entity_type === "career") {
    const cur = await pool.query<{ payload: CareerEntry }>(
      "SELECT payload FROM careers WHERE id = $1 LIMIT 1",
      [rev.entity_id]
    );
    if (cur.rows[0]?.payload) {
      await recordContentRevision({
        entityType: "career",
        entityId: rev.entity_id,
        entitySlug: cur.rows[0].payload.slug,
        entityTitle: `${cur.rows[0].payload.role} — ${cur.rows[0].payload.company}`,
        reason: "before_restore",
        actorEmail,
        snapshot: cur.rows[0].payload,
      });
    }
    const snap = { ...(rev.snapshot as unknown as CareerEntry), updatedAt: nowIso };
    await pool.query(
      `INSERT INTO careers (id, slug, status, sort_order, payload, updated_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::timestamptz)
       ON CONFLICT (id) DO UPDATE
         SET slug = EXCLUDED.slug,
             status = EXCLUDED.status,
             sort_order = EXCLUDED.sort_order,
             payload = EXCLUDED.payload,
             updated_at = EXCLUDED.updated_at`,
      [
        snap.id,
        snap.slug,
        snap.status === "draft" ? "draft" : "published",
        snap.sortOrder ?? 1,
        JSON.stringify(snap),
        nowIso,
      ]
    );
    revalidatePortfolioContent("careers");
  } else if (rev.entity_type === "profile") {
    const cur = await pool.query<{ payload: SiteProfile }>(
      "SELECT payload FROM site_profile WHERE id = 1 LIMIT 1"
    );
    if (cur.rows[0]?.payload) {
      await recordContentRevision({
        entityType: "profile",
        entityId: "1",
        entitySlug: "site-profile",
        entityTitle: cur.rows[0].payload.brandName || "Site Profile",
        reason: "before_restore",
        actorEmail,
        snapshot: cur.rows[0].payload,
      });
    }
    const snap = { ...(rev.snapshot as unknown as SiteProfile), updatedAt: nowIso };
    await pool.query(
      `INSERT INTO site_profile (id, payload, updated_at)
       VALUES (1, $1::jsonb, $2::timestamptz)
       ON CONFLICT (id) DO UPDATE
         SET payload = EXCLUDED.payload,
             updated_at = EXCLUDED.updated_at`,
      [JSON.stringify(snap), nowIso]
    );
    revalidatePortfolioContent("profile");
  }

  await writeAdminAuditLog({
    actorEmail,
    action: `${rev.entity_type}.restored`,
    entityType: rev.entity_type,
    entityId: rev.entity_id,
    metadata: { revisionId: rev.id, title: rev.entity_title },
  });

  return {
    ok: true,
    entityType: rev.entity_type,
    entityId: rev.entity_id,
    entityTitle: rev.entity_title,
  };
}

/**
 * Safely prunes revision snapshots older than `olderThanDays` while ALWAYS keeping
 * the newest `keepMinPerEntity` snapshots per record AND retaining trash snapshots
 * (`before_delete`) for at least 180 days so accidental deletion recovery stays safe.
 */
export async function pruneOldContentRevisions(params: {
  olderThanDays?: number;
  keepMinPerEntity?: number;
  actorEmail: string;
}): Promise<{ ok: boolean; deletedCount: number; olderThanDays: number }> {
  const olderThanDays = parseRetentionDays(params.olderThanDays);
  const keepMin = Math.max(
    2,
    Math.min(20, params.keepMinPerEntity ?? DEFAULT_MIN_REVISIONS_PER_ENTITY)
  );
  const trashMinDays = Math.max(180, olderThanDays);

  const ready = await ensureDbReady();
  if (!ready) {
    return { ok: false, deletedCount: 0, olderThanDays };
  }

  const pool = getDbPool();
  const res = await pool.query<{ id: string }>(
    `WITH ranked AS (
       SELECT
         id,
         reason,
         created_at,
         ROW_NUMBER() OVER (PARTITION BY entity_type, entity_id ORDER BY created_at DESC) AS rn
       FROM content_revisions
     )
     DELETE FROM content_revisions
     WHERE id IN (
       SELECT id FROM ranked
       WHERE rn > $1
         AND created_at < now() - ($2::int * interval '1 day')
         AND (reason <> 'before_delete' OR created_at < now() - ($3::int * interval '1 day'))
     )
     RETURNING id::text AS id`,
    [keepMin, olderThanDays, trashMinDays]
  );

  const deletedCount = res.rowCount ?? res.rows.length;
  await writeAdminAuditLog({
    actorEmail: params.actorEmail,
    action: "revisions.pruned",
    entityType: "revision",
    entityId: `retention:${olderThanDays}d`,
    metadata: { deletedCount, olderThanDays, keepMinPerEntity: keepMin },
  });

  return { ok: true, deletedCount, olderThanDays };
}
