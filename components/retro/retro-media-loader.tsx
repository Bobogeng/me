"use client";

import { cn } from "@/lib/utils";

type RetroMediaLoaderVariant = "compact" | "window" | "stage";

interface RetroMediaLoaderProps {
  /** Whether the loading state is currently active (fades out cleanly once image decodes). */
  visible: boolean;
  /** Size/detail preset tailored to thumbnails, twin hardware windows, or full CRT viewports. */
  variant?: RetroMediaLoaderVariant;
  /** Short technical monospace status label shown on `window` and `stage` variants. */
  label?: string;
  /** Secondary sub-status shown only on the full `stage` variant. */
  sublabel?: string;
  className?: string;
}

/**
 * Unified Amber CRT Workstation image loading / signal-acquisition overlay:
 * - Replaces bare pitch-black voids during cold image fetches with a hardware drafting
 *   grid, scanlines, and a stepped segmented LED phosphor sweep bar (`.crt-suspense-bar`
 *   + `.retro-meter-mask`).
 * - Smoothly crossfades out (`opacity-0 pointer-events-none`) the instant the image loads.
 */
export function RetroMediaLoader({
  visible,
  variant = "window",
  label = "SYNCING FEED",
  sublabel = "ACQUIRING SIGNAL",
  className,
}: RetroMediaLoaderProps): React.JSX.Element {
  return (
    <div
      aria-hidden="true"
      data-retro-media-loader={variant}
      data-loading={visible ? "true" : "false"}
      className={cn(
        "bg-surface-deep pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center overflow-hidden transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        visible ? "opacity-100" : "opacity-0",
        className
      )}
    >
      {/* Subtle architectural drafting grid */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            variant === "compact"
              ? "repeating-linear-gradient(-45deg, rgba(245, 240, 230, 0.05) 0px, rgba(245, 240, 230, 0.05) 1px, transparent 1px, transparent 6px)"
              : "linear-gradient(to right, rgba(245, 240, 230, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(245, 240, 230, 0.055) 1px, transparent 1px)",
          backgroundSize: variant === "stage" ? "24px 24px" : "16px 16px",
        }}
      />

      {/* Subtle warm ambient CRT tube center glow */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 68% 60% at 50% 50%, rgba(255, 102, 0, 0.09) 0%, transparent 72%)",
        }}
      />

      {/* Phosphor scanlines */}
      <div className="crt-scanlines-subtle absolute inset-0 opacity-45" />

      {variant === "compact" ? (
        /* Compact thumbnail variant: bottom stepped Amber phosphor sweep bar */
        <div className="bg-card absolute inset-x-1 bottom-1 h-1 overflow-hidden">
          <span className="crt-suspense-bar bg-accent-orange block h-full w-1/2" />
        </div>
      ) : variant === "window" ? (
        /* Twin-window & Recon card variant: crisp telemetry readout + segmented LED bar */
        <div className="border-border bg-surface-deep/90 relative z-10 flex flex-col items-center gap-2 border px-3 py-2 shadow-[3px_3px_0px_#060504]">
          <span className="text-text-secondary inline-flex items-center gap-1.5 font-mono text-[9px] tracking-[0.08em] uppercase tabular-nums">
            <span className="bg-accent-orange size-1.5 shrink-0" />
            <span>{label}</span>
          </span>
          <span className="border-border bg-card relative block h-1.5 w-24 overflow-hidden border">
            <span className="crt-suspense-bar bg-accent-orange block h-full w-2/5" />
            <span className="retro-meter-mask pointer-events-none absolute inset-0" />
          </span>
        </div>
      ) : (
        /* Full stage variant: crosshair + chamfered CRT signal acquisition HUD */
        <>
          <span className="bg-border/45 absolute inset-x-0 top-1/2 h-px" />
          <span className="bg-border/45 absolute inset-y-0 left-1/2 w-px" />
          <div className="border-border-strong bg-surface-deep/95 relative z-10 flex flex-col items-center gap-2.5 border px-5 py-3.5 shadow-[4px_4px_0px_#060504]">
            <span className="text-foreground inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.08em] uppercase tabular-nums">
              <span className="bg-accent-orange size-1.5 shrink-0" />
              <span>{label}</span>
            </span>
            <span className="border-border-strong bg-card relative block h-2 w-40 overflow-hidden border">
              <span className="crt-suspense-bar bg-accent-orange block h-full w-2/5" />
              <span className="retro-meter-mask pointer-events-none absolute inset-0" />
            </span>
            <span className="text-muted-foreground font-mono text-[9px] tracking-[0.1em] uppercase">
              {sublabel}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
