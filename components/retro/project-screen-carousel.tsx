"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { RetroImageViewer } from "@/components/retro/retro-image-viewer";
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
 * Interactive 16:9 CRT placeholder carousel displayed for CMS-ready projects
 * before real screenshots are uploaded — shows exact required resolutions,
 * aspect ratios, recommended file paths, and live carousel interaction.
 */
function PlaceholderScreenCarousel({ project }: { project: PortfolioProject }): React.JSX.Element {
  const slides = useMemo(() => buildPlaceholderSlides(project), [project]);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef({
    down: false,
    startX: 0,
    startLeft: 0,
    moved: false,
  });

  const safeIndex = activeIndex < slides.length ? activeIndex : 0;
  const activeSlide = slides[safeIndex];
  const progressPct = slides.length > 1 ? (safeIndex / (slides.length - 1)) * 100 : 100;

  const syncIndexFromScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const width = el.clientWidth || 1;
    const idx = Math.min(slides.length - 1, Math.max(0, Math.round(el.scrollLeft / width)));
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  }, [slides.length]);

  const scrollToSlide = useCallback(
    (idx: number) => {
      const el = scrollerRef.current;
      const clamped = Math.min(slides.length - 1, Math.max(0, idx));
      setActiveIndex(clamped);
      if (!el) return;
      el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    },
    [slides.length]
  );

  useEffect(() => {
    window.addEventListener("resize", syncIndexFromScroll);
    return () => window.removeEventListener("resize", syncIndexFromScroll);
  }, [syncIndexFromScroll]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    const el = scrollerRef.current;
    if (!el || e.pointerType !== "mouse" || e.button !== 0) return;
    dragRef.current = {
      down: true,
      startX: e.clientX,
      startLeft: el.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const el = scrollerRef.current;
    if (!el || !dragRef.current.down) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 5 && !dragRef.current.moved) {
      dragRef.current.moved = true;
      el.style.scrollSnapType = "none";
      setDragging(true);
    }
    if (!dragRef.current.moved) return;
    el.scrollLeft = dragRef.current.startLeft - dx;
  };

  const endDrag = (): void => {
    const el = scrollerRef.current;
    if (!dragRef.current.down) return;
    const hadMoved = dragRef.current.moved;
    dragRef.current.down = false;
    dragRef.current.moved = false;
    setDragging(false);

    if (!hadMoved || !el) return;
    el.style.scrollSnapType = "";
    const width = el.clientWidth || 1;
    const nearest = Math.min(slides.length - 1, Math.max(0, Math.round(el.scrollLeft / width)));
    scrollToSlide(nearest);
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
            TARGET: 1920 × 1080 PX (16:9)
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
            ref={scrollerRef}
            tabIndex={0}
            data-retro-grab="true"
            data-retro-dragging={dragging ? "true" : undefined}
            onScroll={syncIndexFromScroll}
            onDragStart={(e) => e.preventDefault()}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerLeave={endDrag}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                scrollToSlide(safeIndex - 1);
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                scrollToSlide(safeIndex + 1);
              }
            }}
            className="focus-visible:ring-accent-orange flex snap-x snap-mandatory overflow-x-auto outline-none select-none focus-visible:ring-2 focus-visible:ring-inset [&::-webkit-scrollbar]:hidden"
          >
            {slides.map((slide) => (
              <div
                key={slide.slot}
                aria-roledescription="slide"
                aria-label={`Placeholder slot ${slide.slot} of ${slides.length}`}
                className="relative flex min-h-[340px] w-full shrink-0 snap-start items-center justify-center overflow-hidden px-4 py-11 sm:aspect-[16/9] sm:min-h-0 sm:p-10"
              >
                {/* Technical 24px drafting grid */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-40"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(245, 240, 230, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(245, 240, 230, 0.055) 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                  }}
                />

                {/* Subtle center crosshair guide lines */}
                <span
                  aria-hidden="true"
                  className="bg-border/60 pointer-events-none absolute inset-x-0 top-1/2 h-px"
                />
                <span
                  aria-hidden="true"
                  className="bg-border/60 pointer-events-none absolute inset-y-0 left-1/2 w-px"
                />

                {/* Dashed safe-area crop guide box */}
                <div
                  aria-hidden="true"
                  className="border-border-strong/55 pointer-events-none absolute inset-3 border border-dashed sm:inset-8"
                />

                {/* Subtle CRT scanline sheen */}
                <div
                  aria-hidden="true"
                  className="crt-scanlines-subtle pointer-events-none absolute inset-0 opacity-45"
                />

                {/* Center Hardware Media Spec Plate */}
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
                      <span className="text-foreground block leading-relaxed">{slide.format}</span>
                    </div>
                  </div>
                </div>

                {/* Top-left & bottom-right frame markers */}
                <span className="text-muted-foreground pointer-events-none absolute top-4 left-5 font-mono text-[9px] uppercase tabular-nums sm:top-10 sm:left-11 sm:text-[10px]">
                  SAFE AREA · 16:9
                </span>
                <span className="text-muted-foreground pointer-events-none absolute right-5 bottom-4 font-mono text-[9px] uppercase tabular-nums sm:right-11 sm:bottom-10 sm:text-[10px]">
                  {project.slug}
                </span>
              </div>
            ))}
          </div>

          {/* Left / Right step controls (side arrows on sm+, inline controls below on mobile so zero overlap) */}
          <button
            type="button"
            onClick={() => scrollToSlide(safeIndex - 1)}
            disabled={safeIndex === 0}
            aria-label="Previous placeholder slot"
            className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-1/2 left-4 z-20 hidden size-9 -translate-y-1/2 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex"
          >
            <ChevronIcon direction="left" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(safeIndex + 1)}
            disabled={safeIndex === slides.length - 1}
            aria-label="Next placeholder slot"
            className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-1/2 right-4 z-20 hidden size-9 -translate-y-1/2 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex"
          >
            <ChevronIcon direction="right" />
          </button>

          {/* Amber progress bar */}
          <div aria-hidden="true" className="border-border bg-card relative h-1.5 w-full border-t">
            <span
              className="bg-accent-orange absolute inset-y-0 left-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${Math.max(12, progressPct)}%` }}
            />
          </div>

          {/* Bottom caption + clickable placeholder filmstrip */}
          <div className="border-border bg-surface-deep flex flex-wrap items-center justify-between gap-4 border-t px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="text-foreground truncate font-mono text-xs">
                {activeSlide.slot} {"// "}
                {activeSlide.title}
              </p>
              <p className="text-muted-foreground mt-0.5 font-mono text-[10px] uppercase tabular-nums">
                PLACEHOLDER {String(safeIndex + 1).padStart(2, "0")} OF{" "}
                {String(slides.length).padStart(2, "0")} · READY FOR CMS SCREENSHOT UPLOAD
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
                      onClick={() => scrollToSlide(idx)}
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

              {/* Mobile-only step arrows aligned cleanly beside filmstrip */}
              <div className="flex items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  onClick={() => scrollToSlide(safeIndex - 1)}
                  disabled={safeIndex === 0}
                  aria-label="Previous placeholder slot"
                  className="border-border-strong bg-card text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex size-10 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronIcon direction="left" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSlide(safeIndex + 1)}
                  disabled={safeIndex === slides.length - 1}
                  aria-label="Next placeholder slot"
                  className="border-border-strong bg-card text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex size-10 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronIcon direction="right" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </RetroPanel>

      {/* Compact Media Dimension Spec Ledger for this project */}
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
 * Interactive 16:9 drag-to-scroll CRT screenshot carousel inspired by Coding Folks'
 * ScreenCarousel — paired with clickable thumbnail filmstrip, keyboard arrow support,
 * amber progress bar, and full-screen RetroImageViewer zoom/pan/rotate inspector.
 * Automatically displays structured 16:9 dimension placeholders until CMS images are uploaded.
 */
export function ProjectScreenCarousel({ project }: ProjectScreenCarouselProps): React.JSX.Element {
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

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef({
    down: false,
    startX: 0,
    startLeft: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const safeIndex = activeIndex < images.length ? activeIndex : 0;

  const syncIndexFromScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || images.length === 0) return;
    const width = el.clientWidth || 1;
    const idx = Math.min(images.length - 1, Math.max(0, Math.round(el.scrollLeft / width)));
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  }, [images.length]);

  const scrollToSlide = useCallback(
    (idx: number) => {
      const el = scrollerRef.current;
      const clamped = Math.min(images.length - 1, Math.max(0, idx));
      setActiveIndex(clamped);
      if (!el) return;
      el.scrollTo({
        left: clamped * el.clientWidth,
        behavior: "smooth",
      });
    },
    [images.length]
  );

  useEffect(() => {
    window.addEventListener("resize", syncIndexFromScroll);
    return () => window.removeEventListener("resize", syncIndexFromScroll);
  }, [syncIndexFromScroll]);

  if (images.length === 0) {
    return <PlaceholderScreenCarousel project={project} />;
  }

  const activeImage = images[safeIndex];
  const progressPct = images.length > 1 ? (safeIndex / (images.length - 1)) * 100 : 100;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    const el = scrollerRef.current;
    if (!el || e.pointerType !== "mouse" || e.button !== 0) return;
    dragRef.current = {
      down: true,
      startX: e.clientX,
      startLeft: el.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const el = scrollerRef.current;
    if (!el || !dragRef.current.down) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 5 && !dragRef.current.moved) {
      dragRef.current.moved = true;
      el.style.scrollSnapType = "none";
      setDragging(true);
    }
    if (!dragRef.current.moved) return;
    el.scrollLeft = dragRef.current.startLeft - dx;
  };

  const endDrag = (): void => {
    const el = scrollerRef.current;
    if (!dragRef.current.down) return;
    const hadMoved = dragRef.current.moved;
    dragRef.current.down = false;
    dragRef.current.moved = false;
    setDragging(false);

    if (!hadMoved || !el) return;
    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);

    el.style.scrollSnapType = "";
    const width = el.clientWidth || 1;
    const nearest = Math.min(images.length - 1, Math.max(0, Math.round(el.scrollLeft / width)));
    scrollToSlide(nearest);
  };

  return (
    <div id="screens" className="scroll-mt-24">
      <RetroPanel
        chamfer="lg"
        footerRule
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>
              DECK {"// SCREEN "}
              {String(safeIndex + 1).padStart(2, "0")}/{String(images.length).padStart(2, "0")}
            </span>
          </>
        }
        headerRight={
          <span className="text-muted-foreground hidden font-mono text-[10px] uppercase sm:inline">
            DRAG OR USE ARROWS · CLICK TO ZOOM
          </span>
        }
      >
        <div
          role="group"
          aria-roledescription="carousel"
          aria-label={`${project.title} screenshots`}
          className="bg-surface-deep relative"
        >
          {/* Main horizontal snap track */}
          <div
            ref={scrollerRef}
            tabIndex={0}
            data-retro-grab={images.length > 1 ? "true" : undefined}
            data-retro-dragging={dragging ? "true" : undefined}
            onScroll={syncIndexFromScroll}
            onDragStart={(e) => e.preventDefault()}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerLeave={endDrag}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                scrollToSlide(safeIndex - 1);
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                scrollToSlide(safeIndex + 1);
              }
            }}
            onClickCapture={(e) => {
              if (suppressClickRef.current) {
                e.preventDefault();
                e.stopPropagation();
                suppressClickRef.current = false;
              }
            }}
            className="focus-visible:ring-accent-orange flex snap-x snap-mandatory overflow-x-auto outline-none select-none focus-visible:ring-2 focus-visible:ring-inset [&::-webkit-scrollbar]:hidden"
          >
            {images.map((item, idx) => (
              <div
                key={`${item.src}-${idx}`}
                aria-roledescription="slide"
                aria-label={`Screen ${idx + 1} of ${images.length}`}
                onClick={() => {
                  setActiveIndex(idx);
                  setViewerOpen(true);
                }}
                className="relative aspect-[16/9] w-full shrink-0 snap-start overflow-hidden"
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 1152px) 100vw, 1100px"
                  draggable={false}
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="crt-scanlines-subtle pointer-events-none absolute inset-0 opacity-45"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 shadow-[inset_0_0_32px_rgba(0,0,0,0.45)]"
                />
              </div>
            ))}
          </div>

          {/* Corner viewfinder ticks */}
          <span
            aria-hidden="true"
            className="border-foreground/45 pointer-events-none absolute top-2.5 left-2.5 z-10 size-2.5 border-t border-l"
          />
          <span
            aria-hidden="true"
            className="border-foreground/45 pointer-events-none absolute top-2.5 right-2.5 z-10 size-2.5 border-t border-r"
          />

          {/* Top-right fullscreen inspect button */}
          <button
            type="button"
            onClick={() => setViewerOpen(true)}
            aria-label={`Inspect ${project.title} in full-screen`}
            className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-4 right-4 z-20 inline-flex h-8 cursor-pointer items-center gap-1.5 border px-2.5 font-mono text-[10px] tracking-[0.06em] uppercase transition-colors duration-150 outline-none focus-visible:ring-2"
          >
            <ExpandIcon className="text-accent-orange size-3.5" />
            <span>INSPECT</span>
          </button>

          {/* Left / Right step hardware controls */}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => scrollToSlide(safeIndex - 1)}
                disabled={safeIndex === 0}
                aria-label="Previous screenshot"
                className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-1/2 left-4 z-20 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronIcon direction="left" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSlide(safeIndex + 1)}
                disabled={safeIndex === images.length - 1}
                aria-label="Next screenshot"
                className="border-border-strong bg-surface-deep/90 text-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange absolute top-1/2 right-4 z-20 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronIcon direction="right" />
              </button>
            </>
          )}

          {/* Amber horizontal scrub indicator bar */}
          <div aria-hidden="true" className="border-border bg-card relative h-1.5 w-full border-t">
            <span
              className="bg-accent-orange absolute inset-y-0 left-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${Math.max(12, progressPct)}%` }}
            />
          </div>

          {/* Caption + clickable thumbnail filmstrip */}
          <div className="border-border bg-surface-deep flex flex-wrap items-center justify-between gap-4 border-t px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="text-foreground truncate font-mono text-xs">
                {activeImage?.caption ?? activeImage?.alt}
              </p>
              <p className="text-muted-foreground mt-0.5 font-mono text-[10px] uppercase tabular-nums">
                FRAME {String(safeIndex + 1).padStart(2, "0")} OF{" "}
                {String(images.length).padStart(2, "0")} · CLICK SCREEN FOR ZOOM/PAN VIEWER
              </p>
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto">
                {images.map((item, idx) => {
                  const selected = idx === safeIndex;
                  return (
                    <button
                      key={`${item.src}-thumb-${idx}`}
                      type="button"
                      onClick={() => scrollToSlide(idx)}
                      aria-label={`Jump to screenshot ${String(idx + 1).padStart(2, "0")}: ${item.alt}`}
                      aria-pressed={selected}
                      className={cn(
                        "relative h-10 w-16 shrink-0 cursor-pointer overflow-hidden border transition-all duration-150",
                        selected
                          ? "border-accent-orange opacity-100"
                          : "border-border hover:border-border-strong opacity-55 hover:opacity-100"
                      )}
                    >
                      <Image
                        src={item.src}
                        alt=""
                        aria-hidden="true"
                        fill
                        sizes="72px"
                        className="object-cover"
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
        onIndexChange={(idx) => scrollToSlide(idx)}
      />
    </div>
  );
}
