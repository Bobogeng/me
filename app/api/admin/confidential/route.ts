import { NextResponse } from "next/server";
import { recordContentRevision } from "@/lib/admin/revisions";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { revalidatePortfolioContent } from "@/lib/content/repository";
import type { ConfidentialProject } from "@/lib/content/schema";
import { getDbPool } from "@/lib/db/pool";

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pool = getDbPool();
  const res = await pool.query<{ payload: ConfidentialProject }>(
    "SELECT payload FROM confidential_projects ORDER BY sort_order ASC"
  );
  return NextResponse.json({ items: res.rows.map((r) => r.payload) });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const sector = typeof body.sector === "string" ? body.sector.trim() : "";
  const year = typeof body.year === "string" ? body.year.trim() : "2026";
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  const summaryId =
    typeof body.summaryId === "string" && body.summaryId.trim() ? body.summaryId.trim() : undefined;
  const techStack = Array.isArray(body.techStack)
    ? body.techStack.map((t) => String(t).trim()).filter(Boolean)
    : [];
  const points = Array.isArray(body.points)
    ? body.points.map((p) => String(p).trim()).filter(Boolean)
    : [];

  if (title.length < 3 || sector.length < 2 || summary.length < 10) {
    return NextResponse.json(
      { error: "Title, sector, and summary (10+ chars) are required." },
      { status: 400 }
    );
  }

  const pool = getDbPool();
  const maxRes = await pool.query<{ m: number | null }>(
    "SELECT max(sort_order) AS m FROM confidential_projects"
  );
  const sortOrder = (maxRes.rows[0]?.m ?? 4) + 1;
  const slug = `confidential-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${Date.now().toString(36).slice(-4)}`;
  const item: ConfidentialProject = {
    id: `nda-${Date.now().toString(36)}`,
    slug,
    title,
    sector,
    year,
    summary,
    summaryId,
    points,
    techStack,
    status: "published",
    sortOrder,
  };

  await pool.query(
    `INSERT INTO confidential_projects (id, slug, status, sort_order, payload, updated_at)
     VALUES ($1, $2, $3, $4, $5::jsonb, now())`,
    [item.id, item.slug, item.status, item.sortOrder, JSON.stringify(item)]
  );

  revalidatePortfolioContent("projects");
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "nda.created",
    entityType: "confidential_project",
    entityId: item.id,
  });

  return NextResponse.json({ ok: true, item }, { status: 201 });
}

export async function PATCH(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) return NextResponse.json({ error: "NDA id is required." }, { status: 400 });

  const pool = getDbPool();
  const res = await pool.query<{ payload: ConfidentialProject }>(
    "SELECT payload FROM confidential_projects WHERE id = $1 LIMIT 1",
    [id]
  );
  const cur = res.rows[0]?.payload;
  if (!cur) return NextResponse.json({ error: "NDA entry not found." }, { status: 404 });

  const nextSummaryId =
    "summaryId" in body
      ? typeof body.summaryId === "string" && body.summaryId.trim()
        ? body.summaryId.trim()
        : undefined
      : cur.summaryId;

  const merged: ConfidentialProject = {
    ...cur,
    title: typeof body.title === "string" && body.title.trim() ? body.title.trim() : cur.title,
    sector: typeof body.sector === "string" && body.sector.trim() ? body.sector.trim() : cur.sector,
    year: typeof body.year === "string" && body.year.trim() ? body.year.trim() : cur.year,
    summary:
      typeof body.summary === "string" && body.summary.trim() ? body.summary.trim() : cur.summary,
    summaryId: nextSummaryId,
    points: Array.isArray(body.points)
      ? body.points.map((p) => String(p).trim()).filter(Boolean)
      : cur.points,
    status: body.status === "draft" || body.status === "published" ? body.status : cur.status,
    techStack: Array.isArray(body.techStack)
      ? body.techStack.map((t) => String(t).trim()).filter(Boolean)
      : cur.techStack,
    sortOrder:
      typeof body.sortOrder === "number" && Number.isInteger(body.sortOrder)
        ? body.sortOrder
        : cur.sortOrder,
  };

  await recordContentRevision({
    entityType: "nda",
    entityId: id,
    entitySlug: cur.slug,
    entityTitle: cur.title,
    reason: "before_update",
    actorEmail: session.email,
    snapshot: cur,
  });

  await pool.query(
    `UPDATE confidential_projects SET status = $1, sort_order = $2, payload = $3::jsonb, updated_at = now() WHERE id = $4`,
    [merged.status, merged.sortOrder, JSON.stringify(merged), id]
  );

  revalidatePortfolioContent("projects");
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "nda.updated",
    entityType: "confidential_project",
    entityId: id,
  });

  return NextResponse.json({ ok: true, item: merged });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "NDA id is required." }, { status: 400 });

  const pool = getDbPool();
  const existing = await pool.query<{ payload: ConfidentialProject }>(
    "SELECT payload FROM confidential_projects WHERE id = $1 LIMIT 1",
    [id]
  );
  const cur = existing.rows[0]?.payload;
  if (!cur) return NextResponse.json({ error: "Not found." }, { status: 404 });

  await recordContentRevision({
    entityType: "nda",
    entityId: id,
    entitySlug: cur.slug,
    entityTitle: cur.title,
    reason: "before_delete",
    actorEmail: session.email,
    snapshot: cur,
  });

  const del = await pool.query("DELETE FROM confidential_projects WHERE id = $1", [id]);
  if (del.rowCount === 0) return NextResponse.json({ error: "Not found." }, { status: 404 });

  revalidatePortfolioContent("projects");
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "nda.deleted",
    entityType: "confidential_project",
    entityId: id,
  });

  return NextResponse.json({ ok: true, id });
}
