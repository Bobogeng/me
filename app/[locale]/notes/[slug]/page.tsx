import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { NoteDetailContent } from "@/components/notes/note-detail-content";
import { NoteReadingProgress } from "@/components/notes/note-reading-chrome";
import { routing } from "@/i18n/routing";
import { hasArchitectureBlueprint } from "@/lib/content/architecture-blueprints";
import {
  getAllNoteSlugs,
  getNoteBySlug,
  getPublishedNotes,
  getPublishedProjects,
  getSiteProfile,
} from "@/lib/content/repository";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { resolveAdjacentNotes, resolveRelatedProjectsForNote } from "@/lib/notes/relations";
import {
  buildBreadcrumbJsonLd,
  buildLocaleAlternates,
  localizePath,
  serializeJsonLd,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";

export const revalidate = 3600;

interface NotePageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ locale: string; slug: string }>> {
  const slugs = await getAllNoteSlugs();
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: NotePageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const note = await getNoteBySlug(slug);
  if (!note) {
    return {
      title: locale === "id" ? "Catatan Tidak Ditemukan" : "Note Not Found",
      robots: { index: false, follow: false },
    };
  }

  const title = pickLocaleText(locale, note.title, note.titleId);
  const excerpt = pickLocaleText(locale, note.excerpt, note.excerptId);
  const path = `/notes/${note.slug}`;

  return {
    title,
    description: excerpt,
    keywords: note.tags,
    alternates: buildLocaleAlternates(locale, path),
    openGraph: {
      title: `${title} — ${SITE_NAME}`,
      description: excerpt,
      url: localizePath(locale, path),
      siteName: SITE_NAME,
      locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: locale === "id" ? ["en_US"] : ["id_ID"],
      type: "article",
      publishedTime: note.publishedAt,
      modifiedTime: note.updatedAt,
      tags: note.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — ${SITE_NAME}`,
      description: excerpt,
    },
  };
}

export default async function NoteDetailPage({
  params,
}: NotePageProps): Promise<React.JSX.Element> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [note, allNotes, allProjects, profile] = await Promise.all([
    getNoteBySlug(slug),
    getPublishedNotes(),
    getPublishedProjects(),
    getSiteProfile(),
  ]);

  if (!note) notFound();

  const related = allNotes.filter((item) => item.slug !== note.slug).slice(0, 2);
  const adjacent = resolveAdjacentNotes(allNotes, note.slug);
  const relatedProjects = resolveRelatedProjectsForNote(note, allProjects, 2);
  const localizedPath = localizePath(locale, `/notes/${note.slug}`);
  const canonicalUrl = `${SITE_URL}${localizedPath}`;
  const title = pickLocaleText(locale, note.title, note.titleId);
  const excerpt = pickLocaleText(locale, note.excerpt, note.excerptId);

  const breadcrumb = buildBreadcrumbJsonLd(
    [
      { name: locale === "id" ? "Beranda" : "Home", path: "/" },
      { name: locale === "id" ? "Catatan Teknis" : "Engineering Notes", path: "/notes" },
      { name: title, path: `/notes/${note.slug}` },
    ],
    locale
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumb.itemListElement,
      },
      {
        "@type": "TechArticle",
        inLanguage: locale,
        headline: title,
        description: excerpt,
        datePublished: note.publishedAt,
        dateModified: note.updatedAt,
        url: canonicalUrl,
        keywords: note.tags.join(", "),
        author: {
          "@type": "Person",
          name: `${profile.fullName}, ${profile.degreeSuffix}`,
          url: SITE_URL,
        },
        publisher: {
          "@type": "Person",
          name: profile.brandName,
          url: SITE_URL,
        },
      },
    ],
  };

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <NoteReadingProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <NoteDetailContent
        note={note}
        related={related}
        previousNote={adjacent?.previous}
        nextNote={adjacent?.next}
        relatedProjects={relatedProjects}
        canonicalUrl={canonicalUrl}
        brandName={profile.brandName}
        location={profile.location}
        hasDiagram={hasArchitectureBlueprint(note.slug)}
      />
    </main>
  );
}
