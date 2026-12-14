import { NextResponse } from "next/server";
import { parseRetentionDays } from "@/lib/admin/revision-retention";
import {
  listContentRevisions,
  pruneOldContentRevisions,
  restoreContentRevision,
  type RevisionEntityType,
  type RevisionReason,
} from "@/lib/admin/revisions";
import { assertSameOrigin, getCurrentAdminSession } from "@/lib/auth/session";

const VALID_TYPES = new Set<RevisionEntityType>(["project", "note", "nda", "career", "profile"]);
const VALID_REASONS = new Set<RevisionReason>(["before_update", "before_delete", "before_restore"]);

export async function GET(request: Request): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const rawType = searchParams.get("entityType") ?? "";
  const rawReason = searchParams.get("reason") ?? "";
  const entityId = searchParams.get("entityId")?.trim() || undefined;
  const limitParam = Number.parseInt(searchParams.get("limit") ?? "100", 10);

  const entityType = VALID_TYPES.has(rawType as RevisionEntityType)
    ? (rawType as RevisionEntityType)
    : undefined;
  const reason = VALID_REASONS.has(rawReason as RevisionReason)
    ? (rawReason as RevisionReason)
    : undefined;

  const revisions = await listContentRevisions({
    entityType,
    entityId,
    reason,
    limit: Number.isFinite(limitParam) ? limitParam : 100,
  });

  return NextResponse.json({ revisions });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as {
    action?: unknown;
    revisionId?: unknown;
  };
  if (body.action !== "restore" || typeof body.revisionId !== "string") {
    return NextResponse.json(
      { error: "Expected action='restore' and revisionId." },
      { status: 400 }
    );
  }

  const result = await restoreContentRevision(body.revisionId, session.email);
  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Restore failed." }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    entityType: result.entityType,
    entityId: result.entityId,
    entityTitle: result.entityTitle,
  });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const olderThanDays = parseRetentionDays(searchParams.get("days"));
  const result = await pruneOldContentRevisions({
    olderThanDays,
    actorEmail: session.email,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: "Database unavailable for revision pruning." },
      { status: 503 }
    );
  }

  return NextResponse.json({
    ok: true,
    deletedCount: result.deletedCount,
    olderThanDays: result.olderThanDays,
  });
}
