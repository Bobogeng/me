"use client";

import { useEffect, useState } from "react";
import { useLinkStatus } from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { RetroPanel } from "@/components/retro/retro-panel";
import { ScrollReveal } from "@/components/retro/scroll-reveal";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { PortfolioProject } from "@/lib/content/schema";
import { pickLocaleText } from "@/lib/i18n/locale-text";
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
  const locale = useLocale();
  const t = useTranslations("portfolio");
  const isLoading = pending || optimisticPending;

  return (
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
        footerLoading={isLoading}
        className={cn("h-full", isLoading && "[&_.retro-chamfer-outer]:!bg-[rgba(255,102,0,0.85)]")}
        headerLeft={
          <span className="inline-flex items-center gap-2 font-mono text-[11px]">
            {isLoading && (
              <span
                aria-hidden="true"
                className="bg-accent-orange size-1.5 shrink-0 animate-pulse"
              />
            )}
            <span className="text-accent-orange">
              {isLoading ? t("projects.loadingModule") : label}
            </span>
          </span>
        }
        headerRight={
          <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
            {item.category.toUpperCase()} · {item.year}
          </span>
        }
      >
        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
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
              {pickLocaleText(locale, item.summary, item.summaryId)}
            </p>
          </div>

          <div className="border-border mt-5 flex items-center justify-between gap-3 border-t border-dashed pt-4 font-mono text-xs">
            <span className="text-muted-foreground truncate">{item.slug}</span>

            {isLoading ? (
              <span className="text-accent-orange inline-flex shrink-0 items-center gap-1.5 uppercase">
                <span
                  aria-hidden="true"
                  className="bg-accent-orange size-1.5 shrink-0 animate-pulse"
                />
                <span>{t("projects.loading")}</span>
              </span>
            ) : (
              <span className="text-accent-orange inline-flex shrink-0 items-center gap-1">
                <span>{t("projectDetail.openDossier")}</span>
                <RetroArrowUpRight className="size-3.5" />
              </span>
            )}
          </div>
        </div>
      </RetroPanel>
    </div>
  );
}

/**
 * Client-enhanced Previous / Next Project Navigation Deck:
 * - Proactively prefetches both adjacent project routes (`router.prefetch` + `prefetch={true}`)
 *   soon after mount so clicking Prev/Next feels instantaneous instead of waiting on cold RSC.
 * - Uses Next.js 16 `useLinkStatus()` + frame-0 click feedback directly inside the card's
 *   existing bottom micro-ruler (`footerRule` + `footerLoading`) with zero extra chrome.
 */
export function AdjacentProjectsNav({
  previous,
  next,
}: AdjacentProjectsNavProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("portfolio");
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

  /* Keyboard shortcuts: ArrowLeft / k (previous) and ArrowRight / j (next) */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable ||
          target.closest('[role="dialog"]') ||
          target.closest('[role="tablist"]')
        ) {
          return;
        }
      }
      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      if (event.key === "ArrowLeft" || event.key === "k") {
        event.preventDefault();
        setClickedState({ fromPath: pathname, slug: previous.slug });
        router.push(`/projects/${previous.slug}`);
      } else if (event.key === "ArrowRight" || event.key === "j") {
        event.preventDefault();
        setClickedState({ fromPath: pathname, slug: next.slug });
        router.push(`/projects/${next.slug}`);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [next.slug, pathname, previous.slug, router]);

  const cards = [
    { key: "prev", label: t("projectDetail.prevModule"), item: previous, driftX: -10, delay: 220 },
    { key: "next", label: t("projectDetail.nextModule"), item: next, driftX: 10, delay: 320 },
  ] as const;

  return (
    <div className="space-y-4">
      <nav aria-label="Adjacent projects" className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {cards.map(({ key, label, item, driftX, delay }) => {
          const isOptimistic = activeClickedSlug === item.slug;
          const otherPending = activeClickedSlug !== null && activeClickedSlug !== item.slug;
          return (
            <ScrollReveal key={key} variant="chassis-drop" delay={delay} driftX={driftX}>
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
      <p
        data-testid="project-keyboard-hint"
        className="text-muted-foreground hidden text-right font-mono text-[11px] uppercase md:block"
      >
        {t("projectDetail.keyboardHint")}
      </p>
    </div>
  );
}
