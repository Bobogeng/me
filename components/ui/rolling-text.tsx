"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface RollingTextTransition {
  duration?: number;
  delay?: number;
  ease?: string;
}

interface RollingTextProps extends Omit<React.ComponentProps<"span">, "children"> {
  text: string;
  hovered: boolean;
  transition?: RollingTextTransition;
}

/**
 * Zero-JS-runtime CSS-composited staggered character roll effect using compact
 * CSS classes (.rolling-char-box / .rolling-char-layer) to minimize SSR HTML bloat.
 */
export function RollingText({
  text,
  hovered,
  transition = { duration: 0.35, delay: 0.025 },
  className,
  ...props
}: RollingTextProps): React.JSX.Element {
  const parts = useMemo(() => text.split(/(\s+)/), [text]);
  const durationMs = Math.round((transition.duration ?? 0.35) * 1000);
  const stepDelayMs = Math.round((transition.delay ?? 0.025) * 1000);

  let charIdx = 0;

  return (
    <span
      data-slot="rolling-text"
      data-hovered={hovered ? "true" : undefined}
      className={cn("rolling-text inline-flex items-center leading-none", className)}
      style={{ "--rt-dur": `${durationMs}ms` } as React.CSSProperties}
      {...props}
    >
      {parts.map((part, wi) => {
        if (/^\s+$/.test(part)) {
          return (
            <span key={`space-${wi}`} aria-hidden="true" className="whitespace-pre">
              {part}
            </span>
          );
        }

        const chars = Array.from(part);

        return (
          <span
            key={`word-${wi}`}
            aria-hidden="true"
            className="inline-flex items-center whitespace-nowrap"
          >
            {chars.map((char, ci) => {
              const thisIdx = charIdx++;
              const delayStyle =
                hovered && thisIdx > 0
                  ? ({ "--rt-d": `${thisIdx * stepDelayMs}ms` } as React.CSSProperties)
                  : undefined;
              const display = char === " " ? "\u00A0" : char;

              return (
                <span key={`c-${wi}-${ci}`} className="rolling-char-box" style={delayStyle}>
                  <span className="rolling-char-layer rolling-char-top">{display}</span>
                  <span className="rolling-char-layer rolling-char-bot">{display}</span>
                  <span className="invisible block leading-none">{display}</span>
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
