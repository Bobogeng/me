"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Search, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { TechIcon } from "@/components/icons/tech-icons";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { RetroTabList, type RetroTabItem } from "@/components/retro/retro-tabs";
import { Link } from "@/i18n/navigation";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";
import { cn } from "@/lib/utils";

type NoteFilter = "All" | EngineeringNote["category"];

const CATEGORY_ORDER: readonly EngineeringNote["category"][] = [
  "ERP",
  "Mobile",
  "Infrastructure",
  "Web",
  "Game",
];

const NOTES_URL_DEFAULTS: TableQueryDefaults = {
  defaultSort: "newest",
  defaultDir: "desc",
  defaultSize: 6,
  allowedSizes: [6, 12],
  filterKeys: ["topic", "tag"],
};

function formatDate(iso: string, locale: "en" | "id"): string {
  try {
    return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function NotesListClient({
  notes,
}: {
  notes: readonly EngineeringNote[];
}): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("notes");
  const table = useUrlTableState(NOTES_URL_DEFAULTS);

  const rawTopic = table.state.filters.topic ?? "";
  const category: NoteFilter = CATEGORY_ORDER.includes(rawTopic as EngineeringNote["category"])
    ? (rawTopic as NoteFilter)
    : "All";
  const selectedTag = table.state.filters.tag ?? "";
  const sortMode =
    table.state.sort === "oldest" || table.state.sort === "shortest" ? table.state.sort : "newest";

  const tabs = useMemo<RetroTabItem<NoteFilter>[]>(() => {
    const present = new Set(notes.map((n) => n.category));
    const ordered: NoteFilter[] = ["All", ...CATEGORY_ORDER.filter((cat) => present.has(cat))];
    return ordered.map((tab) => ({
      id: tab,
      label: tab === "All" ? t("allTopics") : tab,
      count: tab === "All" ? notes.length : notes.filter((n) => n.category === tab).length,
    }));
  }, [notes, t]);

  const tagOptions = useMemo<RetroSelectOption[]>(() => {
    const uniq = Array.from(new Set(notes.flatMap((n) => n.tags))).sort((a, b) =>
      a.localeCompare(b)
    );
    return [
      { value: "", label: locale === "id" ? "Semua tag" : "All tags" },
      ...uniq.map((tag) => ({ value: tag, label: tag })),
    ];
  }, [locale, notes]);

  const sortOptions = useMemo<RetroSelectOption[]>(
    () => [
      { value: "newest", label: locale === "id" ? "Terbaru" : "Newest first" },
      { value: "oldest", label: locale === "id" ? "Terlama" : "Oldest first" },
      { value: "shortest", label: locale === "id" ? "Bacaan tercepat" : "Shortest read" },
    ],
    [locale]
  );

  const queryResult = useMemo(() => {
    const effectiveSort =
      sortMode === "oldest"
        ? { sort: "publishedAt", dir: "asc" as const }
        : sortMode === "shortest"
          ? { sort: "readingMinutes", dir: "asc" as const }
          : { sort: "publishedAt", dir: "desc" as const };

    return applyTableQuery(
      notes,
      {
        ...table.state,
        sort: effectiveSort.sort,
        dir: effectiveSort.dir,
      },
      {
        searchAccessor: (n) =>
          `${n.title} ${n.titleId ?? ""} ${n.excerpt} ${n.excerptId ?? ""} ${n.category} ${n.tags.join(" ")}`,
        filterPredicates: {
          topic: (n, v) =>
            CATEGORY_ORDER.includes(v as EngineeringNote["category"]) ? n.category === v : true,
          tag: (n, v) => n.tags.some((tItem) => tItem.toLowerCase() === v.toLowerCase()),
        },
        sortAccessors: {
          publishedAt: (n) => new Date(n.publishedAt).getTime(),
          readingMinutes: (n) => n.readingMinutes,
        },
      }
    );
  }, [notes, sortMode, table.state]);

  const hasActiveFilters = Boolean(
    table.searchInput.trim() || category !== "All" || selectedTag || sortMode !== "newest"
  );

  return (
    <div className="space-y-7">
      {/* Row 1: Topic Tabs + Live Counter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <RetroTabList
          items={tabs}
          value={category}
          onChange={(next) => table.setFilter("topic", next === "All" ? "" : next)}
          ariaLabel="Filter engineering notes by topic"
        />
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          [
          <RetroRollingNumber
            value={queryResult.totalFiltered}
            padZero={2}
            delayMs={80}
            durationMs={640}
            triggerOnView={false}
          />{" "}
          LOGS]
        </span>
      </div>

      {/* Row 2: Client-Side URL-Synced Search, Tag Combobox & Sort Bar */}
      <div className="border-border bg-surface-deep/65 flex flex-col gap-3 border p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="border-border-strong bg-card focus-within:border-accent-orange focus-within:ring-accent-orange/35 flex h-10 flex-1 items-center border px-3 transition-colors focus-within:ring-2 sm:max-w-sm">
          <Search className="text-muted-foreground mr-2 size-3.5 shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={table.searchInput}
            onChange={(e) => table.setSearchInput(e.target.value)}
            placeholder={
              locale === "id"
                ? "Cari judul, ringkasan, atau tag..."
                : "Search title, excerpt, or tag..."
            }
            aria-label="Search engineering notes"
            className="text-foreground placeholder:text-muted-foreground w-full bg-transparent font-mono text-xs outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {table.searchInput ? (
            <button
              type="button"
              onClick={() => table.setSearchInput("")}
              aria-label="Clear search"
              className="text-muted-foreground hover:text-accent-orange ml-1 cursor-pointer p-0.5"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
          {tagOptions.length > 2 ? (
            <RetroSelect
              value={selectedTag}
              onValueChange={(v) => table.setFilter("tag", v)}
              options={tagOptions}
              clearable
              menuTitle="NOTES // TAG FILTER"
              ariaLabel="Filter notes by tag"
              triggerClassName="w-full sm:w-44"
            />
          ) : null}

          <RetroSelect
            value={sortMode}
            onValueChange={(v) => table.setSort(v, v === "newest" ? "desc" : "asc")}
            options={sortOptions}
            searchable={false}
            menuTitle="NOTES // SORT ORDER"
            ariaLabel="Sort engineering notes"
            triggerClassName="w-full sm:w-44"
          />

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={table.resetAll}
              className="border-border bg-card text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 border px-3 font-mono text-xs uppercase transition-colors"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>{locale === "id" ? "Reset" : "Reset"}</span>
            </button>
          ) : null}
        </div>
      </div>

      {queryResult.pageRows.length === 0 ? (
        <RetroPanel chamfer="sm">
          <div className="flex flex-col items-start justify-between gap-4 p-8 sm:flex-row sm:items-center">
            <p className="text-text-secondary font-mono text-xs">{t("empty")}</p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={table.resetAll}
                className="border-accent-orange bg-accent-orange/15 text-accent-orange hover:bg-accent-orange/25 cursor-pointer border px-3 py-1.5 font-mono text-xs uppercase"
              >
                RESET FILTERS
              </button>
            ) : null}
          </div>
        </RetroPanel>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {queryResult.pageRows.map((note, idx) => (
            <RetroPanel
              key={note.id}
              as="article"
              chamfer="md"
              interactive
              footerRule
              className="h-full"
              headerLeft={
                <>
                  <span className="text-accent-orange">
                    LOG-{String(queryResult.startIndex + idx).padStart(2, "0")}
                  </span>
                  <span className="text-muted-foreground">{"//"}</span>
                  <span className="text-foreground/90">{note.category.toUpperCase()}</span>
                </>
              }
              headerRight={
                <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
                  {note.readingMinutes} {t("minRead")}
                </span>
              }
            >
              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <p className="text-muted-foreground font-mono text-[11px] uppercase tabular-nums">
                    {formatDate(note.publishedAt, locale)}
                  </p>
                  <h2 className="text-foreground mt-2 text-lg leading-snug font-medium tracking-[-0.015em] sm:text-xl">
                    <Link
                      href={`/notes/${note.slug}`}
                      className="hover:text-accent-orange focus-visible:ring-accent-orange rounded-sm transition-colors outline-none focus-visible:ring-2"
                    >
                      {pickLocaleText(locale, note.title, note.titleId)}
                    </Link>
                  </h2>
                  <p className="text-text-secondary mt-3 text-sm leading-6">
                    {pickLocaleText(locale, note.excerpt, note.excerptId)}
                  </p>
                </div>

                <div className="mt-6">
                  <ul className="flex flex-wrap gap-1.5" aria-label="Topics">
                    {note.tags.map((tag) => (
                      <li key={tag}>
                        <button
                          type="button"
                          onClick={() => table.setFilter("tag", selectedTag === tag ? "" : tag)}
                          className={cn(
                            "group/tag inline-flex cursor-pointer items-center gap-1.5 border px-2 py-0.5 font-mono text-[10.5px] transition-colors",
                            selectedTag === tag
                              ? "border-accent-orange bg-accent-orange/15 text-accent-orange"
                              : "border-border bg-surface-deep text-text-secondary hover:border-accent-orange/60 hover:text-foreground"
                          )}
                        >
                          <TechIcon
                            name={tag}
                            className={cn(
                              "h-3 w-3 shrink-0 transition-colors duration-150",
                              selectedTag === tag
                                ? "text-accent-orange"
                                : "text-foreground/80 group-hover/tag:text-accent-orange"
                            )}
                          />
                          <span>{tag}</span>
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="border-border mt-5 flex items-center justify-between border-t pt-4">
                    <Link
                      href={`/notes/${note.slug}`}
                      className="text-accent-orange hover:text-accent-orange-hover inline-flex items-center gap-1.5 font-mono text-xs transition-colors"
                    >
                      <span>{t("readArticle")}</span>
                      <RetroArrowUpRight className="size-3.5" />
                    </Link>
                    <span className="text-muted-foreground font-mono text-[10.5px] uppercase">
                      /notes/{note.slug.slice(0, 18)}
                    </span>
                  </div>
                </div>
              </div>
            </RetroPanel>
          ))}
        </div>
      )}

      {/* Clean Pagination when notes exceed page size */}
      {queryResult.totalPages > 1 ? (
        <div className="border-border bg-surface-deep/70 flex flex-wrap items-center justify-between gap-3 border px-4 py-3 font-mono text-xs">
          <span className="text-muted-foreground tabular-nums">
            PAGE {queryResult.safePage} / {queryResult.totalPages} · SHOWING{" "}
            {queryResult.startIndex}–{queryResult.endIndex} OF {queryResult.totalFiltered}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={queryResult.safePage <= 1}
              onClick={() => table.setPage(queryResult.safePage - 1)}
              aria-label="Previous notes page"
              className="border-border bg-card text-foreground hover:border-accent-orange inline-flex size-8 cursor-pointer items-center justify-center border disabled:opacity-40"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={queryResult.safePage >= queryResult.totalPages}
              onClick={() => table.setPage(queryResult.safePage + 1)}
              aria-label="Next notes page"
              className="border-border bg-card text-foreground hover:border-accent-orange inline-flex size-8 cursor-pointer items-center justify-center border disabled:opacity-40"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
