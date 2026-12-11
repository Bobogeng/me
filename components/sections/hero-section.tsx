import type { CSSProperties } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import GhostIcon from "@/components/icons/ghost";
import { RetroArrowDownRight } from "@/components/icons/retro-ui-icons";
import { TechIcon } from "@/components/icons/tech-icons";
import { CvDownloadButton } from "@/components/retro/cv-download-button";
import { DitherBackdrop } from "@/components/retro/dither-backdrop";
import {
  ContentRatedBadge,
  MeridianGlobeSvg,
  OrbitalAxisSvg,
  RegistrationStarSvg,
  SpecBarcodeSvg,
} from "@/components/retro/hero-detail-marks";
import { HeroDisciplineTicker, HeroKineticTitle } from "@/components/retro/hero-kinetic-title";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { SectionFrame } from "@/components/retro/section-frame";
import { HeroSocials } from "@/components/sections/hero-socials";
import type { SiteProfile } from "@/lib/content/schema";
import { pickLocaleText } from "@/lib/i18n/locale-text";

interface HeroSectionProps {
  profile: SiteProfile;
}

const CORE_PILLARS = ["NEXT.JS", "LARAVEL", "FLUTTER", "ODOO 19", "TAURI"] as const;

export async function HeroSection({ profile }: HeroSectionProps): Promise<React.JSX.Element> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("portfolio.hero")]);
  return (
    <SectionFrame
      id="top"
      surfaceClassName="bg-background"
      marksBottom
      borderBottom
      outerClassName="pt-16"
      innerClassName="relative flex min-h-[calc(100svh-4rem)] flex-col justify-between"
    >
      {/* Top solid telemetry bezel so availability text always has maximum contrast */}
      <div
        style={{ "--he-delay": "0ms", "--he-dur": "420ms" } as CSSProperties}
        className="hero-enter-drop border-border bg-surface-deep/95 relative z-10 flex flex-wrap items-center justify-between gap-3 border-b px-6 py-2.5 sm:px-10"
      >
        <div className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0 rounded-full" />
          <span className="text-foreground font-mono text-xs">
            {pickLocaleText(locale, profile.availabilityLabel, profile.availabilityLabelId)}
          </span>
        </div>

        <div className="text-muted-foreground hidden items-center gap-2 font-mono text-[11px] tracking-[0.06em] uppercase tabular-nums xl:inline-flex">
          <MeridianGlobeSvg className="text-foreground/45 size-3.5" />
          <span>SYS.01 {"// BAYER 4×4 GRAPHITE"}</span>
        </div>

        <span className="text-text-secondary hidden font-mono text-xs tabular-nums sm:inline">
          {profile.location} · {profile.timezone}
        </span>
      </div>

      {/* Main CRT Viewport housing the live graphite monochrome WebGL Bayer dither shader */}
      <div className="relative flex flex-1 flex-col justify-center overflow-hidden">
        <DitherBackdrop variant="graphite" surface="base" />

        {/* Subtle hardware oscilloscope corner reticle brackets */}
        <span
          aria-hidden="true"
          className="border-foreground/30 pointer-events-none absolute top-4 left-4 z-10 size-3 border-t border-l sm:top-5 sm:left-6"
        />
        <span
          aria-hidden="true"
          className="border-foreground/30 pointer-events-none absolute top-4 right-4 z-10 size-3 border-t border-r sm:top-5 sm:right-6"
        />
        <span
          aria-hidden="true"
          className="border-foreground/30 pointer-events-none absolute bottom-4 left-4 z-10 size-3 border-b border-l sm:bottom-5 sm:left-6"
        />
        <span
          aria-hidden="true"
          className="border-foreground/30 pointer-events-none absolute right-4 bottom-4 z-10 size-3 border-r border-b sm:right-6 sm:bottom-5"
        />

        {/* Editorial Swiss-CRT Split Composition */}
        <div className="relative z-10 grid w-full grid-cols-1 items-center gap-8 px-6 py-9 sm:px-10 lg:grid-cols-[minmax(0,1fr)_188px] lg:gap-10 lg:py-10">
          {/* Left: Identity, Kinetic Dot-Matrix Display Title, Value Statement & Actions */}
          <div className="flex min-w-0 flex-col items-start text-left">
            {/* Identity + Interactive Discipline Ticker */}
            <div
              style={{ "--he-delay": "70ms", "--he-dur": "480ms" } as CSSProperties}
              className="hero-enter-drop flex flex-wrap items-center gap-x-4 gap-y-2"
            >
              <p className="text-text-secondary font-mono text-xs tracking-[0.04em] uppercase sm:text-[13px]">
                {profile.fullName}, {profile.degreeSuffix}
              </p>
              <HeroDisciplineTicker />
            </div>

            {/* Massive Interactive Kinetic Dot-Matrix Display Wordmark */}
            <div
              style={{ "--he-delay": "140ms", "--he-dur": "560ms" } as CSSProperties}
              className="hero-enter-shutter mt-4"
            >
              <HeroKineticTitle text={profile.brandName} />
            </div>

            {/* Sharp Editorial Value Statement (non-repetitive single-line lead above CMS tagline) */}
            <p
              style={{ "--he-delay": "220ms", "--he-dur": "520ms" } as CSSProperties}
              className="hero-enter-drop text-foreground mt-4 max-w-2xl text-lg leading-snug font-medium tracking-[-0.015em] sm:text-[1.35rem]"
            >
              {t("valueLeft")} <span className="text-accent-orange">{"//"}</span> {t("valueRight")}
            </p>

            <p
              style={{ "--he-delay": "285ms", "--he-dur": "520ms" } as CSSProperties}
              className="hero-enter-drop text-text-secondary mt-2.5 max-w-xl text-sm leading-relaxed sm:text-[15px] sm:leading-6"
            >
              {pickLocaleText(locale, profile.tagline, profile.taglineId)}
            </p>

            {/* Primary CTA Cluster + Core Stack Spec Readout */}
            <div
              style={{ "--he-delay": "350ms", "--he-dur": "480ms" } as CSSProperties}
              className="hero-enter-drop mt-7 flex flex-wrap items-center gap-3.5"
            >
              <RetroButton href="#projects" variant="primary" size="lg">
                <span>{t("viewProjects")}</span>
                <RetroArrowDownRight className="size-4" />
              </RetroButton>

              <CvDownloadButton labelKey="hero.downloadCv" variant="secondary" size="lg" />

              <RetroButton href="#contact" variant="secondary" size="lg">
                <span>{t("getInTouch")}</span>
              </RetroButton>
            </div>

            {/* Subtle technical stack footer inside viewport */}
            <div
              style={{ "--he-delay": "425ms", "--he-dur": "440ms" } as CSSProperties}
              className="hero-enter-drop text-muted-foreground mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-[11px] leading-none tracking-[0.06em] uppercase"
            >
              {CORE_PILLARS.map((item, idx) => (
                <span key={item} className="inline-flex items-center gap-3">
                  {idx > 0 ? (
                    <span aria-hidden="true" className="bg-accent-orange/70 size-1 shrink-0" />
                  ) : null}
                  <span className="group/pillar hover:text-foreground inline-flex items-center gap-1.5 transition-colors duration-150">
                    <TechIcon
                      name={item}
                      className="text-foreground/75 group-hover/pillar:text-accent-orange h-3 w-3 shrink-0 transition-colors duration-150"
                    />
                    <span className="translate-y-px leading-none">{item}</span>
                  </span>
                </span>
              ))}
            </div>

            {/* Mobile/Tablet compact packaging stamp row */}
            <div
              style={{ "--he-delay": "465ms", "--he-dur": "440ms" } as CSSProperties}
              className="hero-enter-drop border-border/70 mt-6 flex w-full items-end justify-between gap-4 border-t pt-5 lg:hidden"
            >
              <div className="flex flex-col gap-1.5">
                <SpecBarcodeSvg className="text-foreground/35 h-3.5 w-20" />
                <span className="text-muted-foreground font-mono text-[10px] tracking-[0.08em] uppercase tabular-nums">
                  REV 2026 · 6°S 107°E
                </span>
              </div>
              <ContentRatedBadge className="w-[74px] shrink-0" />
            </div>
          </div>

          {/* Right: Desktop Hardware Packaging Spec Rail + Content Rated By Bobogeng ESRB SVG */}
          <aside
            aria-label="Portfolio rating and technical edition marks"
            style={{ "--he-delay": "240ms", "--he-dur": "600ms" } as CSSProperties}
            className="hero-enter-shutter border-border/75 hidden h-full flex-col items-end justify-between gap-6 border-l py-1 pl-8 lg:flex"
          >
            {/* Upper technical vector marks (converted from E:\Assets Shapes 17/32/59) */}
            <div className="flex w-[104px] flex-col items-end gap-2.5 text-right">
              <div className="text-foreground/45 flex items-center gap-2.5">
                <OrbitalAxisSvg className="retro-orbit-spin size-7" />
                <MeridianGlobeSvg className="size-7" />
              </div>
              <div className="text-muted-foreground -mr-[0.08em] font-mono text-[10px] leading-relaxed tracking-[0.08em] uppercase tabular-nums">
                <p>UNIT {"// BG-01"}</p>
                <p>REV 2021—2026</p>
              </div>
            </div>

            {/* Middle industrial serial barcode detail — locked flush to exact right edge */}
            <div className="flex w-[104px] flex-col items-end gap-1.5">
              <SpecBarcodeSvg className="text-foreground/35 block h-4 w-full" />
              <span className="text-muted-foreground -mr-[0.14em] text-right font-mono text-[9.5px] tracking-[0.14em] uppercase tabular-nums">
                BG-01-395-ID
              </span>
            </div>

            {/* Exact transparent-knockout "PORTFOLIO / CONTENT RATED BY BOBOGENG" SVG */}
            <ContentRatedBadge className="w-[104px]" />
          </aside>
        </div>
      </div>

      {/* Above-the-fold verified statistics strip anchored inside Hero */}
      <div className="border-border bg-surface-deep/95 relative z-10 border-t">
        <ul
          aria-label="Engineering metrics"
          className="divide-border grid grid-cols-2 divide-x divide-y lg:grid-cols-4 lg:divide-y-0"
        >
          {profile.statistics.map((stat, idx) => (
            <li
              key={stat.id}
              style={{ "--he-delay": `${480 + idx * 65}ms`, "--he-dur": "440ms" } as CSSProperties}
              className="hero-enter-drop flex flex-col justify-start gap-2.5 px-5 py-4 sm:px-6"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
                  {stat.index}
                </span>
                <span aria-hidden="true" className="bg-accent-orange/90 size-1.5" />
              </div>

              <div>
                <p className="font-display text-foreground text-3xl leading-none font-semibold tracking-[-0.02em] tabular-nums sm:text-[2.125rem]">
                  <RetroRollingNumber
                    value={stat.value}
                    delayMs={440 + idx * 95}
                    durationMs={960}
                    syncWithBoot
                    triggerOnView={false}
                  />
                  {stat.accentSuffix ? (
                    <span className="text-accent-orange">{stat.accentSuffix}</span>
                  ) : null}
                </p>
                <p className="text-foreground mt-2 text-xs font-medium sm:text-sm">
                  {pickLocaleText(locale, stat.label, stat.labelId)}
                </p>
                <p className="text-text-secondary mt-0.5 font-mono text-[11px]">
                  {pickLocaleText(locale, stat.detail, stat.detailId)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {/* Centered recessed hardware ruler seam */}
        <div aria-hidden="true" className="border-border retro-tick-rule h-1.5 w-full border-t" />
      </div>

      {/* Bottom telemetry bar — 3-track grid keeps social links aligned to exact 50% center */}
      <div
        style={{ "--he-delay": "750ms", "--he-dur": "460ms" } as CSSProperties}
        className="hero-enter-drop border-border bg-surface-deep relative z-10 flex flex-wrap items-center justify-between gap-4 border-t px-6 py-3 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:px-10"
      >
        <div className="inline-flex items-center gap-2.5 justify-self-start leading-none">
          <GhostIcon className="text-accent-orange size-5 shrink-0" />
          <span className="text-text-secondary font-mono text-xs leading-none">
            {profile.domain}
          </span>
        </div>

        <div className="flex items-center justify-self-center">
          <HeroSocials socials={profile.socials} />
        </div>

        <div className="text-muted-foreground hidden items-center gap-2 justify-self-end font-mono text-[11px] leading-none tabular-nums sm:inline-flex">
          <RegistrationStarSvg className="text-foreground/40 size-3.5" />
          <span>6°S 107°E</span>
        </div>
      </div>
    </SectionFrame>
  );
}
