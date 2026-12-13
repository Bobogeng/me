"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useLocale } from "next-intl";
import { RetroMediaLoader } from "@/components/retro/retro-media-loader";
import type { HomepageProject, ProjectCategory, ProjectGalleryItem } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

const LazyRetroImageViewer = dynamic(
  () => import("@/components/retro/retro-image-viewer").then((mod) => mod.RetroImageViewer),
  { ssr: false }
);

interface ProjectMediaBayProps {
  project: HomepageProject;
  variant: "featured" | "card";
}

type FrameOrientation = "landscape" | "portrait";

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

/** Shared dark Amber CRT drafting-grid backdrop with warm bottom phosphor glow */
function RetroStageBackdrop(): React.JSX.Element {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(245, 240, 230, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(245, 240, 230, 0.06) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 75% 70% at 50% 100%, rgba(255, 102, 0, 0.16) 0%, transparent 72%)",
        }}
      />
    </>
  );
}

/**
 * Category-tailored dark Amber CRT dual-window schematic fallback
 * (used for NDA enterprise ERP modules without public UI captures).
 */
function RetroSchematicPreview({
  category,
  slug,
  ndaLabel,
}: {
  category: ProjectCategory;
  slug: string;
  ndaLabel: string;
}): React.JSX.Element {
  return (
    <div className="bg-surface-deep relative h-full w-full overflow-hidden">
      <RetroStageBackdrop />

      {/* Back staggered hardware window (top-right) */}
      <div
        aria-hidden="true"
        className="border-border-strong/70 bg-card/90 absolute top-[10%] right-[7%] flex h-[68%] w-[58%] flex-col border shadow-[4px_4px_0px_#060504] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:translate-x-1 group-hover/media:-translate-y-0.5"
      >
        <div className="border-border bg-surface-deep flex shrink-0 items-center justify-between border-b px-2.5 py-1.5">
          <div className="flex items-center gap-1">
            <span className="bg-foreground/30 size-1.5" />
            <span className="bg-foreground/20 size-1.5" />
            <span className="bg-accent-orange/80 size-1.5" />
          </div>
          <span className="text-muted-foreground font-mono text-[9px] uppercase">
            {category} {"// VIEW-02"}
          </span>
        </div>

        <div className="space-y-2 p-3">
          <div className="flex items-center gap-2">
            <span className="bg-accent-orange/65 h-1.5 w-10" />
            <span className="bg-foreground/15 h-1.5 flex-1" />
          </div>
          <div className="border-border grid grid-cols-3 gap-1.5 border-t pt-2">
            <span className="border-border bg-surface-deep/90 h-7 border" />
            <span className="border-border bg-surface-deep/90 h-7 border" />
            <span className="border-accent-orange/35 bg-accent-orange/10 h-7 border" />
          </div>
          <div className="space-y-1.5 pt-1">
            <span className="bg-foreground/15 block h-1 w-4/5" />
            <span className="bg-foreground/10 block h-1 w-3/5" />
          </div>
        </div>
      </div>

      {/* Front staggered hardware window (bottom-left) */}
      <div
        aria-hidden="true"
        className={cn(
          "border-border-strong bg-surface-deep/98 absolute bottom-[-6%] left-[7%] flex flex-col border shadow-[4px_4px_0px_#060504] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:-translate-x-1 group-hover/media:-translate-y-1",
          category === "Mobile" ? "h-[78%] w-[38%]" : "h-[68%] w-[60%]"
        )}
      >
        <div className="border-border bg-card flex shrink-0 items-center justify-between border-b px-2.5 py-1.5">
          <span className="text-accent-orange font-mono text-[9px] uppercase">
            {category === "Mobile" ? "APP" : "VIEW-01"}
          </span>
          <span className="text-muted-foreground truncate pl-2 font-mono text-[9px]">{slug}</span>
        </div>

        <div className="space-y-2.5 p-3">
          {category === "ERP" ? (
            <>
              <div className="border-border grid grid-cols-[18px_1fr_28px] gap-1.5 border-b pb-1.5">
                <span className="bg-accent-orange/80 h-1.5" />
                <span className="bg-foreground/25 h-1.5" />
                <span className="bg-status-positive/65 h-1.5" />
              </div>
              {[0, 1, 2].map((row) => (
                <div key={row} className="grid grid-cols-[18px_1fr_28px] gap-1.5">
                  <span className="bg-foreground/20 h-1.5" />
                  <span className="bg-foreground/15 h-1.5" />
                  <span
                    className={cn("h-1.5", row === 0 ? "bg-accent-orange/75" : "bg-foreground/20")}
                  />
                </div>
              ))}
            </>
          ) : category === "Mobile" ? (
            <>
              <div className="border-accent-orange/35 bg-accent-orange/10 flex h-8 items-center justify-between border px-2">
                <span className="bg-accent-orange h-1.5 w-8" />
                <span className="bg-status-positive size-1.5" />
              </div>
              <div className="space-y-1.5">
                <span className="border-border bg-card block h-5 border" />
                <span className="border-border bg-card block h-5 border" />
              </div>
            </>
          ) : category === "Game" ? (
            <>
              <div className="border-accent-orange/45 bg-accent-orange/10 flex items-center justify-between border px-2 py-1.5 font-mono text-[8.5px]">
                <span className="text-accent-orange">FPS 60</span>
                <span className="text-status-positive">URP // 3D</span>
              </div>
              <div className="border-border bg-card relative flex h-11 items-center justify-center border">
                <span className="border-accent-orange/65 size-4 rotate-45 border" />
                <span className="bg-accent-orange absolute size-1.5" />
              </div>
            </>
          ) : category === "UI/UX" ? (
            <>
              <div className="grid grid-cols-3 gap-1.5">
                <span className="bg-accent-orange/80 h-3" />
                <span className="bg-foreground/30 h-3" />
                <span className="border-border bg-card h-3 border" />
              </div>
              <div className="border-border bg-card space-y-1.5 border p-2">
                <span className="bg-foreground/25 block h-1.5 w-3/4" />
                <span className="bg-foreground/15 block h-1 w-1/2" />
              </div>
            </>
          ) : category === "Tools" ? (
            <>
              <div className="space-y-1.5 font-mono text-[9px]">
                <div className="flex items-center gap-1.5">
                  <span className="text-accent-orange">&gt;</span>
                  <span className="bg-foreground/25 h-1.5 w-24" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-status-positive">✓</span>
                  <span className="bg-foreground/15 h-1.5 w-20" />
                </div>
              </div>
              <div className="border-border grid grid-cols-2 gap-1.5 border-t pt-2">
                <span className="border-accent-orange/45 bg-accent-orange/15 h-6 border" />
                <span className="border-border bg-card h-6 border" />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <span className="bg-foreground/30 block h-2 w-3/4" />
                <span className="bg-foreground/15 block h-1.5 w-1/2" />
              </div>
              <div className="flex gap-1.5 pt-0.5">
                <span className="bg-accent-orange h-3.5 w-12" />
                <span className="border-border bg-card h-3.5 w-12 border" />
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <span className="border-border bg-card h-6 border" />
                <span className="border-border bg-card h-6 border" />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Subtle scanline finish + viewfinder reticles */}
      <div
        aria-hidden="true"
        className="crt-scanlines-subtle pointer-events-none absolute inset-0 opacity-45"
      />
      <span
        aria-hidden="true"
        className="border-foreground/30 pointer-events-none absolute top-2.5 left-2.5 size-2 border-t border-l"
      />
      <span
        aria-hidden="true"
        className="border-foreground/30 pointer-events-none absolute top-2.5 right-2.5 size-2 border-t border-r"
      />
      <span
        aria-hidden="true"
        className="border-foreground/30 pointer-events-none absolute bottom-2.5 left-2.5 size-2 border-b border-l"
      />
      <span
        aria-hidden="true"
        className="border-foreground/30 pointer-events-none absolute right-2.5 bottom-2.5 size-2 border-r border-b"
      />

      {/* NDA architecture telemetry badge */}
      <span className="border-border bg-surface-deep/90 text-muted-foreground absolute right-2.5 bottom-2.5 border px-2 py-0.5 font-mono text-[9px] tracking-[0.06em] uppercase tabular-nums">
        {ndaLabel}
      </span>
    </div>
  );
}

/**
 * Twin Staggered Amber CRT Hardware Windows framing real screenshots at 100%
 * full width (`w-full h-auto`) so horizontal edges are NEVER cropped — whether
 * the active frame is 16:9 game footage, 16:10 web UI, 2:1 banner, or portrait app.
 */
function RetroTwinWindowStage({
  frontSrc,
  backSrc,
  category,
  slug,
  defaultLayout,
}: {
  frontSrc: string;
  backSrc: string;
  category: ProjectCategory;
  slug: string;
  defaultLayout: FrameOrientation;
}): React.JSX.Element {
  const [orientations, setOrientations] = useState<Record<string, FrameOrientation>>({});
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const frontImgRef = useRef<HTMLImageElement | null>(null);
  const backImgRef = useRef<HTMLImageElement | null>(null);

  const markLoaded = useCallback((src: string): void => {
    setLoadedMap((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  const registerOrientation = useCallback(
    (src: string, naturalWidth: number, naturalHeight: number): void => {
      markLoaded(src);
      if (!naturalWidth || !naturalHeight) return;
      // Narrow portrait mobile/tray screens have aspect < 0.72; desktop pages & banners are >= 0.72
      const next: FrameOrientation = naturalWidth / naturalHeight < 0.72 ? "portrait" : "landscape";
      setOrientations((prev) => (prev[src] === next ? prev : { ...prev, [src]: next }));
    },
    [markLoaded]
  );

  useEffect(() => {
    const f = frontImgRef.current;
    const b = backImgRef.current;
    const frontReady = Boolean(f && f.complete && f.naturalWidth > 0);
    const backReady = Boolean(b && b.complete && b.naturalWidth > 0);
    if (!frontReady && !backReady) return;
    const raf = window.requestAnimationFrame(() => {
      if (frontReady && f) {
        registerOrientation(frontSrc, f.naturalWidth, f.naturalHeight);
      }
      if (backReady && b) {
        registerOrientation(backSrc, b.naturalWidth, b.naturalHeight);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [backSrc, frontSrc, registerOrientation]);

  const frontOrientation = orientations[frontSrc] ?? defaultLayout;
  const backOrientation = orientations[backSrc] ?? defaultLayout;
  const frontPortrait = frontOrientation === "portrait";
  const backPortrait = backOrientation === "portrait";
  const frontLoaded = Boolean(loadedMap[frontSrc]);
  const backLoaded = Boolean(loadedMap[backSrc]);

  return (
    <div className="bg-surface-deep relative h-full w-full overflow-hidden">
      <RetroStageBackdrop />

      {/* Back staggered hardware window (top-right) — full image width, zero horizontal crop */}
      <div
        className={cn(
          "border-border-strong/75 bg-card absolute flex flex-col overflow-hidden border shadow-[5px_5px_0px_#060504] transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:translate-x-1 group-hover/media:-translate-y-0.5",
          backPortrait
            ? "top-[7%] right-[12%] h-[80%] w-[41%]"
            : "top-[8%] right-[4.5%] max-h-[74%] w-[68%]"
        )}
      >
        <div className="border-border bg-surface-deep flex h-6 shrink-0 items-center justify-between border-b px-2.5">
          <div className="flex items-center gap-1">
            <span className="bg-foreground/30 size-1.5" />
            <span className="bg-foreground/20 size-1.5" />
            <span className="bg-accent-orange/80 size-1.5" />
          </div>
          <span className="text-muted-foreground truncate pl-2 font-mono text-[9px] uppercase">
            {category} {"// VIEW-02"}
          </span>
        </div>

        <div
          className={cn(
            "bg-surface-deep relative w-full flex-1 overflow-hidden",
            !backLoaded && !backPortrait && "aspect-[16/10]"
          )}
        >
          <RetroMediaLoader visible={!backLoaded} variant="window" label="SYNC VIEW-02" />
          {/* eslint-disable-next-line @next/next/no-img-element -- exact natural width-fit prevents horizontal cropping across mixed aspect ratios */}
          <img
            ref={backImgRef}
            src={backSrc}
            alt=""
            aria-hidden="true"
            width={backPortrait ? 720 : 1280}
            height={backPortrait ? 1280 : 800}
            decoding="async"
            loading="lazy"
            onLoad={(e) =>
              registerOrientation(
                backSrc,
                e.currentTarget.naturalWidth,
                e.currentTarget.naturalHeight
              )
            }
            onError={() => markLoaded(backSrc)}
            className={cn(
              "block h-auto w-full brightness-[0.88] transition-[transform,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] select-none group-hover/media:scale-[1.015]",
              backLoaded ? "opacity-100" : "opacity-0"
            )}
          />
          <div
            aria-hidden="true"
            className="bg-surface-deep/20 pointer-events-none absolute inset-0"
          />
        </div>
      </div>

      {/* Front staggered hardware window (bottom-left) — full image width, zero horizontal crop */}
      <div
        className={cn(
          "border-border-strong bg-surface-deep absolute z-10 flex flex-col overflow-hidden border shadow-[6px_6px_0px_#060504] transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:-translate-x-1 group-hover/media:-translate-y-1",
          frontPortrait
            ? "bottom-[-4%] left-[11%] h-[82%] w-[43%]"
            : "bottom-[4%] left-[4.5%] max-h-[75%] w-[70%]"
        )}
      >
        <div className="border-border bg-card flex h-6 shrink-0 items-center justify-between border-b px-2.5">
          <span className="text-accent-orange shrink-0 font-mono text-[9px] uppercase">
            {frontPortrait ? "APP" : "VIEW-01"}
          </span>
          <span className="text-muted-foreground truncate pl-2 font-mono text-[9px]">{slug}</span>
        </div>

        <div
          className={cn(
            "bg-surface-deep relative w-full flex-1 overflow-hidden",
            !frontLoaded && !frontPortrait && "aspect-[16/10]"
          )}
        >
          <RetroMediaLoader visible={!frontLoaded} variant="window" label="SYNC VIEW-01" />
          {/* eslint-disable-next-line @next/next/no-img-element -- exact natural width-fit prevents horizontal cropping across mixed aspect ratios */}
          <img
            ref={frontImgRef}
            src={frontSrc}
            alt=""
            aria-hidden="true"
            width={frontPortrait ? 720 : 1280}
            height={frontPortrait ? 1280 : 800}
            decoding="async"
            loading="lazy"
            onLoad={(e) =>
              registerOrientation(
                frontSrc,
                e.currentTarget.naturalWidth,
                e.currentTarget.naturalHeight
              )
            }
            onError={() => markLoaded(frontSrc)}
            className={cn(
              "block h-auto w-full transition-[transform,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] select-none group-hover/media:scale-[1.015]",
              frontLoaded ? "opacity-100" : "opacity-0"
            )}
          />
        </div>
      </div>

      {/* Subtle atmospheric edge vignette tying both windows cleanly into the dark CRT frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(11, 10, 9, 0.2), transparent 22%), radial-gradient(ellipse at 50% 95%, transparent 58%, rgba(11, 10, 9, 0.32) 100%)",
        }}
      />
    </div>
  );
}

/**
 * Unified Amber CRT project visual showcase bay:
 * - Always renders the consistent Twin Staggered Hardware Window stage (with preserved
 *   retro window headers, drafting grid, and warm bottom phosphor glow) on BOTH featured
 *   and grid cards whenever real screenshots exist.
 * - Images always span 100% full width inside their windows with zero horizontal cropping
 *   and auto-adapt between landscape and portrait framing per active frame.
 * - Clicking filmstrip thumbnails dynamically cycles VIEW-01 (front) & VIEW-02 (back).
 * - Clicking the viewport or SHOTS button opens the full-screen RetroImageViewer lightbox.
 * - Falls back seamlessly to the matching RetroSchematicPreview for NDA ERP systems.
 */
export function ProjectMediaBay({ project, variant }: ProjectMediaBayProps): React.JSX.Element {
  const locale = useLocale();
  const isId = locale === "id";
  const inspectLabel = isId ? "PERBESAR" : "INSPECT";
  const shotsUnit = isId ? "LAYAR" : "SHOTS";
  const ndaLabel = isId ? "ENTERPRISE · SKEMATIK NDA" : "ENTERPRISE · NDA SCHEMATIC";

  const images = useMemo<ProjectGalleryItem[]>(() => {
    if (project.gallery.length > 0) return [...project.gallery];
    const items: ProjectGalleryItem[] = [];
    if (project.shots) {
      items.push(
        { src: project.shots.front, alt: `${project.title} — primary view` },
        { src: project.shots.back, alt: `${project.title} — secondary view` }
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

  const [activeIndex, setActiveIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [thumbLoaded, setThumbLoaded] = useState<Record<string, boolean>>({});

  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const hasRealMedia = images.length > 0;

  const frontSrc =
    safeIndex === 0 && project.shots ? project.shots.front : (images[safeIndex]?.src ?? "");
  const backSrc =
    safeIndex === 0 && project.shots
      ? project.shots.back
      : (images[(safeIndex + 1) % Math.max(1, images.length)]?.src ?? frontSrc);
  const defaultLayout: FrameOrientation = project.shots?.layout ?? "landscape";

  const openViewerAt = (idx: number): void => {
    setActiveIndex(idx);
    setViewerOpen(true);
  };

  return (
    <div className="group/media flex flex-1 flex-col">
      {/* Main 16:10 CRT viewport */}
      <div
        className={cn(
          "bg-surface-deep relative w-full overflow-hidden",
          variant === "featured"
            ? "aspect-[16/10] lg:aspect-auto lg:min-h-[320px] lg:flex-1"
            : "border-border aspect-[16/10] border-b"
        )}
      >
        {hasRealMedia ? (
          <>
            <button
              type="button"
              onClick={() => openViewerAt(safeIndex)}
              data-testid="project-media-inspect"
              aria-label={
                isId
                  ? `Perbesar tangkapan layar ${project.title} (${images.length} tersedia)`
                  : `Inspect ${project.title} screenshots (${images.length} available)`
              }
              className="focus-visible:ring-accent-orange absolute inset-0 block h-full w-full cursor-pointer text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
            >
              <RetroTwinWindowStage
                frontSrc={frontSrc}
                backSrc={backSrc}
                category={project.category}
                slug={project.slug}
                defaultLayout={defaultLayout}
              />

              {/* CRT scanlines + diagonal glass glare sheen */}
              <div
                aria-hidden="true"
                className="crt-scanlines-subtle pointer-events-none absolute inset-0 z-20 opacity-45"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 shadow-[inset_0_0_24px_rgba(0,0,0,0.42)]"
                style={{
                  backgroundImage:
                    "linear-gradient(135deg, rgba(245, 240, 230, 0.05) 0%, transparent 38%)",
                }}
              />

              {/* Viewfinder corner reticles tucked along outer edge */}
              <span
                aria-hidden="true"
                className="border-foreground/35 pointer-events-none absolute top-2 left-2 z-20 size-2 border-t border-l"
              />
              <span
                aria-hidden="true"
                className="border-foreground/35 pointer-events-none absolute top-2 right-2 z-20 size-2 border-t border-r"
              />
              <span
                aria-hidden="true"
                className="border-foreground/35 pointer-events-none absolute bottom-2 left-2 z-20 size-2 border-b border-l"
              />
              <span
                aria-hidden="true"
                className="border-foreground/35 pointer-events-none absolute right-2 bottom-2 z-20 size-2 border-r border-b"
              />

              {/* Bottom-right inspect pill — sits cleanly below back window with zero header overlap */}
              <span className="border-border-strong bg-surface-deep/92 text-text-secondary group-hover/media:border-accent-orange group-hover/media:text-foreground absolute right-2.5 bottom-2.5 z-20 inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] transition-colors duration-150">
                <ExpandIcon className="text-accent-orange size-3" />
                <span>{inspectLabel}</span>
              </span>
            </button>

            {/* Top-left telemetry counter — sits cleanly above front window with zero overlap */}
            <span
              aria-hidden="true"
              className="border-border-strong bg-surface-deep/92 text-foreground pointer-events-none absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] tabular-nums"
            >
              <span className="bg-accent-orange size-1.5 shrink-0" />
              <span>
                SCR {String(safeIndex + 1).padStart(2, "0")}/
                {String(images.length).padStart(2, "0")}
              </span>
            </span>
          </>
        ) : (
          <div className="absolute inset-0">
            <RetroSchematicPreview
              category={project.category}
              slug={project.slug}
              ndaLabel={ndaLabel}
            />
          </div>
        )}
      </div>

      {/* Inline clickable screenshot thumbnail filmstrip (when 2+ gallery shots exist) */}
      {hasRealMedia && images.length > 1 && (
        <div className="border-border bg-surface-deep flex items-center justify-between gap-2 border-t px-3 py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {images.map((item, idx) => {
              const selected = idx === safeIndex;
              return (
                <button
                  key={`${item.src}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Preview screenshot ${String(idx + 1).padStart(2, "0")}: ${item.alt}`}
                  aria-pressed={selected}
                  className={cn(
                    "relative h-9 w-14 shrink-0 cursor-pointer overflow-hidden border transition-all duration-150",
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
                    sizes="64px"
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
                      "bg-surface-deep/85 absolute right-0.5 bottom-0.5 px-1 font-mono text-[8px] leading-tight tabular-nums",
                      selected ? "text-accent-orange" : "text-text-secondary"
                    )}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openViewerAt(safeIndex)}
            className="border-border bg-card text-text-secondary hover:border-accent-orange hover:text-foreground focus-visible:ring-accent-orange inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 border px-2.5 font-mono text-[10px] transition-colors duration-150 outline-none focus-visible:ring-2"
          >
            <ExpandIcon className="text-accent-orange size-3" />
            <span>
              {images.length} {shotsUnit}
            </span>
          </button>
        </div>
      )}

      {/* Full-screen zoom / pan / rotate screenshot inspector — lazy-loaded only on click */}
      {hasRealMedia && viewerOpen && (
        <LazyRetroImageViewer
          projectTitle={project.title}
          images={images}
          index={safeIndex}
          open={viewerOpen}
          onOpenChange={setViewerOpen}
          onIndexChange={setActiveIndex}
        />
      )}
    </div>
  );
}
