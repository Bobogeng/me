"use client";

import { useEffect, useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RetroArrowUpRight, RetroCodeIcon } from "@/components/icons/retro-ui-icons";
import { pickLocaleText, useLocale } from "@/components/i18n/locale-provider";
import { ProjectMediaBay } from "@/components/retro/project-media-bay";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroTabList, type RetroTabItem } from "@/components/retro/retro-tabs";
import { ScrollReveal } from "@/components/retro/scroll-reveal";
import { SectionFrame } from "@/components/retro/section-frame";
import { TechTag } from "@/components/retro/tech-tag";
import {
  PROJECT_CATEGORIES,
  type ConfidentialProject,
  type HomepageProject,
  type ProjectCategory,
} from "@/lib/content/schema";
import { cn } from "@/lib/utils";

interface ProjectsSectionProps {
  projects: readonly HomepageProject[];
  confidentialProjects?: readonly ConfidentialProject[];
}

type FilterValue = "All" | ProjectCategory;

const INITIAL_ALL_LIMIT = 7;

function StatusIndicator({ status }: { status: HomepageProject["workStatus"] }): React.JSX.Element {
  const isPositive = status === "Production" || status === "Shipped";
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase">
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0", isPositive ? "bg-status-positive" : "bg-accent-orange")}
      />
      <span className="text-text-secondary">{status}</span>
    </span>
  );
}

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function FeaturedProjectCard({
  project,
  locale,
  isLoading,
  onPrefetch,
  onNavigateStart,
  viewCaseStudyLabel,
  loadingDossierLabel,
  loadingModuleLabel,
}: {
  project: HomepageProject;
  locale: "en" | "id";
  isLoading: boolean;
  onPrefetch: (slug: string) => void;
  onNavigateStart: (slug: string) => void;
  viewCaseStudyLabel: string;
  loadingDossierLabel: string;
  loadingModuleLabel: string;
}): React.JSX.Element {
  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (isPlainLeftClick(event)) onNavigateStart(project.slug);
  };

  return (
    <div
      data-project-card={project.slug}
      data-nav-pending={isLoading ? "true" : "false"}
      aria-busy={isLoading ? "true" : undefined}
      onMouseEnter={() => onPrefetch(project.slug)}
      onFocusCapture={() => onPrefetch(project.slug)}
    >
      <RetroPanel
        as="article"
        chamfer="lg"
        interactive
        footerRule
        footerLoading={isLoading}
        className={cn(isLoading && "[&_.retro-chamfer-outer]:!bg-[rgba(255,102,0,0.85)]")}
        headerLeft={
          <>
            <span
              aria-hidden="true"
              className={cn("bg-accent-orange size-1.5 shrink-0", isLoading && "animate-pulse")}
            />
            <span
              className={cn("truncate", isLoading ? "text-accent-orange" : "text-foreground/90")}
            >
              {isLoading ? (
                loadingModuleLabel
              ) : (
                <>
                  MOD-01 {"// "}
                  <span className="hidden sm:inline">FEATURED · </span>
                  {project.category.toUpperCase()}
                </>
              )}
            </span>
          </>
        }
        headerRight={
          <div className="flex items-center gap-3">
            <StatusIndicator status={project.workStatus} />
            <span className="text-foreground/80 font-mono text-[11px] tabular-nums">
              {project.year}
            </span>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Interactive CRT media viewport, thumbnail filmstrip & credits readout */}
          <div className="border-border bg-surface-deep flex flex-col border-b lg:col-span-6 lg:border-r lg:border-b-0">
            <ProjectMediaBay project={project} variant="featured" />

            {project.credits.length > 0 && (
              <dl className="border-border divide-border grid grid-cols-1 divide-y border-t sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {project.credits.map((credit) => (
                  <div key={credit.label} className="bg-surface-deep px-3.5 py-2.5">
                    <dt className="text-muted-foreground font-mono text-[10px] tracking-[0.06em] uppercase">
                      {credit.label}
                    </dt>
                    <dd className="text-foreground mt-0.5 font-mono text-[11px] leading-snug">
                      {credit.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {/* Right: Structured copy, official brand tech tags, and 3D RetroButtons */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
            <div>
              <p className="text-muted-foreground font-mono text-[11px] tabular-nums">
                ID: <span className="text-accent-orange">{project.slug}</span>
              </p>

              <h3 className="text-foreground mt-2.5 text-2xl font-medium tracking-[-0.015em]">
                <Link
                  href={`/projects/${project.slug}`}
                  onClick={handleLinkClick}
                  className={cn(
                    "hover:text-accent-orange focus-visible:ring-accent-orange rounded-sm transition-colors duration-150 outline-none focus-visible:ring-2",
                    isLoading && "text-accent-orange"
                  )}
                >
                  {project.title}
                </Link>
              </h3>

              <p className="text-text-secondary mt-3 text-[15px] leading-7">
                {pickLocaleText(locale, project.summary, project.summaryId)}
              </p>

              <div className="border-border bg-surface-deep/65 mt-5 border border-dashed px-3.5 py-2 font-mono text-[11px]">
                <span className="text-accent-orange mr-2">ARCH //</span>
                <span className="text-text-secondary">
                  {pickLocaleText(locale, project.architectureNote, project.architectureNoteId)}
                </span>
              </div>

              <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tech stack">
                {project.techStack.map((tech) => (
                  <li key={tech}>
                    <TechTag label={tech} size="md" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-border mt-8 flex flex-wrap items-center gap-3 border-t border-dashed pt-6">
              <RetroButton
                href={`/projects/${project.slug}`}
                variant="primary"
                size="md"
                onClick={handleLinkClick}
              >
                {isLoading ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="bg-accent-orange size-1.5 shrink-0 animate-pulse"
                    />
                    <span>{loadingDossierLabel}</span>
                  </>
                ) : (
                  <>
                    <span>{viewCaseStudyLabel}</span>
                    <RetroArrowUpRight className="size-4" />
                  </>
                )}
              </RetroButton>

              {project.links
                .filter((link) => link.href.startsWith("http"))
                .map((link) => (
                  <RetroButton
                    key={link.label}
                    href={link.href}
                    variant="secondary"
                    size="md"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.kind === "source" ? <RetroCodeIcon className="size-4" /> : null}
                    <span>{link.label}</span>
                    {link.kind !== "source" ? <RetroArrowUpRight className="size-4" /> : null}
                  </RetroButton>
                ))}
            </div>
          </div>
        </div>
      </RetroPanel>
    </div>
  );
}

function ProjectGridCard({
  project,
  locale,
  index,
  isLoading,
  onPrefetch,
  onNavigateStart,
  viewDetailsLabel,
  loadingLabel,
  loadingModuleLabel,
}: {
  project: HomepageProject;
  locale: "en" | "id";
  index: number;
  isLoading: boolean;
  onPrefetch: (slug: string) => void;
  onNavigateStart: (slug: string) => void;
  viewDetailsLabel: string;
  loadingLabel: string;
  loadingModuleLabel: string;
}): React.JSX.Element {
  const indexLabel = String(index).padStart(2, "0");
  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (isPlainLeftClick(event)) onNavigateStart(project.slug);
  };

  return (
    <div
      data-project-card={project.slug}
      data-nav-pending={isLoading ? "true" : "false"}
      aria-busy={isLoading ? "true" : undefined}
      onMouseEnter={() => onPrefetch(project.slug)}
      onFocusCapture={() => onPrefetch(project.slug)}
      className="h-full"
    >
      <RetroPanel
        as="article"
        chamfer="md"
        interactive
        footerRule
        footerLoading={isLoading}
        className={cn("h-full", isLoading && "[&_.retro-chamfer-outer]:!bg-[rgba(255,102,0,0.85)]")}
        headerLeft={
          isLoading ? (
            <>
              <span
                aria-hidden="true"
                className="bg-accent-orange size-1.5 shrink-0 animate-pulse"
              />
              <span className="text-accent-orange">{loadingModuleLabel}</span>
            </>
          ) : (
            <>
              <span className="text-accent-orange">MOD-{indexLabel}</span>
              <span className="text-muted-foreground">{"//"}</span>
              <span className="text-foreground/85">{project.category.toUpperCase()}</span>
            </>
          )
        }
        headerRight={
          <div className="flex items-center gap-2.5">
            <StatusIndicator status={project.workStatus} />
            <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
              {project.year}
            </span>
          </div>
        }
      >
        {/* Top 16:10 CRT Media Bay — renders CMS thumbnails/shots/gallery or schematic preview */}
        <ProjectMediaBay project={project} variant="card" />

        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          <div>
            <h3 className="text-foreground text-lg font-medium tracking-[-0.01em]">
              <Link
                href={`/projects/${project.slug}`}
                onClick={handleLinkClick}
                className={cn(
                  "hover:text-accent-orange focus-visible:ring-accent-orange rounded-sm transition-colors duration-150 outline-none focus-visible:ring-2",
                  isLoading && "text-accent-orange"
                )}
              >
                {project.title}
              </Link>
            </h3>

            <p className="text-text-secondary mt-2 text-sm leading-6">
              {pickLocaleText(locale, project.summary, project.summaryId)}
            </p>

            {/* Compact spec mini-row for credits */}
            {project.credits.length > 0 && (
              <dl className="border-border bg-surface-deep/60 divide-border mt-4 grid grid-cols-1 divide-y border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                {project.credits.slice(0, 2).map((credit) => (
                  <div key={credit.label} className="px-3 py-2">
                    <dt className="text-muted-foreground font-mono text-[10px] tracking-[0.06em] uppercase">
                      {credit.label}
                    </dt>
                    <dd className="text-foreground mt-0.5 font-mono text-[11px] leading-snug">
                      {credit.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            <p className="text-muted-foreground mt-3.5 font-mono text-[11px]">
              <span className="text-accent-orange mr-1.5">{"//"}</span>
              {project.architectureNote}
            </p>
          </div>

          <div className="mt-5">
            <ul className="flex flex-wrap gap-1.5" aria-label="Tech stack">
              {project.techStack.map((tech) => (
                <li key={tech}>
                  <TechTag label={tech} size="sm" />
                </li>
              ))}
            </ul>

            <div className="border-border mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-dashed pt-4">
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href={`/projects/${project.slug}`}
                  onClick={handleLinkClick}
                  className={cn(
                    "hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-1.5 rounded-sm font-mono text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-2",
                    isLoading ? "text-accent-orange uppercase" : "text-foreground"
                  )}
                >
                  {isLoading ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="bg-accent-orange size-1.5 shrink-0 animate-pulse"
                      />
                      <span>{loadingLabel}</span>
                    </>
                  ) : (
                    <>
                      <span>{viewDetailsLabel}</span>
                      <RetroArrowUpRight className="text-accent-orange size-3.5" />
                    </>
                  )}
                </Link>

                {project.links
                  .filter((link) => link.href.startsWith("http"))
                  .map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-text-secondary hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-1.5 rounded-sm font-mono text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-2"
                    >
                      <span>{link.label}</span>
                      <RetroArrowUpRight className="size-3.5" />
                    </a>
                  ))}
              </div>
              <span className="text-muted-foreground font-mono text-[10px] break-all tabular-nums">
                {project.slug}
              </span>
            </div>
          </div>
        </div>
      </RetroPanel>
    </div>
  );
}

function ConfidentialProjectCard({
  item,
  locale,
  index,
}: {
  item: ConfidentialProject;
  locale: "en" | "id";
  index: number;
}): React.JSX.Element {
  const code = `NDA-${String(index).padStart(2, "0")}`;

  return (
    <RetroPanel
      as="article"
      chamfer="sm"
      footerRule
      className="h-full"
      headerLeft={
        <>
          <span className="text-accent-orange">{code}</span>
          <span className="text-muted-foreground">{"//"}</span>
          <span className="text-foreground/85 truncate">{item.sector.toUpperCase()}</span>
        </>
      }
      headerRight={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase">
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span className="text-text-secondary">NDA</span>
          </span>
          <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
            {item.year}
          </span>
        </div>
      }
    >
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <h4 className="text-foreground text-base font-medium tracking-[-0.01em] sm:text-lg">
            {item.title}
          </h4>

          <p className="text-text-secondary mt-2 text-sm leading-6">
            {pickLocaleText(locale, item.summary, item.summaryId)}
          </p>

          {item.points.length > 0 && (
            <ul className="border-border mt-4 space-y-1.5 border-t border-dashed pt-3.5">
              {item.points.map((point) => (
                <li
                  key={point}
                  className="text-text-secondary flex items-start gap-2 text-xs leading-5"
                >
                  <span aria-hidden="true" className="text-accent-orange shrink-0 font-mono">
                    &gt;
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tech stack">
          {item.techStack.map((tech) => (
            <li key={tech}>
              <TechTag label={tech} size="sm" />
            </li>
          ))}
        </ul>
      </div>
    </RetroPanel>
  );
}

export function ProjectsSection({
  projects,
  confidentialProjects = [],
}: ProjectsSectionProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, t } = useLocale();
  const [category, setCategory] = useState<FilterValue>("All");
  const [showAll, setShowAll] = useState(false);
  const [clickedState, setClickedState] = useState<{ fromPath: string; slug: string } | null>(null);

  const activeLoadingSlug =
    clickedState && clickedState.fromPath === pathname ? clickedState.slug : null;

  useEffect(() => {
    if (!activeLoadingSlug) return;
    const guard = window.setTimeout(() => setClickedState(null), 8000);
    return () => window.clearTimeout(guard);
  }, [activeLoadingSlug]);

  const handlePrefetch = (slug: string): void => {
    router.prefetch(`/projects/${slug}`);
  };

  const handleNavigateStart = (slug: string): void => {
    setClickedState({ fromPath: pathname, slug });
  };

  const tabItems = useMemo<RetroTabItem<FilterValue>[]>(() => {
    const present = new Set(projects.map((p) => p.category));
    const ordered: FilterValue[] = ["All", ...PROJECT_CATEGORIES.filter((cat) => present.has(cat))];
    return ordered.map((tab) => ({
      id: tab,
      label: tab === "All" ? t("projects.filterAll") : tab,
      count:
        tab === "All" ? projects.length : projects.filter((item) => item.category === tab).length,
    }));
  }, [projects, t]);

  const filtered = useMemo(() => {
    if (category === "All") return projects;
    return projects.filter((p) => p.category === category);
  }, [category, projects]);

  const featuredProject =
    filtered.find((p) => p.featured) ?? (filtered.length > 0 ? filtered[0] : undefined);
  const allSecondaryProjects = featuredProject
    ? filtered.filter((p) => p.id !== featuredProject.id)
    : [];

  const isCollapsedAll = category === "All" && !showAll && filtered.length > INITIAL_ALL_LIMIT;
  const secondaryProjects = isCollapsedAll
    ? allSecondaryProjects.slice(0, INITIAL_ALL_LIMIT - 1)
    : allSecondaryProjects;
  const visibleCount = (featuredProject ? 1 : 0) + secondaryProjects.length;
  const hiddenCount = Math.max(0, filtered.length - visibleCount);

  return (
    <SectionFrame
      id="projects"
      surfaceClassName="bg-background"
      marksBottom
      borderBottom
      revealCurtain
      curtainSpeed="tall"
      innerClassName="px-6 py-20 sm:px-10 lg:py-24"
    >
      <ScrollReveal
        variant="drop-mask"
        delay={140}
        innerClassName="relative flex flex-col gap-6 pb-6 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <p className="text-text-secondary font-mono text-xs tabular-nums">
            <span className="text-accent-orange">02</span> / {t("projects.eyebrow")} · CH-02 ARCHIVE
            [{String(projects.length).padStart(2, "0")}]
          </p>
          <h2 className="font-display text-foreground mt-2 text-3xl font-semibold tracking-[-0.015em] sm:text-4xl">
            {t("projects.heading")}
          </h2>
        </div>

        {/* Gliding retro hardware bay tabs (zero overhang, cursor-tracking reticle outline) */}
        <ScrollReveal variant="signal-drop" delay={230} className="w-full lg:w-auto">
          <RetroTabList
            items={tabItems}
            value={category}
            onChange={setCategory}
            ariaLabel="Filter projects by category"
          />
        </ScrollReveal>

        <span
          aria-hidden="true"
          className="section-header-rule bg-border absolute inset-x-0 bottom-0 h-px"
        />
      </ScrollReveal>

      {filtered.length === 0 ? (
        <ScrollReveal variant="signal-drop" delay={120} animateOnMount>
          <RetroPanel chamfer="sm" className="mt-10">
            <div className="text-text-secondary p-8 font-mono text-xs">{t("projects.empty")}</div>
          </RetroPanel>
        </ScrollReveal>
      ) : (
        <div className="mt-10 space-y-6">
          {featuredProject && (
            <ScrollReveal
              key={`featured-${category}-${featuredProject.id}`}
              variant="shutter-down"
              delay={250}
              animateOnMount
            >
              <FeaturedProjectCard
                project={featuredProject}
                locale={locale}
                isLoading={activeLoadingSlug === featuredProject.slug}
                onPrefetch={handlePrefetch}
                onNavigateStart={handleNavigateStart}
                viewCaseStudyLabel={t("projects.viewCaseStudy")}
                loadingDossierLabel={t("projects.loadingDossier")}
                loadingModuleLabel={t("projects.loadingModule")}
              />
            </ScrollReveal>
          )}

          {secondaryProjects.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {secondaryProjects.map((project, idx) => (
                <ScrollReveal
                  key={`grid-${category}-${project.id}`}
                  variant="chassis-drop"
                  delay={(idx % 2) * 95}
                  driftX={idx % 2 === 0 ? -10 : 10}
                  className="h-full"
                  innerClassName="h-full"
                  animateOnMount
                >
                  <ProjectGridCard
                    project={project}
                    locale={locale}
                    index={idx + 2}
                    isLoading={activeLoadingSlug === project.slug}
                    onPrefetch={handlePrefetch}
                    onNavigateStart={handleNavigateStart}
                    viewDetailsLabel={t("projects.viewDetails")}
                    loadingLabel={t("projects.loading")}
                    loadingModuleLabel={t("projects.loadingModule")}
                  />
                </ScrollReveal>
              ))}
            </div>
          )}

          {category === "All" && filtered.length > INITIAL_ALL_LIMIT && (
            <div className="border-border bg-surface-deep/75 flex flex-col items-start justify-between gap-4 border border-dashed px-5 py-4 sm:flex-row sm:items-center">
              <div className="font-mono text-xs tabular-nums">
                <span className="text-accent-orange mr-2">ARCHIVE BAY //</span>
                <span className="text-text-secondary">
                  {t("projects.archiveShowing")}{" "}
                  <span className="text-foreground">{String(visibleCount).padStart(2, "0")}</span>{" "}
                  {t("projects.archiveOf")}{" "}
                  <span className="text-foreground">
                    {String(filtered.length).padStart(2, "0")}
                  </span>{" "}
                  {t("projects.publicWorks")}
                  {hiddenCount > 0 ? (
                    <span className="text-muted-foreground">
                      {" "}
                      (+{hiddenCount} {t("projects.moreIndexed")})
                    </span>
                  ) : (
                    <span className="text-muted-foreground"> · {t("projects.fullCatalog")}</span>
                  )}
                </span>
              </div>

              <RetroButton
                type="button"
                variant={showAll ? "secondary" : "primary"}
                size="md"
                onClick={() => setShowAll((prev) => !prev)}
                aria-expanded={showAll}
              >
                <span>
                  {showAll
                    ? `${t("projects.collapseArchive")} [${String(INITIAL_ALL_LIMIT).padStart(2, "0")}]`
                    : `${t("projects.loadFullArchive")} [${String(filtered.length).padStart(2, "0")}]`}
                </span>
              </RetroButton>
            </div>
          )}
        </div>
      )}

      {confidentialProjects.length > 0 && (
        <div className="border-border mt-16 border-t border-dashed pt-12">
          <ScrollReveal
            variant="drop-mask"
            delay={120}
            innerClassName="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <p className="text-text-secondary font-mono text-xs tabular-nums">
                <span className="text-accent-orange">NDA</span> {"// "}CONFIDENTIAL ARCHIVE [
                {String(confidentialProjects.length).padStart(2, "0")}]
              </p>
              <h3 className="font-display text-foreground mt-1.5 text-2xl font-semibold tracking-[-0.015em]">
                {t("projects.ndaHeading")}
              </h3>
            </div>

            <p className="text-muted-foreground font-mono text-[11px] uppercase">
              {t("projects.ndaRedacted")}
            </p>
          </ScrollReveal>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {confidentialProjects.map((item, idx) => (
              <ScrollReveal
                key={item.id}
                variant="chassis-drop"
                delay={(idx % 2) * 90}
                driftX={idx % 2 === 0 ? -8 : 8}
                className="h-full"
                innerClassName="h-full"
              >
                <ConfidentialProjectCard item={item} locale={locale} index={idx + 1} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      )}
    </SectionFrame>
  );
}
