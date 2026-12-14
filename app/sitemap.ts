import type { MetadataRoute } from "next";
import { getPublishedNotes, getPublishedProjects, getSiteProfile } from "@/lib/content/repository";
import { buildSitemapEntries } from "@/lib/seo-sitemap";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [profile, projects, notes] = await Promise.all([
    getSiteProfile(),
    getPublishedProjects(),
    getPublishedNotes(),
  ]);

  return buildSitemapEntries({ profile, projects, notes });
}
