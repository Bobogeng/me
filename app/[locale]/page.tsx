import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { AboutSection } from "@/components/sections/about-section";
import { CareersSection } from "@/components/sections/careers-section";
import { FooterSection } from "@/components/sections/footer-section";
import { HeroSection } from "@/components/sections/hero-section";
import { ProjectsSection } from "@/components/sections/projects-section";
import { routing } from "@/i18n/routing";
import { getPortfolioContent } from "@/lib/content/repository";
import type { HomepageProject } from "@/lib/content/schema";
import { buildHomeJsonLd, serializeJsonLd } from "@/lib/seo";

export const revalidate = 3600;

export function generateStaticParams(): Array<{ locale: string }> {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const { profile, projects, confidentialProjects, careers } = await getPortfolioContent();
  const jsonLd = buildHomeJsonLd(profile, projects, locale);

  // Trim detail-only case study fields (overview, highlights, outcomes, architectureStack)
  // before serializing into homepage RSC Flight payload (~50+ KB HTML savings).
  const homepageProjects: HomepageProject[] = projects.map((project) => ({
    id: project.id,
    slug: project.slug,
    title: project.title,
    category: project.category,
    status: project.status,
    workStatus: project.workStatus,
    year: project.year,
    featured: project.featured,
    sortOrder: project.sortOrder,
    summary: project.summary,
    summaryId: project.summaryId,
    architectureNote: project.architectureNote,
    architectureNoteId: project.architectureNoteId,
    techStack: project.techStack,
    previewImage: project.previewImage,
    previewImageAlt: project.previewImageAlt,
    shots: project.shots,
    credits: project.credits,
    links: project.links,
    gallery: project.gallery,
    updatedAt: project.updatedAt,
  }));

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <HeroSection profile={profile} />
      <AboutSection profile={profile} />
      <ProjectsSection projects={homepageProjects} confidentialProjects={confidentialProjects} />
      <CareersSection careers={careers} />
      <FooterSection profile={profile} />
    </main>
  );
}
