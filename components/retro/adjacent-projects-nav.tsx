"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { RetroPanel } from "@/components/retro/retro-panel";
import { ScrollReveal } from "@/components/retro/scroll-reveal";
import type { PortfolioProject } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

interface AdjacentProjectsNavProps {
  previous: PortfolioProject;
  next: PortfolioProject;
}

function AdjacentCardInner({
  label,
  item,
  optimisticPending,
  otherPending,
}: {
  label: string;
  item: PortfolioProject;
  optimisticPending: boolean;
  otherPending: boolean;
}): React.JSX.Element {
  const { pending } = useLinkStatus();
  const isLoading = pending || optimisticPending;

  return (
    <>
      {/* Top-of-viewport Amber CRT Route Progress Rail portaled to document.body so ancestor transforms/clip-path never trap fixed positioning */}
      {isLoading &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="progressbar"
            aria-label={`Loading ${item.title}`}
            data-route-progress-bar=""
            className="bg-surface-deep/90 border-border pointer-events-none fixed inset-x-0 top-16 z-[65] h-[3px] overflow-hidden border-b"
          >
            <span className="crt-suspense-bar bg-accent-orange block h-full w-2/5 shadow-[0_0_12px_rgba(255,102,0,0.85)]" />
            <span className="retro-meter-mask pointer-events-none absolute inset-0" />
          </div>,
          document.body
        )}

      <div
        data-adjacent-card={item.slug}
        data-nav-pending={isLoading ? "true" : "false"}
        aria-busy={isLoading ? "true" : undefined}
        className={cn(
          "h-full transition-opacity duration-200",
          otherPending && !isLoading && "opacity-60"
        )}
      >
        <RetroPanel
          chamfer="md"
          interactive
          footerRule
          className={cn(
            "h-full",
            isLoading && "[&_.retro-chamfer-outer]:!bg-[rgba(255,102,0,0.85)]"
          )}
          headerLeft={
            <span className="inline-flex items-center gap-2 font-mono text-[11px]">
              {isLoading && (
                <span
                  aria-hidden="true"
                  className="bg-accent-orange size-1.5 shrink-0 animate-pulse"
                />
              )}
              <span className="text-accent-orange">{isLoading ? "LOADING MODULE..." : label}</span>
            </span>
          }
          headerRight={
            <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
              {item.category.toUpperCase()} · {item.year}
            </span>
          }
        >
          <div className="relative flex flex-1 flex-col justify-between p-5 sm:p-6">
            <div>
              <h3
                className={cn(
                  "text-lg font-medium tracking-[-0.01em] transition-colors duration-150",
                  isLoading
                    ? "text-accent-orange"
                    : "text-foreground group-hover/panel:text-accent-orange"
                )}
              >
                {item.title}
              </h3>
              <p className="text-text-secondary mt-2 line-clamp-2 text-sm leading-6">
                {item.summary}
              </p>
            </div>

            <div className="border-border mt-5 flex items-center justify-between gap-3 border-t border-dashed pt-4 font-mono text-xs">
              <span className="text-muted-foreground truncate">{item.slug}</span>

              {isLoading ? (
                <span className="text-accent-orange inline-flex shrink-0 items-center gap-2 uppercase">
                  <span
                    aria-hidden="true"
                    className="border-accent-orange/60 bg-surface-deep relative inline-block h-1.5 w-12 overflow-hidden border"
                  >
                    <span className="crt-suspense-bar bg-accent-orange block h-full w-1/2" />
                    <span className="retro-meter-mask pointer-events-none absolute inset-0" />
                  </span>
                  <span>LOADING</span>
                </span>
              ) : (
                <span className="text-accent-orange inline-flex shrink-0 items-center gap-1">
                  <span>Open dossier</span>
                  <RetroArrowUpRight className="size-3.5" />
                </span>
              )}
            </div>

            {/* Segmented LED bottom progress bar inside the clicked card while transitioning */}
            <div
              aria-hidden="true"
              className={cn(
                "bg-surface-deep border-border pointer-events-none absolute inset-x-0 bottom-0 h-1.5 overflow-hidden border-t transition-opacity duration-200",
                isLoading ? "opacity-100" : "opacity-0"
              )}
            >
              <span className="crt-suspense-bar bg-accent-orange block h-full w-2/5" />
              <span className="retro-meter-mask pointer-events-none absolute inset-0" />
            </div>
          </div>
        </RetroPanel>
      </div>
    </>
  );
}

/**
 * Client-enhanced Previous / Next Project Navigation Deck:
 * - Proactively prefetches both adjacent project routes (`router.prefetch` + `prefetch={true}`)
 *   soon after mount so clicking Prev/Next feels instantaneous instead of waiting on cold RSC.
 * - Uses Next.js 16 `useLinkStatus()` + frame-0 click feedback + top-of-viewport CRT progress
 *   rail so users always see unmistakable loading feedback on slow networks.
 */
export function AdjacentProjectsNav({
  previous,
  next,
}: AdjacentProjectsNavProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const [clickedState, setClickedState] = useState<{ fromPath: string; slug: string } | null>(null);

  const activeClickedSlug =
    clickedState && clickedState.fromPath === pathname ? clickedState.slug : null;

  /* Proactively warm Next.js Router Cache for both adjacent dossiers in idle background */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      router.prefetch(`/projects/${previous.slug}`);
      router.prefetch(`/projects/${next.slug}`);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [next.slug, previous.slug, router]);

  /* Safety reset if a navigation is cancelled or stays on the same path */
  useEffect(() => {
    if (!activeClickedSlug) return;
    const guard = window.setTimeout(() => setClickedState(null), 8000);
    return () => window.clearTimeout(guard);
  }, [activeClickedSlug]);

  const cards = [
    { label: "← PREVIOUS MODULE", item: previous, driftX: -10, delay: 220 },
    { label: "NEXT MODULE →", item: next, driftX: 10, delay: 320 },
  ] as const;

  return (
    <nav aria-label="Adjacent projects" className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {cards.map(({ label, item, driftX, delay }) => {
        const isOptimistic = activeClickedSlug === item.slug;
        const otherPending = activeClickedSlug !== null && activeClickedSlug !== item.slug;
        return (
          <ScrollReveal key={label} variant="chassis-drop" delay={delay} driftX={driftX}>
            <Link
              href={`/projects/${item.slug}`}
              prefetch={true}
              onClick={(event) => {
                if (
                  event.defaultPrevented ||
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                ) {
                  return;
                }
                setClickedState({ fromPath: pathname, slug: item.slug });
              }}
              onMouseEnter={() => router.prefetch(`/projects/${item.slug}`)}
              onFocus={() => router.prefetch(`/projects/${item.slug}`)}
              className="focus-visible:ring-accent-orange block h-full outline-none focus-visible:ring-2"
            >
              <AdjacentCardInner
                label={label}
                item={item}
                optimisticPending={isOptimistic}
                otherPending={otherPending}
              />
            </Link>
          </ScrollReveal>
        );
      })}
    </nav>
  );
}
