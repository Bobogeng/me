"use client";

import { useMemo } from "react";
import { motion, type Transition } from "motion/react";

const CHAR_STYLE: React.CSSProperties = {
  position: "absolute",
  display: "inline-block",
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
  ...props
}: RollingTextProps) {
  const parts = useMemo(() => text.split(/(\s+)/), [text]);
  const stepDelay = transition.delay ?? 0;

  let charIdx = 0;

  return (
    <span data-slot="rolling-text" {...props}>
      {parts.map((part, wi) => {
        if (/^\s+$/.test(part)) {
          return <span key={`space-${wi}`}>{part}</span>;
        }

        const chars = Array.from(part);

        return (
          <span key={`word-${wi}`} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
            {chars.map((char, ci) => {
              const thisIdx = charIdx++;
              const charDelay = hovered ? thisIdx * stepDelay : 0;
              const display = char === " " ? " " : char;

              return (
                <span
                  key={`c-${wi}-${ci}`}
                  style={{
                    position: "relative",
                    display: "inline-block",
                    overflow: "hidden",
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

                  {/* Invisible spacer preserves width */}
                  <span style={{ visibility: "hidden" }}>{display}</span>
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
