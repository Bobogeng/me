"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

const LazyDithering = dynamic(
  () => import("@paper-design/shaders-react").then((mod) => mod.Dithering),
  { ssr: false }
);

interface DitherBackdropProps {
  /** "amber" for warm phosphor accent; "graphite" for muted dark-grey monochrome studio panels */
  variant?: "amber" | "graphite";
  /** Base surface color matched at vignette edges ("deep" #0b0a09 or "base" #11100e) */
  surface?: "deep" | "base";
  className?: string;
}

/**
 * Interactive WebGL 4x4 Bayer simplex-noise dither backdrop powered by
 * @paper-design/shaders-react on tablet/desktop (>= 768px).
 *
 * On mobile viewports (< 768px), skips downloading the 272 KB WebGL shader
 * bundle and GPU compilation altogether, displaying a 1.6 KB pre-rendered
 * 1:1 Ashima Simplex + Bayer 4x4 graphite PNG via CSS media query instead.
 */
export function DitherBackdrop({
  variant = "amber",
  surface,
  className,
}: DitherBackdropProps): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [mountShader, setMountShader] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    /* Mobile (< 768px) uses the crisp 1.6 KB pre-rendered Bayer PNG — zero WebGL cost */
    if (window.matchMedia?.("(max-width: 767px)").matches) {
      return;
    }

    const activate = (): void => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        setReducedMotion(true);
      }
      setMountShader(true);
    };

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(activate, { timeout: 650 });
      return () => window.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(activate, 180);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mountShader) return;
    const host = hostRef.current;
    if (!host) return;

    let raf1: number | null = null;
    let raf2: number | null = null;

    /* Two rAF ticks ensure the browser commits opacity:0 before transitioning */
    const reveal = (): void => {
      if (raf1 !== null) return;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setReady(true);
        });
      });
    };

    if (host.querySelector("canvas")) {
      reveal();
      return () => {
        if (raf1 !== null) cancelAnimationFrame(raf1);
        if (raf2 !== null) cancelAnimationFrame(raf2);
      };
    }

    const observer = new MutationObserver(() => {
      if (host.querySelector("canvas")) {
        observer.disconnect();
        reveal();
      }
    });

    observer.observe(host, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (raf1 !== null) cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
    };
  }, [mountShader]);

  const isGraphite = variant === "graphite";
  const resolvedSurface = surface ?? (isGraphite ? "deep" : "base");
  const isBaseSurface = resolvedSurface === "base";
  const edgeHex = isBaseSurface ? "#11100e" : "#0b0a09";
  const edgeRgb = isBaseSurface ? "17, 16, 14" : "11, 10, 9";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        isBaseSurface ? "bg-background" : "bg-surface-deep",
        className
      )}
    >
      {/* Subtle SSR ambient bed on tablet/desktop that dissolves as WebGL shader warms in */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          !isGraphite && "retro-dot-fallback",
          isGraphite && "hidden md:block",
          ready ? "opacity-0" : "opacity-100"
        )}
        style={
          isGraphite
            ? {
                backgroundColor: edgeHex,
                backgroundImage: `radial-gradient(rgba(${edgeRgb}, 0.78) 1px, transparent 1px), radial-gradient(ellipse 65% 60% at 50% 50%, rgba(138, 133, 126, 0.14) 0%, transparent 74%)`,
                backgroundSize: "4px 4px, 100% 100%",
              }
            : undefined
        }
      />

      {/* Crisp static 1.6 KB Bayer 4x4 graphite raster for mobile (< 768px) */}
      {isGraphite ? (
        <div
          className={cn(
            "dither-mobile-graphite absolute inset-0 md:hidden",
            isBaseSurface ? "opacity-[0.46]" : "opacity-[0.42]"
          )}
        />
      ) : null}

      {/* Transparent-backed WebGL Bayer dither canvas on tablet/desktop (>= 768px) */}
      <div
        ref={hostRef}
        className={cn(
          "absolute inset-0 hidden transition-opacity duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity] md:block",
          ready
            ? isGraphite
              ? isBaseSurface
                ? "opacity-[0.46]"
                : "opacity-[0.42]"
              : "opacity-[0.52]"
            : "opacity-0"
        )}
      >
        {mountShader ? (
          <LazyDithering
            width="100%"
            height="100%"
            colorBack={`${edgeHex}00`}
            colorFront={isGraphite ? (isBaseSurface ? "#847f78" : "#7a7670") : "#ff6600"}
            shape="simplex"
            type="4x4"
            size={2.5}
            scale={isGraphite ? 0.8 : 0.75}
            speed={reducedMotion ? 0 : isGraphite ? 1.1 : 1.25}
            fit="cover"
            minPixelRatio={1}
            maxPixelCount={1280 * 720}
            style={{ width: "100%", height: "100%" }}
          />
        ) : null}
      </div>

      {/* Vignette calibrated per variant and surface */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isGraphite
            ? isBaseSurface
              ? `radial-gradient(ellipse 74% 68% at 38% 50%, rgba(${edgeRgb}, 0.9) 0%, rgba(${edgeRgb}, 0.64) 52%, rgba(${edgeRgb}, 0.24) 100%)`
              : `radial-gradient(ellipse 84% 78% at 50% 50%, rgba(${edgeRgb}, 0.18) 0%, rgba(${edgeRgb}, 0.56) 66%, rgba(${edgeRgb}, 0.88) 100%)`
            : `radial-gradient(ellipse 68% 60% at 50% 49%, rgba(${edgeRgb}, 0.94) 0%, rgba(${edgeRgb}, 0.72) 52%, rgba(${edgeRgb}, 0.24) 100%)`,
        }}
      />

      {/* Soft bottom edge transition into the architectural frame */}
      <div
        className="absolute inset-x-0 bottom-0 h-28"
        style={{
          backgroundImage: `linear-gradient(to top, ${edgeHex} 0%, transparent 100%)`,
        }}
      />
    </div>
  );
}
