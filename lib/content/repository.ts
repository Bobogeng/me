import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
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
} as const;

const CACHE_REVALIDATE_SECONDS = 3600;

async function querySiteProfile(): Promise<SiteProfile> {
  if (!isDatabaseConfigured()) return SITE_PROFILE_SEED;
  try {
    await ensureDbReady();
    const pool = getDbPool();
    const res = await pool.query<{ payload: SiteProfile; updated_at: Date }>(
      "SELECT payload, updated_at FROM site_profile WHERE id = 1 LIMIT 1"
    );
    const row = res.rows[0];
    if (!row?.payload) return SITE_PROFILE_SEED;
    return {
      ...SITE_PROFILE_SEED,
      ...row.payload,
      updatedAt: row.updated_at.toISOString(),
    };
  } catch {
    return SITE_PROFILE_SEED;
  }
}

async function queryPublishedProjects(): Promise<PortfolioProject[]> {
  if (!isDatabaseConfigured()) {
    return PROJECTS_SEED.filter((project) => project.status === "published").sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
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
      return PROJECTS_SEED.filter((project) => project.status === "published").sort(
        (a, b) => a.sortOrder - b.sortOrder
      );
    }
    return res.rows.map((r) => r.payload);
  } catch {
    return PROJECTS_SEED.filter((project) => project.status === "published").sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }
}

async function queryPublishedConfidentialProjects(): Promise<ConfidentialProject[]> {
  if (!isDatabaseConfigured()) {
    return CONFIDENTIAL_PROJECTS_SEED.filter((project) => project.status === "published").sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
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
      return CONFIDENTIAL_PROJECTS_SEED.filter((project) => project.status === "published").sort(
        (a, b) => a.sortOrder - b.sortOrder
      );
    }
    return res.rows.map((r) => r.payload);
  } catch {
    return CONFIDENTIAL_PROJECTS_SEED.filter((project) => project.status === "published").sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }
}

async function queryPublishedCareers(): Promise<CareerEntry[]> {
  if (!isDatabaseConfigured()) {
    return CAREERS_SEED.filter((entry) => entry.status === "published").sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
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
      return CAREERS_SEED.filter((entry) => entry.status === "published").sort(
        (a, b) => a.sortOrder - b.sortOrder
      );
    }
    return res.rows.map((r) => r.payload);
  } catch {
    return CAREERS_SEED.filter((entry) => entry.status === "published").sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }
}

const getCachedSiteProfile = unstable_cache(querySiteProfile, ["portfolio-site-profile"], {
  tags: [CONTENT_CACHE_TAGS.profile],
  revalidate: CACHE_REVALIDATE_SECONDS,
});

const getCachedPublishedProjects = unstable_cache(
  queryPublishedProjects,
  ["portfolio-published-projects"],
  {
    tags: [CONTENT_CACHE_TAGS.projects],
    revalidate: CACHE_REVALIDATE_SECONDS,
  }
);

const getCachedPublishedConfidentialProjects = unstable_cache(
  queryPublishedConfidentialProjects,
  ["portfolio-published-nda"],
  {
    tags: [CONTENT_CACHE_TAGS.projects],
    revalidate: CACHE_REVALIDATE_SECONDS,
  }
);

const getCachedPublishedCareers = unstable_cache(
  queryPublishedCareers,
  ["portfolio-published-careers"],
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

export function revalidatePortfolioContent(
  scope: "all" | "profile" | "projects" | "careers" = "all",
  slug?: string
): void {
  if (scope === "all" || scope === "profile") {
    revalidateTag(CONTENT_CACHE_TAGS.profile, "max");
  }
  if (scope === "all" || scope === "projects") {
    revalidateTag(CONTENT_CACHE_TAGS.projects, "max");
  }
  if (scope === "all" || scope === "careers") {
    revalidateTag(CONTENT_CACHE_TAGS.careers, "max");
  }
  revalidatePath("/");
  revalidatePath("/resume");
  revalidatePath("/llms.txt");
  revalidatePath("/sitemap.xml");
  if (slug) {
    revalidatePath(`/projects/${slug}`);
  }
}
