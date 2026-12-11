import { NextResponse } from "next/server";
import { recordContentRevision } from "@/lib/admin/revisions";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { revalidatePortfolioContent } from "@/lib/content/repository";
import type { CareerEntry } from "@/lib/content/schema";
import { getDbPool } from "@/lib/db/pool";

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pool = getDbPool();
  const res = await pool.query<{ payload: CareerEntry; updated_at: Date }>(
    "SELECT payload, updated_at FROM careers ORDER BY sort_order ASC"
  );

  return NextResponse.json({
    careers: res.rows.map((r) => ({ ...r.payload, updatedAt: r.updated_at.toISOString() })),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const role = typeof body.role === "string" ? body.role.trim() : "";
  const company = typeof body.company === "string" ? body.company.trim() : "";
  const period = typeof body.period === "string" ? body.period.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "Remote";
  const employmentType =
    typeof body.employmentType === "string" && body.employmentType.trim()
      ? body.employmentType.trim()
      : "Full-time";
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  const summaryId =
    typeof body.summaryId === "string" && body.summaryId.trim() ? body.summaryId.trim() : undefined;
  const durationMonths =
    typeof body.durationMonths === "number" &&
    Number.isFinite(body.durationMonths) &&
    body.durationMonths >= 1 &&
    body.durationMonths <= 240
      ? Math.round(body.durationMonths)
      : 12;
  const isCurrent = Boolean(body.isCurrent);
  const status = body.status === "draft" ? "draft" : "published";
  const highlights = Array.isArray(body.highlights)
    ? body.highlights.map((h) => String(h).trim()).filter(Boolean)
    : [];
  const projects = Array.isArray(body.projects)
    ? body.projects.map((p) => String(p).trim()).filter(Boolean)
    : [];
  const techStack = Array.isArray(body.techStack)
    ? body.techStack
        .map((t) => String(t).trim())
        .filter(Boolean)
        .slice(0, 16)
    : [];

  if (role.length < 2 || company.length < 2 || period.length < 3 || summary.length < 10) {
    return NextResponse.json(
      { error: "Role, company, period, and summary (10+ chars) are required." },
      { status: 400 }
    );
  }

  const pool = getDbPool();
  const maxOrderRes = await pool.query<{ m: number | null }>(
    "SELECT max(sort_order) AS m FROM careers"
  );
  const sortOrder =
    typeof body.sortOrder === "number" && Number.isInteger(body.sortOrder)
      ? body.sortOrder
      : (maxOrderRes.rows[0]?.m ?? 9) + 1;

  const baseSlug = `${company}-${role}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  const suffix = Date.now().toString(36).slice(-4);
  const slug = `${baseSlug || "role"}-${suffix}`;
  const id = `career-${slug}`;
  const nowIso = new Date().toISOString();

  const career: CareerEntry = {
    id,
    slug,
    role,
    company,
    period,
    location,
    employmentType,
    durationMonths,
    isCurrent,
    summary,
    summaryId,
    highlights,
    projects,
    techStack,
    status,
    sortOrder,
    updatedAt: nowIso,
  };

  await pool.query(
    `INSERT INTO careers (id, slug, status, sort_order, payload, updated_at)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::timestamptz)`,
    [career.id, career.slug, career.status, career.sortOrder, JSON.stringify(career), nowIso]
  );

  revalidatePortfolioContent("careers");
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "career.created",
    entityType: "career",
    entityId: career.id,
    metadata: { company: career.company, role: career.role },
  });

  return NextResponse.json({ ok: true, career }, { status: 201 });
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

  if (!id) return NextResponse.json({ error: "Career id is required." }, { status: 400 });

  const pool = getDbPool();
  const existingRes = await pool.query<{ payload: CareerEntry; updated_at: Date }>(
    "SELECT payload, updated_at FROM careers WHERE id = $1 LIMIT 1",
    [id]
  );
  const existing = existingRes.rows[0];
  if (!existing) return NextResponse.json({ error: "Career entry not found." }, { status: 404 });

  if (
    expectedUpdatedAt &&
    Math.abs(existing.updated_at.getTime() - new Date(expectedUpdatedAt).getTime()) > 1000
  ) {
    return NextResponse.json(
      { error: "Conflict: career entry was updated elsewhere. Refresh and retry." },
      { status: 409 }
    );
  }

  const cur = existing.payload;
  const nowIso = new Date().toISOString();
  const nextSummaryId =
    "summaryId" in body
      ? typeof body.summaryId === "string" && body.summaryId.trim()
        ? body.summaryId.trim()
        : undefined
      : cur.summaryId;
  const nextDurationMonths =
    typeof body.durationMonths === "number" &&
    Number.isFinite(body.durationMonths) &&
    body.durationMonths >= 1 &&
    body.durationMonths <= 240
      ? Math.round(body.durationMonths)
      : cur.durationMonths;
  const nextSortOrder =
    typeof body.sortOrder === "number" && Number.isInteger(body.sortOrder)
      ? body.sortOrder
      : cur.sortOrder;

  const merged: CareerEntry = {
    ...cur,
    role: typeof body.role === "string" && body.role.trim() ? body.role.trim() : cur.role,
    company:
      typeof body.company === "string" && body.company.trim() ? body.company.trim() : cur.company,
    period: typeof body.period === "string" && body.period.trim() ? body.period.trim() : cur.period,
    location:
      typeof body.location === "string" && body.location.trim()
        ? body.location.trim()
        : cur.location,
    employmentType:
      typeof body.employmentType === "string" && body.employmentType.trim()
        ? body.employmentType.trim()
        : cur.employmentType,
    durationMonths: nextDurationMonths,
    isCurrent: typeof body.isCurrent === "boolean" ? body.isCurrent : cur.isCurrent,
    sortOrder: nextSortOrder,
    summary:
      typeof body.summary === "string" && body.summary.trim() ? body.summary.trim() : cur.summary,
    summaryId: nextSummaryId,
    status: body.status === "published" || body.status === "draft" ? body.status : cur.status,
    highlights: Array.isArray(body.highlights)
      ? body.highlights.map((h) => String(h).trim()).filter(Boolean)
      : cur.highlights,
    projects: Array.isArray(body.projects)
      ? body.projects.map((p) => String(p).trim()).filter(Boolean)
      : cur.projects,
    techStack: Array.isArray(body.techStack)
      ? body.techStack
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 16)
      : cur.techStack,
    updatedAt: nowIso,
  };

  await recordContentRevision({
    entityType: "career",
    entityId: id,
    entitySlug: cur.slug,
    entityTitle: `${cur.role} — ${cur.company}`,
    reason: "before_update",
    actorEmail: session.email,
    snapshot: cur,
  });

  await pool.query(
    `UPDATE careers
     SET status = $1, sort_order = $2, payload = $3::jsonb, updated_at = $4::timestamptz
     WHERE id = $5`,
    [merged.status, merged.sortOrder, JSON.stringify(merged), nowIso, id]
  );

  revalidatePortfolioContent("careers");
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "career.updated",
    entityType: "career",
    entityId: id,
    metadata: { company: merged.company, status: merged.status },
  });

  return NextResponse.json({ ok: true, career: merged });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Career id is required." }, { status: 400 });

  const pool = getDbPool();
  const existing = await pool.query<{ payload: CareerEntry }>(
    "SELECT payload FROM careers WHERE id = $1 LIMIT 1",
    [id]
  );
  const cur = existing.rows[0]?.payload;
  if (!cur) return NextResponse.json({ error: "Career entry not found." }, { status: 404 });

  await recordContentRevision({
    entityType: "career",
    entityId: id,
    entitySlug: cur.slug,
    entityTitle: `${cur.role} — ${cur.company}`,
    reason: "before_delete",
    actorEmail: session.email,
    snapshot: cur,
  });

  await pool.query("DELETE FROM careers WHERE id = $1", [id]);

  revalidatePortfolioContent("careers");
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "career.deleted",
    entityType: "career",
    entityId: id,
    metadata: { company: cur.company, role: cur.role },
  });

  return NextResponse.json({ ok: true, id });
}
