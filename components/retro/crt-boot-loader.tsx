"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Non-occluding CRT Phosphor Scan-Beam Ignition (~440ms):
 * Sweeps a razor-sharp #FF6600 horizontal scan beam with a subtle translucent
 * phosphor trail from top to bottom on initial boot without blocking Frame-1
 * LCP paint of the Hero typography, then unmounts cleanly on animationend.
 */
export function CrtBootLoader(): React.JSX.Element | null {
  const beamRef = useRef<HTMLDivElement | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const raf = window.requestAnimationFrame(() => setDone(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const beam = beamRef.current;
    const finish = (): void => setDone(true);

    if (beam) {
      const anims = beam.getAnimations?.() ?? [];
      if (anims.length > 0 && anims.every((a) => a.playState === "finished")) {
        const raf = window.requestAnimationFrame(finish);
        return () => window.cancelAnimationFrame(raf);
      }
      beam.addEventListener("animationend", finish, { once: true });
    }

    const timer = window.setTimeout(finish, 520);

    return () => {
      beam?.removeEventListener("animationend", finish);
      window.clearTimeout(timer);
    };
  }, []);

  if (done) return null;

  return (
    <div
      aria-hidden="true"
      data-crt-boot="true"
      className="crt-boot-root pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      {/* Subtle non-occluding CRT phosphor scanline pulse */}
      <div className="crt-boot-veil absolute inset-0" />

      {/* Horizontal amber phosphor scan beam sweeping cleanly top -> bottom */}
      <div
        ref={beamRef}
        data-crt-beam=""
        className="crt-boot-scan-beam absolute inset-x-0 top-0 h-[3px] will-change-[transform,opacity]"
      />
    </div>
  );
}
