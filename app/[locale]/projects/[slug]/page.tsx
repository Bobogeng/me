import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { ProjectDetailView } from "@/components/sections/project-detail-view";
import { routing } from "@/i18n/routing";
import {
  getAllProjectSlugs,
  getProjectBySlug,
  getProjectNeighbours,
  getPublishedNotes,
  getSiteProfile,
} from "@/lib/content/repository";
import { resolveRelatedNotesForProject } from "@/lib/notes/relations";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import {
  buildLocaleAlternates,
  buildProjectJsonLd,
  localizePath,
  serializeJsonLd,
  SITE_NAME,
} from "@/lib/seo";

export const revalidate = 3600;

interface ProjectPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ locale: string; slug: string }>> {
  const slugs = await getAllProjectSlugs();
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const project = await getProjectBySlug(slug);

  if (!project) {
    return {
      title: locale === "id" ? "Proyek Tidak Ditemukan" : "Project Not Found",
      robots: { index: false, follow: false },
    };
  }

  const description = pickLocaleText(locale, project.summary, project.summaryId);
  const path = `/projects/${project.slug}`;

  return {
    title: project.title,
    description,
    keywords: [
      ...project.techStack,
      project.category,
      SITE_NAME,
      "Irsal Fathi Farhat",
      locale === "id" ? "Studi Kasus" : "Case Study",
    ],
    alternates: buildLocaleAlternates(locale, path),
    openGraph: {
      title: `${project.title} — ${SITE_NAME}`,
      description,
      url: localizePath(locale, path),
      siteName: SITE_NAME,
      locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: locale === "id" ? ["en_US"] : ["id_ID"],
      type: "article",
      publishedTime: `${project.year}-01-01T00:00:00.000Z`,
      modifiedTime: project.updatedAt,
      authors: ["Irsal Fathi Farhat, S. Kom."],
      tags: [...project.techStack, project.category],
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} — ${SITE_NAME}`,
      description,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectPageProps): Promise<React.JSX.Element> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [project, neighbours, profile, notes] = await Promise.all([
    getProjectBySlug(slug),
    getProjectNeighbours(slug),
    getSiteProfile(),
    getPublishedNotes(),
  ]);

  if (!project || !neighbours) {
    notFound();
  }

  const relatedNotes = resolveRelatedNotesForProject(project, notes, 2);
  const jsonLd = buildProjectJsonLd(project, profile, locale);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ProjectDetailView
        project={project}
        previous={neighbours.previous}
        next={neighbours.next}
        index={neighbours.index}
        total={neighbours.total}
        profile={profile}
        relatedNotes={relatedNotes}
      />
    </>
  );
}
