"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { RetroInput } from "@/components/retro/retro-form-controls";
import { RetroPanel } from "@/components/retro/retro-panel";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { cn } from "@/lib/utils";

export interface UsesCatalogItem {
  name: string;
  role: string;
  noteEn: string;
  noteId: string;
}

export interface UsesCatalogCategory {
  id: string;
  code: string;
  shortLabel: string;
  titleEn: string;
  titleId: string;
  items: UsesCatalogItem[];
}

export function UsesCatalogClient({
  sections,
}: {
  sections: readonly UsesCatalogCategory[];
}): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("portfolio.uses");
  const [query, setQuery] = useState("");
  const [activeBay, setActiveBay] = useState<string>("all");

  const totalTools = useMemo(
    () => sections.reduce((sum, sec) => sum + sec.items.length, 0),
    [sections]
  );

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sections
      .filter((sec) => activeBay === "all" || sec.id === activeBay)
      .map((sec) => {
        if (!q) return sec;
        const items = sec.items.filter((item) => {
          const hay =
            `${item.name} ${item.role} ${item.noteEn} ${item.noteId} ${sec.titleEn} ${sec.titleId}`.toLowerCase();
          return hay.includes(q);
        });
        return { ...sec, items };
      })
      .filter((sec) => sec.items.length > 0);
  }, [sections, activeBay, query]);

  const shownTools = useMemo(
    () => filteredSections.reduce((sum, sec) => sum + sec.items.length, 0),
    [filteredSections]
  );

  const hasFilter = query.trim().length > 0 || activeBay !== "all";

  return (
    <div className="space-y-8">
      {/* Search & Bay Filter Bar */}
      <div
        data-testid="uses-filter-bar"
        className="border-border bg-surface-deep/75 space-y-4 border p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <RetroInput
              data-testid="uses-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="h-10 pr-9 pl-9 font-mono text-xs"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="text-muted-foreground hover:text-accent-orange absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer p-1 transition-colors"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <span
            data-testid="uses-count"
            className="text-muted-foreground shrink-0 font-mono text-[11px] uppercase tabular-nums"
          >
            {t("showingTools", { shown: shownTools, total: totalTools })}
          </span>
        </div>

        <div
          role="group"
          aria-label="Filter workstation bays"
          className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase"
        >
          <button
            type="button"
            aria-pressed={activeBay === "all"}
            onClick={() => setActiveBay("all")}
            className={cn(
              "cursor-pointer border px-2.5 py-1 transition-colors",
              activeBay === "all"
                ? "border-accent-orange bg-accent-orange text-accent-orange-foreground font-semibold"
                : "border-border bg-background text-text-secondary hover:border-accent-orange/60 hover:text-foreground"
            )}
          >
            {t("allBays")}
          </button>

          {sections.map((sec) => {
            const selected = activeBay === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveBay(sec.id)}
                className={cn(
                  "cursor-pointer border px-2.5 py-1 transition-colors",
                  selected
                    ? "border-accent-orange bg-accent-orange text-accent-orange-foreground font-semibold"
                    : "border-border bg-background text-text-secondary hover:border-accent-orange/60 hover:text-foreground"
                )}
              >
                {sec.shortLabel}
              </button>
            );
          })}

          {hasFilter ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveBay("all");
              }}
              className="text-accent-orange ml-auto cursor-pointer px-1 py-1 text-[10.5px] hover:underline"
            >
              {t("resetFilters")}
            </button>
          ) : null}
        </div>
      </div>

      {/* Filtered Bay Panels */}
      {filteredSections.length === 0 ? (
        <div className="border-border bg-surface-deep/50 flex flex-col items-center justify-center gap-3 border px-6 py-12 text-center font-mono">
          <p className="text-muted-foreground text-xs uppercase">{t("emptyTitle")}</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveBay("all");
            }}
            className="border-accent-orange/60 text-accent-orange hover:bg-accent-orange/15 cursor-pointer border px-3 py-1.5 text-xs uppercase transition-colors"
          >
            {t("resetFilters")}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredSections.map((section) => (
            <RetroPanel
              key={section.code}
              chamfer="md"
              footerRule
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span className="text-foreground">{section.code}</span>
                </>
              }
              headerRight={
                <span className="text-muted-foreground tabular-nums">
                  [{String(section.items.length).padStart(2, "0")} {t("itemsSuffix")}]
                </span>
              }
            >
              <div className="border-border border-b px-5 py-4 sm:px-6">
                <h2 className="font-display text-foreground text-xl font-semibold sm:text-2xl">
                  {pickLocaleText(locale, section.titleEn, section.titleId)}
                </h2>
              </div>

              <dl className="divide-border divide-y">
                {section.items.map((item, idx) => (
                  <div
                    key={item.name}
                    className="grid grid-cols-1 gap-2 px-5 py-4 sm:grid-cols-[16rem_1fr] sm:gap-6 sm:px-6 sm:py-5"
                  >
                    <dt className="min-w-0">
                      <span className="text-accent-orange font-mono text-[10.5px] tabular-nums">
                        {String(idx + 1).padStart(2, "0")} · {item.role.toUpperCase()}
                      </span>
                      <p className="text-foreground mt-1 text-sm font-semibold">{item.name}</p>
                    </dt>
                    <dd className="text-text-secondary text-sm leading-6">
                      {pickLocaleText(locale, item.noteEn, item.noteId)}
                    </dd>
                  </div>
                ))}
              </dl>
            </RetroPanel>
          ))}
        </div>
      )}
    </div>
  );
}
