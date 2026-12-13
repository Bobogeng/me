"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useLocale } from "next-intl";
import { RetroMediaLoader } from "@/components/retro/retro-media-loader";
import type { ProjectGalleryItem } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

interface RetroImageViewerProps {
  projectTitle: string;
  images: readonly ProjectGalleryItem[];
  index: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onIndexChange: (index: number) => void;
}

interface ViewState {
  scale: number;
  x: number;
  y: number;
  rotation: number;
}

const FIT: ViewState = { scale: 1, x: 0, y: 0, rotation: 0 };
const MIN_SCALE = 1;
const STEP = 1.25;
const PAN_STEP = 80;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const TOOL_BUTTON =
  "border-border bg-card text-text-secondary hover:border-accent-orange/70 hover:bg-surface-raised hover:text-foreground focus-visible:ring-accent-orange inline-flex size-8 cursor-pointer items-center justify-center border transition-colors duration-150 outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-border disabled:hover:bg-card disabled:hover:text-text-secondary";

function ViewerIcon({ d }: { d: string }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className="size-3.5"
    >
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  zoomOut: "M3 8H13",
  zoomIn: "M8 3V13M3 8H13",
  fit: "M2.5 5V2.5H5M11 2.5H13.5V5M13.5 11V13.5H11M5 13.5H2.5V11",
  rotateLeft: "M4 6.5V3H7.5M4.5 3.5A5.5 5.5 0 1 1 3 9.5",
  rotateRight: "M12 6.5V3H8.5M11.5 3.5A5.5 5.5 0 1 0 13 9.5",
  fullscreen: "M2.5 6V2.5H6M10 2.5H13.5V6M13.5 10V13.5H10M6 13.5H2.5V10",
  close: "M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5",
  prev: "M10 3.5L5.5 8L10 12.5",
  next: "M6 3.5L10.5 8L6 12.5",
} as const;

interface StageProps {
  projectTitle: string;
  images: readonly ProjectGalleryItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * Persistent viewer stage kept mounted across image switches so keyboard
 * listeners, focus, and looping navigation never drop after switching frames.
 */
function ViewerStage({
  projectTitle,
  images,
  index,
  onIndexChange,
  onClose,
}: StageProps): React.JSX.Element {
  const locale = useLocale();
  const isId = locale === "id";
  const safeIndex =
    images.length > 0 ? ((index % images.length) + images.length) % images.length : 0;
  const image = images[safeIndex];
  const imageSrc = image?.src ?? "";
  const [view, setView] = useState<ViewState>(FIT);
  const [eased, setEased] = useState(false);
  const [ratio, setRatio] = useState(1);
  const [grabbing, setGrabbing] = useState(false);
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const [thumbLoaded, setThumbLoaded] = useState<Record<string, boolean>>({});
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const viewRef = useRef(view);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistRef = useRef(0);

  const markImageLoaded = useCallback((src: string) => {
    setLoadedMap((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const measure = useCallback(() => {
    const el = imageRef.current;
    if (el && el.naturalWidth > 0 && el.offsetWidth > 0) {
      setRatio(el.offsetWidth / el.naturalWidth);
      if (imageSrc) markImageLoaded(imageSrc);
    }
  }, [imageSrc, markImageLoaded]);

  /* Mark cached lightbox image loaded immediately on switch/open */
  useEffect(() => {
    const el = imageRef.current;
    if (!imageSrc || !el || !el.complete || el.naturalWidth <= 0) return;
    const raf = window.requestAnimationFrame(() => measure());
    return () => window.cancelAnimationFrame(raf);
  }, [imageSrc, measure]);

  const limits = useCallback(
    (scale: number, rotation: number) => {
      const img = imageRef.current;
      if (!img || !stageEl) return { x: 0, y: 0 };
      const turned = Math.abs(rotation / 90) % 2 === 1;
      const width = (turned ? img.offsetHeight : img.offsetWidth) * scale;
      const height = (turned ? img.offsetWidth : img.offsetHeight) * scale;
      return {
        x: Math.max(0, (width - stageEl.clientWidth) / 2),
        y: Math.max(0, (height - stageEl.clientHeight) / 2),
      };
    },
    [stageEl]
  );

  const maxScale = useCallback(() => {
    const img = imageRef.current;
    const actual = img && img.offsetWidth > 0 ? img.naturalWidth / img.offsetWidth : 1;
    return Math.max(6, actual * 2);
  }, []);

  const place = useCallback(
    (next: ViewState, shouldEase: boolean) => {
      const scale = clamp(next.scale, MIN_SCALE, maxScale());
      const room = limits(scale, next.rotation);
      setEased(shouldEase);
      const clamped: ViewState = {
        scale,
        rotation: next.rotation,
        x: clamp(next.x, -room.x, room.x),
        y: clamp(next.y, -room.y, room.y),
      };
      viewRef.current = clamped;
      setView(clamped);
    },
    [limits, maxScale]
  );

  const zoomAt = useCallback(
    (scale: number, px: number, py: number, shouldEase: boolean) => {
      const current = viewRef.current;
      const next = clamp(scale, MIN_SCALE, maxScale());
      const k = next / current.scale;
      place(
        {
          ...current,
          scale: next,
          x: px - (px - current.x) * k,
          y: py - (py - current.y) * k,
        },
        shouldEase
      );
    },
    [maxScale, place]
  );

  const zoomBy = useCallback(
    (factor: number): void => zoomAt(viewRef.current.scale * factor, 0, 0, true),
    [zoomAt]
  );

  const fit = useCallback((): void => place(FIT, true), [place]);

  const actualSize = useCallback((): void => {
    const img = imageRef.current;
    if (!img || img.offsetWidth === 0) return;
    zoomAt(img.naturalWidth / img.offsetWidth, 0, 0, true);
  }, [zoomAt]);

  const rotate = useCallback(
    (turns: number): void =>
      place({ ...viewRef.current, rotation: viewRef.current.rotation + turns * 90 }, true),
    [place]
  );

  /** Looping navigation across all screenshots (wraps cleanly 0 <-> length - 1) */
  const go = useCallback(
    (nextIndex: number) => {
      if (images.length <= 1) return;
      const wrapped = ((nextIndex % images.length) + images.length) % images.length;
      setEased(false);
      viewRef.current = FIT;
      setView(FIT);
      pointers.current.clear();
      pinchDistRef.current = 0;
      setGrabbing(false);
      onIndexChange(wrapped);
    },
    [images.length, onIndexChange]
  );

  const toggleFullscreen = useCallback((): void => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void contentRef.current?.requestFullscreen?.();
    }
  }, []);

  useEffect(() => {
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  useEffect(() => {
    if (!stageEl) return;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const rect = stageEl.getBoundingClientRect();
      const px = e.clientX - rect.left - rect.width / 2;
      const py = e.clientY - rect.top - rect.height / 2;
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
      zoomAt(viewRef.current.scale * factor, px, py, false);
    };
    stageEl.addEventListener("wheel", onWheel, { passive: false });
    return () => stageEl.removeEventListener("wheel", onWheel);
  }, [stageEl, zoomAt]);

  /* Global keyboard handler while viewer is open so shortcuts never break on focus/switch */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const { scale } = viewRef.current;
      const pan = (dx: number, dy: number): void =>
        place({ ...viewRef.current, x: viewRef.current.x + dx, y: viewRef.current.y + dy }, true);

      switch (e.key) {
        case "+":
        case "=":
          e.preventDefault();
          e.stopPropagation();
          zoomBy(STEP);
          break;
        case "-":
        case "_":
          e.preventDefault();
          e.stopPropagation();
          zoomBy(1 / STEP);
          break;
        case "0":
          e.preventDefault();
          e.stopPropagation();
          fit();
          break;
        case "1":
          e.preventDefault();
          e.stopPropagation();
          actualSize();
          break;
        case "r":
        case "R":
          e.preventDefault();
          e.stopPropagation();
          rotate(e.shiftKey ? -1 : 1);
          break;
        case "f":
        case "F":
          e.preventDefault();
          e.stopPropagation();
          toggleFullscreen();
          break;
        case "ArrowLeft":
          e.preventDefault();
          e.stopPropagation();
          if (scale > 1.01) pan(PAN_STEP, 0);
          else go(safeIndex - 1);
          break;
        case "ArrowRight":
          e.preventDefault();
          e.stopPropagation();
          if (scale > 1.01) pan(-PAN_STEP, 0);
          else go(safeIndex + 1);
          break;
        case "ArrowUp":
          if (scale > 1.01) {
            e.preventDefault();
            e.stopPropagation();
            pan(0, PAN_STEP);
          }
          break;
        case "ArrowDown":
          if (scale > 1.01) {
            e.preventDefault();
            e.stopPropagation();
            pan(0, -PAN_STEP);
          }
          break;
        default:
          break;
      }
    };

    /* Capture phase intercepts Arrow keys before Base UI Dialog.Popup swallows COMPOSITE_KEYS */
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [actualSize, fit, go, place, rotate, safeIndex, toggleFullscreen, zoomBy]);

  const computePinch = (): number => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pinchDistRef.current = computePinch();
    setGrabbing(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistRef.current > 0) {
        zoomAt(
          (viewRef.current.scale * distance) / pinchDistRef.current,
          (a.x + b.x) / 2 - rect.left - rect.width / 2,
          (a.y + b.y) / 2 - rect.top - rect.height / 2,
          false
        );
      }
      pinchDistRef.current = distance;
      return;
    }

    const current = viewRef.current;
    place(
      {
        ...current,
        x: current.x + (e.clientX - last.x),
        y: current.y + (e.clientY - last.y),
      },
      false
    );
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>): void => {
    pointers.current.delete(e.pointerId);
    pinchDistRef.current = computePinch();
    if (pointers.current.size === 0) setGrabbing(false);
  };

  const onDoubleClick = (e: React.MouseEvent<HTMLDivElement>): void => {
    if (viewRef.current.scale > 1.01) {
      fit();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    zoomAt(
      2.4,
      e.clientX - rect.left - rect.width / 2,
      e.clientY - rect.top - rect.height / 2,
      true
    );
  };

  const zoomed = view.scale > 1.01;
  const percent = Math.round(view.scale * ratio * 100);

  return (
    <div
      ref={contentRef}
      tabIndex={-1}
      className="bg-surface-deep/98 flex h-full w-full flex-col outline-none"
    >
      {/* Top Amber CRT hardware toolbar */}
      <div className="border-border bg-surface-deep retro-hatch-header flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 font-mono text-xs tabular-nums">
          <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
          <span className="text-foreground shrink-0">
            SCR {String(safeIndex + 1).padStart(2, "0")}/{String(images.length).padStart(2, "0")}
          </span>
          <span className="text-muted-foreground hidden sm:inline">{"//"}</span>
          <span className="text-text-secondary hidden truncate sm:inline">
            {image?.caption ?? image?.alt ?? projectTitle}
          </span>
        </div>

        <div role="toolbar" aria-label="Image viewer controls" className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out"
            title="Zoom out (-)"
            disabled={!zoomed}
            onClick={() => zoomBy(1 / STEP)}
            className={TOOL_BUTTON}
          >
            <ViewerIcon d={ICONS.zoomOut} />
          </button>

          <button
            type="button"
            onClick={fit}
            title="Reset zoom (0)"
            aria-label={`Reset zoom (${percent}%)`}
            className="border-border bg-card text-foreground hover:border-accent-orange/70 h-8 min-w-14 cursor-pointer border px-2 font-mono text-[11px] tabular-nums transition-colors duration-150"
          >
            {percent}%
          </button>

          <button
            type="button"
            aria-label="Zoom in"
            title="Zoom in (+)"
            onClick={() => zoomBy(STEP)}
            className={TOOL_BUTTON}
          >
            <ViewerIcon d={ICONS.zoomIn} />
          </button>

          <span aria-hidden="true" className="bg-border mx-1 hidden h-4 w-px sm:inline-block" />

          <button
            type="button"
            aria-label="Fit to screen"
            title="Fit to screen (0)"
            onClick={fit}
            className={cn(TOOL_BUTTON, "hidden sm:inline-flex")}
          >
            <ViewerIcon d={ICONS.fit} />
          </button>

          <button
            type="button"
            aria-label="Actual size 1:1"
            title="Actual size (1)"
            onClick={actualSize}
            className="border-border bg-card text-text-secondary hover:border-accent-orange/70 hover:text-foreground hidden h-8 cursor-pointer items-center justify-center border px-2 font-mono text-[10px] transition-colors duration-150 sm:inline-flex"
          >
            1:1
          </button>

          <button
            type="button"
            aria-label="Rotate counterclockwise"
            title="Rotate left (Shift+R)"
            onClick={() => rotate(-1)}
            className={cn(TOOL_BUTTON, "hidden sm:inline-flex")}
          >
            <ViewerIcon d={ICONS.rotateLeft} />
          </button>

          <button
            type="button"
            aria-label="Rotate clockwise"
            title="Rotate right (R)"
            onClick={() => rotate(1)}
            className={cn(TOOL_BUTTON, "hidden sm:inline-flex")}
          >
            <ViewerIcon d={ICONS.rotateRight} />
          </button>

          <button
            type="button"
            aria-label="Toggle fullscreen"
            title="Fullscreen (F)"
            onClick={toggleFullscreen}
            className={cn(TOOL_BUTTON, "hidden md:inline-flex")}
          >
            <ViewerIcon d={ICONS.fullscreen} />
          </button>

          <span aria-hidden="true" className="bg-border mx-1 h-4 w-px" />

          <button
            type="button"
            aria-label="Close image viewer"
            title="Close (Esc)"
            onClick={onClose}
            className={cn(
              TOOL_BUTTON,
              "hover:border-accent-orange hover:bg-accent-orange hover:text-accent-orange-foreground"
            )}
          >
            <ViewerIcon d={ICONS.close} />
          </button>
        </div>
      </div>

      {/* Interactive zoom / pan CRT stage */}
      <div
        ref={setStageEl}
        data-retro-grab={zoomed || grabbing ? "true" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
        className="relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden p-4 select-none sm:p-8"
      >
        <RetroMediaLoader
          visible={Boolean(image && !loadedMap[image.src])}
          variant="stage"
          label="INSPECT // LOADING HIGH-RES"
          sublabel={`FRAME ${String(safeIndex + 1).padStart(2, "0")} // OPTICAL STAGE`}
        />
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- dynamic naturalWidth measurement & GPU transform pan/zoom
          <img
            ref={imageRef}
            src={image.src}
            alt={image.alt}
            draggable={false}
            onLoad={measure}
            onError={() => markImageLoaded(image.src)}
            style={{
              transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale}) rotate(${view.rotation}deg)`,
              transition: eased
                ? "transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease-out"
                : "opacity 280ms ease-out",
            }}
            className={cn(
              "border-border-strong max-h-full max-w-full border object-contain shadow-[4px_4px_0px_#060504] will-change-transform",
              loadedMap[image.src] ? "opacity-100" : "opacity-0"
            )}
          />
        )}

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous screenshot"
              onPointerDown={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              onClick={() => go(safeIndex - 1)}
              className={cn(
                TOOL_BUTTON,
                "bg-surface-deep/90 absolute top-1/2 left-4 z-10 size-10 -translate-y-1/2"
              )}
            >
              <ViewerIcon d={ICONS.prev} />
            </button>

            <button
              type="button"
              aria-label="Next screenshot"
              onPointerDown={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              onClick={() => go(safeIndex + 1)}
              className={cn(
                TOOL_BUTTON,
                "bg-surface-deep/90 absolute top-1/2 right-4 z-10 size-10 -translate-y-1/2"
              )}
            >
              <ViewerIcon d={ICONS.next} />
            </button>
          </>
        )}
      </div>

      {/* Bottom filmstrip switcher + shortcut telemetry */}
      <div className="border-border bg-surface-deep flex flex-col gap-2.5 border-t px-4 py-3 sm:px-6">
        {images.length > 1 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-0.5">
            {images.map((item, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={`${item.src}-${idx}`}
                  type="button"
                  onClick={() => go(idx)}
                  aria-label={`View screenshot ${idx + 1}: ${item.alt}`}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "relative h-12 w-20 shrink-0 cursor-pointer overflow-hidden border transition-colors duration-150",
                    active
                      ? "border-accent-orange ring-accent-orange/40 ring-1"
                      : "border-border hover:border-border-strong opacity-55 hover:opacity-100"
                  )}
                >
                  <RetroMediaLoader visible={!thumbLoaded[item.src]} variant="compact" />
                  {/* eslint-disable-next-line @next/next/no-img-element -- lightweight lightbox filmstrip thumbnail */}
                  <img
                    src={item.src}
                    alt=""
                    aria-hidden="true"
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
                      "size-full object-cover object-top transition-opacity duration-250",
                      thumbLoaded[item.src] ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span
                    className={cn(
                      "bg-surface-deep/85 absolute right-1 bottom-1 px-1 font-mono text-[9px] tabular-nums",
                      active ? "text-accent-orange" : "text-text-secondary"
                    )}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <p className="text-muted-foreground hidden text-center font-mono text-[10px] tracking-[0.06em] uppercase sm:block">
          {isId
            ? "SCROLL ZOOM · KLIK GANDA 2.4× · SERET GESER · ← / → PINDAH · R PUTAR · ESC TUTUP"
            : "WHEEL ZOOM · DOUBLE-CLICK 2.4× · DRAG PAN · ← / → LOOP SWITCH · R ROTATE · ESC CLOSE"}
        </p>
      </div>
    </div>
  );
}

/**
 * Full-screen Amber CRT Screenshot Inspector:
 * - Positions DialogPrimitive.Popup directly as `fixed inset-0` and suppresses
 *   scroll-on-focus-return so pressing Esc NEVER jumps scroll to the footer.
 * - Keeps ViewerStage mounted across slide switches with global looping keybinds.
 */
export function RetroImageViewer({
  projectTitle,
  images,
  index,
  open,
  onOpenChange,
  onIndexChange,
}: RetroImageViewerProps): React.JSX.Element {
  const savedScrollYRef = useRef<number | null>(null);
  const triggerElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      savedScrollYRef.current = window.scrollY;
      triggerElRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      return;
    }

    if (savedScrollYRef.current !== null) {
      const targetY = savedScrollYRef.current;
      const triggerEl = triggerElRef.current;
      savedScrollYRef.current = null;
      triggerElRef.current = null;

      window.requestAnimationFrame(() => {
        if (triggerEl && triggerEl.isConnected) {
          triggerEl.focus({ preventScroll: true });
        }
        if (Math.abs(window.scrollY - targetY) > 2) {
          window.scrollTo({ top: targetY, behavior: "instant" });
        }
      });
    }
  }, [open]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-[84] bg-black/85" />
        <DialogPrimitive.Popup
          finalFocus={false}
          aria-label={`${projectTitle} screenshot viewer`}
          className="fixed inset-0 z-[85] outline-none"
        >
          <DialogPrimitive.Title className="sr-only">
            {projectTitle} screenshots
          </DialogPrimitive.Title>
          {open && images.length > 0 && (
            <ViewerStage
              projectTitle={projectTitle}
              images={images}
              index={index}
              onIndexChange={onIndexChange}
              onClose={() => onOpenChange(false)}
            />
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
