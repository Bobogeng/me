"use client";

import { useEffect, useState } from "react";
import { useLinkStatus } from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { RetroPanel } from "@/components/retro/retro-panel";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { cn } from "@/lib/utils";

interface AdjacentNotesNavProps {
  previous: EngineeringNote;
  next: EngineeringNote;
  disableShortcuts?: boolean;
}

function AdjacentNoteCardInner({
  label,
  item,
  optimisticPending,
  otherPending,
}: {
  label: string;
  item: EngineeringNote;
  optimisticPending: boolean;
  otherPending: boolean;
}): React.JSX.Element {
  const { pending } = useLinkStatus();
  const locale = useLocale();
  const t = useTranslations("notes");
  const isLoading = pending || optimisticPending;

  return (
    <div
      data-adjacent-note-card={item.slug}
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
            {isLoading ? (
              <span
                aria-hidden="true"
                className="bg-accent-orange size-1.5 shrink-0 animate-pulse"
              />
            ) : null}
            <span className="text-accent-orange">{isLoading ? t("loadingNote") : label}</span>
          </span>
        }
        headerRight={
          <span className="text-muted-foreground font-mono text-[11px] uppercase tabular-nums">
            {item.category} · {item.readingMinutes} {t("minRead")}
          </span>
        }
      >
        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          <div>
            <h3
              className={cn(
                "text-base leading-snug font-medium transition-colors duration-150 sm:text-lg",
                isLoading
                  ? "text-accent-orange"
                  : "text-foreground group-hover/panel:text-accent-orange"
              )}
            >
              {pickLocaleText(locale, item.title, item.titleId)}
            </h3>
            <p className="text-text-secondary mt-2 line-clamp-2 text-sm leading-6">
              {pickLocaleText(locale, item.excerpt, item.excerptId)}
            </p>
          </div>

          <div className="border-border mt-5 flex items-center justify-between gap-3 border-t border-dashed pt-4 font-mono text-xs">
            <span className="text-muted-foreground truncate">{item.slug}</span>
            <span className="text-accent-orange inline-flex shrink-0 items-center gap-1">
              <span>{t("readArticle")}</span>
              <RetroArrowUpRight className="size-3.5" />
            </span>
          </div>
        </div>
      </RetroPanel>
    </div>
  );
}

export function AdjacentNotesNav({
  previous,
  next,
  disableShortcuts = false,
}: AdjacentNotesNavProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("notes");
  const [clickedState, setClickedState] = useState<{ fromPath: string; slug: string } | null>(null);

  const activeClickedSlug =
    clickedState && clickedState.fromPath === pathname ? clickedState.slug : null;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      router.prefetch(`/notes/${previous.slug}`);
      router.prefetch(`/notes/${next.slug}`);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [next.slug, previous.slug, router]);

  useEffect(() => {
    if (!activeClickedSlug) return;
    const guard = window.setTimeout(() => setClickedState(null), 8000);
    return () => window.clearTimeout(guard);
  }, [activeClickedSlug]);

  useEffect(() => {
    if (disableShortcuts) return;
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
        router.push(`/notes/${previous.slug}`);
      } else if (event.key === "ArrowRight" || event.key === "j") {
        event.preventDefault();
        setClickedState({ fromPath: pathname, slug: next.slug });
        router.push(`/notes/${next.slug}`);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disableShortcuts, next.slug, pathname, previous.slug, router]);

  const cards = [
    { key: "prev", label: t("prevNote"), item: previous },
    { key: "next", label: t("nextNote"), item: next },
  ] as const;

  return (
    <div className="space-y-4">
      <nav aria-label={t("moreNotes")} className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {cards.map(({ key, label, item }) => {
          const isOptimistic = activeClickedSlug === item.slug;
          const otherPending = activeClickedSlug !== null && activeClickedSlug !== item.slug;
          return (
            <Link
              key={key}
              href={`/notes/${item.slug}`}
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
              onMouseEnter={() => router.prefetch(`/notes/${item.slug}`)}
              onFocus={() => router.prefetch(`/notes/${item.slug}`)}
              className="focus-visible:ring-accent-orange block h-full outline-none focus-visible:ring-2"
            >
              <AdjacentNoteCardInner
                label={label}
                item={item}
                optimisticPending={isOptimistic}
                otherPending={otherPending}
              />
            </Link>
          );
        })}
      </nav>
      {!disableShortcuts ? (
        <p
          data-testid="note-keyboard-hint"
          className="text-muted-foreground hidden text-right font-mono text-[11px] uppercase md:block"
        >
          {t("keyboardHint")}
        </p>
      ) : null}
    </div>
  );
}
