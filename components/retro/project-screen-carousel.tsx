"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import NumberFlow, { continuous } from "@number-flow/react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { RetroImageViewer } from "@/components/retro/retro-image-viewer";
import { RetroMediaLoader } from "@/components/retro/retro-media-loader";
import { RetroPanel } from "@/components/retro/retro-panel";
import type { PortfolioProject, ProjectGalleryItem } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

interface ProjectScreenCarouselProps {
  project: PortfolioProject;
}

interface PlaceholderSlideSpec {
  slot: string;
  label: string;
  title: string;
  description: string;
  resolution: string;
  aspect: string;
  filename: string;
  format: string;
}

type CrtGlitchLevel = "idle" | "bzt" | "surge" | "burst";
type SwitchMode = "crt" | "drag";
type TimerPhase = "tick" | "rewind" | "prime";

const AUTOPLAY_DURATION_MS = 5500;
const AUTOPLAY_MAX_TENTHS = Math.round(AUTOPLAY_DURATION_MS / 100);
const REWIND_DURATION_MS = 480;
const PRIME_DURATION_MS = 340;
const BZT_LEAD_MS = 1100;
const SURGE_LEAD_MS = 480;
const CRT_SWAP_MIDPOINT_MS = 115;
const CRT_BURST_TOTAL_MS = 380;
const DRAG_ACTIVATION_PX = 6;
const DRAG_COMMIT_RATIO = 0.16;
const FLICK_VELOCITY_PX_MS = 0.35;

const NUMBER_FLOW_PLUGINS = [continuous];
const NUMBER_FLOW_FORMAT = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
} as const;
const NUMBER_FLOW_TIMINGS: Record<TimerPhase, EffectTiming> = {
  tick: { duration: 150, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  rewind: { duration: REWIND_DURATION_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  prime: { duration: PRIME_DURATION_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
};
const NUMBER_FLOW_TRANSFORM_TIMING: EffectTiming = {
  duration: 240,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};
const NUMBER_FLOW_OPACITY_TIMING: EffectTiming = {
  duration: 160,
  easing: "ease-out",
};

/** Fractal static grain SVG data URI for authentic analog CRT snow during interference/bursts. */
const CRT_STATIC_NOISE_BG =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.92' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/**
 * 8 asymmetric horizontal CRT scan-tear bands that fracture independently left & right
 * over pitch black with signal-loss dropouts (upgraded from OnTable's 6 equal slices).
 */
const CRT_FRACTURE_BANDS = [
  { clip: "inset(0% 0 88.5% 0)", anim: "crt-tv-band-1", tint: false },
  { clip: "inset(11% 0 74% 0)", anim: "crt-tv-band-2", tint: true },
  { clip: "inset(25.5% 0 62.5% 0)", anim: "crt-tv-band-3", tint: false },
  { clip: "inset(37% 0 46% 0)", anim: "crt-tv-band-4", tint: true },
  { clip: "inset(53.5% 0 34.5% 0)", anim: "crt-tv-band-5", tint: false },
  { clip: "inset(65% 0 21% 0)", anim: "crt-tv-band-6", tint: true },
  { clip: "inset(78.5% 0 10.5% 0)", anim: "crt-tv-band-7", tint: false },
  { clip: "inset(89% 0 0% 0)", anim: "crt-tv-band-8", tint: false },
] as const;

function ChevronIcon({ direction }: { direction: "left" | "right" }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className="size-4"
    >
      <path d={direction === "left" ? "M10 3.5L5.5 8L10 12.5" : "M6 3.5L10.5 8L6 12.5"} />
    </svg>
  );
}

function ExpandIcon({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      <path d="M2.5 6V2.5H6M10 2.5H13.5V6M13.5 10V13.5H10M6 13.5H2.5V10" />
    </svg>
  );
}

/**
 * WAAPI-powered continuous directional rolling seconds readout (@number-flow/react).
 * Rolls downward smoothly across 0 <-> 9 boundaries without reverse jumps and synchronizes
 * with the segmented LED bar rewind on hover.
 */
function RollingSeconds({
  tenths,
  phase,
}: {
  tenths: number;
  phase: TimerPhase;
}): React.JSX.Element {
  const safeTenths = Math.max(0, Math.min(99, Math.round(tenths)));
  const value = safeTenths / 10;
  const formatted = value.toFixed(1);
  return (
    <span
      data-rolling-seconds={formatted}
      className="inline-flex min-w-[3.4ch] items-center justify-end leading-none tabular-nums"
    >
      <NumberFlow
        value={value}
        locales="en-US"
        format={NUMBER_FLOW_FORMAT}
        suffix="s"
        plugins={NUMBER_FLOW_PLUGINS}
        spinTiming={NUMBER_FLOW_TIMINGS[phase]}
        transformTiming={NUMBER_FLOW_TRANSFORM_TIMING}
        opacityTiming={NUMBER_FLOW_OPACITY_TIMING}
        respectMotionPreference={false}
        willChange
        style={
          {
            "--number-flow-mask-height": "0.14em",
            "--number-flow-mask-width": "0.15em",
          } as React.CSSProperties
        }
        className="leading-none"
      />
    </span>
  );
}

function buildPlaceholderSlides(project: PortfolioProject): PlaceholderSlideSpec[] {
  const highlights = project.highlights ?? [];
  const isMobile = project.category === "Mobile";

  return [
    {
      slot: "01",
      label: "PRIMARY OVERVIEW",
      title: highlights[0]?.title ?? `${project.title} — Primary Screen`,
      description:
        highlights[0]?.detail ??
        "Hero overview screenshot showing the primary interface or live dashboard.",
      resolution: "1920 × 1080 px",
      aspect: "16:9 LANDSCAPE",
      filename: `/images/projects/${project.slug}/screen-01.webp`,
      format: "WebP / PNG · < 350 KB",
    },
    {
      slot: "02",
      label: "CORE WORKFLOW",
      title: highlights[1]?.title ?? "Core Workflow & Feature View",
      description:
        highlights[1]?.detail ??
        "Secondary screenshot showcasing key workflows, approvals, or data views.",
      resolution: "1920 × 1080 px",
      aspect: "16:9 LANDSCAPE",
      filename: `/images/projects/${project.slug}/screen-02.webp`,
      format: "WebP / PNG · < 350 KB",
    },
    {
      slot: "03",
      label: isMobile ? "MULTI-SCREEN COMPOSITE" : "DETAIL / SYSTEM VIEW",
      title: highlights[2]?.title ?? "Reporting, Mobile, or Architecture View",
      description:
        highlights[2]?.detail ??
        (isMobile
          ? "Composite 3-phone showcase on 16:9 dark canvas (or 1080 × 1920 px portrait screens)."
          : "Detail screen, analytics view, or deployment / admin configuration state."),
      resolution: isMobile ? "1920 × 1080 px (or 3× 1080×1920)" : "1920 × 1080 px",
      aspect: isMobile ? "16:9 COMPOSITE" : "16:9 LANDSCAPE",
      filename: `/images/projects/${project.slug}/screen-03.webp`,
      format: "WebP / PNG · < 350 KB",
    },
  ];
}

/**
 * Interactive GPU-accelerated looping placeholder carousel displayed for NDA
 * projects without public UI screenshots, matching the left-anchored segmented LED VU bar.
 */
function PlaceholderScreenCarousel({ project }: { project: PortfolioProject }): React.JSX.Element {
  const slides = useMemo(() => buildPlaceholderSlides(project), [project]);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);

  const dragRef = useRef({
    down: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
  });

  const safeIndex = ((activeIndex % slides.length) + slides.length) % slides.length;
  const activeSlide = slides[safeIndex];
  const progressScale = (safeIndex + 1) / slides.length;

  const goToSlide = useCallback(
    (idx: number) => {
      const wrapped = ((idx % slides.length) + slides.length) % slides.length;
      setActiveIndex(wrapped);
    },
    [slides.length]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const now = performance.now();
    dragRef.current = {
      down: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: now,
      velocity: 0,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!dragRef.current.down || e.pointerId !== dragRef.current.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const now = performance.now();
    const dt = Math.max(1, now - dragRef.current.lastTime);
    dragRef.current.velocity = (e.clientX - dragRef.current.lastX) / dt;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastTime = now;

    if (Math.abs(dx) > DRAG_ACTIVATION_PX && !dragRef.current.moved) {
      dragRef.current.moved = true;
      setDragging(true);
    }
    if (!dragRef.current.moved) return;

    const atStartPull = safeIndex === 0 && dx > 0;
    const atEndPull = safeIndex === slides.length - 1 && dx < 0;
    setDragOffset(atStartPull || atEndPull ? dx * 0.42 : dx);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!dragRef.current.down || e.pointerId !== dragRef.current.pointerId) return;
    const hadMoved = dragRef.current.moved;
    const rawDx = e.clientX - dragRef.current.startX;
    const velocity = dragRef.current.velocity;
    dragRef.current.down = false;
    dragRef.current.moved = false;
    setDragging(false);
    setDragOffset(0);

    if (!hadMoved) return;
    const width = viewportRef.current?.clientWidth || 600;
    const threshold = width * DRAG_COMMIT_RATIO;

    if (rawDx < -threshold || velocity < -FLICK_VELOCITY_PX_MS) {
      goToSlide(safeIndex + 1);
    } else if (rawDx > threshold || velocity > FLICK_VELOCITY_PX_MS) {
      goToSlide(safeIndex - 1);
    }
  };

  return (
    <div id="screens" className="scroll-mt-24 space-y-5">
      <RetroPanel
        chamfer="lg"
        footerRule
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>
              PLACEHOLDER DECK {"// SLOT "}
              {activeSlide.slot}/{String(slides.length).padStart(2, "0")}
            </span>
          </>
        }
        headerRight={
          <span className="text-accent-orange hidden font-mono text-[10px] uppercase tabular-nums sm:inline">
            ENTERPRISE · NDA ARCHITECTURE SLOTS
          </span>
        }
      >
        <div
          role="group"
          aria-roledescription="carousel"
          aria-label={`${project.title} screenshot placeholder slots`}
          className="bg-surface-deep relative"
        >
          <div
            ref={viewportRef}
            tabIndex={0}
            data-retro-grab="true"
            data-retro-dragging={dragging ? "true" : undefined}
            onDragStart={(e) => e.preventDefault()}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                goToSlide(safeIndex - 1);
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                goToSlide(safeIndex + 1);
              }
            }}
            className="focus-visible:ring-accent-orange touch-pan-y overflow-hidden outline-none select-none focus-visible:ring-2 focus-visible:ring-inset"
          >
            <div
              style={{
                transform: `translate3d(calc(-${safeIndex * 100}% + ${dragOffset}px), 0, 0)`,
                transition: dragging ? "none" : "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="flex w-full will-change-transform"
            >
              {slides.map((slide) => (
                <div
                  key={slide.slot}
                  aria-roledescription="slide"
                  aria-label={`Placeholder slot ${slide.slot} of ${slides.length}`}
                  className="relative flex min-h-[340px] w-full shrink-0 items-center justify-center overflow-hidden px-4 py-11 sm:aspect-[16/9] sm:min-h-0 sm:p-10"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, rgba(245, 240, 230, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(245, 240, 230, 0.055) 1px, transparent 1px)",
                      backgroundSize: "24px 24px",
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="bg-border/60 pointer-events-none absolute inset-x-0 top-1/2 h-px"
                  />
                  <span
                    aria-hidden="true"
                    className="bg-border/60 pointer-events-none absolute inset-y-0 left-1/2 w-px"
                  />
                  <div
                    aria-hidden="true"
                    className="border-border-strong/55 pointer-events-none absolute inset-3 border border-dashed sm:inset-8"
                  />
                  <div
                    aria-hidden="true"
                    className="crt-scanlines-subtle pointer-events-none absolute inset-0 opacity-45"
                  />

                  <div className="border-border-strong bg-surface-deep/95 relative z-10 w-full max-w-lg border p-4 shadow-[4px_4px_0px_#060504] sm:p-6">
                    <div className="border-border flex flex-wrap items-center justify-between gap-2 border-b pb-2 font-mono text-[10px] tracking-[0.06em] uppercase tabular-nums sm:pb-2.5">
                      <span className="text-accent-orange inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className="bg-accent-orange size-1.5" />
                        <span>
                          SLOT {slide.slot} {"// "}
                          {slide.label}
                        </span>
                      </span>
                      <span className="text-text-secondary">{slide.aspect}</span>
                    </div>

                    <p className="font-display text-foreground mt-3 text-lg font-semibold tracking-[-0.015em] sm:mt-3.5 sm:text-2xl">
                      {slide.resolution}
                    </p>
                    <p className="text-foreground mt-1.5 text-sm font-medium">{slide.title}</p>
                    <p className="text-text-secondary mt-1 line-clamp-3 text-xs leading-5 sm:line-clamp-2">
                      {slide.description}
                    </p>

                    <div className="border-border bg-card/85 mt-3.5 grid grid-cols-1 gap-2 border px-3 py-2 font-mono text-[10px] sm:mt-4 sm:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                      <div className="min-w-0">
                        <span className="text-muted-foreground block uppercase">TARGET PATH</span>
                        <span className="text-accent-orange block leading-relaxed break-all">
                          {slide.filename}
                        </span>
                      </div>
                      <div className="sm:text-right">
                        <span className="text-muted-foreground block uppercase">
                          FORMAT &amp; SIZE
                        </span>
                        <span className="text-foreground block leading-relaxed">
                          {slide.format}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="text-muted-foreground pointer-events-none absolute top-4 left-5 font-mono text-[9px] uppercase tabular-nums sm:top-10 sm:left-11 sm:text-[10px]">
                    SAFE AREA · 16:9
                  </span>
                  <span className="text-muted-foreground pointer-events-none absolute right-5 bottom-4 font-mono text-[9px] uppercase tabular-nums sm:right-11 sm:bottom-10 sm:text-[10px]">
                    {project.slug}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => goToSlide(safeIndex - 1)}
            aria-label="Previous placeholder slot"
            className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-1/2 left-4 z-20 hidden size-9 -translate-y-1/2 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 sm:inline-flex"
          >
            <ChevronIcon direction="left" />
          </button>
          <button
            type="button"
            onClick={() => goToSlide(safeIndex + 1)}
            aria-label="Next placeholder slot"
            className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-1/2 right-4 z-20 hidden size-9 -translate-y-1/2 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 sm:inline-flex"
          >
            <ChevronIcon direction="right" />
          </button>

          {/* Left-anchored Segmented Vintage LED/VU Progress Meter (Careers LED style) */}
          <div
            aria-hidden="true"
            className="border-border bg-surface-deep relative h-2.5 w-full overflow-hidden border-t"
          >
            <span className="bg-foreground/[0.08] pointer-events-none absolute inset-0" />
            <span
              className="bg-accent-orange pointer-events-none absolute inset-0 z-10 origin-left shadow-[0_0_10px_rgba(255,102,0,0.45)] transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
              style={{ transform: `scaleX(${progressScale})` }}
            />
            <span className="retro-meter-mask pointer-events-none absolute inset-0 z-20" />
          </div>

          <div className="border-border bg-surface-deep flex flex-wrap items-center justify-between gap-4 border-t px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="text-foreground truncate font-mono text-xs">
                {activeSlide.slot} {"// "}
                {activeSlide.title}
              </p>
              <p className="text-muted-foreground mt-0.5 font-mono text-[10px] uppercase tabular-nums">
                PLACEHOLDER {String(safeIndex + 1).padStart(2, "0")} OF{" "}
                {String(slides.length).padStart(2, "0")} · NDA REDACTED INTERFACE
              </p>
            </div>

            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
              <div className="flex items-center gap-2">
                {slides.map((slide, idx) => {
                  const selected = idx === safeIndex;
                  return (
                    <button
                      key={slide.slot}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-pressed={selected}
                      className={cn(
                        "flex h-10 w-14 shrink-0 cursor-pointer flex-col items-center justify-center border font-mono transition-colors duration-150 sm:w-16",
                        selected
                          ? "border-accent-orange bg-accent-orange/12 text-accent-orange"
                          : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground"
                      )}
                    >
                      <span className="text-[10px] font-medium tabular-nums">{slide.slot} </span>
                      <span
                        className={cn(
                          "text-[8px] uppercase",
                          selected ? "text-foreground/85" : "text-muted-foreground"
                        )}
                      >
                        16:9
                      </span>
                      <span className="sr-only"> — {slide.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  onClick={() => goToSlide(safeIndex - 1)}
                  aria-label="Previous placeholder slot"
                  className="border-border-strong bg-card text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex size-10 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2"
                >
                  <ChevronIcon direction="left" />
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(safeIndex + 1)}
                  aria-label="Next placeholder slot"
                  className="border-border-strong bg-card text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex size-10 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2"
                >
                  <ChevronIcon direction="right" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </RetroPanel>

      <dl
        aria-label="Required screenshot dimensions"
        className="border-border bg-card/75 divide-border grid grid-cols-1 divide-y border font-mono text-[11px] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        <div className="px-4 py-3">
          <dt className="text-muted-foreground text-[10px] uppercase">CARD COVER / SHOTS</dt>
          <dd className="text-foreground mt-1 tabular-nums">1600 × 1000 px (16:10)</dd>
        </div>
        <div className="px-4 py-3">
          <dt className="text-muted-foreground text-[10px] uppercase">GALLERY SCREENS (3–5×)</dt>
          <dd className="text-accent-orange mt-1 tabular-nums">1920 × 1080 px (16:9)</dd>
        </div>
        <div className="px-4 py-3">
          <dt className="text-muted-foreground text-[10px] uppercase">OG SOCIAL BANNER</dt>
          <dd className="text-foreground mt-1 tabular-nums">1200 × 630 px (AUTO)</dd>
        </div>
      </dl>
    </div>
  );
}

/**
 * High-craft CRT Screenshot Carousel for project detail pages:
 * - Single unified 1-line Segmented Vintage LED/VU Progress Bar (Careers LED mask):
 *   • Left-anchored full Amber slide progress (`0% -> (idx + 1)/count`)
 *   • Autoplay idle LED fill marching behind/across the amber bar (`0% -> 100%`)
 *   • On hover/pause, smoothly rewinds autoplay progress back to `0%` AND rolls the
 *     mechanical odometer seconds readout (`RollingSeconds`) smoothly back to `0.0s`
 * - Upgraded 2-stage Broken-CRT Analog TV Signal Transition (escalating idle -> bzt ->
 *   surge -> 8-band asymmetric horizontal tear + dual Amber/Cyan phosphor convergence split
 *   + blackout pulse + horizontal amber sync beam + stepped static snow + vertical lock-in
 *   + CH-0X // SIGNAL LOCK OSD stamp)
 * - Live 1:1 GPU `translate3d` smooth drag with velocity-aware gliding release & seamless
 *   infinite looping across arrows, keyboard, thumbnails, and fullscreen inspect viewer
 */
export function ProjectScreenCarousel({ project }: ProjectScreenCarouselProps): React.JSX.Element {
  const locale = useLocale();
  const isId = locale === "id";
  const images = useMemo<ProjectGalleryItem[]>(() => {
    if (project.gallery.length > 0) return [...project.gallery];
    const items: ProjectGalleryItem[] = [];
    if (project.shots) {
      items.push(
        { src: project.shots.front, alt: `${project.title} — primary screenshot` },
        { src: project.shots.back, alt: `${project.title} — secondary screenshot` }
      );
      return items;
    }
    if (project.previewImage) {
      items.push({
        src: project.previewImage,
        alt: project.previewImageAlt ?? project.title,
      });
    }
    return items;
  }, [
    project.gallery,
    project.previewImage,
    project.previewImageAlt,
    project.shots,
    project.title,
  ]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const timerBarRef = useRef<HTMLSpanElement | null>(null);
  const timerSheenRef = useRef<HTMLSpanElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [visualIndex, setVisualIndex] = useState(0);
  const [switchMode, setSwitchMode] = useState<SwitchMode>("crt");
  const [burstActive, setBurstActive] = useState(false);
  const [burstId, setBurstId] = useState(0);
  const [lockInId, setLockInId] = useState(0);
  const [preGlitchLevel, setPreGlitchLevel] = useState<Exclude<CrtGlitchLevel, "burst">>("idle");
  const [loadedSrcs, setLoadedSrcs] = useState<Record<string, string>>({});
  const [thumbLoaded, setThumbLoaded] = useState<Record<string, boolean>>({});

  const [viewerOpen, setViewerOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(720);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(true);
  const [docHidden, setDocHidden] = useState(false);
  const [displayTenths, setDisplayTenths] = useState(AUTOPLAY_MAX_TENTHS);
  const [timerPhase, setTimerPhase] = useState<TimerPhase>("tick");

  const activeIndexRef = useRef(0);
  const isPausedRef = useRef(false);
  const elapsedRef = useRef(0);
  const displayTenthsRef = useRef(AUTOPLAY_MAX_TENTHS);
  const suppressClickRef = useRef(false);
  const swapTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const dragRef = useRef({
    down: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
  });

  const count = images.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const visualSafeIndex = count > 0 ? ((visualIndex % count) + count) % count : 0;

  const canAutoplay = count > 1;
  const isPaused = hovered || dragging || viewerOpen || !inView || docHidden;
  const isAutoplayActive = canAutoplay && !isPaused;

  useEffect(() => {
    activeIndexRef.current = safeIndex;
  }, [safeIndex]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const setTimerScale = useCallback((ratio: number) => {
    const clamped = Math.max(0, Math.min(1, ratio));
    const tx = `scaleX(${clamped})`;
    if (timerBarRef.current) timerBarRef.current.style.transform = tx;
    if (timerSheenRef.current) timerSheenRef.current.style.transform = tx;
  }, []);

  const clearCrtTimers = useCallback(() => {
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearCrtTimers();
  }, [clearCrtTimers]);

  const resetAutoplayTimer = useCallback(() => {
    elapsedRef.current = 0;
    setTimerScale(0);
    setPreGlitchLevel("idle");
    const targetTenths = isPausedRef.current ? 0 : AUTOPLAY_MAX_TENTHS;
    setTimerPhase(isPausedRef.current ? "rewind" : "prime");
    displayTenthsRef.current = targetTenths;
    setDisplayTenths(targetTenths);
  }, [setTimerScale]);

  /**
   * Triggers the 2-stage Broken-CRT Analog TV channel switch:
   * 0–115ms: Outgoing slide fractures into 8 horizontal bands + dual phosphor split + sync beam
   * 115–380ms: Incoming channel snaps into place with vertical phosphor lock-in + CH-0X OSD stamp
   */
  const switchWithCrt = useCallback(
    (idx: number) => {
      if (count === 0) return;
      const wrapped = ((idx % count) + count) % count;
      if (wrapped === activeIndexRef.current && !burstActive) {
        resetAutoplayTimer();
        return;
      }

      clearCrtTimers();
      activeIndexRef.current = wrapped;
      setSwitchMode("crt");
      setActiveIndex(wrapped);
      setBurstActive(true);
      setBurstId((prev) => prev + 1);
      resetAutoplayTimer();

      swapTimerRef.current = window.setTimeout(() => {
        setVisualIndex(wrapped);
        setLockInId((prev) => prev + 1);
        swapTimerRef.current = null;
      }, CRT_SWAP_MIDPOINT_MS);

      burstTimerRef.current = window.setTimeout(() => {
        setBurstActive(false);
        burstTimerRef.current = null;
      }, CRT_BURST_TOTAL_MS);
    },
    [burstActive, clearCrtTimers, count, resetAutoplayTimer]
  );

  /**
   * Smooth GPU drag-commit transition for adjacent slides so dragging glides seamlessly
   * from the exact pointer release offset without clipping.
   */
  const switchWithDrag = useCallback(
    (idx: number) => {
      if (count === 0) return;
      const wrapped = ((idx % count) + count) % count;
      clearCrtTimers();
      activeIndexRef.current = wrapped;
      setBurstActive(false);
      setSwitchMode("drag");
      setActiveIndex(wrapped);
      setVisualIndex(wrapped);
      resetAutoplayTimer();
    },
    [clearCrtTimers, count, resetAutoplayTimer]
  );

  /* Track cached SSR slides immediately on hydration so loaders never stall */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const raf = window.requestAnimationFrame(() => {
      const imgs = vp.querySelectorAll<HTMLImageElement>("img[data-carousel-slide-src]");
      const updates: Record<string, string> = {};
      imgs.forEach((img) => {
        const key = img.dataset.carouselSlideSrc;
        if (key && img.complete && img.naturalWidth > 0) {
          updates[key] = img.currentSrc || key;
        }
      });
      if (Object.keys(updates).length > 0) {
        setLoadedSrcs((prev) => ({ ...updates, ...prev }));
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [images]);

  /* Track carousel viewport visibility so autoplay runs only while on screen */
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /* Pause cleanly when browser tab is backgrounded */
  useEffect(() => {
    const onVisibility = (): void => setDocHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  /* Derived CRT interference level: cleanly drops bzt/surge to idle on hover/drag without effect cascades */
  const effectiveGlitchLevel: CrtGlitchLevel = dragging
    ? "idle"
    : burstActive
      ? "burst"
      : isAutoplayActive
        ? preGlitchLevel
        : "idle";
  const isGlitching = effectiveGlitchLevel !== "idle";

  /**
   * Unified 60fps Autoplay & Hover-Rewind Clock:
   * - Paused (hover/drag/lightbox): triggers ONE unbroken WAAPI NumberFlow continuous spin
   *   down to `0.0s` (`480ms`) synchronized with smooth eased LED bar drain back to `0%`.
   * - Active (idle): primes smoothly `0.0s -> 5.5s` via WAAPI (`340ms`) when returning from
   *   hover, then counts down cleanly (`100ms` ticks) while escalating `bzt -> surge -> burst`.
   */
  useEffect(() => {
    if (!canAutoplay) return;

    let rafId = 0;

    if (!isAutoplayActive) {
      const startElapsed = elapsedRef.current;
      const startTenths = displayTenthsRef.current;
      if (startElapsed <= 0 && startTenths <= 0) return;

      let triggeredRoll = false;
      const startTime = performance.now();
      const rewindTick = (now: number): void => {
        if (!triggeredRoll) {
          triggeredRoll = true;
          setTimerPhase("rewind");
          if (displayTenthsRef.current !== 0) {
            displayTenthsRef.current = 0;
            setDisplayTenths(0);
          }
        }

        const t = Math.min(1, (now - startTime) / REWIND_DURATION_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextElapsed = startElapsed * (1 - eased);
        elapsedRef.current = nextElapsed;
        setTimerScale(nextElapsed / AUTOPLAY_DURATION_MS);

        if (t < 1) {
          rafId = window.requestAnimationFrame(rewindTick);
        } else {
          elapsedRef.current = 0;
          setTimerScale(0);
        }
      };

      rafId = window.requestAnimationFrame(rewindTick);
      return () => window.cancelAnimationFrame(rafId);
    }

    const needsPrime = displayTenthsRef.current < AUTOPLAY_MAX_TENTHS;
    const primeStartElapsed = elapsedRef.current;
    const primeStartTime = performance.now();
    let triggeredPrime = false;
    let priming = needsPrime;
    let switchedToTick = false;
    let lastNow = performance.now();

    const activeTick = (now: number): void => {
      if (priming) {
        if (!triggeredPrime) {
          triggeredPrime = true;
          setTimerPhase("prime");
          if (displayTenthsRef.current !== AUTOPLAY_MAX_TENTHS) {
            displayTenthsRef.current = AUTOPLAY_MAX_TENTHS;
            setDisplayTenths(AUTOPLAY_MAX_TENTHS);
          }
        }

        const t = Math.min(1, (now - primeStartTime) / PRIME_DURATION_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextElapsed = primeStartElapsed * (1 - eased);
        elapsedRef.current = nextElapsed;
        setTimerScale(nextElapsed / AUTOPLAY_DURATION_MS);

        if (t >= 1) {
          priming = false;
          switchedToTick = true;
          setTimerPhase("tick");
          elapsedRef.current = 0;
          setTimerScale(0);
          lastNow = now;
        }

        rafId = window.requestAnimationFrame(activeTick);
        return;
      }

      const dt = Math.min(100, Math.max(0, now - lastNow));
      lastNow = now;
      elapsedRef.current += dt;

      const remaining = AUTOPLAY_DURATION_MS - elapsedRef.current;
      if (remaining <= 0) {
        switchedToTick = false;
        switchWithCrt((activeIndexRef.current + 1) % count);
        lastNow = performance.now();
      } else {
        setTimerScale(elapsedRef.current / AUTOPLAY_DURATION_MS);

        const nextPre: Exclude<CrtGlitchLevel, "burst"> =
          remaining <= SURGE_LEAD_MS ? "surge" : remaining <= BZT_LEAD_MS ? "bzt" : "idle";
        setPreGlitchLevel((prev) => (prev === nextPre ? prev : nextPre));

        const nextTenths = Math.max(1, Math.ceil(remaining / 100));
        if (nextTenths !== displayTenthsRef.current) {
          if (!switchedToTick) {
            switchedToTick = true;
            setTimerPhase("tick");
          }
          displayTenthsRef.current = nextTenths;
          setDisplayTenths(nextTenths);
        }
      }

      rafId = window.requestAnimationFrame(activeTick);
    };

    rafId = window.requestAnimationFrame(activeTick);
    return () => window.cancelAnimationFrame(rafId);
  }, [canAutoplay, count, isAutoplayActive, setTimerScale, switchWithCrt]);

  if (count === 0) {
    return <PlaceholderScreenCarousel project={project} />;
  }

  const activeImage = images[safeIndex];
  const visualImage = images[visualSafeIndex] ?? activeImage;
  const bandImageSrc = visualImage ? (loadedSrcs[visualImage.src] ?? visualImage.src) : "";

  /* Left-anchored full slide progress scale (1/N .. N/N) tracking drag 1:1 */
  const liveFloatIndex = dragging
    ? Math.min(count - 1, Math.max(0, safeIndex - dragOffset / Math.max(1, viewportWidth)))
    : safeIndex;
  const slideProgressScale = (liveFloatIndex + 1) / count;

  const glitchAmp =
    effectiveGlitchLevel === "burst" ? 1.55 : effectiveGlitchLevel === "surge" ? 1.05 : 0.52;
  const bandDuration =
    effectiveGlitchLevel === "burst"
      ? "0.22s"
      : effectiveGlitchLevel === "surge"
        ? "0.34s"
        : "0.72s";
  const staticOpacity =
    effectiveGlitchLevel === "burst"
      ? "opacity-55"
      : effectiveGlitchLevel === "surge"
        ? "opacity-28"
        : effectiveGlitchLevel === "bzt"
          ? "opacity-12"
          : "opacity-[0.025]";

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (count <= 1) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const now = performance.now();
    setViewportWidth(viewportRef.current?.clientWidth || 720);
    dragRef.current = {
      down: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: now,
      velocity: 0,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!dragRef.current.down || e.pointerId !== dragRef.current.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const now = performance.now();
    const dt = Math.max(1, now - dragRef.current.lastTime);
    dragRef.current.velocity = (e.clientX - dragRef.current.lastX) / dt;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastTime = now;

    if (Math.abs(dx) > DRAG_ACTIVATION_PX && !dragRef.current.moved) {
      dragRef.current.moved = true;
      clearCrtTimers();
      setBurstActive(false);
      setSwitchMode("drag");
      setVisualIndex(safeIndex);
      setDragging(true);
    }
    if (!dragRef.current.moved) return;

    /* Tactile rubber-band feel only when pulling past edge slides */
    const atStartPull = safeIndex === 0 && dx > 0;
    const atEndPull = safeIndex === count - 1 && dx < 0;
    setDragOffset(atStartPull || atEndPull ? dx * 0.42 : dx);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!dragRef.current.down || e.pointerId !== dragRef.current.pointerId) return;
    const hadMoved = dragRef.current.moved;
    const rawDx = e.clientX - dragRef.current.startX;
    const velocity = dragRef.current.velocity;
    dragRef.current.down = false;
    dragRef.current.moved = false;
    setDragging(false);
    setDragOffset(0);

    if (!hadMoved) return;
    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 60);

    const width = viewportRef.current?.clientWidth || 720;
    const threshold = width * DRAG_COMMIT_RATIO;

    if (rawDx < -threshold || velocity < -FLICK_VELOCITY_PX_MS) {
      /* Wrapping past last slide uses CRT channel cut; adjacent slides glide smoothly */
      if (safeIndex === count - 1) {
        switchWithCrt(0);
      } else {
        switchWithDrag(safeIndex + 1);
      }
    } else if (rawDx > threshold || velocity > FLICK_VELOCITY_PX_MS) {
      if (safeIndex === 0) {
        switchWithCrt(count - 1);
      } else {
        switchWithDrag(safeIndex - 1);
      }
    }
  };

  return (
    <div id="screens" ref={rootRef} className="scroll-mt-24">
      <RetroPanel
        chamfer="lg"
        footerRule
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>
              DECK {"// SCREEN "}
              {String(safeIndex + 1).padStart(2, "0")}/{String(count).padStart(2, "0")}
            </span>
          </>
        }
        headerRight={
          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tabular-nums">
            {canAutoplay && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 transition-colors duration-200",
                  effectiveGlitchLevel === "burst" || effectiveGlitchLevel === "surge"
                    ? "text-accent-orange"
                    : hovered
                      ? "text-accent-orange"
                      : "text-muted-foreground"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 shrink-0 transition-colors duration-200",
                    hovered || effectiveGlitchLevel === "burst" || effectiveGlitchLevel === "surge"
                      ? "bg-accent-orange"
                      : "bg-status-positive"
                  )}
                />
                {effectiveGlitchLevel === "burst" ? (
                  <span>SYNC // CH-{String(safeIndex + 1).padStart(2, "0")}</span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <span>{hovered ? "HOLD ·" : "AUTO ·"}</span>
                    <RollingSeconds tenths={displayTenths} phase={timerPhase} />
                  </span>
                )}
              </span>
            )}
            <span className="text-muted-foreground hidden sm:inline">
              DRAG OR ARROWS · CLICK TO ZOOM
            </span>
          </div>
        }
      >
        <div
          role="group"
          aria-roledescription="carousel"
          aria-label={`${project.title} screenshots`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="bg-surface-deep relative"
        >
          {/* Main CRT monitor viewport: smooth GPU drag + upgraded Broken-CRT channel transitions */}
          <div
            ref={viewportRef}
            tabIndex={0}
            data-crt-screen=""
            data-crt-glitch={effectiveGlitchLevel}
            data-retro-grab={count > 1 ? "true" : undefined}
            data-retro-dragging={dragging ? "true" : undefined}
            style={{ "--crt-glitch-amp": glitchAmp } as React.CSSProperties}
            onDragStart={(e) => e.preventDefault()}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                switchWithCrt(safeIndex - 1);
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                switchWithCrt(safeIndex + 1);
              }
            }}
            onClickCapture={(e) => {
              if (suppressClickRef.current) {
                e.preventDefault();
                e.stopPropagation();
                suppressClickRef.current = false;
              }
            }}
            className="focus-visible:ring-accent-orange relative touch-pan-y overflow-hidden bg-[#060504] outline-none select-none focus-visible:ring-2 focus-visible:ring-inset"
          >
            {/* Subtle 24px technical drafting grid behind uncropped screenshots */}
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 transition-opacity duration-150",
                isGlitching ? "opacity-10" : "opacity-30"
              )}
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(245, 240, 230, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(245, 240, 230, 0.06) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />

            {/* Base GPU-translated slide track — hidden only while 8 fractured CRT bands tear over black */}
            <div
              key={`lock-${lockInId}`}
              className={cn(
                "w-full",
                lockInId > 0 && switchMode === "crt" && "crt-tv-lock-in",
                isGlitching && "opacity-0"
              )}
            >
              <div
                style={{
                  transform: `translate3d(calc(-${visualSafeIndex * 100}% + ${dragOffset}px), 0, 0)`,
                  transition:
                    dragging || switchMode === "crt"
                      ? "none"
                      : "transform 440ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="flex w-full will-change-transform"
              >
                {images.map((item, idx) => (
                  <div
                    key={`${item.src}-${idx}`}
                    aria-roledescription="slide"
                    aria-label={`Screen ${idx + 1} of ${count}`}
                    onClick={() => {
                      if (suppressClickRef.current) return;
                      setActiveIndex(idx);
                      setVisualIndex(idx);
                      setViewerOpen(true);
                    }}
                    className="relative flex aspect-[16/10] w-full shrink-0 cursor-pointer items-center justify-center overflow-hidden"
                  >
                    <RetroMediaLoader
                      visible={!loadedSrcs[item.src]}
                      variant="stage"
                      label={`BUFFERING SCREEN ${String(idx + 1).padStart(2, "0")}`}
                      sublabel="CRT DECK // SYNCHRONIZING FEED"
                    />
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      priority={idx === 0}
                      loading="eager"
                      sizes="(max-width: 1152px) 100vw, 1100px"
                      draggable={false}
                      data-carousel-slide-src={item.src}
                      onLoad={(e) => {
                        const resolved = e.currentTarget.currentSrc || item.src;
                        setLoadedSrcs((prev) =>
                          prev[item.src] === resolved ? prev : { ...prev, [item.src]: resolved }
                        );
                      }}
                      onError={() => {
                        setLoadedSrcs((prev) =>
                          prev[item.src] ? prev : { ...prev, [item.src]: item.src }
                        );
                      }}
                      className={cn(
                        "object-contain transition-opacity duration-320 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        loadedSrcs[item.src] ? "opacity-100" : "opacity-0"
                      )}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Upgraded 8-band asymmetric CRT fracture slices tearing left & right over pitch black */}
            {isGlitching && bandImageSrc && (
              <div
                aria-hidden="true"
                data-crt-fracture-layer=""
                className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              >
                {CRT_FRACTURE_BANDS.map((band, idx) => (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    key={idx}
                    src={bandImageSrc}
                    alt=""
                    aria-hidden="true"
                    decoding="sync"
                    data-crt-band={idx + 1}
                    className={cn(
                      "pointer-events-none absolute inset-0 size-full object-contain",
                      band.anim
                    )}
                    style={{
                      clipPath: band.clip,
                      animationDuration: bandDuration,
                      filter:
                        band.tint && effectiveGlitchLevel !== "bzt"
                          ? "contrast(1.26) saturate(1.35)"
                          : undefined,
                    }}
                  />
                ))}

                {/* Dual-Channel RGB Convergence Split: Warm Amber gun + Cool Cyan gun drift */}
                {(effectiveGlitchLevel === "surge" || effectiveGlitchLevel === "burst") && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={bandImageSrc}
                      alt=""
                      aria-hidden="true"
                      decoding="sync"
                      className={cn(
                        "crt-tv-band-2 pointer-events-none absolute inset-0 size-full object-contain mix-blend-screen",
                        effectiveGlitchLevel === "burst" ? "opacity-70" : "opacity-42"
                      )}
                      style={{
                        clipPath: "inset(18% 0 54% 0)",
                        animationDuration: "0.24s",
                        filter: "sepia(0.95) saturate(3.8) hue-rotate(-24deg) brightness(1.15)",
                      }}
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={bandImageSrc}
                      alt=""
                      aria-hidden="true"
                      decoding="sync"
                      className={cn(
                        "crt-tv-band-5 pointer-events-none absolute inset-0 size-full object-contain mix-blend-screen",
                        effectiveGlitchLevel === "burst" ? "opacity-50" : "opacity-28"
                      )}
                      style={{
                        clipPath: "inset(46% 0 26% 0)",
                        animationDuration: "0.27s",
                        filter: "sepia(0.7) saturate(3.2) hue-rotate(148deg) brightness(1.1)",
                      }}
                    />
                  </>
                )}
              </div>
            )}

            {/* Momentary CRT signal-loss tube blackout flicker */}
            {(effectiveGlitchLevel === "surge" || effectiveGlitchLevel === "burst") && (
              <div
                aria-hidden="true"
                data-crt-blackout=""
                className="crt-tv-blackout pointer-events-none absolute inset-0 z-10 bg-[#060504]"
                style={{
                  animationDuration: effectiveGlitchLevel === "burst" ? "0.26s" : "0.48s",
                }}
              />
            )}

            {/* Blazing horizontal Amber + white-hot sync-collapse flash line on channel burst */}
            {effectiveGlitchLevel === "burst" && (
              <div
                key={`beam-${burstId}`}
                aria-hidden="true"
                data-crt-sync-beam=""
                className="crt-tv-sync-beam pointer-events-none absolute inset-x-0 top-1/2 z-20 h-[3px] bg-[#fff2dc] shadow-[0_0_22px_5px_rgba(255,102,0,0.92),0_0_46px_8px_rgba(255,138,61,0.55)]"
              />
            )}

            {/* Broadcast Trinitron/PVM Channel-Lock OSD stamp flashing briefly on CRT switch */}
            {burstId > 0 && switchMode === "crt" && (
              <div
                key={`osd-${burstId}`}
                aria-hidden="true"
                data-crt-osd=""
                className="crt-tv-osd-flash border-accent-orange/70 bg-surface-deep/92 text-accent-orange pointer-events-none absolute bottom-4 left-4 z-20 inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] uppercase tabular-nums shadow-[0_0_14px_rgba(255,102,0,0.35)]"
              >
                <span className="bg-accent-orange size-1.5 shrink-0" />
                <span>
                  CH-{String(safeIndex + 1).padStart(2, "0")} {"// SIGNAL LOCK"}
                </span>
              </div>
            )}

            {/* Rolling analog VHS horizontal tracking line */}
            <div
              aria-hidden="true"
              className={cn(
                "crt-tv-roll pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-transparent via-[#ff8a3d]/18 to-transparent transition-opacity duration-150",
                effectiveGlitchLevel === "burst"
                  ? "opacity-100"
                  : effectiveGlitchLevel === "surge"
                    ? "opacity-80"
                    : "opacity-35"
              )}
              style={{
                animationDuration:
                  effectiveGlitchLevel === "burst"
                    ? "0.6s"
                    : effectiveGlitchLevel === "surge"
                      ? "1.4s"
                      : "4.6s",
              }}
            />

            {/* Stepped fractal static snow (whisper-faint in idle, spikes sharply on surge/burst) */}
            <div
              aria-hidden="true"
              className={cn(
                "crt-tv-static pointer-events-none absolute -inset-6 z-10 transition-opacity duration-150",
                staticOpacity
              )}
              style={{ backgroundImage: CRT_STATIC_NOISE_BG }}
            />

            {/* CRT phosphor scanlines + warm glass tube inner vignette */}
            <div
              aria-hidden="true"
              className={cn(
                "crt-scanlines-subtle pointer-events-none absolute inset-0 z-10 transition-opacity duration-150",
                isGlitching ? "opacity-65" : "opacity-40"
              )}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_30px_rgba(0,0,0,0.44)]"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, rgba(255, 245, 230, 0.035) 0%, transparent 34%)",
              }}
            />

            {/* Crisp 1:1 scale CRT mechanical shutter enter/exit HUD badge (ZERO scaling distortion!) */}
            {canAutoplay && (
              <div
                aria-hidden="true"
                data-autoplay-indicator={isAutoplayActive ? "visible" : "hidden"}
                className={cn(
                  "border-border-strong bg-surface-deep/90 text-foreground pointer-events-none absolute top-4 left-4 z-20 inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] uppercase tabular-nums transition-[opacity,transform,clip-path,border-color] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isAutoplayActive
                    ? "translate-y-0 opacity-100 [clip-path:inset(0_0_0%_0)]"
                    : "-translate-y-2 opacity-0 [clip-path:inset(0_0_100%_0)]",
                  (effectiveGlitchLevel === "surge" || effectiveGlitchLevel === "burst") &&
                    "border-accent-orange"
                )}
              >
                <span className="bg-accent-orange size-1.5 shrink-0" />
                <span className="text-text-secondary">{isId ? "BERIKUTNYA" : "NEXT IN"}</span>
                <span className="text-accent-orange">
                  <RollingSeconds tenths={displayTenths} phase={timerPhase} />
                </span>
              </div>
            )}
          </div>

          {/* Corner viewfinder ticks */}
          <span
            aria-hidden="true"
            className="border-foreground/45 pointer-events-none absolute top-2.5 left-2.5 z-20 size-2.5 border-t border-l"
          />
          <span
            aria-hidden="true"
            className="border-foreground/45 pointer-events-none absolute top-2.5 right-2.5 z-20 size-2.5 border-t border-r"
          />

          {/* Top-right fullscreen inspect button */}
          <button
            type="button"
            onClick={() => setViewerOpen(true)}
            aria-label={`Inspect ${project.title} in full-screen`}
            className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-4 right-4 z-20 inline-flex h-8 cursor-pointer items-center gap-1.5 border px-2.5 font-mono text-[10px] tracking-[0.06em] uppercase transition-colors duration-150 outline-none focus-visible:ring-2"
          >
            <ExpandIcon className="text-accent-orange size-3.5" />
            <span>{isId ? "PERBESAR" : "INSPECT"}</span>
          </button>

          {/* Left / Right looping step hardware controls */}
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => switchWithCrt(safeIndex - 1)}
                aria-label="Previous screenshot"
                className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-1/2 left-4 z-20 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2"
              >
                <ChevronIcon direction="left" />
              </button>
              <button
                type="button"
                onClick={() => switchWithCrt(safeIndex + 1)}
                aria-label="Next screenshot"
                className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-1/2 right-4 z-20 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2"
              >
                <ChevronIcon direction="right" />
              </button>
            </>
          )}

          {/* Unified 1-Line Segmented Vintage LED/VU Progress Bar (Careers .retro-meter-mask style):
              • Layer 1 (behind orange): Idle Autoplay LED fill (smoothly drains back to 0% on hover!)
              • Layer 2 (front, FULL from left edge): Solid Amber slide-progress bar (`0% -> (idx+1)/count`)
              • Layer 3 (phosphor charge sheen over orange so timer remains visibly active even across orange/last slide)
              • Layer 4 (top mask): Careers vintage LED segmentation */}
          <div
            aria-hidden="true"
            data-carousel-progress-bar=""
            className="border-border bg-surface-deep relative h-2.5 w-full overflow-hidden border-t"
          >
            {/* Unlit vintage LED matrix bed */}
            <span className="bg-foreground/[0.08] pointer-events-none absolute inset-0" />

            {/* Layer 1 (Behind Orange): Idle Autoplay LED fill — smoothly rewinds to 0% on hover */}
            {canAutoplay && (
              <span
                data-autoplay-track={isAutoplayActive ? "visible" : "rewinding"}
                className="pointer-events-none absolute inset-0 z-0"
              >
                <span
                  ref={timerBarRef}
                  data-autoplay-fill=""
                  className={cn(
                    "block h-full w-full origin-left [transform:scaleX(0)] transition-colors duration-200 will-change-transform",
                    effectiveGlitchLevel === "surge" || effectiveGlitchLevel === "burst"
                      ? "bg-accent-orange/55"
                      : "bg-foreground/45"
                  )}
                />
              </span>
            )}

            {/* Layer 2 (Front, FULL from left edge): Solid Amber Slide Progress */}
            <span
              data-carousel-slide-bar=""
              className="bg-accent-orange pointer-events-none absolute inset-0 z-10 origin-left shadow-[0_0_12px_rgba(255,102,0,0.45)] will-change-transform"
              style={{
                transform: `scaleX(${slideProgressScale})`,
                transition: dragging ? "none" : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />

            {/* Layer 3 (Subtle luminous phosphor charge sweeping across orange + last slide) */}
            {canAutoplay && (
              <span
                ref={timerSheenRef}
                className="pointer-events-none absolute inset-0 z-20 origin-left [transform:scaleX(0)] bg-[#ffe3be]/26 will-change-transform"
              />
            )}

            {/* Top LED Segmentation Mask (identical to Careers duration gauge) */}
            <span className="retro-meter-mask pointer-events-none absolute inset-0 z-30" />
          </div>

          {/* Smooth caption + clickable thumbnail filmstrip */}
          <div className="border-border bg-surface-deep flex flex-wrap items-center justify-between gap-4 border-t px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="text-foreground truncate font-mono text-xs transition-opacity duration-200">
                {activeImage?.caption ?? activeImage?.alt}
              </p>
              <p className="text-muted-foreground mt-0.5 font-mono text-[10px] uppercase tabular-nums">
                {isId
                  ? `FRAME ${String(safeIndex + 1).padStart(2, "0")} DARI ${String(count).padStart(2, "0")} · KLIK LAYAR UNTUK ZOOM/GESER`
                  : `FRAME ${String(safeIndex + 1).padStart(2, "0")} OF ${String(count).padStart(2, "0")} · CLICK SCREEN FOR ZOOM/PAN VIEWER`}
              </p>
            </div>

            {count > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto">
                {images.map((item, idx) => {
                  const selected = idx === safeIndex;
                  return (
                    <button
                      key={`${item.src}-thumb-${idx}`}
                      type="button"
                      onClick={() => switchWithCrt(idx)}
                      aria-label={`Jump to screenshot ${String(idx + 1).padStart(2, "0")}: ${item.alt}`}
                      aria-pressed={selected}
                      className={cn(
                        "relative h-10 w-16 shrink-0 cursor-pointer overflow-hidden border transition-all duration-150",
                        selected
                          ? "border-accent-orange opacity-100"
                          : "border-border hover:border-border-strong opacity-55 hover:opacity-100"
                      )}
                    >
                      <RetroMediaLoader visible={!thumbLoaded[item.src]} variant="compact" />
                      <Image
                        ref={(el) => {
                          if (el?.complete && el.naturalWidth > 0 && !thumbLoaded[item.src]) {
                            setThumbLoaded((prev) =>
                              prev[item.src] ? prev : { ...prev, [item.src]: true }
                            );
                          }
                        }}
                        src={item.src}
                        alt=""
                        aria-hidden="true"
                        fill
                        sizes="72px"
                        onLoad={() =>
                          setThumbLoaded((prev) =>
                            prev[item.src] ? prev : { ...prev, [item.src]: true }
                          )
                        }
                        onError={() =>
                          setThumbLoaded((prev) =>
                            prev[item.src] ? prev : { ...prev, [item.src]: true }
                          )
                        }
                        className={cn(
                          "object-cover object-top transition-opacity duration-250",
                          thumbLoaded[item.src] ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "bg-surface-deep/90 absolute right-0.5 bottom-0.5 px-1 font-mono text-[9px] leading-tight tabular-nums",
                          selected ? "text-accent-orange" : "text-text-secondary"
                        )}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </RetroPanel>

      <RetroImageViewer
        projectTitle={project.title}
        images={images}
        index={safeIndex}
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        onIndexChange={(idx) => switchWithCrt(idx)}
      />
    </div>
  );
}
