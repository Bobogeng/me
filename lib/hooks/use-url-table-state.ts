"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  parseTableQuery,
  serializeTableQuery,
  toggleSort,
  type SortDirection,
  type TableQueryDefaults,
  type TableQueryState,
} from "@/lib/table/query-state";

type Listener = () => void;
const listeners = new Set<Listener>();

function emitUrlChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeUrlSearch(listener: Listener): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener("popstate", listener);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("popstate", listener);
    }
  };
}

function getClientSearch(): string {
  if (typeof window === "undefined") return "";
  return window.location.search;
}

function getServerSearch(): string {
  return "";
}

/**
 * Subscribe safely to window.location.search using React 19 useSyncExternalStore.
 * Returns "" during SSR so static ISR routes stay 100% static without hydration mismatch.
 */
export function useUrlSearchString(): string {
  return useSyncExternalStore(subscribeUrlSearch, getClientSearch, getServerSearch);
}

/**
 * Mutate browser URL search params cleanly via history.replaceState / pushState
 * and notify all subscribed hooks immediately.
 */
export function updateUrlSearchParams(
  mutator: (params: URLSearchParams) => void,
  options: { push?: boolean; preserveHash?: boolean } = {}
): void {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  mutator(params);
  const qs = params.toString();
  const hash = options.preserveHash === false ? "" : window.location.hash;
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl === currentUrl) return;

  if (options.push) {
    window.history.pushState(null, "", nextUrl);
  } else {
    window.history.replaceState(null, "", nextUrl);
  }
  emitUrlChange();
}

export interface UseUrlTableStateOptions {
  preserveHash?: boolean;
  searchDebounceMs?: number;
}

export interface UseUrlTableStateResult {
  state: TableQueryState;
  searchInput: string;
  setSearchInput: (q: string) => void;
  setFilter: (key: string, value: string) => void;
  clearFilter: (key: string) => void;
  toggleSortColumn: (columnId: string) => void;
  setSort: (sort: string, dir?: SortDirection) => void;
  setPage: (page: number) => void;
  setSize: (size: number) => void;
  resetAll: () => void;
}

export function useUrlTableState(
  defaults: TableQueryDefaults,
  options: UseUrlTableStateOptions = {}
): UseUrlTableStateResult {
  const { preserveHash = true, searchDebounceMs = 180 } = options;
  const search = useUrlSearchString();

  const filterKeySignature = defaults.filterKeys.join("|");
  const allowedSizeSignature = defaults.allowedSizes.join("|");

  const stableDefaults = useMemo<TableQueryDefaults>(
    () => ({
      defaultSort: defaults.defaultSort,
      defaultDir: defaults.defaultDir,
      defaultSize: defaults.defaultSize,
      prefix: defaults.prefix,
      filterKeys: filterKeySignature ? filterKeySignature.split("|") : [],
      allowedSizes: allowedSizeSignature
        ? allowedSizeSignature.split("|").map((n) => Number.parseInt(n, 10))
        : [defaults.defaultSize],
    }),
    [
      defaults.defaultSort,
      defaults.defaultDir,
      defaults.defaultSize,
      defaults.prefix,
      filterKeySignature,
      allowedSizeSignature,
    ]
  );

  const state = useMemo(() => parseTableQuery(search, stableDefaults), [search, stableDefaults]);

  const [draftSearch, setDraftSearch] = useState<{ baseQuery: string; value: string } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const commitState = useCallback(
    (updater: (cur: TableQueryState) => TableQueryState) => {
      if (typeof window === "undefined") return;
      const cur = parseTableQuery(window.location.search, stableDefaults);
      const next = updater(cur);
      const nextSearch = serializeTableQuery(next, stableDefaults, window.location.search);
      const hash = preserveHash ? window.location.hash : "";
      const nextUrl = `${window.location.pathname}${nextSearch}${hash}`;
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl === currentUrl) return;
      window.history.replaceState(null, "", nextUrl);
      emitUrlChange();
    },
    [preserveHash, stableDefaults]
  );

  const searchInput =
    draftSearch !== null && draftSearch.baseQuery === state.q ? draftSearch.value : state.q;

  const setSearchInput = useCallback(
    (value: string) => {
      setDraftSearch({ baseQuery: state.q, value });
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        commitState((cur) => ({ ...cur, q: value.trim(), page: 1 }));
        setDraftSearch(null);
      }, searchDebounceMs);
    },
    [commitState, searchDebounceMs, state.q]
  );

  const setFilter = useCallback(
    (key: string, value: string) => {
      commitState((cur) => {
        const nextFilters = { ...cur.filters };
        const trimmed = value.trim();
        if (trimmed) {
          nextFilters[key] = trimmed;
        } else {
          delete nextFilters[key];
        }
        return { ...cur, filters: nextFilters, page: 1 };
      });
    },
    [commitState]
  );

  const clearFilter = useCallback(
    (key: string) => {
      setFilter(key, "");
    },
    [setFilter]
  );

  const toggleSortColumn = useCallback(
    (columnId: string) => {
      commitState((cur) => {
        const next = toggleSort(
          cur.sort,
          cur.dir,
          columnId,
          stableDefaults.defaultSort,
          stableDefaults.defaultDir
        );
        return { ...cur, sort: next.sort, dir: next.dir, page: 1 };
      });
    },
    [commitState, stableDefaults.defaultDir, stableDefaults.defaultSort]
  );

  const setSort = useCallback(
    (sort: string, dir?: SortDirection) => {
      commitState((cur) => ({
        ...cur,
        sort,
        dir: dir ?? cur.dir,
        page: 1,
      }));
    },
    [commitState]
  );

  const setPage = useCallback(
    (page: number) => {
      commitState((cur) => ({ ...cur, page: Math.max(1, page) }));
    },
    [commitState]
  );

  const setSize = useCallback(
    (size: number) => {
      commitState((cur) => ({ ...cur, size, page: 1 }));
    },
    [commitState]
  );

  const resetAll = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setDraftSearch(null);
    commitState(() => ({
      q: "",
      filters: {},
      sort: stableDefaults.defaultSort,
      dir: stableDefaults.defaultDir,
      page: 1,
      size: stableDefaults.defaultSize,
    }));
  }, [
    commitState,
    stableDefaults.defaultDir,
    stableDefaults.defaultSize,
    stableDefaults.defaultSort,
  ]);

  return {
    state,
    searchInput,
    setSearchInput,
    setFilter,
    clearFilter,
    toggleSortColumn,
    setSort,
    setPage,
    setSize,
    resetAll,
  };
}
