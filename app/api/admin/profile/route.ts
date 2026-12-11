import { NextResponse } from "next/server";
import { recordContentRevision } from "@/lib/admin/revisions";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { revalidatePortfolioContent } from "@/lib/content/repository";
import type { CredentialItem, ProfileStatistic, SiteProfile } from "@/lib/content/schema";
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

  const nextAboutParagraphs = Array.isArray(body.aboutParagraphs)
    ? body.aboutParagraphs
        .map((p) => String(p).trim())
        .filter(Boolean)
        .slice(0, 6)
    : [...cur.aboutParagraphs];

  const nextAboutParagraphsId =
    "aboutParagraphsId" in body
      ? Array.isArray(body.aboutParagraphsId)
        ? body.aboutParagraphsId
            .map((p) => String(p).trim())
            .filter(Boolean)
            .slice(0, 6)
        : undefined
      : cur.aboutParagraphsId;

  const nextStatistics: ProfileStatistic[] = Array.isArray(body.statistics)
    ? body.statistics
        .map((s, idx): ProfileStatistic | null => {
          const obj = s as Partial<ProfileStatistic>;
          const value = typeof obj.value === "string" ? obj.value.trim() : "";
          const label = typeof obj.label === "string" ? obj.label.trim() : "";
          if (!value || !label) return null;
          return {
            id: typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : `stat-${idx + 1}`,
            index:
              typeof obj.index === "string" && obj.index.trim()
                ? obj.index.trim()
                : `S-${String(idx + 1).padStart(2, "0")}`,
            value,
            accentSuffix:
              typeof obj.accentSuffix === "string" && obj.accentSuffix.trim()
                ? obj.accentSuffix.trim()
                : undefined,
            label,
            labelId:
              typeof obj.labelId === "string" && obj.labelId.trim()
                ? obj.labelId.trim()
                : undefined,
            detail: typeof obj.detail === "string" ? obj.detail.trim() : "",
            detailId:
              typeof obj.detailId === "string" && obj.detailId.trim()
                ? obj.detailId.trim()
                : undefined,
          };
        })
        .filter((s): s is ProfileStatistic => s !== null)
        .slice(0, 4)
    : [...cur.statistics];

  const nextCredentials: CredentialItem[] = Array.isArray(body.credentials)
    ? body.credentials
        .map((c, idx): CredentialItem | null => {
          const obj = c as Partial<CredentialItem>;
          const title = typeof obj.title === "string" ? obj.title.trim() : "";
          const issuer = typeof obj.issuer === "string" ? obj.issuer.trim() : "";
          if (!title || !issuer) return null;
          return {
            id: typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : `cred-${idx + 1}`,
            year: typeof obj.year === "string" && obj.year.trim() ? obj.year.trim() : "2026",
            title,
            issuer,
          };
        })
        .filter((c): c is CredentialItem => c !== null)
        .slice(0, 20)
    : [...cur.credentials];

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
    aboutParagraphs: nextAboutParagraphs.length > 0 ? nextAboutParagraphs : cur.aboutParagraphs,
    aboutParagraphsId:
      nextAboutParagraphsId && nextAboutParagraphsId.length > 0 ? nextAboutParagraphsId : undefined,
    portraitSrc: pickStr("portraitSrc"),
    portraitCaption: pickStr("portraitCaption"),
    statistics: nextStatistics.length > 0 ? nextStatistics : cur.statistics,
    credentials: nextCredentials,
    location: pickStr("location"),
    email: pickStr("email"),
    updatedAt: nowIso,
  };

  await recordContentRevision({
    entityType: "profile",
    entityId: "1",
    entitySlug: "site-profile",
    entityTitle: cur.brandName || "Site Profile",
    reason: "before_update",
    actorEmail: session.email,
    snapshot: cur,
  });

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
