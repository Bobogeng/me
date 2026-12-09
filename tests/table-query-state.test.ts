import assert from "node:assert/strict";
import test from "node:test";
import {
  applyTableQuery,
  parseTableQuery,
  serializeTableQuery,
  toggleSort,
  type TableQueryDefaults,
} from "../lib/table/query-state.ts";

interface SampleRow {
  id: string;
  title: string;
  category: string;
  year: number;
  featured: boolean;
  tags: readonly string[];
}

const DEFAULTS: TableQueryDefaults = {
  defaultSort: "year",
  defaultDir: "desc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["cat", "tech"],
};

const ROWS: readonly SampleRow[] = [
  {
    id: "1",
    title: "Odoo 19 Manufacturing ERP",
    category: "ERP",
    year: 2026,
    featured: true,
    tags: ["Odoo", "PostgreSQL", "Python"],
  },
  {
    id: "2",
    title: "Absensi Flutter Mobile",
    category: "Mobile",
    year: 2025,
    featured: true,
    tags: ["Flutter", "Dart", "PostgreSQL"],
  },
  {
    id: "3",
    title: "Unity 6 Tactical Prototype",
    category: "Game",
    year: 2024,
    featured: false,
    tags: ["Unity", "C#"],
  },
  {
    id: "4",
    title: "Bobogeng Portfolio Platform",
    category: "Web",
    year: 2026,
    featured: false,
    tags: ["Next.js", "TypeScript", "PostgreSQL"],
  },
];

test("parseTableQuery applies defaults and sanitizes invalid values", () => {
  const empty = parseTableQuery("", DEFAULTS);
  assert.deepEqual(empty, {
    q: "",
    filters: {},
    sort: "year",
    dir: "desc",
    page: 1,
    size: 10,
  });

  const dirty = parseTableQuery(
    "?q=odoo&cat=ERP&tech=Odoo,Python&sort=title&dir=bogus&page=-4&size=999&unknown=1",
    DEFAULTS
  );
  assert.deepEqual(dirty, {
    q: "odoo",
    filters: { cat: "ERP", tech: "Odoo,Python" },
    sort: "title",
    dir: "desc",
    page: 1,
    size: 10,
  });

  const valid = parseTableQuery("?sort=title&dir=asc&page=3&size=20&cat=Mobile", DEFAULTS);
  assert.equal(valid.sort, "title");
  assert.equal(valid.dir, "asc");
  assert.equal(valid.page, 3);
  assert.equal(valid.size, 20);
  assert.deepEqual(valid.filters, { cat: "Mobile" });
});

test("serializeTableQuery omits default values and preserves unrelated params", () => {
  const defaultOnly = serializeTableQuery(
    {
      q: "",
      filters: {},
      sort: "year",
      dir: "desc",
      page: 1,
      size: 10,
    },
    DEFAULTS,
    "?tab=projects&edit=proj-1"
  );
  assert.equal(defaultOnly, "?tab=projects&edit=proj-1");

  const active = serializeTableQuery(
    {
      q: "flutter",
      filters: { cat: "Mobile", tech: "" },
      sort: "title",
      dir: "asc",
      page: 2,
      size: 20,
    },
    DEFAULTS,
    "?tab=projects"
  );
  const parsed = new URLSearchParams(active);
  assert.equal(parsed.get("tab"), "projects");
  assert.equal(parsed.get("q"), "flutter");
  assert.equal(parsed.get("cat"), "Mobile");
  assert.equal(parsed.has("tech"), false);
  assert.equal(parsed.get("sort"), "title");
  assert.equal(parsed.get("dir"), "asc");
  assert.equal(parsed.get("page"), "2");
  assert.equal(parsed.get("size"), "20");
});

test("applyTableQuery filters, sorts, paginates, and clamps out-of-range page", () => {
  const result = applyTableQuery(
    ROWS,
    {
      q: "",
      filters: { tech: "PostgreSQL" },
      sort: "title",
      dir: "asc",
      page: 99,
      size: 2,
    },
    {
      searchAccessor: (r) => `${r.title} ${r.category} ${r.tags.join(" ")}`,
      filterPredicates: {
        cat: (r, v) => r.category === v,
        tech: (r, v) =>
          v
            .split(",")
            .filter(Boolean)
            .every((tag) => r.tags.some((t) => t.toLowerCase() === tag.toLowerCase())),
      },
      sortAccessors: {
        title: (r) => r.title,
        year: (r) => r.year,
        featured: (r) => r.featured,
      },
    }
  );

  assert.equal(result.totalAll, 4);
  assert.equal(result.totalFiltered, 3);
  assert.equal(result.totalPages, 2);
  assert.equal(result.safePage, 2);
  assert.equal(result.startIndex, 3);
  assert.equal(result.endIndex, 3);
  assert.equal(result.activeFilterCount, 1);
  assert.deepEqual(
    result.pageRows.map((r) => r.title),
    ["Odoo 19 Manufacturing ERP"]
  );
});

test("toggleSort cycles asc -> desc -> default cleanly", () => {
  assert.deepEqual(toggleSort("year", "desc", "title", "year", "desc"), {
    sort: "title",
    dir: "asc",
  });
  assert.deepEqual(toggleSort("title", "asc", "title", "year", "desc"), {
    sort: "title",
    dir: "desc",
  });
  assert.deepEqual(toggleSort("title", "desc", "title", "year", "desc"), {
    sort: "year",
    dir: "desc",
  });
});
