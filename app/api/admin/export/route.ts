import { NextResponse } from "next/server";
import { listAdminInquiries, listAdminSubscribers } from "@/lib/admin/queries";
import { getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { getDbPool } from "@/lib/db/pool";
import { buildCsvDocument } from "@/lib/format/csv-export";

export async function GET(request: Request): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get("entity") ?? "inquiries";
  const format = searchParams.get("format") === "json" ? "json" : "csv";
  const stamp = new Date().toISOString().slice(0, 10);

  if (entity === "inquiries") {
    const items = await listAdminInquiries(500);
    await writeAdminAuditLog({
      actorEmail: session.email,
      action: "inquiries.exported",
      entityType: "inquiry",
      entityId: format,
      metadata: { count: items.length },
    });

    if (format === "json") {
      return new NextResponse(
        JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2),
        {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Disposition": `attachment; filename="bobogeng-inquiries-${stamp}.json"`,
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const csv = buildCsvDocument(
      [
        { key: "ticketId", header: "Ticket" },
        { key: "status", header: "Status" },
        { key: "name", header: "Sender" },
        { key: "email", header: "Email" },
        { key: "company", header: "Company" },
        { key: "projectType", header: "Project Type" },
        { key: "budgetRange", header: "Budget Range" },
        { key: "message", header: "Brief Message" },
        { key: "createdAt", header: "Received At (UTC)" },
      ],
      items as unknown as Record<string, unknown>[]
    );

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="bobogeng-inquiries-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (entity === "audit") {
    const pool = getDbPool();
    const res = await pool.query<{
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
       LIMIT 500`
    );
    const rows = res.rows.map((r) => ({
      id: r.id,
      createdAt: r.created_at.toISOString(),
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      actorEmail: r.actor_email,
    }));

    await writeAdminAuditLog({
      actorEmail: session.email,
      action: "audit.exported",
      entityType: "audit_log",
      entityId: format,
      metadata: { count: rows.length },
    });

    if (format === "json") {
      return new NextResponse(
        JSON.stringify({ exportedAt: new Date().toISOString(), rows }, null, 2),
        {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Disposition": `attachment; filename="bobogeng-audit-${stamp}.json"`,
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const csv = buildCsvDocument(
      [
        { key: "id", header: "ID" },
        { key: "createdAt", header: "Timestamp (UTC)" },
        { key: "action", header: "Action" },
        { key: "entityType", header: "Entity Type" },
        { key: "entityId", header: "Entity ID" },
        { key: "actorEmail", header: "Operator" },
      ],
      rows
    );

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="bobogeng-audit-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (entity === "subscribers") {
    const items = await listAdminSubscribers(1000);
    await writeAdminAuditLog({
      actorEmail: session.email,
      action: "subscribers.exported",
      entityType: "subscriber",
      entityId: format,
      metadata: { count: items.length },
    });

    if (format === "json") {
      return new NextResponse(
        JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2),
        {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Disposition": `attachment; filename="bobogeng-subscribers-${stamp}.json"`,
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const csv = buildCsvDocument(
      [
        { key: "id", header: "ID" },
        { key: "email", header: "Email" },
        { key: "locale", header: "Locale" },
        { key: "status", header: "Status" },
        { key: "subscribedAt", header: "Subscribed At (UTC)" },
        { key: "confirmedAt", header: "Confirmed At (UTC)" },
        { key: "unsubscribedAt", header: "Unsubscribed At (UTC)" },
      ],
      items as unknown as Record<string, unknown>[]
    );

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="bobogeng-subscribers-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({ error: "Unsupported export entity." }, { status: 400 });
}
