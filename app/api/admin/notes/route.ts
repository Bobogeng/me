import { NextResponse } from "next/server";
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

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pool = getDbPool();
  const res = await pool.query<{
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
  }>(
    `SELECT id, slug, title, excerpt, category, tags, content_md, reading_minutes, status, published_at, updated_at
     FROM notes ORDER BY published_at DESC`
  );

  return NextResponse.json({
    notes: res.rows.map((r) => ({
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
    })),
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
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const excerpt = typeof body.excerpt === "string" ? body.excerpt.trim() : "";
  const contentMd = typeof body.contentMd === "string" ? body.contentMd.trim() : "";
  const category = (
    typeof body.category === "string" &&
    VALID_CATEGORIES.has(body.category as EngineeringNote["category"])
      ? body.category
      : "Web"
  ) as EngineeringNote["category"];
  const status = body.status === "draft" ? "draft" : "published";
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
    excerpt,
    category,
    tags,
    contentMd,
    readingMinutes: estimateReadingMinutes(contentMd),
    status,
    publishedAt: nowIso,
    updatedAt: nowIso,
  };

  const pool = getDbPool();
  try {
    await pool.query(
      `INSERT INTO notes (id, slug, title, excerpt, category, tags, content_md, reading_minutes, status, published_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10::timestamptz, $11::timestamptz)`,
      [
        note.id,
        note.slug,
        note.title,
        note.excerpt,
        note.category,
        JSON.stringify(note.tags),
        note.contentMd,
        note.readingMinutes,
        note.status,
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
  const existingRes = await pool.query<{
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    category: EngineeringNote["category"];
    tags: string[];
    content_md: string;
    status: "published" | "draft";
    published_at: Date;
    updated_at: Date;
  }>("SELECT * FROM notes WHERE id = $1 LIMIT 1", [id]);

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
  const nextExcerpt =
    typeof body.excerpt === "string" && body.excerpt.trim() ? body.excerpt.trim() : cur.excerpt;
  const nextMd =
    typeof body.contentMd === "string" && body.contentMd.trim()
      ? body.contentMd.trim()
      : cur.content_md;
  const nextCategory = (
    typeof body.category === "string" &&
    VALID_CATEGORIES.has(body.category as EngineeringNote["category"])
      ? body.category
      : cur.category
  ) as EngineeringNote["category"];
  const nextStatus =
    body.status === "published" || body.status === "draft" ? body.status : cur.status;
  const nextTags = Array.isArray(body.tags)
    ? body.tags
        .map((t) => String(t).trim())
        .filter(Boolean)
        .slice(0, 10)
    : cur.tags;
  const readingMinutes = estimateReadingMinutes(nextMd);
  const nowIso = new Date().toISOString();

  await pool.query(
    `UPDATE notes
     SET title = $1, excerpt = $2, category = $3, tags = $4::jsonb, content_md = $5,
         reading_minutes = $6, status = $7, updated_at = $8::timestamptz
     WHERE id = $9`,
    [
      nextTitle,
      nextExcerpt,
      nextCategory,
      JSON.stringify(nextTags),
      nextMd,
      readingMinutes,
      nextStatus,
      nowIso,
      id,
    ]
  );

  const note: EngineeringNote = {
    id: cur.id,
    slug: cur.slug,
    title: nextTitle,
    excerpt: nextExcerpt,
    category: nextCategory,
    tags: nextTags,
    contentMd: nextMd,
    readingMinutes,
    status: nextStatus,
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
