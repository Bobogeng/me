import { NextResponse } from "next/server";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { getDbPool } from "@/lib/db/pool";

const VALID_STATUSES = new Set(["new", "replied", "archived"]);

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
    updated_at: Date;
  }>(
    `SELECT id::text AS id, name, email, company, project_type, budget_range, message, status, created_at, updated_at
     FROM inquiries
     ORDER BY created_at DESC
     LIMIT 100`
  );

  return NextResponse.json({
    inquiries: res.rows.map((r) => ({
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
      updatedAt: r.updated_at.toISOString(),
    })),
  });
}

export async function PATCH(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : String(body.id ?? "");
  const status = typeof body.status === "string" ? body.status : "";
  if (!/^\d+$/.test(id) || !VALID_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "Valid inquiry id and status are required." },
      { status: 400 }
    );
  }

  const pool = getDbPool();
  const updated = await pool.query(
    `UPDATE inquiries SET status = $1, updated_at = now() WHERE id = $2::bigint RETURNING id::text AS id`,
    [status, id]
  );

  if (updated.rowCount === 0) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "inquiry.status_updated",
    entityType: "inquiry",
    entityId: id,
    metadata: { status },
  });

  return NextResponse.json({ ok: true, id, status });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Valid inquiry id is required." }, { status: 400 });
  }

  const pool = getDbPool();
  const deleted = await pool.query("DELETE FROM inquiries WHERE id = $1::bigint", [id]);
  if (deleted.rowCount === 0) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "inquiry.deleted",
    entityType: "inquiry",
    entityId: id,
  });

  return NextResponse.json({ ok: true, id });
}
