"use client";

import { motion } from "motion/react";

interface RetroMenuWarpIconProps {
  open: boolean;
  className?: string;
}

/*
 * Single-SVG quadratic Bezier path morph (3-keyframe elastic warp):
 * Wildcard `null` starting keyframes preserve continuity even during rapid
 * toggles, while explicit SSR attributes guarantee crisp frame-0 paint.
 */
const TOP_CLOSED = "M 3 5.25 Q 10 5.25 17 5.25";
const TOP_WARP_IN = "M 3.5 6.8 Q 13.8 4.4 16.5 13.4";
const TOP_WARP_OUT = "M 3.5 12.6 Q 6.4 4.6 16.5 6.6";
const TOP_OPEN = "M 4.5 4.5 Q 10 10 15.5 15.5";

const MID_CLOSED = "M 3 10 Q 7.75 10 12.5 10";
const MID_WARP = "M 6.5 10 Q 9.5 8.2 11.5 10";
const MID_OPEN = "M 10 10 Q 10 10 10 10";

const BOT_CLOSED = "M 3 14.75 Q 10 14.75 17 14.75";
const BOT_WARP_IN = "M 3.5 13.2 Q 6.2 15.6 16.5 6.6";
const BOT_WARP_OUT = "M 3.5 7.4 Q 13.6 15.4 16.5 13.4";
const BOT_OPEN = "M 4.5 15.5 Q 10 10 15.5 4.5";

const WARP_TRANSITION = {
  duration: 0.42,
  times: [0, 0.46, 1],
  ease: [0.22, 1, 0.36, 1] as const,
};

/**
 * Elastic Bezier-warp hamburger <-> close icon for the navbar drawer button.
 * The amber signal node glides smoothly from the middle bar tip to the X pivot
 * and flips to dark ink automatically while the LiquidButton fills with orange.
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
      {/* Top stroke -> "\" diagonal with curved Bezier warp */}
      <motion.path
        d={TOP_CLOSED}
        initial={false}
        animate={{
          d: open ? [null, TOP_WARP_IN, TOP_OPEN] : [null, TOP_WARP_OUT, TOP_CLOSED],
        }}
        transition={WARP_TRANSITION}
      />

      {/* Middle stroke -> pinches smoothly into exact center pivot */}
      <motion.path
        d={MID_CLOSED}
        initial={false}
        animate={{
          d: open ? [null, MID_WARP, MID_OPEN] : [null, MID_WARP, MID_CLOSED],
          opacity: open ? [null, 0.65, 0] : [null, 0.7, 1],
        }}
        transition={{
          duration: 0.34,
          times: [0, 0.42, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
      />

      {/* Bottom stroke -> "/" diagonal with counter-curved Bezier warp */}
      <motion.path
        d={BOT_CLOSED}
        initial={false}
        animate={{
          d: open ? [null, BOT_WARP_IN, BOT_OPEN] : [null, BOT_WARP_OUT, BOT_CLOSED],
        }}
        transition={WARP_TRANSITION}
      />

      {/* Signature amber signal pixel — glides cleanly into center X lock */}
      <motion.rect
        x={15.1}
        y={9.05}
        width={1.9}
        height={1.9}
        initial={false}
        animate={{
          x: open ? [null, 12.6, 8.9] : [null, 12.6, 15.1],
          y: open ? [null, 7.6, 8.9] : [null, 11.4, 9.05],
          width: open ? 2.2 : 1.9,
          height: open ? 2.2 : 1.9,
        }}
        transition={WARP_TRANSITION}
        stroke="none"
        className="fill-[var(--accent-orange)] transition-colors duration-200 group-hover/menu:fill-current"
      />
    </svg>
  );
}
