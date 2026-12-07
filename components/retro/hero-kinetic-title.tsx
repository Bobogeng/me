"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const SCRAMBLE_GLYPHS = "01#/+:=-*";

const DISCIPLINES = [
  { code: "01", label: "FULLSTACK WEB SYSTEMS" },
  { code: "02", label: "FLUTTER MOBILE RELEASES" },
  { code: "03", label: "ODOO 19 ERP ARCHITECTURE" },
] as const;

interface HeroKineticTitleProps {
  text: string;
  className?: string;
}

/**
 * Interactive dot-matrix CRT display wordmark with:
 * - Staggered left-to-right phosphor matrix decode on boot
 * - Per-letter hover micro-scramble + amber phosphor flash + vertical nudge
 * - Click-to-rescan sweep across all letters
 *
 * Uses exact character count & monospace cell geometry so zero layout shift occurs.
 */
export function HeroKineticTitle({ text, className }: HeroKineticTitleProps): React.JSX.Element {
  const letters = Array.from(text);
  const [displayed, setDisplayed] = useState<string[]>(() => letters);
  const [litMask, setLitMask] = useState<boolean[]>(() => letters.map(() => false));
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const runFullSweep = useCallback(
    (initialDelayMs: number) => {
      clearTimers();
      const target = Array.from(text);
      const totalSteps = target.length + 3;

      const startTimer = window.setTimeout(() => {
        let step = 0;
        const tick = (): void => {
          setDisplayed(
            target.map((char, idx) => {
              if (step < idx) return char;
              if (step === idx) return SCRAMBLE_GLYPHS[(idx * 3 + 1) % SCRAMBLE_GLYPHS.length];
              if (step === idx + 1) return SCRAMBLE_GLYPHS[(idx * 5 + 4) % SCRAMBLE_GLYPHS.length];
              return char;
            })
          );
          setLitMask(target.map((_, idx) => step >= idx && step <= idx + 2));

          step += 1;
          if (step <= totalSteps) {
            const nextId = window.setTimeout(tick, 65);
            timersRef.current.push(nextId);
          } else {
            setLitMask(target.map(() => false));
          }
        };

        tick();
      }, initialDelayMs);

      timersRef.current.push(startTimer);
    },
    [clearTimers, text]
  );

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    /* Defer initial decode sweep until browser idle so hydration & LCP stay unblocked on mobile */
    if (typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(() => runFullSweep(120), { timeout: 1400 });
      return () => {
        window.cancelIdleCallback?.(idleId);
        clearTimers();
      };
    }
    runFullSweep(650);
    return clearTimers;
  }, [clearTimers, runFullSweep]);

  const pulseLetter = useCallback(
    (idx: number) => {
      const targetChar = text[idx] ?? "";
      const g1 =
        SCRAMBLE_GLYPHS[
          (idx + Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)) % SCRAMBLE_GLYPHS.length
        ];
      const g2 = SCRAMBLE_GLYPHS[(idx * 2 + 3) % SCRAMBLE_GLYPHS.length];

      setDisplayed((prev) => {
        const next = [...prev];
        next[idx] = g1;
        return next;
      });
      setLitMask((prev) => {
        const next = [...prev];
        next[idx] = true;
        return next;
      });

      const t1 = window.setTimeout(() => {
        setDisplayed((prev) => {
          const next = [...prev];
          next[idx] = g2;
          return next;
        });
      }, 50);

      const t2 = window.setTimeout(() => {
        setDisplayed((prev) => {
          const next = [...prev];
          next[idx] = targetChar;
          return next;
        });
      }, 105);

      const t3 = window.setTimeout(() => {
        setLitMask((prev) => {
          const next = [...prev];
          next[idx] = false;
          return next;
        });
      }, 260);

      timersRef.current.push(t1, t2, t3);
    },
    [text]
  );

  return (
    <h1
      aria-label={text}
      onClick={() => runFullSweep(0)}
      title="Click to replay CRT scan decode"
      className={cn(
        "font-display text-foreground group/title relative inline-flex cursor-pointer items-baseline select-none",
        "text-[clamp(3.35rem,7.8vw,6rem)] leading-[0.92] font-semibold tracking-[-0.025em]",
        className
      )}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {letters.map((char, idx) => {
          const isLit = litMask[idx] || hoveredIdx === idx;
          const isNeighbor = hoveredIdx !== null && Math.abs(hoveredIdx - idx) === 1;

          return (
            <span
              key={`${char}-${idx}`}
              onMouseEnter={() => {
                setHoveredIdx(idx);
                pulseLetter(idx);
              }}
              onMouseLeave={() => setHoveredIdx(null)}
              className={cn(
                "inline-block transition-[color,transform,text-shadow] duration-180 ease-[cubic-bezier(0.22,1,0.36,1)]",
                isLit
                  ? "text-accent-orange -translate-y-1 [text-shadow:0_0_24px_rgba(255,102,0,0.42)]"
                  : isNeighbor
                    ? "text-foreground/95 -translate-y-0.5"
                    : "text-foreground translate-y-0"
              )}
            >
              {displayed[idx] ?? char}
            </span>
          );
        })}
      </span>
    </h1>
  );
}

/**
 * Interactive monospace CRT discipline ticker cycling through core real CV tracks.
 */
export function HeroDisciplineTicker(): React.JSX.Element {
  const [index, setIndex] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let swapTimer: number | null = null;
    const interval = window.setInterval(() => {
      setScrubbing(true);
      swapTimer = window.setTimeout(() => {
        setIndex((prev) => (prev + 1) % DISCIPLINES.length);
        setScrubbing(false);
      }, 150);
    }, 3600);

    return () => {
      window.clearInterval(interval);
      if (swapTimer !== null) window.clearTimeout(swapTimer);
    };
  }, []);

  const current = DISCIPLINES[index];

  const handleCycle = (): void => {
    setScrubbing(true);
    window.setTimeout(() => {
      setIndex((prev) => (prev + 1) % DISCIPLINES.length);
      setScrubbing(false);
    }, 120);
  };

  return (
    <button
      type="button"
      onClick={handleCycle}
      title="Click to cycle engineering focus"
      className="border-border-strong bg-surface-deep/90 hover:border-accent-orange/70 focus-visible:ring-accent-orange inline-flex items-center gap-2.5 border px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] uppercase tabular-nums transition-colors duration-150 outline-none focus-visible:ring-2"
    >
      <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
      <span className="text-accent-orange font-medium">{current.code}</span>
      <span aria-hidden="true" className="text-muted-foreground">
        {"//"}
      </span>
      <span
        className={cn(
          "text-foreground inline-block min-w-[24ch] text-left transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrubbing ? "-translate-y-0.5 opacity-0" : "translate-y-0 opacity-100"
        )}
      >
        {current.label}
      </span>
      <span className="sr-only"> — click to cycle engineering focus</span>
    </button>
  );
}
