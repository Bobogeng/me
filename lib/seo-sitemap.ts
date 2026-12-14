import type { MetadataRoute } from "next";
import type { EngineeringNote } from "./content/notes-seed.ts";
import type { PortfolioProject, SiteProfile } from "./content/schema.ts";
import { SITE_URL } from "./seo.ts";

export function buildSitemapAlternates(path: string): { languages: Record<string, string> } {
  const enUrl = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  const idUrl = path === "/" ? `${SITE_URL}/id` : `${SITE_URL}/id${path}`;
  return {
    languages: {
      en: enUrl,
      id: idUrl,
      "x-default": enUrl,
    },
  };
}

export function resolveAbsoluteImageUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("https://")) return trimmed;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return `${SITE_URL}${trimmed}`;
  }
  return null;
}

export function collectProjectSitemapImages(project: PortfolioProject, maxImages = 8): string[] {
  const candidates: Array<string | undefined> = [
    project.shots?.front,
    project.shots?.back,
    project.previewImage,
    ...project.gallery.map((slide) => slide.src),
  ];

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    const abs = resolveAbsoluteImageUrl(candidate);
    if (!abs || seen.has(abs)) continue;
    seen.add(abs);
    unique.push(abs);
    if (unique.length >= maxImages) break;
  }
  return unique;
}

export function buildSitemapEntries(params: {
  profile: SiteProfile;
  projects: readonly PortfolioProject[];
  notes: readonly EngineeringNote[];
}): MetadataRoute.Sitemap {
  const { profile, projects, notes } = params;
  const portraitImage = resolveAbsoluteImageUrl(profile.portraitSrc);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(profile.updatedAt),
      changeFrequency: "weekly",
      priority: 1,
      alternates: buildSitemapAlternates("/"),
      ...(portraitImage ? { images: [portraitImage] } : {}),
    },
    {
      url: `${SITE_URL}/resume`,
      lastModified: new Date(profile.updatedAt),
      changeFrequency: "monthly",
      priority: 0.85,
      alternates: buildSitemapAlternates("/resume"),
    },
    {
      url: `${SITE_URL}/notes`,
      lastModified: new Date(notes[0]?.updatedAt ?? profile.updatedAt),
      changeFrequency: "weekly",
      priority: 0.85,
      alternates: buildSitemapAlternates("/notes"),
    },
    {
      url: `${SITE_URL}/uses`,
      lastModified: new Date(profile.updatedAt),
      changeFrequency: "monthly",
      priority: 0.75,
      alternates: buildSitemapAlternates("/uses"),
    },
    {
      url: `${SITE_URL}/status`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.65,
      alternates: buildSitemapAlternates("/status"),
    },
  ];

  const projectRoutes: MetadataRoute.Sitemap = projects.map((project) => {
    const images = collectProjectSitemapImages(project);
    return {
      url: `${SITE_URL}/projects/${project.slug}`,
      lastModified: new Date(project.updatedAt),
      changeFrequency: "monthly",
      priority: project.featured ? 0.9 : 0.85,
      alternates: buildSitemapAlternates(`/projects/${project.slug}`),
      ...(images.length > 0 ? { images } : {}),
    };
  });

  const noteRoutes: MetadataRoute.Sitemap = notes.map((note) => ({
    url: `${SITE_URL}/notes/${note.slug}`,
    lastModified: new Date(note.updatedAt),
    changeFrequency: "monthly",
    priority: 0.8,
    alternates: buildSitemapAlternates(`/notes/${note.slug}`),
  }));

  return [...staticRoutes, ...projectRoutes, ...noteRoutes];
}
