"use client";

import { useEffect, useRef, useState } from "react";

/**
 * CRT Phosphor Power-On Sweep (~680ms, Board 02 Option A — Single-Seam Sync):
 * 1. 0–24%: Single horizontal #FF6600 phosphor beam sweeps across closed shutters.
 * 2. 24–29%: Center beam hands off to the shutter leading edges and fades to 0
 *    BEFORE the shutters part — never leaving a stray line across Hero content.
 * 3. 27–96%: Top & bottom shutters sweep smoothly off-screen, then unmount on
 *    animationend: freeze initial Hero nodes at data-boot-initial="true" BEFORE
 *    setting html[data-boot-done="true"] so active Hero animations never jump,
 *    while subsequent soft client navigations start immediately at 0ms.
 */
export function CrtBootLoader(): React.JSX.Element | null {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const topShutter = host.querySelector<HTMLElement>("[data-crt-shutter-top]");
    let finished = false;
    const finish = (): void => {
      if (finished) return;
      finished = true;
      /* Freeze initial page Hero nodes at the original boot offset BEFORE flipping
         html[data-boot-done="true"], preventing CSS animation-delay from jumping mid-cascade */
      document
        .querySelectorAll<HTMLElement>(".hero-enter-drop, .hero-enter-shutter")
        .forEach((el) => {
          el.dataset.bootInitial = "true";
        });
      document.documentElement.dataset.bootDone = "true";
      setDone(true);
    };

    /* Mobile (< 768px) skips CRT boot shutters so Hero paints immediately on frame 1 */
    const isMobile = window.matchMedia?.("(max-width: 767px)").matches ?? false;
    if (isMobile) {
      const raf = window.requestAnimationFrame(finish);
      return () => window.cancelAnimationFrame(raf);
    }

    if (topShutter) {
      const anims = topShutter.getAnimations?.() ?? [];
      if (anims.length > 0 && anims.every((a) => a.playState === "finished")) {
        const raf = window.requestAnimationFrame(finish);
        return () => window.cancelAnimationFrame(raf);
      }
      topShutter.addEventListener("animationend", finish, { once: true });
    }

    /* Safety fallback ensures overlay always unmounts cleanly on desktop */
    const timer = window.setTimeout(finish, 820);

    return () => {
      topShutter?.removeEventListener("animationend", finish);
      window.clearTimeout(timer);
    };
  }, []);

  if (done) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      data-crt-boot="true"
      className="crt-boot-root pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      {/* Top obsidian shutter — carries razor-thin amber leading edge once split begins */}
      <div
        data-crt-shutter-top=""
        className="crt-boot-shutter-top bg-surface-deep absolute inset-x-0 top-0 h-[calc(50%+1px)] will-change-transform"
      >
        <span className="crt-boot-edge absolute inset-x-0 bottom-0 h-px bg-[#ff6600]" />
      </div>

      {/* Bottom obsidian shutter — mirrors downward sweep cleanly */}
      <div className="crt-boot-shutter-bottom bg-surface-deep absolute inset-x-0 bottom-0 h-[calc(50%+1px)] will-change-transform">
        <span className="crt-boot-edge absolute inset-x-0 top-0 h-px bg-[#ff6600]" />
      </div>

      {/* Single horizontal ignition beam — vanishes completely before shutters open */}
      <div
        data-crt-beam=""
        className="crt-boot-beam absolute inset-x-0 top-1/2 -mt-px h-[2px] origin-center bg-[#ff6600] will-change-[transform,opacity]"
      />
    </div>
  );
}
