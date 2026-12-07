"use client";

import { cn } from "@/lib/utils";

interface RetroMenuWarpIconProps {
  open: boolean;
  className?: string;
}

/**
 * Pure CSS GPU-composited hamburger <-> close icon for the navbar drawer button.
 * Each horizontal bar pivots around its own midpoint before translating into the
 * exact (10, 10) SVG center, keeping the morphed X mathematically symmetric while
 * the signature amber signal pixel glides cleanly into the X pivot.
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
      className={cn("overflow-visible", className)}
    >
      {/* Top bar (y=5.25) -> "\" diagonal centered exactly at (10, 10) */}
      <line
        x1="3"
        y1="5.25"
        x2="17"
        y2="5.25"
        style={{
          transformOrigin: "10px 5.25px",
          transform: open ? "translateY(4.75px) rotate(45deg)" : "translateY(0px) rotate(0deg)",
          transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      {/* Middle bar -> pinches cleanly into center */}
      <line
        x1="3"
        y1="10"
        x2="12.5"
        y2="10"
        style={{
          transformOrigin: "7.75px 10px",
          transform: open ? "scaleX(0)" : "scaleX(1)",
          opacity: open ? 0 : 1,
          transition:
            "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      {/* Bottom bar (y=14.75) -> "/" diagonal centered exactly at (10, 10) */}
      <line
        x1="3"
        y1="14.75"
        x2="17"
        y2="14.75"
        style={{
          transformOrigin: "10px 14.75px",
          transform: open ? "translateY(-4.75px) rotate(-45deg)" : "translateY(0px) rotate(0deg)",
          transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      {/* Signature amber signal pixel (center at 16.05, 10) -> glides to exact (10, 10) X pivot */}
      <rect
        x={15.1}
        y={9.05}
        width={1.9}
        height={1.9}
        stroke="none"
        style={{
          transformOrigin: "16.05px 10px",
          transform: open ? "translateX(-6.05px) scale(1.16)" : "translateX(0px) scale(1)",
          transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1), fill 200ms ease",
        }}
        className="fill-[var(--accent-orange)] group-hover/menu:fill-current"
      />
    </svg>
  );
}
