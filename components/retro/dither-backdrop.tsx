"use client";

import { useEffect, useRef, useState } from "react";
import { Dithering } from "@paper-design/shaders-react";
import { cn } from "@/lib/utils";

interface DitherBackdropProps {
  /** "amber" for warm phosphor accent; "graphite" for muted dark-grey monochrome studio panels */
  variant?: "amber" | "graphite";
  /** Base surface color matched at vignette edges ("deep" #0b0a09 or "base" #11100e) */
  surface?: "deep" | "base";
  className?: string;
}

/**
 * Interactive WebGL 4x4 Bayer simplex-noise dither backdrop powered by
 * @paper-design/shaders-react.
 *
 * Waits until the WebGL <canvas> mounts and paints its first frame, then
 * gently crossfades from opacity 0 -> target over 1000ms (CRT warm-up feel)
 * so the shader never pops in abruptly.
 */
export function DitherBackdrop({
  variant = "amber",
  surface,
  className,
}: DitherBackdropProps): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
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
  }, []);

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
      {/* Subtle SSR ambient bed that dissolves as WebGL shader warms in */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          !isGraphite && "retro-dot-fallback",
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

      {/* Transparent-backed WebGL Bayer dither canvas fading in gently */}
      <div
        ref={hostRef}
        className={cn(
          "absolute inset-0 transition-opacity duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity]",
          ready
            ? isGraphite
              ? isBaseSurface
                ? "opacity-[0.46]"
                : "opacity-[0.42]"
              : "opacity-[0.52]"
            : "opacity-0"
        )}
      >
        <Dithering
          width="100%"
          height="100%"
          colorBack={`${edgeHex}00`}
          colorFront={isGraphite ? (isBaseSurface ? "#847f78" : "#7a7670") : "#ff6600"}
          shape="simplex"
          type="4x4"
          size={2.5}
          scale={isGraphite ? 0.8 : 0.75}
          speed={isGraphite ? 1.1 : 1.25}
          fit="cover"
          minPixelRatio={1}
          maxPixelCount={1920 * 1080}
          style={{ width: "100%", height: "100%" }}
        />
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
