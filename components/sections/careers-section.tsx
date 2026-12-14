"use client";

import { useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { ScrollReveal } from "@/components/retro/scroll-reveal";
import { SectionFrame } from "@/components/retro/section-frame";
import { TechTag } from "@/components/retro/tech-tag";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CareerEntry } from "@/lib/content/schema";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { cn } from "@/lib/utils";

interface CareersSectionProps {
  careers: readonly CareerEntry[];
}

function formatDuration(months: number, isCurrent: boolean): string {
  if (months >= 12) {
    const years = Math.floor(months / 12);
    const rem = months % 12;
    const base = rem > 0 ? `${years}y ${rem}m` : `${years}y`;
    return isCurrent ? `${base}+` : base;
  }
  return isCurrent ? `${months}m+` : `${months}m`;
}

function renderHighlightText(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="border-border bg-surface-raised text-foreground rounded-[2px] border px-1 py-0.5 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function CareerDetailBody({
  entry,
  index,
}: {
  entry: CareerEntry;
  index: number;
}): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("portfolio");
  const indexLabel = String(index).padStart(2, "0");

  return (
    <RetroPanel
      as="article"
      chamfer="md"
      interactive
      footerRule
      headerLeft={
        <>
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0",
              entry.isCurrent ? "bg-status-positive" : "bg-accent-orange"
            )}
          />
          <span className="text-foreground/90">
            ENTRY-{indexLabel} {"// "}
            {entry.isCurrent ? t("careers.activeRole") : t("careers.logArchive")}
          </span>
        </>
      }
      headerRight={
        <span className="text-text-secondary font-mono text-[11px] tabular-nums">
          {entry.period}
        </span>
      }
    >
      <div className="p-6 sm:p-8">
        <div>
          <h3 className="text-foreground text-xl font-medium tracking-[-0.015em] sm:text-2xl">
            {pickLocaleText(locale, entry.role, entry.roleId)}
          </h3>
          <p className="text-text-secondary mt-1 font-mono text-xs">{entry.company}</p>
        </div>

        {/* Inline 3-column hardware metadata spec strip */}
        <dl className="border-border bg-surface-deep/70 divide-border mt-5 grid grid-cols-1 divide-y border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-3.5 py-2.5">
            <dt className="text-muted-foreground font-mono text-[10px] tracking-[0.06em] uppercase">
              {t("careers.location")}
            </dt>
            <dd className="text-foreground mt-0.5 font-mono text-xs">{entry.location}</dd>
          </div>
          <div className="px-3.5 py-2.5">
            <dt className="text-muted-foreground font-mono text-[10px] tracking-[0.06em] uppercase">
              {t("careers.engagement")}
            </dt>
            <dd className="text-foreground mt-0.5 font-mono text-xs">
              {pickLocaleText(locale, entry.employmentType, entry.employmentTypeId)}
            </dd>
          </div>
          <div className="px-3.5 py-2.5">
            <dt className="text-muted-foreground font-mono text-[10px] tracking-[0.06em] uppercase">
              {t("careers.tenure")}
            </dt>
            <dd className="text-accent-orange mt-0.5 font-mono text-xs tabular-nums">
              {formatDuration(entry.durationMonths, entry.isCurrent)}
            </dd>
          </div>
        </dl>

        <p className="text-text-secondary mt-5 text-[15px] leading-7">
          {pickLocaleText(locale, entry.summary, entry.summaryId)}
        </p>

        {/* Achievements */}
        <ul className="border-border mt-6 space-y-3 border-t border-dashed pt-6">
          {(locale === "id" && entry.highlightsId && entry.highlightsId.length > 0
            ? entry.highlightsId
            : entry.highlights
          ).map((item) => (
            <li key={item} className="text-foreground/90 flex gap-3 text-sm leading-6">
              <span
                aria-hidden="true"
                className="text-accent-orange mt-0.5 shrink-0 font-mono text-xs"
              >
                &gt;
              </span>
              <span>{renderHighlightText(item)}</span>
            </li>
          ))}
        </ul>

        {/* Key deliverables */}
        {entry.projects.length > 0 && (
          <div className="border-border mt-6 border-t border-dashed pt-6">
            <p className="text-muted-foreground font-mono text-[10px] tracking-[0.08em] uppercase">
              {t("careers.keyDeliverables")}
            </p>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {entry.projects.map((projectName) => (
                <li
                  key={projectName}
                  className="border-border bg-surface-deep/55 text-text-secondary flex items-baseline gap-2 border px-3 py-2 text-xs"
                >
                  <span
                    aria-hidden="true"
                    className="text-accent-orange shrink-0 font-mono text-[11px]"
                  >
                    [+]
                  </span>
                  <span className="text-foreground/90">{projectName}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Official brand Tech Stack tags */}
        <ul
          className="border-border mt-6 flex flex-wrap gap-1.5 border-t border-dashed pt-6"
          aria-label="Tech stack"
        >
          {entry.techStack.map((tech) => (
            <li key={tech}>
              <TechTag label={tech} size="sm" />
            </li>
          ))}
        </ul>
      </div>
    </RetroPanel>
  );
}

export function CareersSection({ careers }: CareersSectionProps): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("portfolio");
  const defaultSlug = careers[0]?.slug ?? "";
  const [mobileOpenSlug, setMobileOpenSlug] = useState<string>(defaultSlug);
  const maxMonths = Math.max(...careers.map((entry) => entry.durationMonths), 1);

  return (
    <SectionFrame
      id="careers"
      surfaceClassName="bg-background"
      marksBottom
      borderBottom
      revealCurtain
      curtainSpeed="tall"
      innerClassName="px-6 py-20 sm:px-10 lg:py-24"
    >
      <ScrollReveal as="header" variant="drop-mask" delay={140} innerClassName="relative pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-text-secondary font-mono text-xs tabular-nums">
              <span className="text-accent-orange">03</span> / {t("careers.eyebrow")}
            </p>
            <h2 className="font-display text-foreground mt-2 text-3xl font-semibold tracking-[-0.015em] sm:text-4xl">
              {t("careers.heading")}
            </h2>
          </div>
          <span className="text-muted-foreground font-mono text-xs tabular-nums">
            CH-03 · LOGBOOK [<RetroRollingNumber value={careers.length} padZero={2} delayMs={120} />
            ]
          </span>
        </div>
        <span
          aria-hidden="true"
          className="section-header-rule bg-border absolute inset-x-0 bottom-0 h-px"
        />
      </ScrollReveal>

      {/* Desktop: Swiss Hardware Interactive Ledger Table + Sticky Dossier Panel */}
      {careers.length > 0 && (
        <div className="mt-12 hidden lg:block">
          <Tabs
            defaultValue={defaultSlug}
            orientation="vertical"
            className="grid grid-cols-12 items-start gap-8"
          >
            <ScrollReveal variant="ledger-cascade" delay={230} className="col-span-5">
              <RetroPanel
                chamfer="md"
                footerRule
                headerLeft={
                  <>
                    <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                    <span className="text-foreground/90">{t("careers.matrixTitle")}</span>
                  </>
                }
                headerRight={
                  <span className="text-muted-foreground">
                    [<RetroRollingNumber value={careers.length} padZero={2} delayMs={160} />{" "}
                    {t("careers.roles")}]
                  </span>
                }
              >
                {/* Crisp tabular column headers matching Option A spec sheet */}
                <div
                  aria-hidden="true"
                  className="border-border bg-surface-deep/80 text-muted-foreground grid grid-cols-[2.75rem_1fr_4.75rem] border-b font-mono text-[10px] tracking-[0.08em] uppercase"
                >
                  <span className="border-border border-r px-2 py-2 text-center">NO.</span>
                  <span className="border-border border-r px-3.5 py-2">
                    {t("careers.colRoleOrg")}
                  </span>
                  <span className="px-3 py-2 text-right">{t("careers.colTenure")}</span>
                </div>

                <TabsList
                  aria-label="Career timeline"
                  className="divide-border flex h-auto w-full flex-col items-stretch divide-y rounded-none bg-transparent p-0"
                >
                  {careers.map((entry, idx) => {
                    const barWidth = Math.max(
                      16,
                      Math.round((entry.durationMonths / maxMonths) * 100)
                    );
                    return (
                      <TabsTrigger
                        key={entry.id}
                        value={entry.slug}
                        style={{ "--row-idx": idx } as CSSProperties}
                        className={cn(
                          "ledger-row group/row text-text-secondary hover:bg-surface-raised/60 hover:text-foreground data-active:bg-surface-raised data-active:text-foreground focus-visible:ring-accent-orange before:bg-accent-orange relative grid h-auto w-full cursor-pointer grid-cols-[2.75rem_1fr] items-stretch rounded-none border-0 p-0 text-left whitespace-normal transition-colors duration-150 before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:opacity-0 before:transition-opacity after:hidden focus-visible:ring-2 focus-visible:ring-inset data-active:shadow-none data-active:before:opacity-100",
                          idx % 2 === 1 ? "bg-surface-deep/40" : "bg-transparent"
                        )}
                      >
                        {/* Column 1: Row Index */}
                        <span className="border-border text-muted-foreground group-hover/row:text-accent-orange group-data-[active]/row:text-accent-orange flex items-start justify-center border-r pt-3.5 font-mono text-[11px] tabular-nums transition-colors duration-150">
                          {String(idx + 1).padStart(2, "0")}
                        </span>

                        {/* Column 2+3: Role, Org, Period & Segmented LED Tenure Gauge */}
                        <span className="flex min-w-0 flex-col gap-1 px-3.5 py-3">
                          <span className="flex w-full items-center justify-between gap-2">
                            <span className="text-muted-foreground truncate font-mono text-[10px] tabular-nums">
                              {entry.period}
                            </span>
                            <span className="text-foreground/85 inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] tabular-nums">
                              {entry.isCurrent && (
                                <span
                                  aria-hidden="true"
                                  className="bg-status-positive size-1.5 shrink-0"
                                />
                              )}
                              <span>{formatDuration(entry.durationMonths, entry.isCurrent)}</span>
                            </span>
                          </span>

                          <span className="text-foreground text-sm leading-snug font-medium">
                            {pickLocaleText(locale, entry.role, entry.roleId)}
                          </span>
                          <span className="text-text-secondary text-xs">{entry.company}</span>

                          {/* Segmented vintage LED/VU hardware duration bar */}
                          <span
                            aria-hidden="true"
                            className="border-border bg-surface-deep relative mt-1.5 block h-2 w-full overflow-hidden border"
                          >
                            <span
                              className={cn(
                                "career-led-fill block h-full",
                                entry.isCurrent ? "bg-accent-orange" : "bg-foreground/45"
                              )}
                              style={{ width: `${barWidth}%` }}
                            />
                            <span className="retro-meter-mask pointer-events-none absolute inset-0" />
                          </span>
                        </span>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </RetroPanel>
            </ScrollReveal>

            <div className="sticky top-24 col-span-7">
              <ScrollReveal variant="shutter-down" delay={300}>
                {careers.map((entry, idx) => (
                  <TabsContent key={entry.id} value={entry.slug} className="mt-0">
                    <CareerDetailBody entry={entry} index={idx + 1} />
                  </TabsContent>
                ))}
              </ScrollReveal>
            </div>
          </Tabs>
        </div>
      )}

      {/* Mobile & tablet: Compact Amber CRT hardware accordion (mounts 1 detail panel at a time to slash mobile DOM) */}
      <div className="mt-10 space-y-3 lg:hidden">
        {careers.map((entry, idx) => {
          const isExpanded = mobileOpenSlug === entry.slug;
          const idxLabel = String(idx + 1).padStart(2, "0");
          return (
            <div
              key={entry.id}
              className={cn(
                "border-border bg-surface-deep/65 border transition-colors",
                isExpanded && "border-accent-orange/60"
              )}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setMobileOpenSlug(isExpanded ? "" : entry.slug)}
                className="focus-visible:ring-accent-orange flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left outline-none focus-visible:ring-2"
              >
                <span className="flex min-w-0 items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 shrink-0 font-mono text-[11px] tabular-nums",
                      isExpanded ? "text-accent-orange" : "text-muted-foreground"
                    )}
                  >
                    {idxLabel}
                  </span>
                  <span className="min-w-0">
                    <span className="text-foreground block truncate text-sm font-medium">
                      {pickLocaleText(locale, entry.role, entry.roleId)}
                    </span>
                    <span className="text-text-secondary mt-0.5 block truncate font-mono text-[11px]">
                      {entry.company} · {entry.period}
                    </span>
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className={cn(
                    "border-border bg-card shrink-0 border px-2 py-0.5 font-mono text-[10px] uppercase",
                    isExpanded
                      ? "border-accent-orange/60 text-accent-orange"
                      : "text-muted-foreground"
                  )}
                >
                  {isExpanded
                    ? locale === "id"
                      ? "TUTUP"
                      : "HIDE"
                    : locale === "id"
                      ? "BUKA"
                      : "OPEN"}
                </span>
              </button>

              {isExpanded ? (
                <div className="border-border border-t p-3">
                  <CareerDetailBody entry={entry} index={idx + 1} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </SectionFrame>
  );
}
