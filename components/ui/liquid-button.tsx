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
}: LiquidButtonProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      data-slot="liquid-button"
      type="button"
      className={cn(
        "focus-visible:ring-ring/50 relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      style={
        {
          "--liquid-fill": "var(--primary)",
          borderColor: hovered ? "transparent" : undefined,
          transition: "border-color 0.5s ease-out",
          ...style,
        } as CSSProperties
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      {...props}
    >
      {/* Wavy fill background — slides up on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 transition-transform duration-700 ease-out"
        style={{
          height: "calc(100% + 18px)",
          transform: hovered ? "translateY(0)" : "translateY(100%)",
        }}
      >
        {/* Solid fill body (bottom layer) */}
        <span
          className="absolute right-0 bottom-0 left-0"
          style={{
            top: "12px",
            backgroundColor: "var(--liquid-fill)",
          }}
        />
        {/* Wave SVG (on top of solid body — both waves in one SVG for correct layering) */}
        <svg
          className="liquid-wave-drift absolute top-0 left-0 block"
          viewBox="0 0 600 30"
          preserveAspectRatio="none"
          style={{
            width: "200%",
            height: "14px",
            color: "var(--liquid-fill)",
          }}
        >
          {/* Background wave — 4 scallops, peaks above foreground (y=15) */}
          <path
            d="M0,30 C25,30 50,15 75,15 C100,15 125,30 150,30 C175,30 200,15 225,15 C250,15 275,30 300,30 C325,30 350,15 375,15 C400,15 425,30 450,30 C475,30 500,15 525,15 C550,15 575,30 600,30 Z"
            fill="white"
            opacity="0.35"
          />
          {/* Foreground wave — 6 tight scallops, peaks at y=20 */}
          <path
            d="M0,30 C17,30 33,20 50,20 C67,20 83,30 100,30 C117,30 133,20 150,20 C167,20 183,30 200,30 C217,30 233,20 250,20 C267,20 283,30 300,30 C317,30 333,20 350,20 C367,20 383,30 400,30 C417,30 433,20 450,20 C467,20 483,30 500,30 C517,30 533,20 550,20 C567,20 583,30 600,30 Z"
            fill="currentColor"
          />
        </svg>
      </span>

      {/* Content — gradient clip for text, color swap for icons */}
      <span
        className="relative z-10"
        style={
          icon
            ? {
                transition: "color 0.5s ease-out",
                color: hovered ? "var(--primary-foreground)" : "currentColor",
              }
            : ({
                "--liquid-button-progress": hovered ? "100%" : "0%",
                backgroundImage:
                  "linear-gradient(to top, var(--primary-foreground) 0%, var(--primary-foreground) var(--liquid-button-progress), var(--foreground) var(--liquid-button-progress), var(--foreground) 100%)",
                backgroundClip: "text",
                WebkitBackgroundClip: "text",
                color: "transparent",
                transition: "--liquid-button-progress 0.5s ease-out",
              } as CSSProperties)
        }
      >
        {children}
      </span>
    </button>
  );
}
