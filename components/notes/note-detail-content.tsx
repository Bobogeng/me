"use client";

import { useMemo } from "react";
import Link from "next/link";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { pickLocaleText, T, useLocale } from "@/components/i18n/locale-provider";
import { NoteCtaButton } from "@/components/notes/note-cta-button";
import { NoteShareBar, NoteTableOfContents } from "@/components/notes/note-reading-chrome";
import { ArchitectureDiagram } from "@/components/retro/architecture-diagram";
import { extractMarkdownHeadings, MarkdownArticle } from "@/components/retro/markdown-article";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";
import type { EngineeringNote } from "@/lib/content/notes-seed";

export function NoteDetailContent({
  note,
  related,
  canonicalUrl,
  brandName,
  location,
  hasDiagram,
}: {
  note: EngineeringNote;
  related: readonly EngineeringNote[];
  canonicalUrl: string;
  brandName: string;
  location: string;
  hasDiagram: boolean;
}): React.JSX.Element {
  const { locale } = useLocale();

  const activeTitle = pickLocaleText(locale, note.title, note.titleId);
  const activeExcerpt = pickLocaleText(locale, note.excerpt, note.excerptId);
  const activeMd = pickLocaleText(locale, note.contentMd, note.contentMdId);
  const headings = useMemo(() => extractMarkdownHeadings(activeMd), [activeMd]);

  const publishedDisplay = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(note.publishedAt)),
    [locale, note.publishedAt]
  );

  return (
    <>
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
            {note.category} · {note.readingMinutes} {locale === "id" ? "MENIT BACA" : "MIN READ"}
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
            {activeTitle}
          </h1>

          <p className="text-text-secondary mt-4 max-w-3xl text-base leading-relaxed sm:text-lg">
            {activeExcerpt}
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
          <MarkdownArticle content={activeMd} />

          {hasDiagram ? (
            <div className="mt-12">
              <ArchitectureDiagram slug={note.slug} />
            </div>
          ) : null}

          <div className="mt-12">
            <RetroPanel
              chamfer="sm"
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span className="text-foreground">
                    COMMS {"//"} {brandName}
                  </span>
                </>
              }
              headerRight={<span className="text-muted-foreground">{location.toUpperCase()}</span>}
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
                  <NoteCtaButton subject={activeTitle} />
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
                    {pickLocaleText(locale, item.title, item.titleId)}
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
    </>
  );
}
