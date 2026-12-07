"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { RetroImageViewer } from "@/components/retro/retro-image-viewer";
import type { PortfolioProject, ProjectCategory, ProjectGalleryItem } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

interface ProjectMediaBayProps {
  project: PortfolioProject;
  variant: "featured" | "card";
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
 * Category-tailored dark Amber CRT dual-window schematic placeholder
 * (inspired by Coding Folks' WebWindows fallback) rendered cleanly until
 * real thumbnails/screenshots are uploaded via CMS.
 */
function RetroSchematicPreview({
  category,
  slug,
}: {
  category: ProjectCategory;
  slug: string;
}): React.JSX.Element {
  return (
    <div className="bg-surface-deep relative h-full w-full overflow-hidden">
      {/* Subtle 24px technical drafting grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(245, 240, 230, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(245, 240, 230, 0.06) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Warm ambient amber wash at bottom edge echoing Coding Folks slide glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 75% 70% at 50% 100%, rgba(255, 102, 0, 0.14) 0%, transparent 72%)",
        }}
      />

      {/* Back staggered hardware window (top-right) */}
      <div
        aria-hidden="true"
        className="border-border-strong/70 bg-card/90 absolute top-[10%] right-[8%] h-[68%] w-[58%] border shadow-[4px_4px_0px_#060504] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:translate-x-1 group-hover/media:-translate-y-0.5"
      >
        <div className="border-border bg-surface-deep flex items-center justify-between border-b px-2.5 py-1.5">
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
          "border-border-strong bg-surface-deep/98 absolute bottom-[-6%] left-[8%] border shadow-[4px_4px_0px_#060504] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:-translate-x-1 group-hover/media:-translate-y-1",
          category === "Mobile" ? "h-[78%] w-[38%]" : "h-[68%] w-[60%]"
        )}
      >
        <div className="border-border bg-card flex items-center justify-between border-b px-2.5 py-1.5">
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

      {/* CMS-ready badge with exact required cover resolution */}
      <span className="border-border bg-surface-deep/90 text-muted-foreground absolute right-2.5 bottom-2.5 border px-2 py-0.5 font-mono text-[9px] tracking-[0.06em] uppercase tabular-nums">
        1600×1000 · 16:10 · CMS READY
      </span>
    </div>
  );
}

/**
 * Unified CMS-ready project visual showcase bay (inspired by Coding Folks'
 * WebWindows + ScreenCarousel + ImageViewer):
 * - Renders twin staggered windows when `project.shots` is set on grid cards
 * - Renders main CRT screen + clickable filmstrip when `project.gallery` has multiple images
 * - Clicking any screenshot opens the full-screen zoom/pan/rotate RetroImageViewer
 * - Automatically displays a tailored Amber CRT dual-window schematic until CMS images arrive
 */
export function ProjectMediaBay({ project, variant }: ProjectMediaBayProps): React.JSX.Element {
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

  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const activeImage = images[safeIndex];
  const hasRealMedia = images.length > 0;
  const showTwinWindows = variant === "card" && Boolean(project.shots);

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
            ? "min-h-[240px] flex-1 lg:min-h-[296px]"
            : "border-border aspect-[16/10] border-b"
        )}
      >
        {hasRealMedia ? (
          <>
            <button
              type="button"
              onClick={() => openViewerAt(safeIndex)}
              aria-label={`Inspect ${project.title} screenshots (${images.length} available)`}
              className="focus-visible:ring-accent-orange absolute inset-0 block h-full w-full cursor-pointer text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
            >
              {showTwinWindows && project.shots ? (
                /* Coding Folks-style twin staggered screenshot windows on dark CRT stage */
                <div className="bg-surface-deep relative h-full w-full overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3"
                    style={{
                      backgroundImage:
                        "radial-gradient(ellipse 75% 70% at 50% 100%, rgba(255, 102, 0, 0.18) 0%, transparent 72%)",
                    }}
                  />
                  {/* Back window */}
                  <div className="border-border-strong/70 bg-card absolute top-[8%] right-[7%] h-[74%] w-[58%] overflow-hidden border shadow-[4px_4px_0px_#060504] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:translate-x-1 group-hover/media:-translate-y-0.5">
                    <Image
                      src={project.shots.back}
                      alt=""
                      aria-hidden="true"
                      fill
                      sizes="(max-width: 768px) 60vw, 320px"
                      className="object-cover object-top"
                    />
                  </div>
                  {/* Front window */}
                  <div className="border-border-strong bg-surface-deep absolute bottom-[-6%] left-[7%] h-[74%] w-[60%] overflow-hidden border shadow-[4px_4px_0px_#060504] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:-translate-x-1 group-hover/media:-translate-y-1">
                    <Image
                      src={project.shots.front}
                      alt=""
                      aria-hidden="true"
                      fill
                      sizes="(max-width: 768px) 60vw, 320px"
                      className="object-cover object-top"
                    />
                  </div>
                </div>
              ) : (
                activeImage && (
                  <Image
                    src={activeImage.src}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes={
                      variant === "featured"
                        ? "(max-width: 1024px) 100vw, 560px"
                        : "(max-width: 768px) 100vw, 520px"
                    }
                    className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:scale-[1.03]"
                  />
                )
              )}

              {/* CRT scanlines + diagonal glass glare sheen */}
              <div
                aria-hidden="true"
                className="crt-scanlines-subtle pointer-events-none absolute inset-0 opacity-55"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(0,0,0,0.42)]"
                style={{
                  backgroundImage:
                    "linear-gradient(135deg, rgba(245, 240, 230, 0.06) 0%, transparent 40%)",
                }}
              />

              {/* Viewfinder corner reticles tucked along outer edge so pills never overlap */}
              <span
                aria-hidden="true"
                className="border-foreground/45 pointer-events-none absolute top-2 left-2 size-2 border-t border-l"
              />
              <span
                aria-hidden="true"
                className="border-foreground/45 pointer-events-none absolute top-2 right-2 size-2 border-t border-r"
              />
              <span
                aria-hidden="true"
                className="border-foreground/45 pointer-events-none absolute bottom-2 left-2 size-2 border-b border-l"
              />
              <span
                aria-hidden="true"
                className="border-foreground/45 pointer-events-none absolute right-2 bottom-2 size-2 border-r border-b"
              />

              {/* Top-right inspect / lightbox trigger pill */}
              <span className="border-border-strong bg-surface-deep/90 text-text-secondary group-hover/media:border-accent-orange group-hover/media:text-foreground absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] transition-colors duration-150">
                <ExpandIcon className="text-accent-orange size-3" />
                <span>INSPECT</span>
              </span>
            </button>

            {/* Non-interactive telemetry & caption overlays outside button for clean accessible name */}
            <span
              aria-hidden="true"
              className="border-border-strong bg-surface-deep/90 text-foreground pointer-events-none absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] tabular-nums"
            >
              <span className="bg-accent-orange size-1.5 shrink-0" />
              <span>
                SCR {String(safeIndex + 1).padStart(2, "0")}/
                {String(images.length).padStart(2, "0")}
              </span>
            </span>

            {activeImage?.caption && variant === "featured" && (
              <span
                aria-hidden="true"
                className="border-border bg-surface-deep/90 text-text-secondary pointer-events-none absolute right-3.5 bottom-3.5 left-3.5 truncate border px-2.5 py-1 font-mono text-[10px]"
              >
                {activeImage.caption}
              </span>
            )}
          </>
        ) : (
          <div className="absolute inset-0">
            <RetroSchematicPreview category={project.category} slug={project.slug} />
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
                  <Image
                    src={item.src}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="64px"
                    className="object-cover"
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
            <span>{images.length} SHOTS</span>
          </button>
        </div>
      )}

      {/* Full-screen zoom / pan / rotate screenshot inspector */}
      {hasRealMedia && (
        <RetroImageViewer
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
