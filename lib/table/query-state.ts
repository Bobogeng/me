export type SortDirection = "asc" | "desc";

export interface TableQueryState {
  q: string;
  filters: Record<string, string>;
  sort: string;
  dir: SortDirection;
  page: number;
  size: number;
}

export interface TableQueryDefaults {
  defaultSort: string;
  defaultDir: SortDirection;
  defaultSize: number;
  allowedSizes: readonly number[];
  filterKeys: readonly string[];
  /** Optional prefix for URL params to avoid collisions when multiple tables exist on one page. */
  prefix?: string;
}

export type SortComparable = string | number | boolean | null | undefined;

export interface TableQueryConfig<T> {
  searchAccessor?: (row: T) => string;
  filterPredicates?: Record<string, (row: T, filterValue: string) => boolean>;
  sortAccessors?: Record<string, (row: T) => SortComparable>;
}

export interface TableQueryResult<T> {
  filteredRows: T[];
  pageRows: T[];
  totalFiltered: number;
  totalAll: number;
  totalPages: number;
  safePage: number;
  startIndex: number;
  endIndex: number;
  activeFilterCount: number;
}

const NATURAL_COLLATOR = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

function prefixedKey(prefix: string | undefined, key: string): string {
  return prefix ? `${prefix}_${key}` : key;
}

export function parseTableQuery(search: string, defaults: TableQueryDefaults): TableQueryState {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const p = defaults.prefix;

  const q = (params.get(prefixedKey(p, "q")) ?? "").trim();

  const filters: Record<string, string> = {};
  for (const key of defaults.filterKeys) {
    const raw = (params.get(prefixedKey(p, key)) ?? "").trim();
    if (raw) {
      filters[key] = raw;
    }
  }

  const rawSort = (params.get(prefixedKey(p, "sort")) ?? "").trim();
  const sort = rawSort || defaults.defaultSort;

  const rawDir = (params.get(prefixedKey(p, "dir")) ?? "").trim().toLowerCase();
  const dir: SortDirection = rawDir === "asc" || rawDir === "desc" ? rawDir : defaults.defaultDir;

  const rawPage = Number.parseInt(params.get(prefixedKey(p, "page")) ?? "", 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const rawSize = Number.parseInt(params.get(prefixedKey(p, "size")) ?? "", 10);
  const size =
    Number.isFinite(rawSize) && defaults.allowedSizes.includes(rawSize)
      ? rawSize
      : defaults.defaultSize;

  return { q, filters, sort, dir, page, size };
}

export function serializeTableQuery(
  state: TableQueryState,
  defaults: TableQueryDefaults,
  existingSearch = ""
): string {
  const params = new URLSearchParams(
    existingSearch.startsWith("?") ? existingSearch.slice(1) : existingSearch
  );
  const p = defaults.prefix;

  const setOrDelete = (key: string, value: string | null) => {
    const fullKey = prefixedKey(p, key);
    if (!value) {
      params.delete(fullKey);
    } else {
      params.set(fullKey, value);
    }
  };

  setOrDelete("q", state.q.trim() || null);

  for (const key of defaults.filterKeys) {
    const val = (state.filters[key] ?? "").trim();
    setOrDelete(key, val || null);
  }

  const isDefaultSort = state.sort === defaults.defaultSort && state.dir === defaults.defaultDir;
  if (isDefaultSort) {
    setOrDelete("sort", null);
    setOrDelete("dir", null);
  } else {
    setOrDelete("sort", state.sort);
    setOrDelete(
      "dir",
      state.dir === defaults.defaultDir && state.sort === defaults.defaultSort ? null : state.dir
    );
  }

  setOrDelete("page", state.page > 1 ? String(state.page) : null);
  setOrDelete("size", state.size !== defaults.defaultSize ? String(state.size) : null);

  const str = params.toString();
  return str ? `?${str}` : "";
}

function compareValues(a: SortComparable, b: SortComparable): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;

  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  if (typeof a === "boolean" && typeof b === "boolean") {
    return a === b ? 0 : a ? 1 : -1;
  }
  return NATURAL_COLLATOR.compare(String(a), String(b));
}

export function applyTableQuery<T>(
  rows: readonly T[],
  state: TableQueryState,
  config: TableQueryConfig<T>
): TableQueryResult<T> {
  const query = state.q.trim().toLowerCase();
  const activeFilterEntries = Object.entries(state.filters).filter(
    ([, val]) => val.trim().length > 0
  );

  const filteredRows = rows.filter((row) => {
    if (query && config.searchAccessor) {
      if (!config.searchAccessor(row).toLowerCase().includes(query)) {
        return false;
      }
    }

    for (const [key, value] of activeFilterEntries) {
      const predicate = config.filterPredicates?.[key];
      if (predicate && !predicate(row, value)) {
        return false;
      }
    }

    return true;
  });

  const sortAccessor = config.sortAccessors?.[state.sort];
  const sortedRows = sortAccessor
    ? filteredRows
        .map((row, idx) => ({ row, idx, val: sortAccessor(row) }))
        .sort((a, b) => {
          const cmp = compareValues(a.val, b.val);
          if (cmp !== 0) {
            return state.dir === "desc" ? -cmp : cmp;
          }
          return a.idx - b.idx;
        })
        .map((entry) => entry.row)
    : filteredRows;

  const totalAll = rows.length;
  const totalFiltered = sortedRows.length;
  const safeSize = Math.max(1, state.size);
  const totalPages = Math.max(1, Math.ceil(totalFiltered / safeSize));
  const safePage = Math.min(Math.max(1, state.page), totalPages);
  const offset = (safePage - 1) * safeSize;
  const pageRows = sortedRows.slice(offset, offset + safeSize);

  const startIndex = totalFiltered === 0 ? 0 : offset + 1;
  const endIndex = totalFiltered === 0 ? 0 : Math.min(offset + pageRows.length, totalFiltered);

  return {
    filteredRows: sortedRows,
    pageRows,
    totalFiltered,
    totalAll,
    totalPages,
    safePage,
    startIndex,
    endIndex,
    activeFilterCount: activeFilterEntries.length + (query ? 1 : 0),
  };
}

export function toggleSort(
  currentSort: string,
  currentDir: SortDirection,
  columnId: string,
  defaultSort: string,
  defaultDir: SortDirection
): { sort: string; dir: SortDirection } {
  if (currentSort !== columnId) {
    return { sort: columnId, dir: "asc" };
  }
  if (currentDir === "asc") {
    return { sort: columnId, dir: "desc" };
  }
  if (columnId === defaultSort && defaultDir === "desc") {
    return { sort: columnId, dir: "asc" };
  }
  return { sort: defaultSort, dir: defaultDir };
}
