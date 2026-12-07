"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ReactNode, ButtonHTMLAttributes, CSSProperties } from "react";

interface LiquidButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  /** Set true for icon-only content — uses color transition instead of background-clip:text */
  icon?: boolean;
}

export function LiquidButton({
  children,
  className,
  style,
  icon = false,
  ...props
}: LiquidButtonProps): React.JSX.Element {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      data-slot="liquid-button"
      data-hovered={hovered ? "true" : "false"}
      type="button"
      className={cn(
        "focus-visible:ring-ring/60 relative inline-flex shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg text-sm font-medium whitespace-nowrap transition-[color,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] outline-none select-none focus-visible:ring-2 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      style={
        {
          "--liquid-fill": "var(--accent-orange)",
          borderColor: hovered ? "rgba(255, 102, 0, 0.85)" : undefined,
          ...style,
        } as CSSProperties
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      {...props}
    >
      {/*
       * Dual-layer sculptural amber liquid wave.
       * For compact icon triggers, settles with the rolling wave crest visibly
       * rippling across the top bezel while keeping the center glyph over solid orange.
       */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 transition-transform duration-[640ms] ease-[cubic-bezier(0.28,0.84,0.32,1)] will-change-transform"
        style={{
          height: icon ? "100%" : "calc(100% + 16px)",
          transform: hovered ? "translateY(0%)" : "translateY(108%)",
        }}
      >
        {/* Solid liquid body starting right below the wave troughs */}
        <span
          className="absolute right-0 bottom-0 left-0"
          style={{
            top: icon ? "9px" : "13px",
            backgroundColor: "var(--liquid-fill)",
          }}
        />

        {/* Back crest — warm translucent amber foam drifting in counter-phase */}
        <svg
          className="liquid-wave-drift-slow absolute top-0 left-0 block"
          viewBox="0 0 240 24"
          preserveAspectRatio="none"
          style={{
            width: "200%",
            height: icon ? "12px" : "16px",
            color: "#ff9a4d",
          }}
        >
          <path
            d="M0,13 C20,3 40,3 60,13 C80,23 100,23 120,13 C140,3 160,3 180,13 C200,23 220,23 240,13 L240,24 L0,24 Z"
            fill="currentColor"
            opacity="0.52"
          />
        </svg>

        {/* Front crest — high-amplitude primary amber liquid + crisp rim highlight */}
        <svg
          className="liquid-wave-drift absolute top-0 left-0 block"
          viewBox="0 0 240 24"
          preserveAspectRatio="none"
          style={{
            width: "200%",
            height: icon ? "12px" : "16px",
            color: "var(--liquid-fill)",
          }}
        >
          <path
            d="M0,14 C20,24 40,24 60,14 C80,4 100,4 120,14 C140,24 160,24 180,14 C200,4 220,4 240,14 L240,24 L0,24 Z"
            fill="currentColor"
          />
          <path
            d="M0,14 C20,24 40,24 60,14 C80,4 100,4 120,14 C140,24 160,24 180,14 C200,4 220,4 240,14"
            fill="none"
            stroke="#ffb375"
            strokeWidth="1.4"
            opacity="0.72"
          />
        </svg>
      </span>

      {/* Content — high-contrast dark ink when filled with accent orange */}
      <span
        className="relative z-10 inline-flex items-center justify-center"
        style={
          icon
            ? {
                transition: "color 0.32s ease-out",
                color: hovered ? "var(--accent-orange-foreground)" : "currentColor",
              }
            : ({
                "--liquid-button-progress": hovered ? "100%" : "0%",
                backgroundImage:
                  "linear-gradient(to top, var(--accent-orange-foreground) 0%, var(--accent-orange-foreground) var(--liquid-button-progress), var(--foreground) var(--liquid-button-progress), var(--foreground) 100%)",
                backgroundClip: "text",
                WebkitBackgroundClip: "text",
                color: "transparent",
                transition: "--liquid-button-progress 0.48s ease-out",
              } as CSSProperties)
        }
      >
        {children}
      </span>
    </button>
  );
}
