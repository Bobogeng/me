"use client";

import { Fragment, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { useLocale } from "next-intl";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import type { SortDirection } from "@/lib/table/query-state";
import { cn } from "@/lib/utils";

export interface RetroTableColumn<T> {
  id: string;
  header: ReactNode;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  widthClass?: string;
  hideOnMobile?: boolean;
  renderCell: (row: T) => ReactNode;
}

export interface ActiveFilterChip {
  key: string;
  label: string;
  onClear: () => void;
}

export interface RetroDataTableProps<T> {
  ariaLabel: string;
  columns: readonly RetroTableColumn<T>[];
  rows: readonly T[];
  getRowId: (row: T) => string;
  searchValue: string;
  onSearchChange: (q: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  toolbarActions?: ReactNode;
  activeFilters?: readonly ActiveFilterChip[];
  onResetAll?: () => void;
  sortBy: string;
  sortDir: SortDirection;
  onSortChange: (columnId: string) => void;
  page: number;
  pageSize: number;
  totalFiltered: number;
  totalAll: number;
  pageSizeOptions?: readonly number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  expandedRowId?: string | null;
  renderExpandedRow?: (row: T) => ReactNode;
  renderMobileCard?: (row: T) => ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
}

function getVisiblePages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

/**
 * Reusable Amber CRT hardware Data Table with debounced search, custom filter slots,
 * active filter chips, keyboard-accessible sortable headers (aria-sort), expandable rows,
 * responsive mobile cards, and accessible pagination with zero native <select> elements.
 */
export function RetroDataTable<T>({
  ariaLabel,
  columns,
  rows,
  getRowId,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  filters,
  toolbarActions,
  activeFilters = [],
  onResetAll,
  sortBy,
  sortDir,
  onSortChange,
  page,
  pageSize,
  totalFiltered,
  totalAll,
  pageSizeOptions = [5, 10, 20, 50],
  onPageChange,
  onPageSizeChange,
  expandedRowId,
  renderExpandedRow,
  renderMobileCard,
  emptyTitle,
  emptyDescription,
}: RetroDataTableProps<T>): React.JSX.Element {
  const locale = useLocale();
  const isId = locale === "id";
  const resolvedSearchPlaceholder =
    searchPlaceholder ?? (isId ? "Cari data..." : "Search records...");
  const resolvedEmptyTitle =
    emptyTitle ?? (isId ? "Tidak ada data yang cocok" : "No matching records");
  const resolvedEmptyDescription =
    emptyDescription ??
    (isId
      ? "Coba hapus salah satu filter aktif atau perluas kata kunci pencarian."
      : "Try clearing one or more active filters or widening your search query.");
  const totalPages = Math.max(1, Math.ceil(totalFiltered / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = totalFiltered === 0 ? 0 : Math.min(startIndex + rows.length - 1, totalFiltered);
  const visiblePages = getVisiblePages(safePage, totalPages);

  const sizeOptions: RetroSelectOption[] = pageSizeOptions.map((n) => ({
    value: String(n),
    label: isId ? `${n} / hal` : `${n} / page`,
  }));

  const hasActiveFilters = Boolean(searchValue.trim()) || activeFilters.length > 0;

  return (
    <div className="border-border bg-card border" data-retro-table="true">
      {/* Toolbar: Search + Filter Slots + Actions */}
      <div className="border-border bg-surface-deep/70 space-y-3 border-b p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="border-border-strong bg-card focus-within:border-accent-orange focus-within:ring-accent-orange/35 relative flex h-10 min-w-[210px] flex-1 items-center border px-3 transition-colors focus-within:ring-2 sm:max-w-xs">
              <Search className="text-muted-foreground mr-2 size-3.5 shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={resolvedSearchPlaceholder}
                aria-label={resolvedSearchPlaceholder}
                className="text-foreground placeholder:text-muted-foreground w-full bg-transparent font-mono text-xs outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {searchValue ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="text-muted-foreground hover:text-accent-orange ml-1 cursor-pointer p-0.5"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {/* Filter Slots */}
            {filters ? <div className="flex flex-wrap items-center gap-2.5">{filters}</div> : null}
          </div>

          {toolbarActions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{toolbarActions}</div>
          ) : null}
        </div>

        {/* Active Filter Chips + Reset */}
        {hasActiveFilters ? (
          <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono text-[11px]">
            <span className="text-muted-foreground text-[10px] uppercase">
              {isId ? "FILTER AKTIF:" : "ACTIVE FILTERS:"}
            </span>
            {searchValue.trim() ? (
              <span className="border-accent-orange/50 bg-accent-orange/10 text-foreground inline-flex items-center gap-1.5 border px-2 py-0.5">
                <span>Q: &ldquo;{searchValue.trim()}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search query"
                  className="text-accent-orange hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            ) : null}
            {activeFilters.map((chip) => (
              <span
                key={chip.key}
                className="border-accent-orange/50 bg-accent-orange/10 text-foreground inline-flex items-center gap-1.5 border px-2 py-0.5"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.onClear}
                  aria-label={`Remove filter ${chip.label}`}
                  className="text-accent-orange hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            ))}
            {onResetAll ? (
              <button
                type="button"
                onClick={onResetAll}
                className="border-border text-text-secondary hover:border-accent-orange hover:text-foreground ml-auto inline-flex cursor-pointer items-center gap-1 border px-2 py-0.5 text-[10.5px] uppercase transition-colors"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>{isId ? "RESET SEMUA" : "RESET ALL"}</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Empty State */}
      {rows.length === 0 ? (
        <div className="bg-surface-deep/40 flex flex-col items-center justify-center gap-2.5 px-6 py-12 text-center">
          <p className="text-foreground font-mono text-xs uppercase">{resolvedEmptyTitle}</p>
          <p className="text-muted-foreground max-w-md text-xs">{resolvedEmptyDescription}</p>
          {hasActiveFilters && onResetAll ? (
            <button
              type="button"
              onClick={onResetAll}
              className="border-accent-orange bg-accent-orange/15 text-accent-orange hover:bg-accent-orange/25 mt-2 inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 font-mono text-xs uppercase transition-colors"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>{isId ? "RESET FILTER" : "RESET FILTERS"}</span>
            </button>
          ) : null}
        </div>
      ) : (
        <>
          {/* Mobile Card Layout (< md) when provided */}
          {renderMobileCard ? (
            <div className="divide-border divide-y md:hidden">
              {rows.map((row) => {
                const rowId = getRowId(row);
                return (
                  <div key={rowId} className="bg-surface-deep/45 p-3.5">
                    {renderMobileCard(row)}
                    {expandedRowId === rowId && renderExpandedRow ? (
                      <div className="border-accent-orange bg-surface-deep mt-3 border-l-2 p-3">
                        {renderExpandedRow(row)}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* Semantic Desktop Table */}
          <div className={cn("overflow-x-auto", renderMobileCard && "hidden md:block")}>
            <table aria-label={ariaLabel} className="w-full border-collapse text-left">
              <thead>
                <tr className="border-border retro-hatch-header border-b">
                  {columns.map((col) => {
                    const isSorted = col.sortable && sortBy === col.id;
                    const ariaSort = col.sortable
                      ? isSorted
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                      : undefined;

                    return (
                      <th
                        key={col.id}
                        scope="col"
                        aria-sort={ariaSort}
                        className={cn(
                          "text-muted-foreground px-3.5 py-2.5 font-mono text-[10.5px] font-medium tracking-[0.06em] uppercase",
                          col.align === "right" && "text-right",
                          col.align === "center" && "text-center",
                          col.hideOnMobile && "hidden lg:table-cell",
                          col.widthClass
                        )}
                      >
                        {col.sortable ? (
                          <button
                            type="button"
                            onClick={() => onSortChange(col.id)}
                            className={cn(
                              "hover:text-foreground focus-visible:text-accent-orange focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1.5 transition-colors outline-none focus-visible:ring-2",
                              isSorted && "text-accent-orange",
                              col.align === "right" && "ml-auto flex-row-reverse"
                            )}
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sortDir === "asc" ? (
                                <ArrowUp className="size-3 shrink-0" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="size-3 shrink-0" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown
                                className="text-muted-foreground/60 size-3 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-border divide-y">
                {rows.map((row) => {
                  const rowId = getRowId(row);
                  const isExpanded = expandedRowId === rowId && Boolean(renderExpandedRow);
                  return (
                    <Fragment key={rowId}>
                      <tr
                        className={cn(
                          "bg-surface-deep/40 hover:bg-surface-deep/85 transition-colors",
                          isExpanded && "bg-surface-deep/90"
                        )}
                      >
                        {columns.map((col) => (
                          <td
                            key={col.id}
                            className={cn(
                              "px-3.5 py-3 align-middle text-sm",
                              col.align === "right" && "text-right",
                              col.align === "center" && "text-center",
                              col.hideOnMobile && "hidden lg:table-cell",
                              col.widthClass
                            )}
                          >
                            {col.renderCell(row)}
                          </td>
                        ))}
                      </tr>
                      {isExpanded && renderExpandedRow ? (
                        <tr className="bg-surface-deep">
                          <td
                            colSpan={columns.length}
                            className="border-accent-orange border-l-2 px-4 py-3.5"
                          >
                            {renderExpandedRow(row)}
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Footer: Telemetry Count + Page Size + Pagination Controls */}
      <div className="border-border bg-surface-deep/70 flex flex-col gap-3 border-t px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground font-mono text-[11px] tabular-nums">
          {isId ? "MENAMPILKAN " : "SHOWING "}
          <span className="text-foreground">
            <RetroRollingNumber value={startIndex} padZero={2} delayMs={40} durationMs={520} />–
            <RetroRollingNumber value={endIndex} padZero={2} delayMs={70} durationMs={520} />
          </span>{" "}
          {isId ? "DARI " : "OF "}
          <span className="text-foreground">
            <RetroRollingNumber value={totalFiltered} padZero={2} delayMs={100} durationMs={580} />
          </span>
          {totalFiltered !== totalAll ? (
            <span className="text-muted-foreground/80">
              {" "}
              ({isId ? `DISARING DARI ${totalAll}` : `FILTERED FROM ${totalAll}`})
            </span>
          ) : null}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground font-mono text-[10.5px] uppercase">
              {isId ? "BARIS" : "ROWS"}
            </span>
            <RetroSelect
              value={String(pageSize)}
              onValueChange={(next) => onPageSizeChange(Number.parseInt(next, 10))}
              options={sizeOptions}
              searchable={false}
              menuTitle="TABLE // PAGE SIZE"
              ariaLabel="Rows per page"
              triggerClassName="h-8 min-w-[6.75rem] px-2.5 text-xs"
            />
          </div>

          <nav
            aria-label={`${ariaLabel} pagination`}
            className="flex items-center gap-1 font-mono text-xs"
          >
            <button
              type="button"
              onClick={() => onPageChange(1)}
              disabled={safePage <= 1}
              aria-label="First page"
              className="border-border bg-card text-foreground hover:border-accent-orange focus-visible:ring-accent-orange inline-flex size-8 cursor-pointer items-center justify-center border transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronsLeft className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(safePage - 1)}
              disabled={safePage <= 1}
              aria-label="Previous page"
              className="border-border bg-card text-foreground hover:border-accent-orange focus-visible:ring-accent-orange inline-flex size-8 cursor-pointer items-center justify-center border transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
            </button>

            {visiblePages.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`el-${idx}`}
                  aria-hidden="true"
                  className="text-muted-foreground px-1.5 select-none"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === safePage ? "page" : undefined}
                  aria-label={`Page ${item}`}
                  className={cn(
                    "focus-visible:ring-accent-orange inline-flex h-8 min-w-8 cursor-pointer items-center justify-center border px-2 tabular-nums transition-colors outline-none focus-visible:ring-2",
                    item === safePage
                      ? "border-accent-orange bg-accent-orange text-accent-orange-foreground font-semibold"
                      : "border-border bg-card text-text-secondary hover:border-accent-orange hover:text-foreground"
                  )}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => onPageChange(safePage + 1)}
              disabled={safePage >= totalPages}
              aria-label="Next page"
              className="border-border bg-card text-foreground hover:border-accent-orange focus-visible:ring-accent-orange inline-flex size-8 cursor-pointer items-center justify-center border transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              disabled={safePage >= totalPages}
              aria-label="Last page"
              className="border-border bg-card text-foreground hover:border-accent-orange focus-visible:ring-accent-orange inline-flex size-8 cursor-pointer items-center justify-center border transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronsRight className="size-3.5" aria-hidden="true" />
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
