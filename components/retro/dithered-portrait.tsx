"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { RetroMediaLoader } from "@/components/retro/retro-media-loader";
import { RetroPanel } from "@/components/retro/retro-panel";
import { cn } from "@/lib/utils";

interface DitheredPortraitProps {
  src: string;
  alt: string;
  caption: string;
  className?: string;
}

/* 4x4 Bayer ordered dithering threshold matrix normalized to [0, 1) */
const BAYER_4X4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
] as const;

/* Warm obsidian -> charcoal -> muted stone -> phosphor off-white ramp */
const PALETTE: readonly [number, number, number][] = [
  [11, 10, 9], // #0B0A09
  [38, 34, 29], // #26221D
  [138, 131, 120], // #8A8378
  [239, 233, 222], // #EFE9DE
];

/**
 * Static 4x4 Bayer ordered-dithered portrait housed inside a chamfered CRT
 * monitor chassis (zero animation loop) with a physical Bayer/Mono mode switch.
 */
export function DitheredPortrait({
  src,
  alt,
  caption,
  className,
}: DitheredPortraitProps): React.JSX.Element {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const [inView, setInView] = useState(false);
  const [baseLoaded, setBaseLoaded] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [showSource, setShowSource] = useState(false);

  /* Mark cached SSR portrait immediately loaded on hydration */
  useEffect(() => {
    const el = baseImgRef.current;
    if (!el || !el.complete || el.naturalWidth <= 0) return;
    const raf = window.requestAnimationFrame(() => setBaseLoaded(true));
    return () => window.cancelAnimationFrame(raf);
  }, [src]);

  /* Defer loading & Bayer dithering until #about approaches the viewport */
  useEffect(() => {
    const node = frameRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      const raf = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    const optimizedSrc = src.startsWith("/")
      ? `/_next/image?url=${encodeURIComponent(src)}&w=384&q=75`
      : src;
    let triedFallback = false;

    img.onerror = () => {
      if (cancelled || triedFallback || img.src === src) return;
      triedFallback = true;
      img.src = src;
    };

    img.onload = () => {
      if (cancelled) return;

      /* Target internal dither resolution for crisp, tactile retro pixels */
      const width = 220;
      const height = 275;
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      /* Center-crop source image to match 4:5 portrait frame */
      const targetAspect = width / height;
      const srcAspect = img.naturalWidth / img.naturalHeight;
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;

      if (srcAspect > targetAspect) {
        sw = img.naturalHeight * targetAspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / targetAspect;
        sy = (img.naturalHeight - sh) * 0.35;
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;
      const levels = PALETTE.length - 1;

      for (let y = 0; y < height; y++) {
        const bayerRow = BAYER_4X4[y & 3];
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          const lum = (0.2126 * data[idx] + 0.7152 * data[idx + 1] + 0.0722 * data[idx + 2]) / 255;

          /* Mild contrast curve tuned for dark obsidian background */
          const adjusted = Math.min(1, Math.max(0, (lum - 0.06) * 1.12));
          const threshold = bayerRow[x & 3] - 0.5;
          const quantized = Math.min(
            levels,
            Math.max(0, Math.round(adjusted * levels + threshold * 0.85))
          );

          const [r, g, b] = PALETTE[quantized];
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      setRendered(true);
    };

    img.src = optimizedSrc;

    return () => {
      cancelled = true;
    };
  }, [inView, src]);

  return (
    <RetroPanel
      as="figure"
      chamfer="md"
      interactive
      headerLeft={
        <>
          <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
          <span className="text-foreground/90">CAM-01 // PORTRAIT</span>
        </>
      }
      headerRight={<span className="text-muted-foreground">220×275</span>}
      footerRule
      className={className}
    >
      <div
        ref={frameRef}
        className="bg-surface-deep relative aspect-[4/5] w-full overflow-hidden"
        onMouseEnter={() => setShowSource(true)}
        onMouseLeave={() => setShowSource(false)}
      >
        {/* CRT signal acquisition loader shown while portrait downloads on cold load */}
        <RetroMediaLoader
          visible={!baseLoaded && !rendered}
          variant="stage"
          label="CAM-01 // LOADING"
          sublabel="DECODING BAYER FEED"
        />

        {/* Underlying warm monochrome portrait (visible on hover/toggle or before canvas draws) */}
        <Image
          ref={baseImgRef}
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 640px) 360px, 420px"
          onLoad={() => setBaseLoaded(true)}
          onError={() => setBaseLoaded(true)}
          className={cn(
            "object-cover object-top brightness-90 contrast-110 grayscale transition-opacity duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]",
            baseLoaded ? "opacity-100" : "opacity-0"
          )}
          priority={false}
        />

        {/* One-shot 4x4 Bayer dithered canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            rendered && !showSource ? "opacity-100" : "opacity-0"
          )}
          style={{ imageRendering: "pixelated" }}
        />

        {/* Subtle CRT glass reflection sheen + edge vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(135deg, rgba(245, 240, 230, 0.06) 0%, transparent 38%), radial-gradient(ellipse at center, transparent 58%, rgba(11, 10, 9, 0.52) 100%)",
          }}
        />
        {/* Corner reticle brackets echoing CRT workstation monitor framing */}
        <span
          aria-hidden="true"
          className="border-foreground/40 pointer-events-none absolute top-3 left-3 size-2.5 border-t border-l"
        />
        <span
          aria-hidden="true"
          className="border-foreground/40 pointer-events-none absolute top-3 right-3 size-2.5 border-t border-r"
        />
        <span
          aria-hidden="true"
          className="border-foreground/40 pointer-events-none absolute bottom-3 left-3 size-2.5 border-b border-l"
        />
        <span
          aria-hidden="true"
          className="border-foreground/40 pointer-events-none absolute right-3 bottom-3 size-2.5 border-r border-b"
        />
      </div>

      {/* Recessed hardware control bar below viewport */}
      <figcaption className="border-border bg-surface-deep flex items-center justify-between gap-3 border-t px-4 py-2.5">
        <span className="text-text-secondary inline-flex min-w-0 items-center gap-2 font-mono text-[11px] tabular-nums">
          <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
          <span className="truncate">{caption}</span>
        </span>
        <button
          type="button"
          onClick={() => setShowSource((prev) => !prev)}
          aria-pressed={showSource}
          className="border-border-strong bg-card text-foreground hover:border-accent-orange hover:bg-surface-raised focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] uppercase transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0",
              showSource ? "bg-foreground/60" : "bg-accent-orange"
            )}
          />
          <span>{showSource ? "MONO" : "BAYER"}</span>
        </button>
      </figcaption>
    </RetroPanel>
  );
}
