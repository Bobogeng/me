import { NextResponse } from "next/server";
import { createDraftPreviewToken } from "@/lib/auth/preview-token";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { getNoteBySlugIncludingDrafts } from "@/lib/content/repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const session = await getCurrentAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    slug?: unknown;
    ttlHours?: unknown;
  };
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ error: "Valid note slug is required." }, { status: 400 });
  }

  const note = await getNoteBySlugIncludingDrafts(slug);
  if (!note) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  const rawHours = typeof body.ttlHours === "number" ? body.ttlHours : 72;
  const ttlHours = Math.min(168, Math.max(1, Math.round(rawHours)));
  const { token, expiresAt } = createDraftPreviewToken(note.slug, {
    ttlSeconds: ttlHours * 3600,
  });

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "note.preview_link_created",
    entityType: "note",
    entityId: note.id,
    metadata: { slug: note.slug, ttlHours, expiresAt },
  });

  const encodedToken = encodeURIComponent(token);
  return NextResponse.json({
    ok: true,
    slug: note.slug,
    expiresAt,
    enPath: `/notes/preview/${note.slug}?token=${encodedToken}`,
    idPath: `/id/notes/preview/${note.slug}?token=${encodedToken}`,
  });
}
