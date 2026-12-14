"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { AdjacentNotesNav } from "@/components/notes/adjacent-notes-nav";
import { NoteCtaButton } from "@/components/notes/note-cta-button";
import { NoteEngagementBar } from "@/components/notes/note-engagement-bar";
import { NoteSubscribeBox } from "@/components/notes/note-subscribe-box";
import {
  NoteFloatingQuickToc,
  NoteShareBar,
  NoteTableOfContents,
} from "@/components/notes/note-reading-chrome";
import { ArchitectureDiagram } from "@/components/retro/architecture-diagram";
import { extractMarkdownHeadings, MarkdownArticle } from "@/components/retro/markdown-article";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";
import { TechTag } from "@/components/retro/tech-tag";
import { Link } from "@/i18n/navigation";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import type { PortfolioProject } from "@/lib/content/schema";
import { pickLocaleText } from "@/lib/i18n/locale-text";

export function NoteDetailContent({
  note,
  related,
  previousNote,
  nextNote,
  relatedProjects = [],
  canonicalUrl,
  brandName,
  location,
  hasDiagram,
  isPreview = false,
}: {
  note: EngineeringNote;
  related: readonly EngineeringNote[];
  previousNote?: EngineeringNote;
  nextNote?: EngineeringNote;
  relatedProjects?: readonly PortfolioProject[];
  canonicalUrl: string;
  brandName: string;
  location: string;
  hasDiagram: boolean;
  isPreview?: boolean;
}): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("notes");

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
        outerClassName={isPreview ? "pt-0" : "pt-16"}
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
            <span>{t("backNotes")}</span>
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
              {note.readingMinutes} {t("minRead")}
            </span>
          </div>

          <h1 className="font-display text-foreground mt-4 max-w-4xl text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl lg:text-[2.65rem]">
            {activeTitle}
          </h1>

          <p className="text-text-secondary mt-4 max-w-3xl text-base leading-relaxed sm:text-lg">
            {activeExcerpt}
          </p>

          <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Tech stack and topics">
            {note.tags.map((tag) => (
              <li key={tag}>
                <TechTag label={tag} size="sm" />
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
        <div
          className={
            headings.length > 0
              ? "grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_272px] xl:grid-cols-[minmax(0,1fr)_296px] xl:gap-12"
              : "mx-auto max-w-3xl"
          }
        >
          <article className="max-w-3xl min-w-0">
            <div className="lg:hidden">
              <NoteTableOfContents
                headings={headings}
                canonicalUrl={canonicalUrl}
                variant="inline"
              />
            </div>
            <MarkdownArticle content={activeMd} />

            {hasDiagram ? (
              <div className="mt-12">
                <ArchitectureDiagram slug={note.slug} />
              </div>
            ) : null}

            {!isPreview ? <NoteEngagementBar slug={note.slug} /> : null}

            {!isPreview ? (
              <div className="mt-8">
                <NoteSubscribeBox compact />
              </div>
            ) : null}

            <div className="mt-10">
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
                headerRight={
                  <span className="text-muted-foreground">{location.toUpperCase()}</span>
                }
                showVents={false}
              >
                <div className="flex flex-col items-start justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                  <div className="space-y-1.5">
                    <h2 className="text-foreground text-base font-semibold">{t("ctaTitle")}</h2>
                    <p className="text-text-secondary text-sm leading-6">{t("ctaBody")}</p>
                  </div>
                  <div className="shrink-0">
                    <NoteCtaButton subject={activeTitle} />
                  </div>
                </div>
              </RetroPanel>
            </div>
          </article>

          {headings.length > 0 ? (
            <aside className="hidden lg:sticky lg:top-24 lg:block">
              <NoteTableOfContents
                headings={headings}
                canonicalUrl={canonicalUrl}
                variant="sticky"
              />
            </aside>
          ) : null}
        </div>
      </SectionFrame>

      <NoteFloatingQuickToc headings={headings} canonicalUrl={canonicalUrl} />

      {relatedProjects.length > 0 && (
        <SectionFrame
          surfaceClassName="bg-background"
          marksTop
          borderBottom
          innerClassName="px-6 py-12 sm:px-10"
        >
          <div data-testid="note-related-projects" className="space-y-5">
            <div>
              <p className="text-foreground inline-flex items-center gap-2 font-mono text-xs uppercase">
                <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                <span>{t("relatedProjectsHeading")}</span>
              </p>
              <p className="text-text-secondary mt-1.5 text-sm">{t("relatedProjectsSub")}</p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {relatedProjects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  className="border-border bg-surface-deep/65 hover:border-accent-orange/65 focus-visible:ring-accent-orange group flex flex-col justify-between gap-4 border p-5 transition-colors outline-none focus-visible:ring-2"
                >
                  <div>
                    <p className="text-accent-orange font-mono text-[11px] uppercase tabular-nums">
                      {project.category} · {project.year}
                    </p>
                    <h3 className="text-foreground group-hover:text-accent-orange mt-2 text-base font-medium transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-text-secondary mt-2 line-clamp-2 text-sm leading-6">
                      {pickLocaleText(locale, project.summary, project.summaryId)}
                    </p>
                  </div>
                  <div className="border-border flex items-center justify-between gap-3 border-t border-dashed pt-3 font-mono text-xs">
                    <span className="text-muted-foreground truncate">
                      {project.techStack.slice(0, 3).join(" · ")}
                    </span>
                    <span className="text-accent-orange inline-flex shrink-0 items-center gap-1">
                      <span>{t("openProjectCaseStudy")}</span>
                      <RetroArrowUpRight className="size-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </SectionFrame>
      )}

      {previousNote && nextNote ? (
        <SectionFrame
          surfaceClassName="bg-surface-deep"
          marksTop
          innerClassName="px-6 py-12 sm:px-10"
        >
          <p className="text-foreground mb-5 inline-flex items-center gap-2 font-mono text-xs uppercase">
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>{t("moreNotes")}</span>
          </p>
          <AdjacentNotesNav previous={previousNote} next={nextNote} disableShortcuts={isPreview} />
        </SectionFrame>
      ) : related.length > 0 ? (
        <SectionFrame
          surfaceClassName="bg-surface-deep"
          marksTop
          innerClassName="px-6 py-12 sm:px-10"
        >
          <p className="text-foreground inline-flex items-center gap-2 font-mono text-xs uppercase">
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>{t("moreNotes")}</span>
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
                  <span>{t("readArticle")}</span>
                  <RetroArrowUpRight className="text-accent-orange size-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </SectionFrame>
      ) : null}
    </>
  );
}
