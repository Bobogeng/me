import { NextResponse } from "next/server";
import { listAdminSubscribers } from "@/lib/admin/queries";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool } from "@/lib/db/pool";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set(["confirmed", "unsubscribed"]);

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDbReady();
  const subscribers = await listAdminSubscribers(500);
  return NextResponse.json({ subscribers });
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

  const id = typeof body.id === "string" ? body.id.trim() : String(body.id ?? "");
  const status = typeof body.status === "string" ? body.status.trim() : "";
  if (!/^\d+$/.test(id) || !ALLOWED_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "Valid subscriber id and status (confirmed|unsubscribed) are required." },
      { status: 400 }
    );
  }

  await ensureDbReady();
  const pool = getDbPool();
  const res = await pool.query<{ id: string; email: string }>(
    `UPDATE note_subscribers
     SET status = $1,
         confirmed_at = CASE WHEN $1 = 'confirmed' THEN COALESCE(confirmed_at, now()) ELSE confirmed_at END,
         unsubscribed_at = CASE WHEN $1 = 'unsubscribed' THEN now() ELSE NULL END,
         updated_at = now()
     WHERE id = $2::bigint
     RETURNING id::text AS id, email`,
    [status, id]
  );

  const updated = res.rows[0];
  if (!updated) {
    return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
  }

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "subscriber.status_updated",
    entityType: "subscriber",
    entityId: updated.email,
    metadata: { id: updated.id, status },
  });

  return NextResponse.json({ ok: true, id: updated.id, status });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Valid subscriber id is required." }, { status: 400 });
  }

  await ensureDbReady();
  const pool = getDbPool();
  const deleted = await pool.query<{ email: string }>(
    `DELETE FROM note_subscribers WHERE id = $1::bigint RETURNING email`,
    [id]
  );

  const row = deleted.rows[0];
  if (!row) {
    return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
  }

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "subscriber.deleted",
    entityType: "subscriber",
    entityId: row.email,
    metadata: { id },
  });

  return NextResponse.json({ ok: true, id });
}
