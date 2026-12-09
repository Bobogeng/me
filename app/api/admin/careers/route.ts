import { NextResponse } from "next/server";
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
    summary:
      typeof body.summary === "string" && body.summary.trim() ? body.summary.trim() : cur.summary,
    summaryId: nextSummaryId,
    status: body.status === "published" || body.status === "draft" ? body.status : cur.status,
    highlights: Array.isArray(body.highlights)
      ? body.highlights.map((h) => String(h).trim()).filter(Boolean)
      : cur.highlights,
    techStack: Array.isArray(body.techStack)
      ? body.techStack
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 16)
      : cur.techStack,
    updatedAt: nowIso,
  };

  await pool.query(
    `UPDATE careers
     SET status = $1, payload = $2::jsonb, updated_at = $3::timestamptz
     WHERE id = $4`,
    [merged.status, JSON.stringify(merged), nowIso, id]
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
