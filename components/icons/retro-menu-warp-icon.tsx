"use client";

import { cn } from "@/lib/utils";

interface RetroMenuWarpIconProps {
  open: boolean;
  className?: string;
}

/**
 * Pure CSS GPU-composited hamburger <-> close icon for the navbar drawer button.
 * The amber signal pixel glides smoothly into the X center lock and flips to dark
 * ink automatically while the LiquidButton fills with orange.
 */
export function RetroMenuWarpIcon({ open, className }: RetroMenuWarpIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      {/* Top bar -> "\" diagonal */}
      <line
        x1="3"
        y1="5.25"
        x2="17"
        y2="5.25"
        style={{ transformOrigin: "10px 10px" }}
        className={cn(
          "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "translate-y-[4.75px] rotate-45" : "translate-y-0 rotate-0"
        )}
      />

      {/* Middle bar -> pinches cleanly into center */}
      <line
        x1="3"
        y1="10"
        x2="12.5"
        y2="10"
        style={{ transformOrigin: "10px 10px" }}
        className={cn(
          "transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "scale-x-0 opacity-0" : "scale-x-100 opacity-100"
        )}
      />

      {/* Bottom bar -> "/" diagonal */}
      <line
        x1="3"
        y1="14.75"
        x2="17"
        y2="14.75"
        style={{ transformOrigin: "10px 10px" }}
        className={cn(
          "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "-translate-y-[4.75px] -rotate-45" : "translate-y-0 rotate-0"
        )}
      />

      {/* Signature amber signal pixel — glides cleanly into center X lock */}
      <rect
        x={15.1}
        y={9.05}
        width={1.9}
        height={1.9}
        stroke="none"
        style={{
          transform: open ? "translate3d(-6.05px, 0px, 0) scale(1.12)" : "translate3d(0, 0, 0)",
          transformOrigin: "16.05px 10px",
        }}
        className="fill-[var(--accent-orange)] transition-[transform,fill] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/menu:fill-current"
      />
    </svg>
  );
}
