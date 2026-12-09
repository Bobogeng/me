import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { T } from "@/components/i18n/locale-provider";
import { NoteCtaButton } from "@/components/notes/note-cta-button";
import {
  NoteReadingProgress,
  NoteShareBar,
  NoteTableOfContents,
} from "@/components/notes/note-reading-chrome";
import { ArchitectureDiagram } from "@/components/retro/architecture-diagram";
import { extractMarkdownHeadings, MarkdownArticle } from "@/components/retro/markdown-article";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";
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
  const headings = extractMarkdownHeadings(note.contentMd);
  const canonicalUrl = `${SITE_URL}/notes/${note.slug}`;
  const publishedDisplay = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(note.publishedAt));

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

      <SectionFrame
        surfaceClassName="bg-background"
        marksBottom
        borderBottom
        outerClassName="pt-16"
        innerClassName="relative flex flex-col"
      >
        <div className="border-border bg-surface-deep/95 flex flex-wrap items-center justify-between gap-3 border-b px-6 py-2.5 font-mono text-xs sm:px-10">
          <Link
            href="/notes"
            className="text-text-secondary hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm transition-colors outline-none focus-visible:ring-2"
          >
            <span aria-hidden="true" className="text-accent-orange">
              ←
            </span>
            <T k="notes.backNotes" />
          </Link>
          <span className="text-muted-foreground text-[11px] uppercase tabular-nums">
            {note.category} · {note.readingMinutes} MIN READ
          </span>
        </div>

        <header className="px-6 py-10 sm:px-10 sm:py-14">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tabular-nums">
            <span className="border-accent-orange/45 bg-accent-orange/12 text-accent-orange border px-2 py-0.5">
              {note.category}
            </span>
            <span className="text-muted-foreground">{publishedDisplay}</span>
            <span aria-hidden="true" className="text-border-strong">
              |
            </span>
            <span className="text-text-secondary">
              {note.readingMinutes} <T k="notes.minRead" />
            </span>
          </div>

          <h1 className="font-display text-foreground mt-4 max-w-4xl text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl lg:text-[2.65rem]">
            {note.title}
          </h1>

          <p className="text-text-secondary mt-4 max-w-3xl text-base leading-relaxed sm:text-lg">
            {note.excerpt}
          </p>

          <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Article tags">
            {note.tags.map((tag) => (
              <li
                key={tag}
                className="border-border bg-surface-deep text-text-secondary border px-2.5 py-0.5 font-mono text-[11px]"
              >
                {tag}
              </li>
            ))}
          </ul>

          <NoteShareBar canonicalUrl={canonicalUrl} />
        </header>
      </SectionFrame>

      <SectionFrame
        surfaceClassName="bg-background"
        borderBottom
        innerClassName="px-6 py-12 sm:px-10 sm:py-14"
      >
        <article className="mx-auto max-w-3xl">
          <NoteTableOfContents headings={headings} />
          <MarkdownArticle content={note.contentMd} />

          {hasArchitectureBlueprint(note.slug) ? (
            <div className="mt-12">
              <ArchitectureDiagram slug={note.slug} />
            </div>
          ) : null}

          {/* Author & Project Brief Callout */}
          <div className="mt-12">
            <RetroPanel
              chamfer="sm"
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span className="text-foreground">
                    COMMS {"//"} {profile.brandName}
                  </span>
                </>
              }
              headerRight={
                <span className="text-muted-foreground">{profile.location.toUpperCase()}</span>
              }
              showVents={false}
            >
              <div className="flex flex-col items-start justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="space-y-1.5">
                  <h2 className="text-foreground text-base font-semibold">
                    <T k="notes.ctaTitle" />
                  </h2>
                  <p className="text-text-secondary text-sm leading-6">
                    <T k="notes.ctaBody" />
                  </p>
                </div>
                <div className="shrink-0">
                  <NoteCtaButton subject={note.title} />
                </div>
              </div>
            </RetroPanel>
          </div>
        </article>
      </SectionFrame>

      {related.length > 0 && (
        <SectionFrame
          surfaceClassName="bg-surface-deep"
          marksTop
          innerClassName="px-6 py-12 sm:px-10"
        >
          <p className="text-foreground inline-flex items-center gap-2 font-mono text-xs uppercase">
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <T k="notes.moreNotes" />
          </p>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/notes/${item.slug}`}
                className="border-border bg-background hover:border-accent-orange/60 focus-visible:ring-accent-orange group flex flex-col justify-between gap-3 border p-5 transition-colors outline-none focus-visible:ring-2"
              >
                <div>
                  <p className="text-accent-orange font-mono text-[11px] uppercase tabular-nums">
                    {item.category} · {item.readingMinutes} MIN
                  </p>
                  <h3 className="text-foreground group-hover:text-accent-orange mt-2 text-base font-medium transition-colors">
                    {item.title}
                  </h3>
                </div>
                <span className="text-muted-foreground inline-flex items-center gap-1.5 font-mono text-xs">
                  <T k="notes.readArticle" />
                  <RetroArrowUpRight className="text-accent-orange size-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </SectionFrame>
      )}
    </main>
  );
}
