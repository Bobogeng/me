import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteDetailContent } from "@/components/notes/note-detail-content";
import { NoteReadingProgress } from "@/components/notes/note-reading-chrome";
import { hasArchitectureBlueprint } from "@/lib/content/architecture-blueprints";
import {
  getAllNoteSlugs,
  getNoteBySlug,
  getPublishedNotes,
  getSiteProfile,
} from "@/lib/content/repository";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

interface NotePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const slugs = await getAllNoteSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: NotePageProps): Promise<Metadata> {
  const { slug } = await params;
  const note = await getNoteBySlug(slug);
  if (!note) return { title: "Note Not Found" };

  return {
    title: note.title,
    description: note.excerpt,
    keywords: note.tags,
    alternates: {
      canonical: `/notes/${note.slug}`,
    },
    openGraph: {
      title: `${note.title} — ${SITE_NAME}`,
      description: note.excerpt,
      url: `/notes/${note.slug}`,
      siteName: SITE_NAME,
      type: "article",
      publishedTime: note.publishedAt,
      modifiedTime: note.updatedAt,
      tags: note.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${note.title} — ${SITE_NAME}`,
      description: note.excerpt,
    },
  };
}

export default async function NoteDetailPage({
  params,
}: NotePageProps): Promise<React.JSX.Element> {
  const { slug } = await params;
  const [note, allNotes, profile] = await Promise.all([
    getNoteBySlug(slug),
    getPublishedNotes(),
    getSiteProfile(),
  ]);

  if (!note) notFound();

  const related = allNotes.filter((item) => item.slug !== note.slug).slice(0, 2);
  const canonicalUrl = `${SITE_URL}/notes/${note.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: note.title,
    description: note.excerpt,
    datePublished: note.publishedAt,
    dateModified: note.updatedAt,
    url: `${SITE_URL}/notes/${note.slug}`,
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
  };

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <NoteReadingProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <NoteDetailContent
        note={note}
        related={related}
        canonicalUrl={canonicalUrl}
        brandName={profile.brandName}
        location={profile.location}
        hasDiagram={hasArchitectureBlueprint(note.slug)}
      />
    </main>
  );
}
