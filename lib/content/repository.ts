import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import {
  CAREER_ID_COPY,
  NDA_ID_COPY,
  NOTES_ID_COPY,
  PROFILE_ID_COPY,
  PROJECT_ID_COPY,
} from "@/lib/content/bilingual-seed";
import { NOTES_SEED, type EngineeringNote } from "@/lib/content/notes-seed";
import { invalidateCvPdfCache } from "@/lib/cv-pdf";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { CAREERS_SEED, CONFIDENTIAL_PROJECTS_SEED, PROJECTS_SEED, SITE_PROFILE_SEED } from "./seed";
import type {
  CareerEntry,
  ConfidentialProject,
  PortfolioContent,
  PortfolioProject,
  SiteProfile,
} from "./schema";

export const CONTENT_CACHE_TAGS = {
  profile: "portfolio:profile",
  projects: "portfolio:projects",
  careers: "portfolio:careers",
  notes: "portfolio:notes",
} as const;

const CACHE_REVALIDATE_SECONDS = 3600;

function withProfileBilingualDefaults(profile: SiteProfile): SiteProfile {
  return {
    ...profile,
    taglineId: profile.taglineId || PROFILE_ID_COPY.taglineId,
    availabilityLabelId: profile.availabilityLabelId || PROFILE_ID_COPY.availabilityLabelId,
    availabilityDetailId: profile.availabilityDetailId || PROFILE_ID_COPY.availabilityDetailId,
    availabilityNoteId: profile.availabilityNoteId || PROFILE_ID_COPY.availabilityNoteId,
    aboutLeadId: profile.aboutLeadId || PROFILE_ID_COPY.aboutLeadId,
    aboutParagraphsId:
      profile.aboutParagraphsId && profile.aboutParagraphsId.length > 0
        ? profile.aboutParagraphsId
        : PROFILE_ID_COPY.aboutParagraphsId,
    specs: profile.specs.map((spec) => ({
      ...spec,
      labelId: spec.labelId || PROFILE_ID_COPY.specsId[spec.label]?.labelId,
      valueId: spec.valueId || PROFILE_ID_COPY.specsId[spec.label]?.valueId,
    })),
    statistics: profile.statistics.map((stat) => ({
      ...stat,
      labelId: stat.labelId || PROFILE_ID_COPY.statisticsId[stat.id]?.labelId,
      detailId: stat.detailId || PROFILE_ID_COPY.statisticsId[stat.id]?.detailId,
    })),
  };
}

function withProjectBilingualDefaults(project: PortfolioProject): PortfolioProject {
  const idCopy = PROJECT_ID_COPY[project.slug];
  return {
    ...project,
    summaryId: project.summaryId || idCopy?.summaryId,
    roleId: project.roleId || idCopy?.roleId,
    scopeId: project.scopeId || idCopy?.scopeId,
    architectureNoteId: project.architectureNoteId || idCopy?.architectureNoteId,
    overviewId:
      project.overviewId && project.overviewId.length > 0 ? project.overviewId : idCopy?.overviewId,
    highlightsId:
      project.highlightsId && project.highlightsId.length > 0
        ? project.highlightsId
        : idCopy?.highlightsId,
    outcomesId:
      project.outcomesId && project.outcomesId.length > 0 ? project.outcomesId : idCopy?.outcomesId,
  };
}

function withNdaBilingualDefaults(item: ConfidentialProject): ConfidentialProject {
  const idCopy = NDA_ID_COPY[item.id] ?? NDA_ID_COPY[item.slug];
  return {
    ...item,
    summaryId: item.summaryId || idCopy?.summaryId,
  };
}

function withCareerBilingualDefaults(entry: CareerEntry): CareerEntry {
  const idCopy = CAREER_ID_COPY[entry.id] ?? CAREER_ID_COPY[entry.slug];
  return {
    ...entry,
    roleId: entry.roleId || idCopy?.roleId,
    employmentTypeId: entry.employmentTypeId || idCopy?.employmentTypeId,
    summaryId: entry.summaryId || idCopy?.summaryId,
    highlightsId:
      entry.highlightsId && entry.highlightsId.length > 0
        ? entry.highlightsId
        : idCopy?.highlightsId,
  };
}

async function querySiteProfile(): Promise<SiteProfile> {
  if (!isDatabaseConfigured()) return withProfileBilingualDefaults(SITE_PROFILE_SEED);
  try {
    await ensureDbReady();
    const pool = getDbPool();
    const res = await pool.query<{ payload: SiteProfile; updated_at: Date }>(
      "SELECT payload, updated_at FROM site_profile WHERE id = 1 LIMIT 1"
    );
    const row = res.rows[0];
    if (!row?.payload) return withProfileBilingualDefaults(SITE_PROFILE_SEED);
    return withProfileBilingualDefaults({
      ...SITE_PROFILE_SEED,
      ...row.payload,
      updatedAt: row.updated_at.toISOString(),
    });
  } catch {
    return withProfileBilingualDefaults(SITE_PROFILE_SEED);
  }
}

async function queryPublishedProjects(): Promise<PortfolioProject[]> {
  if (!isDatabaseConfigured()) {
    return PROJECTS_SEED.filter((project) => project.status === "published")
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(withProjectBilingualDefaults);
  }
  try {
    await ensureDbReady();
    const pool = getDbPool();
    const res = await pool.query<{ payload: PortfolioProject; updated_at: Date }>(
      `SELECT payload, updated_at
       FROM projects
       WHERE status = 'published'
       ORDER BY sort_order ASC, year DESC`
    );
    if (res.rows.length === 0) {
      return PROJECTS_SEED.filter((project) => project.status === "published")
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(withProjectBilingualDefaults);
    }
    return res.rows.map((r) => withProjectBilingualDefaults(r.payload));
  } catch {
    return PROJECTS_SEED.filter((project) => project.status === "published")
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(withProjectBilingualDefaults);
  }
}

async function queryPublishedConfidentialProjects(): Promise<ConfidentialProject[]> {
  if (!isDatabaseConfigured()) {
    return CONFIDENTIAL_PROJECTS_SEED.filter((project) => project.status === "published")
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(withNdaBilingualDefaults);
  }
  try {
    await ensureDbReady();
    const pool = getDbPool();
    const res = await pool.query<{ payload: ConfidentialProject; updated_at: Date }>(
      `SELECT payload, updated_at
       FROM confidential_projects
       WHERE status = 'published'
       ORDER BY sort_order ASC`
    );
    if (res.rows.length === 0) {
      return CONFIDENTIAL_PROJECTS_SEED.filter((project) => project.status === "published")
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(withNdaBilingualDefaults);
    }
    return res.rows.map((r) => withNdaBilingualDefaults(r.payload));
  } catch {
    return CONFIDENTIAL_PROJECTS_SEED.filter((project) => project.status === "published")
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(withNdaBilingualDefaults);
  }
}

async function queryPublishedCareers(): Promise<CareerEntry[]> {
  if (!isDatabaseConfigured()) {
    return CAREERS_SEED.filter((entry) => entry.status === "published")
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(withCareerBilingualDefaults);
  }
  try {
    await ensureDbReady();
    const pool = getDbPool();
    const res = await pool.query<{ payload: CareerEntry; updated_at: Date }>(
      `SELECT payload, updated_at
       FROM careers
       WHERE status = 'published'
       ORDER BY sort_order ASC`
    );
    if (res.rows.length === 0) {
      return CAREERS_SEED.filter((entry) => entry.status === "published")
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(withCareerBilingualDefaults);
    }
    return res.rows.map((r) => withCareerBilingualDefaults(r.payload));
  } catch {
    return CAREERS_SEED.filter((entry) => entry.status === "published")
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(withCareerBilingualDefaults);
  }
}

const getCachedSiteProfile = unstable_cache(querySiteProfile, ["portfolio-site-profile-v3"], {
  tags: [CONTENT_CACHE_TAGS.profile],
  revalidate: CACHE_REVALIDATE_SECONDS,
});

const getCachedPublishedProjects = unstable_cache(
  queryPublishedProjects,
  ["portfolio-published-projects-v5"],
  {
    tags: [CONTENT_CACHE_TAGS.projects],
    revalidate: CACHE_REVALIDATE_SECONDS,
  }
);

const getCachedPublishedConfidentialProjects = unstable_cache(
  queryPublishedConfidentialProjects,
  ["portfolio-published-nda-v2"],
  {
    tags: [CONTENT_CACHE_TAGS.projects],
    revalidate: CACHE_REVALIDATE_SECONDS,
  }
);

const getCachedPublishedCareers = unstable_cache(
  queryPublishedCareers,
  ["portfolio-published-careers-v3"],
  {
    tags: [CONTENT_CACHE_TAGS.careers],
    revalidate: CACHE_REVALIDATE_SECONDS,
  }
);

export async function getSiteProfile(): Promise<SiteProfile> {
  return getCachedSiteProfile();
}

export async function getPublishedProjects(): Promise<PortfolioProject[]> {
  return getCachedPublishedProjects();
}

export async function getAllProjectSlugs(): Promise<string[]> {
  const projects = await getPublishedProjects();
  return projects.map((project) => project.slug);
}

export async function getProjectBySlug(slug: string): Promise<PortfolioProject | null> {
  const projects = await getPublishedProjects();
  return projects.find((project) => project.slug === slug) ?? null;
}

export async function getProjectNeighbours(slug: string): Promise<{
  previous: PortfolioProject;
  next: PortfolioProject;
  index: number;
  total: number;
} | null> {
  const projects = await getPublishedProjects();
  const idx = projects.findIndex((project) => project.slug === slug);
  if (idx === -1) return null;

  const total = projects.length;
  const previous = projects[(idx - 1 + total) % total];
  const next = projects[(idx + 1) % total];

  return { previous, next, index: idx + 1, total };
}

export async function getPublishedConfidentialProjects(): Promise<ConfidentialProject[]> {
  return getCachedPublishedConfidentialProjects();
}

export async function getPublishedCareers(): Promise<CareerEntry[]> {
  return getCachedPublishedCareers();
}

export async function getPortfolioContent(): Promise<PortfolioContent> {
  const [profile, projects, confidentialProjects, careers] = await Promise.all([
    getSiteProfile(),
    getPublishedProjects(),
    getPublishedConfidentialProjects(),
    getPublishedCareers(),
  ]);

  return { profile, projects, confidentialProjects, careers };
}

function withNoteBilingualDefaults(note: EngineeringNote): EngineeringNote {
  const idCopy = NOTES_ID_COPY[note.slug];
  return {
    ...note,
    titleId: note.titleId || idCopy?.titleId,
    excerptId: note.excerptId || idCopy?.excerptId,
    contentMdId: note.contentMdId || idCopy?.contentMdId,
  };
}

async function queryPublishedNotes(): Promise<EngineeringNote[]> {
  const nowMs = Date.now();
  const isPublicSeedNote = (n: EngineeringNote): boolean =>
    n.status === "published" &&
    (!n.scheduledPublishAt || new Date(n.scheduledPublishAt).getTime() <= nowMs);

  if (!isDatabaseConfigured()) {
    return NOTES_SEED.filter(isPublicSeedNote)
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .map(withNoteBilingualDefaults);
  }
  try {
    await ensureDbReady();
    const pool = getDbPool();
    const res = await pool.query<{
      id: string;
      slug: string;
      title: string;
      title_id: string | null;
      excerpt: string;
      excerpt_id: string | null;
      category: EngineeringNote["category"];
      tags: string[];
      content_md: string;
      content_md_id: string | null;
      reading_minutes: number;
      status: "published" | "draft";
      scheduled_publish_at: Date | null;
      published_at: Date;
      updated_at: Date;
    }>(
      `SELECT id, slug, title, title_id, excerpt, excerpt_id, category, tags, content_md, content_md_id, reading_minutes, status, scheduled_publish_at, published_at, updated_at
       FROM notes
       WHERE status = 'published'
         AND (scheduled_publish_at IS NULL OR scheduled_publish_at <= now())
       ORDER BY published_at DESC`
    );
    if (res.rows.length === 0) {
      return NOTES_SEED.filter(isPublicSeedNote).map(withNoteBilingualDefaults);
    }
    return res.rows.map((r) =>
      withNoteBilingualDefaults({
        id: r.id,
        slug: r.slug,
        title: r.title,
        titleId: r.title_id ?? undefined,
        excerpt: r.excerpt,
        excerptId: r.excerpt_id ?? undefined,
        category: r.category,
        tags: Array.isArray(r.tags) ? r.tags : [],
        contentMd: r.content_md,
        contentMdId: r.content_md_id ?? undefined,
        readingMinutes: r.reading_minutes,
        status: r.status,
        scheduledPublishAt: r.scheduled_publish_at ? r.scheduled_publish_at.toISOString() : null,
        publishedAt: r.published_at.toISOString(),
        updatedAt: r.updated_at.toISOString(),
      })
    );
  } catch {
    return NOTES_SEED.filter(isPublicSeedNote).map(withNoteBilingualDefaults);
  }
}

export async function getNoteBySlugIncludingDrafts(slug: string): Promise<EngineeringNote | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  if (!isDatabaseConfigured()) {
    const seedNote = NOTES_SEED.find((n) => n.slug === cleanSlug);
    return seedNote ? withNoteBilingualDefaults(seedNote) : null;
  }

  try {
    await ensureDbReady();
    const pool = getDbPool();
    const res = await pool.query<{
      id: string;
      slug: string;
      title: string;
      title_id: string | null;
      excerpt: string;
      excerpt_id: string | null;
      category: EngineeringNote["category"];
      tags: string[];
      content_md: string;
      content_md_id: string | null;
      reading_minutes: number;
      status: "published" | "draft";
      scheduled_publish_at: Date | null;
      published_at: Date;
      updated_at: Date;
    }>(
      `SELECT id, slug, title, title_id, excerpt, excerpt_id, category, tags, content_md, content_md_id, reading_minutes, status, scheduled_publish_at, published_at, updated_at
       FROM notes
       WHERE slug = $1
       LIMIT 1`,
      [cleanSlug]
    );
    const r = res.rows[0];
    if (!r) return null;
    return withNoteBilingualDefaults({
      id: r.id,
      slug: r.slug,
      title: r.title,
      titleId: r.title_id ?? undefined,
      excerpt: r.excerpt,
      excerptId: r.excerpt_id ?? undefined,
      category: r.category,
      tags: Array.isArray(r.tags) ? r.tags : [],
      contentMd: r.content_md,
      contentMdId: r.content_md_id ?? undefined,
      readingMinutes: r.reading_minutes,
      status: r.status,
      scheduledPublishAt: r.scheduled_publish_at ? r.scheduled_publish_at.toISOString() : null,
      publishedAt: r.published_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    });
  } catch {
    const seedNote = NOTES_SEED.find((n) => n.slug === cleanSlug);
    return seedNote ? withNoteBilingualDefaults(seedNote) : null;
  }
}

const getCachedPublishedNotes = unstable_cache(
  queryPublishedNotes,
  ["portfolio-published-notes-v2"],
  {
    tags: [CONTENT_CACHE_TAGS.notes],
    revalidate: CACHE_REVALIDATE_SECONDS,
  }
);

export async function getPublishedNotes(): Promise<EngineeringNote[]> {
  return getCachedPublishedNotes();
}

export async function getAllNoteSlugs(): Promise<string[]> {
  const notes = await getPublishedNotes();
  return notes.map((n) => n.slug);
}

export async function getNoteBySlug(slug: string): Promise<EngineeringNote | null> {
  const notes = await getPublishedNotes();
  return notes.find((n) => n.slug === slug) ?? null;
}

export function revalidatePortfolioContent(
  scope: "all" | "profile" | "projects" | "careers" | "notes" = "all",
  slug?: string
): void {
  if (scope !== "notes") {
    invalidateCvPdfCache();
  }
  if (scope === "all" || scope === "profile") {
    revalidateTag(CONTENT_CACHE_TAGS.profile, "max");
  }
  if (scope === "all" || scope === "projects") {
    revalidateTag(CONTENT_CACHE_TAGS.projects, "max");
  }
  if (scope === "all" || scope === "careers") {
    revalidateTag(CONTENT_CACHE_TAGS.careers, "max");
  }
  if (scope === "all" || scope === "notes") {
    revalidateTag(CONTENT_CACHE_TAGS.notes, "max");
  }
  for (const locale of ["en", "id"] as const) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/resume`);
    revalidatePath(`/${locale}/notes`);
    revalidatePath(`/${locale}/uses`);
    revalidatePath(`/${locale}/status`);
    if (slug) {
      revalidatePath(`/${locale}/projects/${slug}`);
      revalidatePath(`/${locale}/notes/${slug}`);
    }
  }
  revalidatePath("/");
  revalidatePath("/rss.xml");
  revalidatePath("/id/rss.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/sitemap.xml");
}
