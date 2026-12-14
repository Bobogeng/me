import type { CSSProperties } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import {
  RetroArrowDownRight,
  RetroArrowUpRight,
  RetroCodeIcon,
} from "@/components/icons/retro-ui-icons";
import { AdjacentProjectsNav } from "@/components/retro/adjacent-projects-nav";
import { ArchitectureDiagram } from "@/components/retro/architecture-diagram";
import { DitherBackdrop } from "@/components/retro/dither-backdrop";
import { RegistrationStarSvg } from "@/components/retro/hero-detail-marks";
import { ProjectMediaBay } from "@/components/retro/project-media-bay";
import { ProjectScreenCarousel } from "@/components/retro/project-screen-carousel";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroPanel } from "@/components/retro/retro-panel";
import { ScrollReveal } from "@/components/retro/scroll-reveal";
import { SectionFrame } from "@/components/retro/section-frame";
import { TechTag } from "@/components/retro/tech-tag";
import { FooterSection } from "@/components/sections/footer-section";
import { Link } from "@/i18n/navigation";
import { hasArchitectureBlueprint } from "@/lib/content/architecture-blueprints";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import type { PortfolioProject, SiteProfile } from "@/lib/content/schema";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { cn } from "@/lib/utils";

interface ProjectDetailViewProps {
  project: PortfolioProject;
  previous: PortfolioProject;
  next: PortfolioProject;
  index: number;
  total: number;
  profile: SiteProfile;
  relatedNotes?: readonly EngineeringNote[];
}

function StatusDot({
  status,
  label,
}: {
  status: PortfolioProject["workStatus"];
  label: string;
}): React.JSX.Element {
  const isPositive = status === "Production" || status === "Shipped";
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase">
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0", isPositive ? "bg-status-positive" : "bg-accent-orange")}
      />
      <span className="text-foreground">{label}</span>
    </span>
  );
}

function renderInlineCode(text: string): React.ReactNode {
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

function DossierRow({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-2 px-5 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6 sm:px-6 sm:py-5">
      <dt className="text-muted-foreground pt-0.5 font-mono text-[11px] tracking-[0.06em] uppercase">
        {label}
      </dt>
      <dd className="text-foreground min-w-0 text-sm leading-6">{children}</dd>
    </div>
  );
}

export async function ProjectDetailView({
  project,
  previous,
  next,
  index,
  total,
  profile,
  relatedNotes = [],
}: ProjectDetailViewProps): Promise<React.JSX.Element> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("portfolio.projectDetail")]);
  const moduleCode = `MOD-${String(index).padStart(2, "0")}`;
  const isId = locale === "id";
  const overviewParagraphs =
    isId && project.overviewId && project.overviewId.length > 0
      ? project.overviewId
      : project.overview && project.overview.length > 0
        ? project.overview
        : [pickLocaleText(locale, project.summary, project.summaryId)];
  const outcomes =
    isId && project.outcomesId && project.outcomesId.length > 0
      ? project.outcomesId
      : project.outcomes;
  const highlights =
    isId && project.highlightsId && project.highlightsId.length > 0
      ? project.highlightsId
      : project.highlights;
  const roleLabel = pickLocaleText(
    locale,
    project.role ??
      project.credits.find((c) => c.label.toLowerCase() === "role")?.value ??
      "Lead Engineer",
    project.roleId
  );
  const archNoteLabel = pickLocaleText(
    locale,
    project.architectureNote,
    project.architectureNoteId
  );
  const scopeLabel = pickLocaleText(
    locale,
    project.scope ?? project.architectureNote,
    project.scopeId ?? project.architectureNoteId
  );
  const workStatusLabel =
    project.workStatus === "Production"
      ? t("statusProduction")
      : project.workStatus === "Shipped"
        ? t("statusShipped")
        : t("statusInDev");
  const externalLinks = project.links.filter((link) => link.href.startsWith("http"));
  const hasRealScreens =
    project.gallery.length > 0 || Boolean(project.shots) || Boolean(project.previewImage);

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      {/* 1. Detail Hero over live Graphite Bayer 4x4 WebGL Shader */}
      <SectionFrame
        surfaceClassName="bg-background"
        marksBottom
        borderBottom
        outerClassName="pt-16"
        innerClassName="relative flex flex-col justify-between"
      >
        {/* Top solid breadcrumb & telemetry bezel */}
        <div
          style={{ "--he-delay": "0ms", "--he-dur": "420ms" } as CSSProperties}
          className="hero-enter-drop border-border bg-surface-deep/95 relative z-10 flex flex-wrap items-center justify-between gap-3 border-b px-6 py-2.5 font-mono text-xs sm:px-10"
        >
          <Link
            href="/#projects"
            className="text-text-secondary hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm transition-colors duration-150 outline-none focus-visible:ring-2"
          >
            <span aria-hidden="true" className="text-accent-orange">
              ←
            </span>
            <span>{t("backProjects")}</span>
          </Link>

          <span className="text-muted-foreground hidden text-[11px] tracking-[0.06em] uppercase tabular-nums md:inline">
            {moduleCode} {"// "}
            {project.slug} [{String(index).padStart(2, "0")}/{String(total).padStart(2, "0")}]
          </span>

          <div className="inline-flex items-center gap-3 tabular-nums">
            <StatusDot status={project.workStatus} label={workStatusLabel} />
            <span className="text-muted-foreground">{project.year}</span>
          </div>
        </div>

        {/* Split Hero Composition */}
        <div className="relative overflow-hidden">
          <DitherBackdrop variant="graphite" surface="base" />

          {/* Viewfinder corner ticks */}
          <span
            aria-hidden="true"
            className="border-foreground/30 pointer-events-none absolute top-4 left-4 z-10 size-3 border-t border-l sm:top-5 sm:left-6"
          />
          <span
            aria-hidden="true"
            className="border-foreground/30 pointer-events-none absolute top-4 right-4 z-10 size-3 border-t border-r sm:top-5 sm:right-6"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 px-6 py-10 sm:px-10 lg:grid-cols-12 lg:gap-10 lg:py-14">
            {/* Left: Module identifier, Display Title, Summary, CTAs */}
            <div className="flex flex-col items-start lg:col-span-6">
              <div
                style={{ "--he-delay": "70ms", "--he-dur": "460ms" } as CSSProperties}
                className="hero-enter-drop border-border-strong bg-surface-deep/90 inline-flex items-center gap-2.5 border px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] uppercase tabular-nums"
              >
                <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                <span className="text-accent-orange">{moduleCode}</span>
                <span aria-hidden="true" className="text-muted-foreground">
                  {"//"}
                </span>
                <span className="text-foreground">
                  {project.category} {t("systemSuffix")}
                </span>
              </div>

              <h1
                style={{ "--he-delay": "140ms", "--he-dur": "560ms" } as CSSProperties}
                className="hero-enter-shutter font-display text-foreground mt-4 text-3xl leading-[1.02] font-semibold tracking-[-0.02em] sm:text-4xl lg:text-[2.85rem]"
              >
                {project.title}
              </h1>

              <p
                style={{ "--he-delay": "225ms", "--he-dur": "500ms" } as CSSProperties}
                className="hero-enter-drop text-text-secondary mt-4 max-w-xl text-[15px] leading-7 sm:text-base"
              >
                {pickLocaleText(locale, project.summary, project.summaryId)}
              </p>

              <div
                style={{ "--he-delay": "300ms", "--he-dur": "480ms" } as CSSProperties}
                className="hero-enter-drop mt-7 flex flex-wrap items-center gap-3.5"
              >
                <RetroButton href="#screens" variant="primary" size="md">
                  <span>{hasRealScreens ? t("inspectScreens") : t("viewScreenSlots")}</span>
                  <RetroArrowDownRight className="size-4" />
                </RetroButton>

                {externalLinks.map((link) => (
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

                <RetroButton href="#contact" variant="secondary" size="md">
                  <span>{t("discussProject")}</span>
                </RetroButton>
              </div>
            </div>

            {/* Right: Chamfered CRT Showcase Bay */}
            <div
              style={{ "--he-delay": "190ms", "--he-dur": "600ms" } as CSSProperties}
              className="hero-enter-shutter lg:col-span-6"
            >
              <RetroPanel
                chamfer="md"
                footerRule
                headerLeft={
                  <>
                    <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                    <span>
                      {t("previewPrefix")} {"// "}
                    </span>
                    <span className="text-foreground/90 truncate">{project.slug}</span>
                  </>
                }
                headerRight={
                  <span className="text-muted-foreground font-mono text-[10px] uppercase">
                    {project.category}
                  </span>
                }
              >
                <ProjectMediaBay project={project} variant="featured" />
              </RetroPanel>
            </div>
          </div>
        </div>

        {/* Bottom Project Facts Bar (Coding Folks DetailHero rhythm + centered tick rail) */}
        <div
          style={{ "--he-delay": "360ms", "--he-dur": "480ms" } as CSSProperties}
          className="hero-enter-drop border-border bg-surface-deep/95 relative z-10 border-t"
        >
          <dl
            aria-label="Project specifications"
            className="divide-border grid grid-cols-2 divide-x divide-y lg:grid-cols-4 lg:divide-y-0"
          >
            <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:px-6">
              <dt className="text-muted-foreground flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.06em] uppercase">
                <span>{t("factCategory")}</span>
                <span aria-hidden="true" className="bg-accent-orange/80 size-1.5" />
              </dt>
              <dd className="text-foreground font-mono text-sm font-medium">{project.category}</dd>
            </div>

            <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:px-6">
              <dt className="text-muted-foreground flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.06em] uppercase">
                <span>{t("factRole")}</span>
                <span aria-hidden="true" className="bg-accent-orange/80 size-1.5" />
              </dt>
              <dd className="text-foreground font-mono text-xs leading-5 font-medium sm:text-[13px]">
                {roleLabel}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:px-6">
              <dt className="text-muted-foreground flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.06em] uppercase">
                <span>{t("factScope")}</span>
                <span aria-hidden="true" className="bg-accent-orange/80 size-1.5" />
              </dt>
              <dd className="text-foreground font-mono text-xs leading-5 font-medium sm:text-[13px]">
                {scopeLabel}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:px-6">
              <dt className="text-muted-foreground flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.06em] uppercase">
                <span>{t("factRelease")}</span>
                <span aria-hidden="true" className="bg-accent-orange/80 size-1.5" />
              </dt>
              <dd className="text-foreground font-mono text-sm font-medium tabular-nums">
                {workStatusLabel} · {project.year}
              </dd>
            </div>
          </dl>

          <div aria-hidden="true" className="border-border retro-tick-rule h-1.5 w-full border-t" />
        </div>
      </SectionFrame>

      {/* 2. Interactive Visual Deck / CMS Blueprint Section */}
      <SectionFrame
        surfaceClassName="bg-surface-deep"
        marksBottom
        borderBottom
        revealCurtain
        curtainSpeed="medium"
        innerClassName="px-6 py-16 sm:px-10 lg:py-20"
      >
        <ScrollReveal
          variant="drop-mask"
          delay={140}
          className="mb-8"
          innerClassName="relative flex flex-wrap items-end justify-between gap-4 pb-5"
        >
          <div>
            <p className="text-text-secondary font-mono text-xs tabular-nums">
              <span className="text-accent-orange">01</span> / {t("visualDeck")} ·{" "}
              {hasRealScreens ? t("screenCaptureTag") : t("screenPlaceholdersTag")}
            </p>
            <h2 className="font-display text-foreground mt-2 text-2xl font-semibold tracking-[-0.015em] sm:text-3xl">
              {t("screensHeading")}
            </h2>
          </div>

          <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-[11px] uppercase tabular-nums">
            <RegistrationStarSvg className="text-foreground/45 size-3.5" />
            <span>{archNoteLabel}</span>
          </span>
          <span
            aria-hidden="true"
            className="section-header-rule bg-border absolute inset-x-0 bottom-0 h-px"
          />
        </ScrollReveal>

        <ScrollReveal variant="shutter-down" delay={250}>
          <ProjectScreenCarousel project={project} />
        </ScrollReveal>
      </SectionFrame>

      {/* 3. Case Study Overview + Technical Specification Dossier (5/7 split) */}
      <SectionFrame
        id="dossier"
        surfaceClassName="bg-background"
        marksBottom
        borderBottom
        revealCurtain
        curtainSpeed="tall"
        innerClassName="px-6 py-16 sm:px-10 lg:py-20"
      >
        <ScrollReveal
          variant="drop-mask"
          delay={140}
          className="mb-10"
          innerClassName="relative flex flex-wrap items-end justify-between gap-4 pb-5"
        >
          <div>
            <p className="text-text-secondary font-mono text-xs tabular-nums">
              <span className="text-accent-orange">02</span> / {t("caseBrief")}
            </p>
            <h2 className="font-display text-foreground mt-2 text-2xl font-semibold tracking-[-0.015em] sm:text-3xl">
              {t("overviewHeading")}
            </h2>
          </div>
          <span className="text-muted-foreground font-mono text-[11px] uppercase tabular-nums">
            {moduleCode} · {project.year}
          </span>
          <span
            aria-hidden="true"
            className="section-header-rule bg-border absolute inset-x-0 bottom-0 h-px"
          />
        </ScrollReveal>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 5 cols: Editorial narrative, outcomes, and verified tech stack */}
          <div className="space-y-8 lg:col-span-5">
            <div className="space-y-4">
              <ScrollReveal variant="signal-drop" delay={210}>
                <h3 className="text-muted-foreground font-mono text-xs tracking-[0.08em] uppercase">
                  {t("aboutBuild")}
                </h3>
              </ScrollReveal>
              {overviewParagraphs.map((paragraph, idx) => (
                <ScrollReveal key={idx} variant="blueprint-unfold" delay={260 + idx * 75}>
                  <p
                    className={cn(
                      "leading-7",
                      idx === 0
                        ? "text-foreground text-base sm:text-[17px]"
                        : "text-text-secondary text-[15px]"
                    )}
                  >
                    {idx === 0 && !(isId && project.overviewId?.length)
                      ? renderInlineCode(pickLocaleText(locale, paragraph, project.summaryId))
                      : renderInlineCode(paragraph)}
                  </p>
                </ScrollReveal>
              ))}
            </div>

            {outcomes && outcomes.length > 0 && (
              <ScrollReveal variant="ledger-cascade" delay={340}>
                <RetroPanel
                  chamfer="sm"
                  headerLeft={
                    <>
                      <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                      <span>{t("deliveryOutcomes")}</span>
                    </>
                  }
                  headerRight={
                    <span className="text-muted-foreground font-mono text-[10px] tabular-nums">
                      [{String(outcomes.length).padStart(2, "0")}]
                    </span>
                  }
                >
                  <ul className="divide-border divide-y">
                    {outcomes.map((outcome, idx) => (
                      <li
                        key={outcome}
                        style={{ "--row-idx": idx } as CSSProperties}
                        className="ledger-row text-text-secondary flex items-start gap-3 px-4 py-3 text-sm leading-6"
                      >
                        <span
                          aria-hidden="true"
                          className="bg-accent-orange mt-2 size-1.5 shrink-0"
                        />
                        <span>{renderInlineCode(outcome)}</span>
                      </li>
                    ))}
                  </ul>
                </RetroPanel>
              </ScrollReveal>
            )}

            <ScrollReveal variant="signal-drop" delay={400}>
              <h3 className="text-muted-foreground mb-3 font-mono text-xs tracking-[0.08em] uppercase">
                TECH STACK [{String(project.techStack.length).padStart(2, "0")}]
              </h3>
              <ul className="flex flex-wrap gap-2" aria-label="Technologies used">
                {project.techStack.map((tech) => (
                  <li key={tech}>
                    <TechTag label={tech} size="md" />
                  </li>
                ))}
              </ul>
            </ScrollReveal>
          </div>

          {/* Right 7 cols: Structured Hardware Spec Table */}
          <ScrollReveal variant="shutter-down" delay={280} className="lg:col-span-7">
            <RetroPanel
              chamfer="md"
              footerRule
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span>{t("systemDossier")}</span>
                </>
              }
              headerRight={
                <span className="text-muted-foreground font-mono text-[10px] uppercase">
                  {project.slug}
                </span>
              }
            >
              <dl className="divide-border divide-y">
                <DossierRow label={t("rowRole")}>{roleLabel}</DossierRow>
                <DossierRow label={t("rowScope")}>{scopeLabel}</DossierRow>

                {project.credits.length > 0 && (
                  <DossierRow label={t("rowCredits")}>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {project.credits.map((credit) => (
                        <div
                          key={credit.label}
                          className="border-border bg-surface-deep/70 border px-3 py-2"
                        >
                          <p className="text-muted-foreground font-mono text-[10px] uppercase">
                            {credit.label}
                          </p>
                          <p className="text-foreground mt-0.5 font-mono text-xs">{credit.value}</p>
                        </div>
                      ))}
                    </div>
                  </DossierRow>
                )}

                {highlights && highlights.length > 0 && (
                  <DossierRow label={t("rowDeliverables")}>
                    <ul className="space-y-4">
                      {highlights.map((item, idx) => (
                        <li key={item.title} className="flex items-start gap-3">
                          <span className="text-accent-orange pt-0.5 font-mono text-[11px] tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div>
                            <p className="text-foreground font-medium">{item.title}</p>
                            <p className="text-text-secondary mt-0.5 text-sm leading-6">
                              {renderInlineCode(item.detail)}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </DossierRow>
                )}

                {project.architectureStack && project.architectureStack.length > 0 && (
                  <DossierRow label={t("rowArchitecture")}>
                    <div className="border-border divide-border bg-surface-deep/60 divide-y border">
                      {project.architectureStack.map((item) => (
                        <div
                          key={item.layer}
                          className="flex flex-col gap-0.5 px-3.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                        >
                          <span className="text-accent-orange shrink-0 font-mono text-[11px] uppercase">
                            {item.layer}
                          </span>
                          <span className="text-text-secondary font-mono text-xs sm:text-right">
                            {item.detail}
                          </span>
                        </div>
                      ))}
                    </div>
                  </DossierRow>
                )}
              </dl>
            </RetroPanel>
          </ScrollReveal>
        </div>

        {hasArchitectureBlueprint(project.slug) ? (
          <div className="mt-12">
            <ScrollReveal variant="shutter-down" delay={260}>
              <ArchitectureDiagram slug={project.slug} />
            </ScrollReveal>
          </div>
        ) : null}

        {relatedNotes.length > 0 ? (
          <div
            data-testid="project-related-notes"
            className="border-border mt-12 border-t border-dashed pt-10"
          >
            <div className="mb-5">
              <p className="text-foreground inline-flex items-center gap-2 font-mono text-xs uppercase">
                <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                <span>{t("relatedNotesHeading")}</span>
              </p>
              <p className="text-text-secondary mt-1.5 text-sm">{t("relatedNotesSub")}</p>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {relatedNotes.map((note) => (
                <Link
                  key={note.id}
                  href={`/notes/${note.slug}`}
                  className="border-border bg-surface-deep/65 hover:border-accent-orange/65 focus-visible:ring-accent-orange group flex flex-col justify-between gap-4 border p-5 transition-colors outline-none focus-visible:ring-2"
                >
                  <div>
                    <p className="text-accent-orange font-mono text-[11px] uppercase tabular-nums">
                      {note.category} · {note.readingMinutes}{" "}
                      {locale === "id" ? "MNT BACA" : "MIN READ"}
                    </p>
                    <h3 className="text-foreground group-hover:text-accent-orange mt-2 text-base font-medium transition-colors">
                      {pickLocaleText(locale, note.title, note.titleId)}
                    </h3>
                    <p className="text-text-secondary mt-2 line-clamp-2 text-sm leading-6">
                      {pickLocaleText(locale, note.excerpt, note.excerptId)}
                    </p>
                  </div>
                  <span className="text-accent-orange inline-flex items-center gap-1.5 font-mono text-xs">
                    <span>{t("readDeepDive")}</span>
                    <RetroArrowUpRight className="size-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </SectionFrame>

      {/* 4. Previous / Next Project Navigation Deck */}
      <SectionFrame
        surfaceClassName="bg-surface-deep"
        marksBottom
        borderBottom
        revealCurtain
        curtainSpeed="compact"
        innerClassName="px-6 py-16 sm:px-10 lg:py-20"
      >
        <ScrollReveal
          variant="drop-mask"
          delay={140}
          className="mb-8"
          innerClassName="relative flex flex-wrap items-end justify-between gap-4 pb-5"
        >
          <div>
            <p className="text-text-secondary font-mono text-xs tabular-nums">
              <span className="text-accent-orange">03</span> / {t("archiveNav")}
            </p>
            <h2 className="font-display text-foreground mt-2 text-2xl font-semibold tracking-[-0.015em] sm:text-3xl">
              {t("nextPrevHeading")}
            </h2>
          </div>

          <RetroButton href="/#projects" variant="secondary" size="md">
            <span>{t("allProjects")}</span>
            <RetroArrowUpRight className="size-4" />
          </RetroButton>
          <span
            aria-hidden="true"
            className="section-header-rule bg-border absolute inset-x-0 bottom-0 h-px"
          />
        </ScrollReveal>

        <AdjacentProjectsNav previous={previous} next={next} />
      </SectionFrame>

      {/* Shared Contact / Direct Channels Footer */}
      <FooterSection profile={profile} />
    </main>
  );
}
