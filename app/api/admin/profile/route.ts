import { NextResponse } from "next/server";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { revalidatePortfolioContent } from "@/lib/content/repository";
import type { SiteProfile } from "@/lib/content/schema";
import { getDbPool } from "@/lib/db/pool";

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pool = getDbPool();
  const res = await pool.query<{ payload: SiteProfile; updated_at: Date }>(
    "SELECT payload, updated_at FROM site_profile WHERE id = 1 LIMIT 1"
  );
  const row = res.rows[0];
  if (!row) return NextResponse.json({ error: "Profile not found." }, { status: 404 });

  return NextResponse.json({
    profile: { ...row.payload, updatedAt: row.updated_at.toISOString() },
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

  const pool = getDbPool();
  const existingRes = await pool.query<{ payload: SiteProfile; updated_at: Date }>(
    "SELECT payload, updated_at FROM site_profile WHERE id = 1 LIMIT 1"
  );
  const existing = existingRes.rows[0];
  if (!existing) return NextResponse.json({ error: "Profile not found." }, { status: 404 });

  const expectedUpdatedAt =
    typeof body.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : null;
  if (
    expectedUpdatedAt &&
    Math.abs(existing.updated_at.getTime() - new Date(expectedUpdatedAt).getTime()) > 1000
  ) {
    return NextResponse.json(
      { error: "Conflict: profile was modified elsewhere. Refresh and retry." },
      { status: 409 }
    );
  }

  const cur = existing.payload;
  const pickStr = (key: keyof SiteProfile): string => {
    const v = body[key];
    return typeof v === "string" && v.trim() ? v.trim() : String(cur[key]);
  };
  const pickOptStr = (key: keyof SiteProfile): string | undefined => {
    if (!(key in body)) {
      const existingVal = cur[key];
      return typeof existingVal === "string" ? existingVal : undefined;
    }
    const v = body[key];
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
  };

  const nowIso = new Date().toISOString();
  const merged: SiteProfile = {
    ...cur,
    role: pickStr("role"),
    tagline: pickStr("tagline"),
    taglineId: pickOptStr("taglineId"),
    availabilityLabel: pickStr("availabilityLabel"),
    availabilityLabelId: pickOptStr("availabilityLabelId"),
    availabilityDetail: pickStr("availabilityDetail"),
    availabilityDetailId: pickOptStr("availabilityDetailId"),
    availabilityNote: pickStr("availabilityNote"),
    availabilityNoteId: pickOptStr("availabilityNoteId"),
    aboutLead: pickStr("aboutLead"),
    aboutLeadId: pickOptStr("aboutLeadId"),
    location: pickStr("location"),
    email: pickStr("email"),
    updatedAt: nowIso,
  };

  await pool.query(
    `UPDATE site_profile SET payload = $1::jsonb, updated_at = $2::timestamptz WHERE id = 1`,
    [JSON.stringify(merged), nowIso]
  );

  revalidatePortfolioContent("profile");
  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "profile.updated",
    entityType: "site_profile",
    entityId: "1",
  });

  return NextResponse.json({ ok: true, profile: merged });
}
