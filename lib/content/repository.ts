import { CAREERS_SEED, CONFIDENTIAL_PROJECTS_SEED, PROJECTS_SEED, SITE_PROFILE_SEED } from "./seed";
import type {
  CareerEntry,
  ConfidentialProject,
  PortfolioContent,
  PortfolioProject,
  SiteProfile,
} from "./schema";

/**
 * Cache tags reserved for future on-demand revalidation webhooks
 * when connected to the Bobogeng Admin CMS + Supabase backend.
 */
export const CONTENT_CACHE_TAGS = {
  profile: "portfolio:profile",
  projects: "portfolio:projects",
  careers: "portfolio:careers",
} as const;

export async function getSiteProfile(): Promise<SiteProfile> {
  return SITE_PROFILE_SEED;
}

export async function getPublishedProjects(): Promise<PortfolioProject[]> {
  return PROJECTS_SEED.filter((project) => project.status === "published").sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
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
  return CONFIDENTIAL_PROJECTS_SEED.filter((project) => project.status === "published").sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
}

export async function getPublishedCareers(): Promise<CareerEntry[]> {
  return CAREERS_SEED.filter((entry) => entry.status === "published").sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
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
