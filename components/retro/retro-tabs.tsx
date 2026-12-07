"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface RetroTabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface RetroTabListProps<T extends string> {
  items: readonly RetroTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Hardware rack tab selector inspired by Coding Folks' sliding TabList and
 * Braun / Teenage Engineering bay switches:
 * - Active hardware keyplate glides smoothly underneath the selected tab (inset-y-0, zero offset)
 * - Amber reticle outline leaves the active tab to track hovered tabs seamlessly
 * - Full keyboard navigation (ArrowLeft, ArrowRight, Home, End)
 * - Direct DOM ref transforms for 60fps transitions and zero effect setState churn
 */
export function RetroTabList<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className,
}: RetroTabListProps<T>): React.JSX.Element {
  const idPrefix = useId();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const outlineRef = useRef<HTMLSpanElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);

  const activeBoxRef = useRef<{ x: number; width: number } | null>(null);
  const hoveringRef = useRef(false);

  const syncScrollThumb = useCallback(() => {
    const scroller = scrollerRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!scroller || !track || !thumb) return;
    const max = scroller.scrollWidth - scroller.clientWidth;
    if (max <= 1) {
      track.style.display = "none";
      return;
    }
    track.style.display = "block";
    const progress = scroller.scrollLeft / max;
    const travel = Math.max(0, track.clientWidth - thumb.offsetWidth);
    thumb.style.transform = `translate3d(${progress * travel}px, 0, 0)`;
  }, []);

  const syncActiveBox = useCallback(() => {
    const idx = items.findIndex((item) => item.id === value);
    const activeTab = tabRefs.current[idx];
    const indicator = indicatorRef.current;
    const outline = outlineRef.current;
    if (!activeTab || !indicator) return;

    const x = activeTab.offsetLeft;
    const width = activeTab.offsetWidth;
    activeBoxRef.current = { x, width };

    indicator.style.width = `${width}px`;
    indicator.style.transform = `translate3d(${x}px, 0, 0)`;
    indicator.style.opacity = "1";

    if (outline && !hoveringRef.current) {
      outline.style.width = `${width}px`;
      outline.style.transform = `translate3d(${x}px, 0, 0)`;
      outline.style.opacity = "0";
    }
  }, [items, value]);

  /* Position immediately before paint, then enable smooth glides on subsequent switches */
  useLayoutEffect(() => {
    syncActiveBox();
    const raf = window.requestAnimationFrame(() => {
      indicatorRef.current?.setAttribute("data-placed", "true");
      outlineRef.current?.setAttribute("data-placed", "true");
    });
    return () => window.cancelAnimationFrame(raf);
  }, [syncActiveBox]);

  useEffect(() => {
    syncScrollThumb();
    const list = listRef.current;
    const observer =
      list && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            syncActiveBox();
            syncScrollThumb();
          })
        : null;
    if (list) observer?.observe(list);
    window.addEventListener("resize", syncScrollThumb, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncScrollThumb);
    };
  }, [syncActiveBox, syncScrollThumb]);

  /* Bring selected tab cleanly into view on narrow horizontal scrollers */
  useEffect(() => {
    const scroller = scrollerRef.current;
    const idx = items.findIndex((item) => item.id === value);
    const selected = tabRefs.current[idx];
    if (!scroller || !selected || scroller.scrollWidth <= scroller.clientWidth) return;
    scroller.scrollTo?.({
      left: selected.offsetLeft - (scroller.clientWidth - selected.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [items, value]);

  const handleTabHover = (tab: HTMLButtonElement): void => {
    const outline = outlineRef.current;
    if (!outline) return;
    hoveringRef.current = true;
    outline.style.width = `${tab.offsetWidth}px`;
    outline.style.transform = `translate3d(${tab.offsetLeft}px, 0, 0)`;
    outline.style.opacity = "1";
  };

  const handleListLeave = (): void => {
    const outline = outlineRef.current;
    hoveringRef.current = false;
    if (!outline) return;
    const box = activeBoxRef.current;
    if (box) {
      outline.style.width = `${box.width}px`;
      outline.style.transform = `translate3d(${box.x}px, 0, 0)`;
    }
    outline.style.opacity = "0";
  };

  const selectIndex = (targetIndex: number): void => {
    const nextIdx = (targetIndex + items.length) % items.length;
    onChange(items[nextIdx].id);
    tabRefs.current[nextIdx]?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent, index: number): void => {
    const nextTarget =
      event.key === "ArrowRight"
        ? index + 1
        : event.key === "ArrowLeft"
          ? index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? items.length - 1
              : null;
    if (nextTarget === null) return;
    event.preventDefault();
    selectIndex(nextTarget);
  };

  return (
    <div className={cn("retro-chassis-shadow w-full max-w-full lg:w-fit", className)}>
      <div className="border-border-strong bg-surface-deep overflow-hidden border">
        <div
          ref={scrollerRef}
          onScroll={syncScrollThumb}
          className="overflow-x-auto [&::-webkit-scrollbar]:hidden"
        >
          <div
            ref={listRef}
            role="tablist"
            aria-label={ariaLabel}
            onPointerLeave={handleListLeave}
            className="divide-border relative flex h-10 w-full items-stretch divide-x sm:w-max sm:min-w-full"
          >
            {/* Gliding active hardware keyplate — locked inset-y-0 so zero overhang ever */}
            <span
              ref={indicatorRef}
              aria-hidden="true"
              data-retro-tab-indicator="true"
              className="bg-surface-raised pointer-events-none absolute inset-y-0 left-0 z-0 opacity-0 data-[placed=true]:transition-[transform,width] data-[placed=true]:duration-300 data-[placed=true]:ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <span className="bg-accent-orange absolute inset-x-0 top-0 h-[2px]" />
              <span className="bg-accent-orange/25 absolute inset-x-0 bottom-0 h-px" />
            </span>

            {/* Pointer-tracking amber reticle outline (Coding Folks gliding outline pattern) */}
            <span
              ref={outlineRef}
              aria-hidden="true"
              data-retro-tab-outline="true"
              className="border-accent-orange/80 pointer-events-none absolute inset-y-0 left-0 z-20 border opacity-0 data-[placed=true]:transition-[transform,width,opacity] data-[placed=true]:duration-300 data-[placed=true]:ease-[cubic-bezier(0.22,1,0.36,1)]"
            />

            {items.map((item, idx) => {
              const isSelected = item.id === value;
              return (
                <button
                  key={item.id}
                  ref={(node) => {
                    tabRefs.current[idx] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`${idPrefix}-tab-${item.id}`}
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => onChange(item.id)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "touch") return;
                    handleTabHover(event.currentTarget);
                  }}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(":focus-visible")) {
                      handleTabHover(event.currentTarget);
                    }
                  }}
                  onKeyDown={(event) => handleKeyDown(event, idx)}
                  className={cn(
                    "focus-visible:ring-accent-orange relative z-10 inline-flex h-full flex-1 shrink-0 cursor-pointer items-center justify-center gap-1 px-1.5 font-mono text-[11px] whitespace-nowrap transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-inset sm:flex-none sm:gap-2 sm:px-3.5 sm:text-xs",
                    isSelected ? "text-foreground" : "text-text-secondary hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "hidden text-[10px] tabular-nums transition-colors duration-200 sm:inline",
                      isSelected ? "text-accent-orange" : "text-muted-foreground"
                    )}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  <span className="font-medium">{item.label}</span>

                  {item.count !== undefined && (
                    <span
                      className={cn(
                        "hidden min-w-[1.25rem] items-center justify-center border px-1 py-px text-[10px] leading-none tabular-nums transition-colors duration-200 min-[420px]:inline-flex",
                        isSelected
                          ? "border-accent-orange/45 bg-accent-orange/15 text-accent-orange"
                          : "border-border bg-card/80 text-muted-foreground"
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile horizontal scroll indicator track (hidden automatically when all tabs fit) */}
        <div
          ref={trackRef}
          aria-hidden="true"
          className="border-border bg-card relative hidden h-1 w-full border-t"
        >
          <span
            ref={thumbRef}
            className="bg-accent-orange absolute inset-y-0 left-0 w-16 will-change-transform"
          />
        </div>
      </div>
    </div>
  );
}
