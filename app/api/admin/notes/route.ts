import { NextResponse } from "next/server";
import { recordContentRevision } from "@/lib/admin/revisions";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import { revalidatePortfolioContent } from "@/lib/content/repository";
import { getDbPool } from "@/lib/db/pool";

const VALID_CATEGORIES = new Set<EngineeringNote["category"]>([
  "ERP",
  "Mobile",
  "Infrastructure",
  "Web",
  "Game",
]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function estimateReadingMinutes(md: string): number {
  const words = md.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

function parseScheduledPublishAt(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString();
}

interface NoteDbRow {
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
}

function rowToNote(r: NoteDbRow): EngineeringNote {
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

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pool = getDbPool();
  const res = await pool.query<NoteDbRow>(
    `SELECT id, slug, title, title_id, excerpt, excerpt_id, category, tags, content_md, content_md_id, reading_minutes, status, scheduled_publish_at, published_at, updated_at
     FROM notes ORDER BY published_at DESC`
  );

  return NextResponse.json({
    notes: res.rows.map(rowToNote),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const titleId =
    typeof body.titleId === "string" && body.titleId.trim() ? body.titleId.trim() : undefined;
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const excerpt = typeof body.excerpt === "string" ? body.excerpt.trim() : "";
  const excerptId =
    typeof body.excerptId === "string" && body.excerptId.trim() ? body.excerptId.trim() : undefined;
  const contentMd = typeof body.contentMd === "string" ? body.contentMd.trim() : "";
  const contentMdId =
    typeof body.contentMdId === "string" && body.contentMdId.trim()
      ? body.contentMdId.trim()
      : undefined;
  const category = (
    typeof body.category === "string" &&
    VALID_CATEGORIES.has(body.category as EngineeringNote["category"])
      ? body.category
      : "Web"
  ) as EngineeringNote["category"];
  const status = body.status === "draft" ? "draft" : "published";
  const scheduledPublishAt = parseScheduledPublishAt(body.scheduledPublishAt);
  const tags = Array.isArray(body.tags)
    ? body.tags
        .map((t) => String(t).trim())
        .filter(Boolean)
        .slice(0, 10)
    : [];

  if (title.length < 4 || !SLUG_RE.test(slug) || excerpt.length < 10 || contentMd.length < 20) {
    return NextResponse.json(
      { error: "Title, lowercase slug, excerpt, and Markdown body (20+ chars) are required." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const note: EngineeringNote = {
    id: `note-${slug}`,
    slug,
    title,
    titleId,
    excerpt,
    excerptId,
    category,
    tags,
    contentMd,
    contentMdId,
    readingMinutes: estimateReadingMinutes(contentMd),
    status,
    scheduledPublishAt,
    publishedAt: scheduledPublishAt ?? nowIso,
    updatedAt: nowIso,
  };

  const pool = getDbPool();
  try {
    await pool.query(
      `INSERT INTO notes
         (id, slug, title, title_id, excerpt, excerpt_id, category, tags, content_md, content_md_id, reading_minutes, status, scheduled_publish_at, published_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13::timestamptz, $14::timestamptz, $15::timestamptz)`,
      [
        note.id,
        note.slug,
        note.title,
        note.titleId ?? null,
        note.excerpt,
        note.excerptId ?? null,
        note.category,
        JSON.stringify(note.tags),
        note.contentMd,
        note.contentMdId ?? null,
        note.readingMinutes,
        note.status,
        note.scheduledPublishAt ?? null,
        note.publishedAt,
        note.updatedAt,
      ]
    );
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      return NextResponse.json({ error: "A note with that slug already exists." }, { status: 409 });
    }
    throw err;
  }

  revalidatePortfolioContent("notes", note.slug);
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "note.created",
    entityType: "note",
    entityId: note.id,
    metadata: { slug: note.slug, status: note.status },
  });

  return NextResponse.json({ ok: true, note }, { status: 201 });
}

export async function PATCH(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) return NextResponse.json({ error: "Note id is required." }, { status: 400 });

  const pool = getDbPool();
  const existingRes = await pool.query<NoteDbRow>("SELECT * FROM notes WHERE id = $1 LIMIT 1", [
    id,
  ]);

  const cur = existingRes.rows[0];
  if (!cur) return NextResponse.json({ error: "Note not found." }, { status: 404 });

  const expectedUpdatedAt =
    typeof body.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : null;
  if (
    expectedUpdatedAt &&
    Math.abs(cur.updated_at.getTime() - new Date(expectedUpdatedAt).getTime()) > 1000
  ) {
    return NextResponse.json(
      { error: "Conflict: note was updated elsewhere. Refresh and retry." },
      { status: 409 }
    );
  }

  const nextTitle =
    typeof body.title === "string" && body.title.trim() ? body.title.trim() : cur.title;
  const nextTitleId =
    "titleId" in body
      ? typeof body.titleId === "string" && body.titleId.trim()
        ? body.titleId.trim()
        : undefined
      : (cur.title_id ?? undefined);
  const nextExcerpt =
    typeof body.excerpt === "string" && body.excerpt.trim() ? body.excerpt.trim() : cur.excerpt;
  const nextExcerptId =
    "excerptId" in body
      ? typeof body.excerptId === "string" && body.excerptId.trim()
        ? body.excerptId.trim()
        : undefined
      : (cur.excerpt_id ?? undefined);
  const nextMd =
    typeof body.contentMd === "string" && body.contentMd.trim()
      ? body.contentMd.trim()
      : cur.content_md;
  const nextMdId =
    "contentMdId" in body
      ? typeof body.contentMdId === "string" && body.contentMdId.trim()
        ? body.contentMdId.trim()
        : undefined
      : (cur.content_md_id ?? undefined);
  const nextCategory = (
    typeof body.category === "string" &&
    VALID_CATEGORIES.has(body.category as EngineeringNote["category"])
      ? body.category
      : cur.category
  ) as EngineeringNote["category"];
  const nextStatus =
    body.status === "published" || body.status === "draft" ? body.status : cur.status;
  const nextScheduledPublishAt =
    "scheduledPublishAt" in body
      ? parseScheduledPublishAt(body.scheduledPublishAt)
      : cur.scheduled_publish_at
        ? cur.scheduled_publish_at.toISOString()
        : null;
  const nextTags = Array.isArray(body.tags)
    ? body.tags
        .map((t) => String(t).trim())
        .filter(Boolean)
        .slice(0, 10)
    : cur.tags;
  const readingMinutes = estimateReadingMinutes(nextMd);
  const nowIso = new Date().toISOString();

  await recordContentRevision({
    entityType: "note",
    entityId: id,
    entitySlug: cur.slug,
    entityTitle: cur.title,
    reason: "before_update",
    actorEmail: session.email,
    snapshot: rowToNote(cur),
  });

  await pool.query(
    `UPDATE notes
     SET title = $1, title_id = $2, excerpt = $3, excerpt_id = $4, category = $5,
         tags = $6::jsonb, content_md = $7, content_md_id = $8,
         reading_minutes = $9, status = $10, scheduled_publish_at = $11::timestamptz, updated_at = $12::timestamptz
     WHERE id = $13`,
    [
      nextTitle,
      nextTitleId ?? null,
      nextExcerpt,
      nextExcerptId ?? null,
      nextCategory,
      JSON.stringify(nextTags),
      nextMd,
      nextMdId ?? null,
      readingMinutes,
      nextStatus,
      nextScheduledPublishAt,
      nowIso,
      id,
    ]
  );

  const note: EngineeringNote = {
    id: cur.id,
    slug: cur.slug,
    title: nextTitle,
    titleId: nextTitleId,
    excerpt: nextExcerpt,
    excerptId: nextExcerptId,
    category: nextCategory,
    tags: nextTags,
    contentMd: nextMd,
    contentMdId: nextMdId,
    readingMinutes,
    status: nextStatus,
    scheduledPublishAt: nextScheduledPublishAt,
    publishedAt: cur.published_at.toISOString(),
    updatedAt: nowIso,
  };

  revalidatePortfolioContent("notes", note.slug);
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "note.updated",
    entityType: "note",
    entityId: id,
    metadata: { slug: note.slug, status: note.status },
  });

  return NextResponse.json({ ok: true, note });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Note id is required." }, { status: 400 });

  const pool = getDbPool();
  const existing = await pool.query<NoteDbRow>("SELECT * FROM notes WHERE id = $1 LIMIT 1", [id]);
  const cur = existing.rows[0];
  if (!cur) return NextResponse.json({ error: "Note not found." }, { status: 404 });

  await recordContentRevision({
    entityType: "note",
    entityId: id,
    entitySlug: cur.slug,
    entityTitle: cur.title,
    reason: "before_delete",
    actorEmail: session.email,
    snapshot: rowToNote(cur),
  });

  const del = await pool.query<{ slug: string }>("DELETE FROM notes WHERE id = $1 RETURNING slug", [
    id,
  ]);
  if (del.rowCount === 0) return NextResponse.json({ error: "Note not found." }, { status: 404 });

  revalidatePortfolioContent("notes", del.rows[0]?.slug);
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "note.deleted",
    entityType: "note",
    entityId: id,
  });

  return NextResponse.json({ ok: true, id });
}
