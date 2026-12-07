"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CurtainSpeed = "compact" | "medium" | "tall";

export type RevealVariant =
  | "drop-mask"
  | "shutter-down"
  | "blueprint-unfold"
  | "chassis-drop"
  | "ledger-cascade"
  | "signal-drop";

const CURTAIN_DURATION_MS: Record<CurtainSpeed, number> = {
  compact: 760,
  medium: 920,
  tall: 1080,
};

const REVEAL_DURATION_MS: Record<RevealVariant, number> = {
  "drop-mask": 620,
  "shutter-down": 740,
  "blueprint-unfold": 640,
  "chassis-drop": 620,
  "ledger-cascade": 480,
  "signal-drop": 440,
};

type ObserverCallback = (entry: IntersectionObserverEntry) => void;

const sharedObservers = new Map<
  string,
  { observer: IntersectionObserver; callbacks: WeakMap<Element, ObserverCallback> }
>();

/**
 * Shared singleton IntersectionObserver pool keyed by rootMargin so every
 * SectionCurtain and ScrollReveal shares one native observer with zero
 * synchronous layout reads and zero React re-renders during hydration.
 */
function observeShared(
  element: Element,
  rootMargin: string,
  callback: ObserverCallback
): () => void {
  let pool = sharedObservers.get(rootMargin);
  if (!pool) {
    const callbacks = new WeakMap<Element, ObserverCallback>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          callbacks.get(entry.target)?.(entry);
        }
      },
      { rootMargin, threshold: 0.01 }
    );
    pool = { observer, callbacks };
    sharedObservers.set(rootMargin, pool);
  }

  pool.callbacks.set(element, callback);
  pool.observer.observe(element);

  return () => {
    pool.callbacks.delete(element);
    pool.observer.unobserve(element);
  };
}

function CurtainCrosshairSvg({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 11 11"
      fill="none"
      className={cn("pointer-events-none select-none", className)}
    >
      <path d="M5.5 0V11M0 5.5H11" stroke="rgba(245, 240, 230, 0.82)" strokeWidth="1" />
      <rect x="4.5" y="4.5" width="2" height="2" fill="#ff6600" />
    </svg>
  );
}

interface SectionCurtainProps {
  children: ReactNode;
  speed?: CurtainSpeed;
  surfaceClassName?: string;
  borderBottom?: boolean;
  marksBottom?: boolean;
  /** Optional static top registration marks rendered outside the clipped body. */
  topMarks?: ReactNode;
  /** Optional static bottom registration marks shown once the curtain settles. */
  bottomMarks?: ReactNode;
  innerClassName?: string;
}

/**
 * Architectural CRT mechanical curtain for SectionFrame:
 * - Zero React state / zero hydration re-renders (pure imperative data-attributes + CSS).
 * - Offscreen sections retain content-visibility:auto during initial page load for
 *   near-zero Frame-1 TBT, then switch to content-visibility:visible the moment they open.
 * - Pulls the horizontal hairline + (+) crosshairs downward from top to bottom in
 *   lockstep with a GPU clip-path reveal, then clears clip-path on settle.
 */
export function SectionCurtain({
  children,
  speed = "medium",
  surfaceClassName = "bg-background",
  borderBottom = false,
  marksBottom = false,
  topMarks,
  bottomMarks,
  innerClassName,
}: SectionCurtainProps): React.JSX.Element {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const durationMs = CURTAIN_DURATION_MS[speed];

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;

    const frameHost = node.closest<HTMLElement>("[data-curtain-frame]");
    let initialized = false;
    let opened = false;
    let openRaf: number | null = null;
    let settleTimer: number | null = null;

    const armChildren = (): void => {
      const reveals = node.querySelectorAll<HTMLElement>("[data-reveal]");
      for (const el of reveals) {
        if (el.dataset.reveal !== "visible" && el.dataset.reveal !== "settled-live") {
          el.dataset.reveal = "armed";
        }
      }
    };

    const wakeVisibleChildren = (): void => {
      const vh = window.innerHeight || 800;
      const reveals = node.querySelectorAll<HTMLElement>('[data-reveal="armed"]');
      for (const el of reveals) {
        const host = el.parentElement;
        if (!host) continue;
        if (host.getBoundingClientRect().top < vh * 0.96) {
          el.dispatchEvent(new CustomEvent("curtain-wake"));
        }
      }
    };

    const triggerOpen = (): void => {
      if (opened) return;
      opened = true;
      if (frameHost) frameHost.dataset.curtainOpen = "true";
      node.dataset.curtain = "opening";
      wakeVisibleChildren();
      settleTimer = window.setTimeout(() => {
        node.dataset.curtain = "settled";
      }, durationMs + 80);
    };

    const observeTarget = frameHost ?? node;
    const unobserve = observeShared(observeTarget, "0px 0px -12% 0px", (entry) => {
      const vh = window.innerHeight || 800;
      const skippedOffscreen = !entry.isIntersecting && entry.boundingClientRect.height === 0;
      const inOrAbove =
        !skippedOffscreen && (entry.isIntersecting || entry.boundingClientRect.top < vh * 0.86);

      if (!initialized) {
        initialized = true;
        if (inOrAbove) {
          if (frameHost) frameHost.dataset.curtainOpen = "true";
          node.dataset.curtain = "settled";
          unobserve();
          return;
        }
        node.dataset.curtain = "armed";
        armChildren();
        return;
      }

      if (inOrAbove) {
        unobserve();
        if (frameHost) frameHost.dataset.curtainOpen = "true";
        openRaf = window.requestAnimationFrame(() => triggerOpen());
      }
    });

    return () => {
      unobserve();
      if (openRaf !== null) window.cancelAnimationFrame(openRaf);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
    };
  }, [durationMs]);

  const style = {
    "--curtain-dur": `${durationMs}ms`,
  } as CSSProperties;

  return (
    <div ref={rootRef} data-curtain="settled" style={style} className="relative w-full">
      {/* Static top rail registration marks stay crisp at the upper seam */}
      {topMarks}

      {/* Clipped curtain body: draws gutters, vertical rails, surface & content downward */}
      <div
        className={cn(
          "section-curtain-body hatch-gutter-dark relative w-full",
          surfaceClassName,
          borderBottom && "section-curtain-border-b"
        )}
      >
        <div
          className={cn(
            "border-border relative mx-auto w-full max-w-6xl min-[1200px]:border-x",
            surfaceClassName,
            innerClassName
          )}
        >
          {bottomMarks ? <div className="section-curtain-static-marks">{bottomMarks}</div> : null}
          {children}
        </div>
      </div>

      {/* Traveling mechanical bottom pull-rail carrying live (+) crosshairs top -> bottom */}
      <div
        aria-hidden="true"
        className="section-curtain-rail-track pointer-events-none absolute inset-0 z-30 overflow-visible"
      >
        <div className="section-curtain-rail-carrier relative h-full w-full">
          <div className="section-curtain-rail-bar absolute inset-x-0 bottom-0">
            {/* Full-bleed architectural hairline + warm phosphor leading edge */}
            <div className="border-border relative w-full border-b">
              <div className="section-curtain-glow absolute inset-x-0 -bottom-px h-[2px]" />
            </div>

            {/* Live (+) registration crosshairs + subtle vertical rail phosphor trace */}
            <div className="relative mx-auto w-full max-w-6xl">
              <span className="section-curtain-rail-trace absolute bottom-0 -left-px hidden h-8 w-px min-[1200px]:block" />
              <span className="section-curtain-rail-trace absolute -right-px bottom-0 hidden h-8 w-px min-[1200px]:block" />
              <CurtainCrosshairSvg
                className={cn(
                  "absolute -bottom-[0.5px] -left-[0.5px] hidden size-[11px] -translate-x-1/2 translate-y-1/2 min-[1200px]:block",
                  !marksBottom && "opacity-90"
                )}
              />
              <CurtainCrosshairSvg
                className={cn(
                  "absolute -right-[0.5px] -bottom-[0.5px] hidden size-[11px] translate-x-1/2 translate-y-1/2 min-[1200px]:block",
                  !marksBottom && "opacity-90"
                )}
              />
              {/* Compact inset registration pins visible on tablet/mobile (< 1200px) */}
              <CurtainCrosshairSvg className="absolute -bottom-[0.5px] left-3 size-[9px] translate-y-1/2 min-[1200px]:hidden" />
              <CurtainCrosshairSvg className="absolute right-3 -bottom-[0.5px] size-[9px] translate-y-1/2 min-[1200px]:hidden" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  /** Stagger delay in ms once triggered. */
  delay?: number;
  /** Optional subtle horizontal offset (px) for 2-column alternating top-down drops. */
  driftX?: number;
  /** Also play a quick top-down drop when mounted dynamically inside an already-open section (e.g. tab filter). */
  animateOnMount?: boolean;
  as?: "div" | "li" | "header" | "article" | "section";
  /** Classes applied to the outer static IntersectionObserver host (grid/col/spacing). */
  className?: string;
  /** Classes applied to the inner animated surface (flex/layout inside clip). */
  innerClassName?: string;
}

/**
 * Diverse top-to-bottom GPU scroll-reveal wrapper paired with SectionCurtain.
 * Pure imperative data-attribute transitions (zero React state re-renders on mount)
 * observing an unclipped outer host so clip-path variants always fire reliably.
 */
export function ScrollReveal({
  children,
  variant = "blueprint-unfold",
  delay = 0,
  driftX = 0,
  animateOnMount = false,
  as: Tag = "div",
  className,
  innerClassName,
}: ScrollRevealProps): React.JSX.Element {
  const hostRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const durationMs = REVEAL_DURATION_MS[variant];

  useEffect(() => {
    const host = hostRef.current;
    const inner = innerRef.current;
    if (!host || !inner) return;

    let initialized = false;
    let revealed = false;
    let raf1: number | null = null;
    let raf2: number | null = null;
    let settleTimer: number | null = null;

    const getCurtainState = (): string | null =>
      host.closest<HTMLElement>("[data-curtain]")?.dataset.curtain ?? null;

    const revealNow = (): void => {
      if (revealed) return;
      if (getCurtainState() === "armed") return;
      revealed = true;
      raf1 = window.requestAnimationFrame(() => {
        inner.dataset.reveal = "visible";
        settleTimer = window.setTimeout(
          () => {
            inner.dataset.reveal = "settled-live";
          },
          durationMs + delay + 160
        );
      });
    };

    const onCurtainWake = (): void => {
      revealNow();
    };

    inner.addEventListener("curtain-wake", onCurtainWake);

    const unobserve = observeShared(host, "0px 0px -4% 0px", (entry) => {
      const vh = window.innerHeight || 800;
      const skippedOffscreen = !entry.isIntersecting && entry.boundingClientRect.height === 0;
      const inOrAbove =
        !skippedOffscreen && (entry.isIntersecting || entry.boundingClientRect.top < vh * 0.94);

      if (!initialized) {
        initialized = true;
        if (!inOrAbove || getCurtainState() === "armed") {
          inner.dataset.reveal = "armed";
          return;
        }
        if (animateOnMount) {
          inner.dataset.reveal = "armed";
          raf2 = window.requestAnimationFrame(() => revealNow());
        } else {
          inner.dataset.reveal = "settled-live";
        }
        unobserve();
        return;
      }

      if (inOrAbove) {
        if (getCurtainState() !== "armed") {
          unobserve();
          revealNow();
        }
      }
    });

    return () => {
      unobserve();
      inner.removeEventListener("curtain-wake", onCurtainWake);
      if (raf1 !== null) window.cancelAnimationFrame(raf1);
      if (raf2 !== null) window.cancelAnimationFrame(raf2);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
    };
  }, [animateOnMount, delay, durationMs]);

  const style = {
    "--sr-dur": `${durationMs}ms`,
    "--sr-delay": `${delay}ms`,
    ...(driftX !== 0 ? { "--sr-x": `${driftX}px` } : {}),
  } as CSSProperties;

  return (
    <Tag ref={hostRef as never} className={className}>
      <div
        ref={innerRef}
        data-reveal="settled"
        data-variant={variant}
        style={style}
        className={cn("scroll-reveal h-full w-full", innerClassName)}
      >
        {children}
      </div>
    </Tag>
  );
}
