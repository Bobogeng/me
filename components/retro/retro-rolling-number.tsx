"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import NumberFlow, { continuous, usePrefersReducedMotion, type Format } from "@number-flow/react";
import {
  formatRollingMetric,
  parseRollingMetric,
  type ParsedRollingMetric,
} from "@/lib/format/rolling-metric";
import { cn } from "@/lib/utils";

const PLUGINS = [continuous];
const BOOT_OFFSET_MS = 620;
const TRANSFORM_TIMING: EffectTiming = {
  duration: 640,
  easing: "cubic-bezier(0.16, 1, 0.3, 1)",
};
const OPACITY_TIMING: EffectTiming = {
  duration: 280,
  easing: "ease-out",
};
const NUMBER_FLOW_STYLE = {
  "--number-flow-mask-height": "0.18em",
  "--number-flow-mask-width": "0.14em",
} as CSSProperties;

export interface RetroRollingNumberProps {
  /** Numeric or formatted metric string (e.g. 26, "3.95", "04", "12.5%", "14 ms"). */
  value: string | number;
  /** Minimum integer digits for leading-zero hardware counters (e.g. 2 -> "04"). */
  padZero?: number;
  /** Override decimal precision when passing raw numbers. */
  decimals?: number;
  /** Optional prefix prepended inside the rolling readout. */
  prefix?: string;
  /** Optional suffix appended inside the rolling readout. */
  suffix?: string;
  /** Toggle thousands grouping (defaults to auto for >= 1,000). */
  useGrouping?: boolean;
  /** Stagger delay in milliseconds before rolling from 0 -> value. */
  delayMs?: number;
  /** Spin duration in milliseconds (default 920ms). */
  durationMs?: number;
  /** When true, waits for initial CRT boot shutter (~620ms) if it has not settled yet. */
  syncWithBoot?: boolean;
  /** When true, triggers roll once scrolled into viewport via IntersectionObserver. */
  triggerOnView?: boolean;
  /** Horizontal alignment inside the zero-CLS width reservation box. */
  align?: "left" | "right";
  className?: string;
}

/**
 * Hardware CRT odometer / rolling number readout powered by @number-flow/react.
 * - Rolls continuously from 0 -> target on first page entry or viewport reveal
 * - Smoothly animates subsequent live value updates (filters, pagination, reloads)
 * - Uses an inline-grid phantom box to guarantee 0.000 CLS across digit count changes
 * - Respects prefers-reduced-motion and preserves exact sr-only text for screen readers/SEO
 */
export function RetroRollingNumber({
  value,
  padZero,
  decimals,
  prefix,
  suffix,
  useGrouping,
  delayMs = 60,
  durationMs = 920,
  syncWithBoot = false,
  triggerOnView = true,
  align = "left",
  className,
}: RetroRollingNumberProps): React.JSX.Element {
  const containerRef = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [hasRevealed, setHasRevealed] = useState(false);

  const effective = useMemo<ParsedRollingMetric | null>(() => {
    const parsed = parseRollingMetric(value);
    if (!parsed) return null;
    return {
      numeric: parsed.numeric,
      decimals: decimals ?? parsed.decimals,
      minIntDigits: Math.max(1, padZero ?? parsed.minIntDigits),
      prefix: prefix ?? parsed.prefix,
      suffix: suffix ?? parsed.suffix,
      useGrouping: useGrouping ?? parsed.useGrouping,
    };
  }, [decimals, padZero, prefix, suffix, useGrouping, value]);

  const spinTiming = useMemo<EffectTiming>(
    () => ({
      duration: durationMs,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
    }),
    [durationMs]
  );

  const format = useMemo<Format | undefined>(() => {
    if (!effective) return undefined;
    return {
      minimumIntegerDigits: effective.minIntDigits,
      minimumFractionDigits: effective.decimals,
      maximumFractionDigits: effective.decimals,
      useGrouping: effective.useGrouping,
    };
  }, [effective]);

  useEffect(() => {
    if (!effective || hasRevealed || prefersReducedMotion) return;

    let cancelled = false;
    let rafId: number | null = null;
    let timerId: number | null = null;
    let observer: IntersectionObserver | null = null;

    const scheduleReveal = (): void => {
      const bootExtra =
        syncWithBoot && document.documentElement.dataset.bootDone !== "true" ? BOOT_OFFSET_MS : 0;
      const totalDelay = Math.max(0, delayMs + bootExtra);

      rafId = window.requestAnimationFrame(() => {
        if (cancelled) return;
        if (totalDelay === 0) {
          setHasRevealed(true);
          return;
        }
        timerId = window.setTimeout(() => {
          if (!cancelled) setHasRevealed(true);
        }, totalDelay);
      });
    };

    if (!triggerOnView || typeof IntersectionObserver === "undefined") {
      scheduleReveal();
    } else if (containerRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer?.disconnect();
            observer = null;
            scheduleReveal();
          }
        },
        { threshold: 0.01, rootMargin: "0px 0px 40px 0px" }
      );
      observer.observe(containerRef.current);
    } else {
      scheduleReveal();
    }

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
      observer?.disconnect();
    };
  }, [delayMs, effective, hasRevealed, prefersReducedMotion, syncWithBoot, triggerOnView]);

  if (!effective) {
    return <span className={cn("tabular-nums", className)}>{String(value)}</span>;
  }

  const reservedText = formatRollingMetric(effective);
  const displayNumeric = hasRevealed || prefersReducedMotion ? effective.numeric : 0;

  return (
    <span
      ref={containerRef}
      data-rolling-number="true"
      data-rolling-value={reservedText}
      data-rolling-state={hasRevealed || prefersReducedMotion ? "settled" : "armed"}
      className={cn("relative inline-grid items-baseline leading-none tabular-nums", className)}
    >
      {/* Reserves exact final metric width so surrounding glyphs (like '+') never jitter */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 select-none">
        {reservedText}
      </span>

      <span
        aria-hidden="true"
        className={cn(
          "col-start-1 row-start-1 inline-flex items-baseline",
          align === "right" ? "justify-end" : "justify-start"
        )}
      >
        <NumberFlow
          value={displayNumeric}
          locales="en-US"
          format={format}
          prefix={effective.prefix || undefined}
          suffix={effective.suffix || undefined}
          plugins={PLUGINS}
          animated={!prefersReducedMotion}
          respectMotionPreference
          spinTiming={spinTiming}
          transformTiming={TRANSFORM_TIMING}
          opacityTiming={OPACITY_TIMING}
          willChange
          style={NUMBER_FLOW_STYLE}
          className="leading-none"
        />
      </span>

      <span className="sr-only">{reservedText}</span>
    </span>
  );
}
