import { NextResponse } from "next/server";
import { recordContentRevision } from "@/lib/admin/revisions";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { revalidatePortfolioContent } from "@/lib/content/repository";
import type {
  PortfolioProject,
  ProjectCategory,
  ProjectGalleryItem,
  ProjectWorkStatus,
} from "@/lib/content/schema";
import { getDbPool } from "@/lib/db/pool";

const VALID_CATEGORIES = new Set<ProjectCategory>([
  "Web",
  "Mobile",
  "ERP",
  "Game",
  "Tools",
  "UI/UX",
]);
const VALID_WORK_STATUS = new Set<ProjectWorkStatus>(["Production", "Shipped", "In development"]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pool = getDbPool();
  const res = await pool.query<{ payload: PortfolioProject; updated_at: Date }>(
    `SELECT payload, updated_at FROM projects ORDER BY sort_order ASC, year DESC`
  );

  return NextResponse.json({
    projects: res.rows.map((r) => ({ ...r.payload, updatedAt: r.updated_at.toISOString() })),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  const category = (
    typeof body.category === "string" && VALID_CATEGORIES.has(body.category as ProjectCategory)
      ? body.category
      : "Web"
  ) as ProjectCategory;
  const workStatus = (
    typeof body.workStatus === "string" &&
    VALID_WORK_STATUS.has(body.workStatus as ProjectWorkStatus)
      ? body.workStatus
      : "Production"
  ) as ProjectWorkStatus;
  const year =
    typeof body.year === "number" && body.year >= 2018 && body.year <= 2035 ? body.year : 2026;
  const status = body.status === "draft" ? "draft" : "published";
  const featured = Boolean(body.featured);
  const techStack = Array.isArray(body.techStack)
    ? body.techStack
        .map((t) => String(t).trim())
        .filter(Boolean)
        .slice(0, 12)
    : [];
  const architectureNote =
    typeof body.architectureNote === "string" && body.architectureNote.trim()
      ? body.architectureNote.trim()
      : techStack.join(" · ") || "Fullstack Production System";

  if (title.length < 2 || !SLUG_RE.test(slug) || summary.length < 10) {
    return NextResponse.json(
      { error: "Title, lowercase hyphenated slug, and summary (10+ chars) are required." },
      { status: 400 }
    );
  }

  const pool = getDbPool();
  const maxOrderRes = await pool.query<{ max_order: number | null }>(
    "SELECT max(sort_order) AS max_order FROM projects"
  );
  const sortOrder = (maxOrderRes.rows[0]?.max_order ?? 20) + 1;
  const nowIso = new Date().toISOString();
  const id = `proj-${slug}`;

  const project: PortfolioProject = {
    id,
    slug,
    title,
    category,
    status,
    workStatus,
    year,
    featured,
    sortOrder,
    summary,
    summaryId:
      typeof body.summaryId === "string" && body.summaryId.trim()
        ? body.summaryId.trim()
        : undefined,
    overview: [summary],
    role:
      typeof body.role === "string" && body.role.trim() ? body.role.trim() : "Fullstack Engineer",
    scope:
      typeof body.scope === "string" && body.scope.trim() ? body.scope.trim() : architectureNote,
    architectureNote,
    techStack,
    credits: [{ label: "Year", value: String(year) }],
    links: [{ label: "Case inquiry", href: "/#contact", kind: "case-study" }],
    gallery: [],
    updatedAt: nowIso,
  };

  try {
    await pool.query(
      `INSERT INTO projects (id, slug, title, category, status, work_status, year, featured, sort_order, payload, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::timestamptz)`,
      [
        project.id,
        project.slug,
        project.title,
        project.category,
        project.status,
        project.workStatus,
        project.year,
        project.featured,
        project.sortOrder,
        JSON.stringify(project),
        nowIso,
      ]
    );
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "23505") {
      return NextResponse.json(
        { error: "A project with that slug already exists." },
        { status: 409 }
      );
    }
    throw err;
  }

  revalidatePortfolioContent("projects", project.slug);
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "project.created",
    entityType: "project",
    entityId: project.id,
    metadata: { slug: project.slug, status: project.status },
  });

  return NextResponse.json({ ok: true, project }, { status: 201 });
}

export async function PATCH(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const expectedUpdatedAt =
    typeof body.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : null;

  if (!id) {
    return NextResponse.json({ error: "Project id is required." }, { status: 400 });
  }

  const pool = getDbPool();
  const existingRes = await pool.query<{ payload: PortfolioProject; updated_at: Date }>(
    "SELECT payload, updated_at FROM projects WHERE id = $1 LIMIT 1",
    [id]
  );
  const existing = existingRes.rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  if (
    expectedUpdatedAt &&
    Math.abs(existing.updated_at.getTime() - new Date(expectedUpdatedAt).getTime()) > 1000
  ) {
    return NextResponse.json(
      { error: "Conflict: project was modified elsewhere. Refresh and try again." },
      { status: 409 }
    );
  }

  const cur = existing.payload;
  const nextTitle =
    typeof body.title === "string" && body.title.trim() ? body.title.trim() : cur.title;
  const nextSummary =
    typeof body.summary === "string" && body.summary.trim() ? body.summary.trim() : cur.summary;
  const nextSummaryId =
    "summaryId" in body
      ? typeof body.summaryId === "string" && body.summaryId.trim()
        ? body.summaryId.trim()
        : undefined
      : cur.summaryId;
  const nextArchNoteId =
    "architectureNoteId" in body
      ? typeof body.architectureNoteId === "string" && body.architectureNoteId.trim()
        ? body.architectureNoteId.trim()
        : undefined
      : cur.architectureNoteId;
  const nextCategory = (
    typeof body.category === "string" && VALID_CATEGORIES.has(body.category as ProjectCategory)
      ? body.category
      : cur.category
  ) as ProjectCategory;
  const nextStatus =
    body.status === "published" || body.status === "draft" ? body.status : cur.status;
  const nextWorkStatus = (
    typeof body.workStatus === "string" &&
    VALID_WORK_STATUS.has(body.workStatus as ProjectWorkStatus)
      ? body.workStatus
      : cur.workStatus
  ) as ProjectWorkStatus;
  const nextYear =
    typeof body.year === "number" && body.year >= 2018 && body.year <= 2035 ? body.year : cur.year;
  const nextFeatured = typeof body.featured === "boolean" ? body.featured : cur.featured;
  const nextSortOrder =
    typeof body.sortOrder === "number" && Number.isInteger(body.sortOrder)
      ? body.sortOrder
      : cur.sortOrder;
  const nextTechStack = Array.isArray(body.techStack)
    ? body.techStack
        .map((t) => String(t).trim())
        .filter(Boolean)
        .slice(0, 14)
    : cur.techStack;
  const nextArchNote =
    typeof body.architectureNote === "string" && body.architectureNote.trim()
      ? body.architectureNote.trim()
      : cur.architectureNote;
  const nextRole = typeof body.role === "string" && body.role.trim() ? body.role.trim() : cur.role;
  const nextScope =
    typeof body.scope === "string" && body.scope.trim() ? body.scope.trim() : cur.scope;
  const nextOverview = Array.isArray(body.overview)
    ? body.overview.map((p) => String(p).trim()).filter(Boolean)
    : cur.overview;
  const nextOutcomes = Array.isArray(body.outcomes)
    ? body.outcomes.map((o) => String(o).trim()).filter(Boolean)
    : cur.outcomes;
  const nextHighlights = Array.isArray(body.highlights)
    ? body.highlights
        .map((h) => {
          const obj = h as { title?: unknown; detail?: unknown };
          return {
            title: String(obj.title ?? "").trim(),
            detail: String(obj.detail ?? "").trim(),
          };
        })
        .filter((h) => h.title && h.detail)
    : cur.highlights;
  const nextArchitectureStack = Array.isArray(body.architectureStack)
    ? body.architectureStack
        .map((a) => {
          const obj = a as { layer?: unknown; detail?: unknown };
          return {
            layer: String(obj.layer ?? "").trim(),
            detail: String(obj.detail ?? "").trim(),
          };
        })
        .filter((a) => a.layer && a.detail)
    : cur.architectureStack;
  const nextLinks = Array.isArray(body.links)
    ? body.links
        .map((l) => {
          const obj = l as { label?: unknown; href?: unknown; kind?: unknown };
          const rawKind = obj.kind === "repo" ? "source" : obj.kind;
          const kind =
            rawKind === "live" || rawKind === "source" || rawKind === "case-study"
              ? rawKind
              : "live";
          return {
            label: String(obj.label ?? "").trim(),
            href: String(obj.href ?? "").trim(),
            kind: kind as "live" | "source" | "case-study",
          };
        })
        .filter((l) => l.label && l.href)
    : cur.links;
  const nextPreviewImage =
    typeof body.previewImage === "string"
      ? body.previewImage.trim() || undefined
      : cur.previewImage;
  const nextPreviewImageAlt =
    typeof body.previewImageAlt === "string"
      ? body.previewImageAlt.trim() || undefined
      : cur.previewImageAlt;

  const nextGallery: ProjectGalleryItem[] = Array.isArray(body.gallery)
    ? body.gallery
        .map((g): ProjectGalleryItem | null => {
          const obj = g as {
            src?: unknown;
            alt?: unknown;
            caption?: unknown;
          };
          const src = typeof obj.src === "string" ? obj.src.trim() : "";
          if (!src) return null;
          return {
            src,
            alt: typeof obj.alt === "string" && obj.alt.trim() ? obj.alt.trim() : nextTitle,
            caption:
              typeof obj.caption === "string" && obj.caption.trim()
                ? obj.caption.trim()
                : undefined,
          };
        })
        .filter((g): g is ProjectGalleryItem => g !== null)
        .slice(0, 16)
    : [...cur.gallery];

  let normalizedShots = cur.shots;
  if (body.shots === null) {
    normalizedShots = undefined;
  } else if (body.shots && typeof body.shots === "object") {
    const rawShots = body.shots as { front?: unknown; back?: unknown; layout?: unknown };
    const front =
      typeof rawShots.front === "string" ? rawShots.front.trim() : (cur.shots?.front ?? "");
    const back = typeof rawShots.back === "string" ? rawShots.back.trim() : (cur.shots?.back ?? "");
    const layout =
      rawShots.layout === "portrait" || rawShots.layout === "landscape"
        ? rawShots.layout
        : cur.shots?.layout;
    if (!front && !back) {
      normalizedShots = undefined;
    } else if (front && back) {
      normalizedShots = layout ? { front, back, layout } : { front, back };
    } else if (front) {
      normalizedShots = layout ? { front, back: front, layout } : { front, back: front };
    }
  }

  const nowIso = new Date().toISOString();
  const merged: PortfolioProject = {
    ...cur,
    title: nextTitle,
    summary: nextSummary,
    summaryId: nextSummaryId,
    category: nextCategory,
    status: nextStatus,
    workStatus: nextWorkStatus,
    year: nextYear,
    featured: nextFeatured,
    sortOrder: nextSortOrder,
    techStack: nextTechStack,
    architectureNote: nextArchNote,
    architectureNoteId: nextArchNoteId,
    role: nextRole,
    scope: nextScope,
    overview: nextOverview,
    outcomes: nextOutcomes,
    highlights: nextHighlights,
    architectureStack: nextArchitectureStack,
    links: nextLinks,
    previewImage: nextPreviewImage,
    previewImageAlt: nextPreviewImageAlt,
    shots: normalizedShots,
    gallery: nextGallery,
    updatedAt: nowIso,
  };

  await recordContentRevision({
    entityType: "project",
    entityId: id,
    entitySlug: cur.slug,
    entityTitle: cur.title,
    reason: "before_update",
    actorEmail: session.email,
    snapshot: cur,
  });

  await pool.query(
    `UPDATE projects
     SET title = $1, category = $2, status = $3, work_status = $4, year = $5,
         featured = $6, sort_order = $7, payload = $8::jsonb, updated_at = $9::timestamptz
     WHERE id = $10`,
    [
      merged.title,
      merged.category,
      merged.status,
      merged.workStatus,
      merged.year,
      merged.featured,
      merged.sortOrder,
      JSON.stringify(merged),
      nowIso,
      id,
    ]
  );

  revalidatePortfolioContent("projects", merged.slug);
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "project.updated",
    entityType: "project",
    entityId: id,
    metadata: { slug: merged.slug, status: merged.status, featured: merged.featured },
  });

  return NextResponse.json({ ok: true, project: merged });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Project id is required." }, { status: 400 });

  const pool = getDbPool();
  const existingDel = await pool.query<{ payload: PortfolioProject }>(
    "SELECT payload FROM projects WHERE id = $1 LIMIT 1",
    [id]
  );
  const existingPayload = existingDel.rows[0]?.payload;
  if (!existingPayload) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  await recordContentRevision({
    entityType: "project",
    entityId: id,
    entitySlug: existingPayload.slug,
    entityTitle: existingPayload.title,
    reason: "before_delete",
    actorEmail: session.email,
    snapshot: existingPayload,
  });

  const deleted = await pool.query<{ slug: string }>(
    "DELETE FROM projects WHERE id = $1 RETURNING slug",
    [id]
  );
  if (deleted.rowCount === 0) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  revalidatePortfolioContent("projects", deleted.rows[0]?.slug);
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "project.deleted",
    entityType: "project",
    entityId: id,
    metadata: { slug: deleted.rows[0]?.slug },
  });

  return NextResponse.json({ ok: true, id });
}
