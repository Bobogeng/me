import type { MetadataRoute } from "next";
import { getPublishedNotes, getPublishedProjects, getSiteProfile } from "@/lib/content/repository";
import { SITE_URL } from "@/lib/seo";

function buildSitemapAlternates(path: string): { languages: Record<string, string> } {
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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [profile, projects, notes] = await Promise.all([
    getSiteProfile(),
    getPublishedProjects(),
    getPublishedNotes(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(profile.updatedAt),
      changeFrequency: "weekly",
      priority: 1,
      alternates: buildSitemapAlternates("/"),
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

  const projectRoutes: MetadataRoute.Sitemap = projects.map((project) => ({
    url: `${SITE_URL}/projects/${project.slug}`,
    lastModified: new Date(project.updatedAt),
    changeFrequency: "monthly",
    priority: project.featured ? 0.9 : 0.85,
    alternates: buildSitemapAlternates(`/projects/${project.slug}`),
  }));

  const noteRoutes: MetadataRoute.Sitemap = notes.map((note) => ({
    url: `${SITE_URL}/notes/${note.slug}`,
    lastModified: new Date(note.updatedAt),
    changeFrequency: "monthly",
    priority: 0.8,
    alternates: buildSitemapAlternates(`/notes/${note.slug}`),
  }));

  return [...staticRoutes, ...projectRoutes, ...noteRoutes];
}
