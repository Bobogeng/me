"use client";

import { useMemo } from "react";
import { motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

const CHAR_STYLE: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  display: "block",
  lineHeight: 1,
};

interface RollingTextProps extends Omit<React.ComponentProps<"span">, "children"> {
  text: string;
  hovered: boolean;
  transition?: Transition;
}

export function RollingText({
  text,
  hovered,
  transition = { duration: 0.4, delay: 0.03, ease: "easeInOut" },
  className,
  ...props
}: RollingTextProps) {
  const parts = useMemo(() => text.split(/(\s+)/), [text]);
  const stepDelay = transition.delay ?? 0;

  let charIdx = 0;

  return (
    <span
      data-slot="rolling-text"
      className={cn("inline-flex items-center leading-none", className)}
      {...props}
    >
      {parts.map((part, wi) => {
        if (/^\s+$/.test(part)) {
          return (
            <span key={`space-${wi}`} className="whitespace-pre">
              {part}
            </span>
          );
        }

        const chars = Array.from(part);

        return (
          <span
            key={`word-${wi}`}
            style={{ display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" }}
          >
            {chars.map((char, ci) => {
              const thisIdx = charIdx++;
              const charDelay = hovered ? thisIdx * stepDelay : 0;
              const display = char === " " ? "\u00A0" : char;

              return (
                <span
                  key={`c-${wi}-${ci}`}
                  style={{
                    position: "relative",
                    display: "block",
                    overflow: "hidden",
                    lineHeight: 1,
                  }}
                  aria-hidden="true"
                >
                  {/* Top layer — slides up on enter, returns on leave */}
                  <motion.span
                    style={CHAR_STYLE}
                    initial={{ y: "0%" }}
                    animate={{ y: hovered ? "-100%" : "0%" }}
                    transition={{ ...transition, delay: charDelay }}
                  >
                    {display}
                  </motion.span>

                  {/* Bottom layer — slides in on enter, returns on leave */}
                  <motion.span
                    style={CHAR_STYLE}
                    initial={{ y: "100%" }}
                    animate={{ y: hovered ? "0%" : "100%" }}
                    transition={{ ...transition, delay: charDelay }}
                  >
                    {display}
                  </motion.span>

                  {/* Invisible spacer preserves exact character box with zero baseline strut */}
                  <span style={{ display: "block", visibility: "hidden", lineHeight: 1 }}>
                    {display}
                  </span>
                </span>
              );
            })}
          </span>
        );
      })}

      <span className="sr-only">{text}</span>
    </span>
  );
}
