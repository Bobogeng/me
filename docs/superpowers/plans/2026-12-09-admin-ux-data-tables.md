# Admin CMS UX, Smart Combobox, Media Dropzone, Live Preview & Data Tables Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver searchable smart Comboboxes & Multi-Comboboxes, an accessible drag-and-drop/paste Media Dropzone with lightbox preview, responsive split-pane WYSIWYG Live Edit Previews, full-featured Amber CRT Data Tables with pagination/filtering/sorting/URL params across `/admin`, and static-ISR-safe URL param filtering/sorting on `/notes` and `/#projects`.

**Architecture:** Build zero-dependency primitives on top of already-installed `@base-ui/react@^1.5.0` (`combobox`, `dialog`, `select`, `checkbox`, `switch`), pair them with a pure framework-agnostic table query engine (`lib/table/query-state.ts`) and React 19 `useSyncExternalStore` URL hook (`lib/hooks/use-url-table-state.ts`), and decompose the 2,560-line monolithic `components/admin/admin-console.tsx` into focused tab modules sharing `RetroDataTable`, `RetroMediaDropzone`, and `LivePreviewPane`.

**Tech Stack:** Next.js 16.2.6 (App Router, Turbopack), React 19.2.4, TypeScript 5, Tailwind CSS 4, `@base-ui/react@^1.5.0`, `sharp`, Node built-in test runner (`node --experimental-strip-types --test`), Headless Chrome CDP E2E (`tests/e2e-smoke.mjs`).

## Global Constraints

- Zero new npm dependencies (`package.json` dependencies stay unchanged).
- Zero native `<select>` and zero native `<input type="checkbox">` elements anywhere in rendered DOM.
- Strict Amber CRT industrial hardware aesthetic (`#11100E`, `#0B0A09`, `#181614`, `#FF6900`, `Doto` + `Geist` + `Geist Mono`, 1px borders, no purple/indigo gradients, no glassmorphism).
- Preserve Next.js static ISR (`○ /`, `○ /notes`) — never call `cookies()`, `headers()`, or read server `searchParams` in `app/page.tsx` or `app/notes/page.tsx`.
- Zero warnings across `npx tsc --noEmit`, `pnpm lint`, `pnpm test`, and `pnpm build`.
- Conventional commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`) with NO `Co-Authored-By:` trailers.
- Before running `pnpm build`, stop any running local `next start` preview on port `3099`, then restart it after build succeeds.

---

### Task 1: Pure Table Query State Engine & React 19 URL Sync Hook

**Files:**

- Create: `lib/table/query-state.ts`
- Create: `lib/hooks/use-url-table-state.ts`
- Test: `tests/table-query-state.test.ts`

**Interfaces:**

- Produces in `lib/table/query-state.ts`:
  - `export type SortDirection = "asc" | "desc"`
  - `export interface TableQueryState { q: string; filters: Record<string, string>; sort: string; dir: SortDirection; page: number; size: number }`
  - `export interface TableQueryDefaults { defaultSort: string; defaultDir: SortDirection; defaultSize: number; allowedSizes: readonly number[]; filterKeys: readonly string[]; prefix?: string }`
  - `export interface TableQueryConfig<T> { searchAccessor?: (row: T) => string; filterPredicates?: Record<string, (row: T, filterValue: string) => boolean>; sortAccessors?: Record<string, (row: T) => string | number | boolean | null | undefined> }`
  - `export interface TableQueryResult<T> { filteredRows: T[]; pageRows: T[]; totalFiltered: number; totalAll: number; totalPages: number; safePage: number; startIndex: number; endIndex: number; activeFilterCount: number }`
  - `export function parseTableQuery(search: string, defaults: TableQueryDefaults): TableQueryState`
  - `export function serializeTableQuery(state: TableQueryState, defaults: TableQueryDefaults, existingSearch?: string): string`
  - `export function applyTableQuery<T>(rows: readonly T[], state: TableQueryState, config: TableQueryConfig<T>): TableQueryResult<T>`
  - `export function toggleSort(currentSort: string, currentDir: SortDirection, columnId: string, defaultSort: string, defaultDir: SortDirection): { sort: string; dir: SortDirection }`
- Produces in `lib/hooks/use-url-table-state.ts`:
  - `export function useUrlSearchString(): string`
  - `export function updateUrlSearchParams(mutator: (params: URLSearchParams) => void, options?: { push?: boolean; preserveHash?: boolean }): void`
  - `export function useUrlTableState(defaults: TableQueryDefaults): { state: TableQueryState; searchInput: string; setSearchInput: (q: string) => void; setFilter: (key: string, value: string) => void; clearFilter: (key: string) => void; toggleSortColumn: (columnId: string) => void; setSort: (sort: string, dir?: SortDirection) => void; setPage: (page: number) => void; setSize: (size: number) => void; resetAll: () => void }`

- [ ] **Step 1: Write failing unit tests in `tests/table-query-state.test.ts`**

Create `tests/table-query-state.test.ts` testing:

1. `parseTableQuery` returns defaults for empty query string, clamps `page < 1` to `1`, rejects disallowed `size`, rejects invalid `dir`, and parses prefixed/unprefixed filter keys.
2. `serializeTableQuery` strips values equal to defaults, preserves unrelated params (`tab`, `edit`, `lang`), and produces clean query strings.
3. `applyTableQuery` performs case-insensitive search, multi-filter (including comma-separated multi-tag filter), numeric & string `asc`/`desc` sorting, clamps out-of-range `page` to `totalPages`, and computes `startIndex`/`endIndex`/`activeFilterCount`.
4. `toggleSort` cycles `asc -> desc -> default` when clicking same column, and starts `asc` on new column.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --test tests/table-query-state.test.ts`
Expected: FAIL with module not found (`../lib/table/query-state.ts`).

- [ ] **Step 3: Implement `lib/table/query-state.ts`**

Implement all pure functions cleanly with `Intl.Collator("en", { numeric: true, sensitivity: "base" })` for natural string sorting, deterministic tie-breaking, and strict immutability.

- [ ] **Step 4: Run unit test to verify it passes**

Run: `node --experimental-strip-types --test tests/table-query-state.test.ts`
Expected: PASS (all subtests green).

- [ ] **Step 5: Implement `lib/hooks/use-url-table-state.ts`**

Implement React 19 `useSyncExternalStore` URL search store (`getServerSnapshot = () => ""`, `getSnapshot = () => window.location.search`, `popstate` + custom listener set), `updateUrlSearchParams`, and `useUrlTableState` with debounced search input syncing (`180ms`) and zero `setState` in `useEffect`.

- [ ] **Step 6: Verify TypeScript & ESLint and commit**

Run: `npx tsc --noEmit && pnpm lint && pnpm test`
Expected: 0 errors, 0 warnings, all tests pass.
Commit:

```bash
git add lib/table/query-state.ts lib/hooks/use-url-table-state.ts tests/table-query-state.test.ts
git commit -m "feat: add pure table query engine and static-safe URL state hook"
```

---

### Task 2: Safe Markdown Images & Enhanced Media/Projects APIs

**Files:**

- Modify: `components/retro/markdown-article.tsx`
- Modify: `app/api/admin/media/route.ts`
- Modify: `app/api/admin/projects/route.ts`
- Test: `tests/markdown-image.test.ts`

**Interfaces:**

- Produces in `components/retro/markdown-article.tsx`:
  - `export interface MarkdownBlock { type: "h2" | "h3" | "p" | "code" | "ul" | "ol" | "quote" | "img"; id?: string; lang?: string; content?: string; items?: string[]; src?: string; alt?: string }`
  - `export function parseMarkdownBlocks(source: string): MarkdownBlock[]`
- Produces in `app/api/admin/media/route.ts`:
  - Accepts `slot: "front" | "back" | "inline"` (for `"inline"`, stores at `notes/${slug}/inline-${stamp}.webp`, skips OG crop).
  - Returns `{ ok: true, url: string, ogUrl: string | null, storage: "r2" | "local", bytes: number, width: number | null, height: number | null }`.
- Produces in `app/api/admin/projects/route.ts`:
  - PATCH persists `previewImageAlt` (`string | undefined`), preserves `shots.layout` (`"landscape" | "portrait"`), and respects explicit `shots: null` or `previewImage: ""` removals.

- [ ] **Step 1: Write failing unit tests in `tests/markdown-image.test.ts`**

Test `parseMarkdownBlocks` for:

1. Standalone `![ERP Architecture](https://media.bobogeng.com/notes/erp/inline-1.webp)` -> produces `{ type: "img", alt: "ERP Architecture", src: "https://media.bobogeng.com/notes/erp/inline-1.webp" }`.
2. Root-relative `![Local shot](/projects/demo.webp)` -> accepted as `{ type: "img" }`.
3. Unsafe schemes (`![xss](javascript:alert(1))`, `![data](data:image/svg+xml,<svg/>)`) -> NOT parsed as `type: "img"`.
4. Paragraph lines before and after an image line split cleanly into `p`, `img`, `p` blocks.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --test tests/markdown-image.test.ts`
Expected: FAIL (`parseMarkdownBlocks` not exported).

- [ ] **Step 3: Update `components/retro/markdown-article.tsx`**

Export `MarkdownBlock` and `parseMarkdownBlocks`, handle standalone image regex `/^!\[([^\]]*)\]\(((?:https?:\/\/|\/)[^)\s]+)\)$/`, stop paragraph accumulation when encountering an image line, and render `case "img":` inside an Amber CRT `<figure>` with border frame, `<img>` (`loading="lazy" decoding="async"`), and optional `<figcaption>`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --experimental-strip-types --test tests/markdown-image.test.ts`
Expected: PASS.

- [ ] **Step 5: Upgrade `app/api/admin/media/route.ts` and `app/api/admin/projects/route.ts`**

- In `app/api/admin/media/route.ts`: support `slot` `"front" | "back" | "inline"`, extract `width` & `height` via `sharp(webpBuf).metadata()`, skip OG generation for `"inline"`, return `{ ok, url, ogUrl, storage, bytes, width, height }`.
- In `app/api/admin/projects/route.ts`: persist `previewImageAlt`, preserve `shots.layout`, and allow clearing `shots` when `body.shots === null` or `{ front: "", back: "" }`.

- [ ] **Step 6: Verify TypeScript, ESLint, tests & commit**

Run: `npx tsc --noEmit && pnpm lint && pnpm test`
Commit:

```bash
git add components/retro/markdown-article.tsx app/api/admin/media/route.ts app/api/admin/projects/route.ts tests/markdown-image.test.ts
git commit -m "feat: add safe markdown image blocks and extend media/project APIs"
```

---

### Task 3: Smart Combobox, Multi-Combobox & `RetroSelect` Auto-Threshold

**Files:**

- Create: `components/retro/retro-combobox.tsx`
- Modify: `components/retro/retro-form-controls.tsx`

**Interfaces:**

- Produces in `components/retro/retro-combobox.tsx`:
  - `export interface RetroComboboxProps { id?: string; label?: string; required?: boolean; value: string; onValueChange: (value: string) => void; options: readonly RetroSelectOption[]; placeholder?: string; searchPlaceholder?: string; emptyText?: string; disabled?: boolean; clearable?: boolean; className?: string; triggerClassName?: string; menuTitle?: string; ariaLabel?: string }`
  - `export function RetroCombobox(props: RetroComboboxProps): React.JSX.Element`
  - `export interface RetroMultiComboboxProps { id?: string; label?: string; required?: boolean; values: readonly string[]; onValuesChange: (values: string[]) => void; suggestions: readonly RetroSelectOption[]; creatable?: boolean; maxItems?: number; placeholder?: string; emptyText?: string; disabled?: boolean; className?: string; menuTitle?: string; ariaLabel?: string }`
  - `export function RetroMultiCombobox(props: RetroMultiComboboxProps): React.JSX.Element`
- Updates in `components/retro/retro-form-controls.tsx`:
  - `RetroSelect` accepts optional `searchable?: boolean`, `comboboxThreshold?: number` (default `6`), `searchPlaceholder?: string`, `emptyText?: string`, `clearable?: boolean`.
  - When `searchable ?? options.length >= comboboxThreshold` is true, renders `RetroCombobox` transparently.

- [ ] **Step 1: Implement `components/retro/retro-combobox.tsx`**

Build `RetroCombobox` (single-select) and `RetroMultiCombobox` (multi-chip + creatable custom tag + `Backspace` chip delete + `,`/`Enter` quick add) using `@base-ui/react/combobox` (`Combobox.Root`, `Combobox.Input`, `Combobox.Trigger`, `Combobox.Clear`, `Combobox.Chips`, `Combobox.Chip`, `Combobox.ChipRemove`, `Combobox.Portal`, `Combobox.Positioner`, `Combobox.Popup`, `Combobox.List`, `Combobox.Empty`, `Combobox.Item`, `Combobox.ItemIndicator`, `Combobox.Status`). Apply full Amber CRT styling, live match counter `[filtered / total]`, keyboard navigation, and accessible screen-reader status.

- [ ] **Step 2: Wire `RetroSelect` auto-threshold in `components/retro/retro-form-controls.tsx`**

Import `RetroCombobox` and add `searchable`, `comboboxThreshold = 6`, `searchPlaceholder`, `emptyText`, `clearable` to `RetroSelectProps`. Delegate cleanly when `useCombobox` is true.

- [ ] **Step 3: Verify TypeScript, ESLint & commit**

Run: `npx tsc --noEmit && pnpm lint && pnpm test`
Commit:

```bash
git add components/retro/retro-combobox.tsx components/retro/retro-form-controls.tsx
git commit -m "feat: add Amber CRT RetroCombobox, RetroMultiCombobox and auto-threshold RetroSelect"
```

---

### Task 4: Accessible Media Upload & Preview Dropzone (`RetroMediaDropzone`)

**Files:**

- Create: `components/retro/retro-media-dropzone.tsx`

**Interfaces:**

- Produces in `components/retro/retro-media-dropzone.tsx`:
  - `export interface UploadedMediaResult { url: string; ogUrl?: string | null; storage: "r2" | "local"; bytes: number; width?: number | null; height?: number | null }`
  - `export interface RetroMediaDropzoneProps { id?: string; label: string; slotLabel: string; value: string; onChange: (url: string) => void; altValue?: string; onAltChange?: (alt: string) => void; onUploadFile: (file: File) => Promise<UploadedMediaResult>; r2Configured?: boolean; compact?: boolean; disabled?: boolean; helperText?: string; onInsertMarkdown?: (markdown: string) => void }`
  - `export function RetroMediaDropzone(props: RetroMediaDropzoneProps): React.JSX.Element`

- [ ] **Step 1: Implement `components/retro/retro-media-dropzone.tsx`**

Implement:

- Drag-and-drop zone (`onDragEnter`, `onDragOver`, `onDragLeave`, `onDrop`) with active amber border highlight.
- Keyboard-accessible button dropzone (`Enter` / `Space` opens hidden file input; `Ctrl+V` paste handler captures clipboard images when focused).
- Client-side validation (`PNG/JPEG/WebP/AVIF`, max `8 MB`) before calling `onUploadFile`.
- Populated preview: 16:10 CRT frame (`object-contain`), hover/focus action strip (**ZOOM** via `@base-ui/react/dialog` lightbox, **REPLACE**, **COPY URL**, **REMOVE**), live metadata strip (natural or API `W×H px`, formatted `KB`, storage tier `R2`/`LOCAL`), animated progress bar while uploading (`aria-busy="true"`).
- Integrated manual URL `RetroInput` and optional `Alt Text` `RetroInput` + optional `"Insert ![alt](url)"` button when `onInsertMarkdown` is provided.
- Full accessibility: `aria-describedby`, `role="status"` + `aria-live="polite"` status announcements, focus-visible ring, accessible dialog title/close button.

- [ ] **Step 2: Verify TypeScript, ESLint & commit**

Run: `npx tsc --noEmit && pnpm lint && pnpm test`
Commit:

```bash
git add components/retro/retro-media-dropzone.tsx
git commit -m "feat: add accessible RetroMediaDropzone with preview, paste and lightbox"
```

---

### Task 5: Reusable Amber CRT Data Table (`RetroDataTable`)

**Files:**

- Create: `components/retro/retro-data-table.tsx`

**Interfaces:**

- Produces in `components/retro/retro-data-table.tsx`:
  - `export interface RetroTableColumn<T> { id: string; header: string; sortable?: boolean; align?: "left" | "center" | "right"; widthClass?: string; hideOnMobile?: boolean; renderCell: (row: T) => ReactNode }`
  - `export interface ActiveFilterChip { key: string; label: string; onClear: () => void }`
  - `export interface RetroDataTableProps<T> { ariaLabel: string; columns: readonly RetroTableColumn<T>[]; rows: readonly T[]; getRowId: (row: T) => string; searchValue: string; onSearchChange: (q: string) => void; searchPlaceholder?: string; filters?: ReactNode; toolbarActions?: ReactNode; activeFilters?: readonly ActiveFilterChip[]; onResetAll?: () => void; sortBy: string; sortDir: SortDirection; onSortChange: (columnId: string) => void; page: number; pageSize: number; totalFiltered: number; totalAll: number; pageSizeOptions?: readonly number[]; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void; expandedRowId?: string | null; renderExpandedRow?: (row: T) => ReactNode; renderMobileCard?: (row: T) => ReactNode; emptyTitle?: string; emptyDescription?: string }`
  - `export function RetroDataTable<T>(props: RetroDataTableProps<T>): React.JSX.Element`

- [ ] **Step 1: Implement `components/retro/retro-data-table.tsx`**

Implement:

- Unified Amber CRT toolbar: search input with clear button, flexible filter slots, right-aligned toolbar actions, active filter chip strip with individual `✕` clear and `RESET ALL`.
- Semantic `<table>` on `md+` with `<th scope="col" aria-sort="ascending" | "descending" | "none">`, keyboard-focusable sort buttons (`▲`/`▼`/`↕`), optional expanded detail row spanning all columns, and smooth mobile card layout (`renderMobileCard`) on `< md`.
- Pagination bar: `"SHOWING 01–10 OF 24"` readout, `ROWS` selector (`RetroSelect` with `searchable={false}`), and `« ‹ 1 2 ... N › »` controls with `aria-current="page"` and boundary disabled states.
- Empty state with instant `RESET FILTERS` action when filters hide all rows.

- [ ] **Step 2: Verify TypeScript, ESLint & commit**

Run: `npx tsc --noEmit && pnpm lint && pnpm test`
Commit:

```bash
git add components/retro/retro-data-table.tsx
git commit -m "feat: add reusable Amber CRT RetroDataTable with sorting, filters and pagination"
```

---

### Task 6: Responsive Split-Pane Live Edit Preview (`LivePreviewPane`)

**Files:**

- Create: `components/admin/live-preview-pane.tsx`

**Interfaces:**

- Produces in `components/admin/live-preview-pane.tsx`:
  - `export interface LiveEditSplitLayoutProps { title: string; subtitle?: string; isDirty?: boolean; onCancel?: () => void; editor: ReactNode; renderPreview: (ctx: { locale: "en" | "id"; viewport: "desktop" | "mobile" }) => ReactNode }`
  - `export function LiveEditSplitLayout(props: LiveEditSplitLayoutProps): React.JSX.Element`
  - `export function ProjectLivePreview({ project, locale }: { project: PortfolioProject; locale: "en" | "id" }): React.JSX.Element`
  - `export function NoteLivePreview({ note }: { note: Pick<EngineeringNote, "title" | "slug" | "category" | "status" | "tags" | "excerpt" | "contentMd" | "publishedAt"> }): React.JSX.Element`
  - `export function NdaLivePreview({ item, locale }: { item: ConfidentialProject; locale: "en" | "id" }): React.JSX.Element`
  - `export function CareerLivePreview({ entry, locale }: { entry: CareerEntry; locale: "en" | "id" }): React.JSX.Element`
  - `export function ProfileLivePreview({ profile, locale }: { profile: SiteProfile; locale: "en" | "id" }): React.JSX.Element`

- [ ] **Step 1: Implement `components/admin/live-preview-pane.tsx`**

Implement:

- `LiveEditSplitLayout`: `xl:grid-cols-12` (`xl:col-span-7` editor + sticky `xl:col-span-5` preview) with collapse/expand toggle on desktop, automatic `EDIT | LIVE PREVIEW` tab switch on `< xl`, `EN | ID` locale switch, `DESKTOP | MOBILE` (`max-w-[390px]`) viewport frame toggle, and `UNSAVED DRAFT` badge when `isDirty` is true.
- All 5 WYSIWYG preview renderers reusing production components (`ProjectMediaBay`, `TechTag`, `RetroPanel`, `MarkdownArticle`, `extractMarkdownHeadings`) so edits mirror the live site immediately.

- [ ] **Step 2: Verify TypeScript, ESLint & commit**

Run: `npx tsc --noEmit && pnpm lint && pnpm test`
Commit:

```bash
git add components/admin/live-preview-pane.tsx
git commit -m "feat: add responsive split-pane WYSIWYG LivePreviewPane for admin editors"
```

---

### Task 7: Modular Admin Console & Full Data Tables / Editors Across All 8 Tabs

**Files:**

- Create: `components/admin/admin-types.ts`
- Create: `components/admin/inquiries-tab.tsx`
- Create: `components/admin/projects-tab.tsx`
- Create: `components/admin/notes-tab.tsx`
- Create: `components/admin/nda-tab.tsx`
- Create: `components/admin/careers-tab.tsx`
- Create: `components/admin/profile-tab.tsx`
- Create: `components/admin/analytics-tab.tsx`
- Create: `components/admin/security-audit-tab.tsx`
- Modify: `components/admin/admin-console.tsx`

**Interfaces:**

- Consumes: `useUrlTableState`, `updateUrlSearchParams`, `useUrlSearchString`, `applyTableQuery`, `RetroDataTable`, `RetroCombobox`, `RetroMultiCombobox`, `RetroMediaDropzone`, `LiveEditSplitLayout`, and all 5 live preview components.
- Preserves exact `AdminConsoleProps`, `AdminInquiryItem`, and `AdminAuditLogItem` exports from `components/admin/admin-console.tsx` so `app/admin/page.tsx` requires zero breaking changes.

- [ ] **Step 1: Create `components/admin/admin-types.ts`**

Export shared interfaces (`AdminTab`, `AdminInquiryItem`, `AdminAuditLogItem`, `AdminToast`), shared option arrays (`CATEGORY_OPTIONS`, `WORK_STATUS_OPTIONS`, `PUBLISH_STATUS_OPTIONS`, `NOTE_CATEGORY_OPTIONS`), and `uploadAdminMedia` helper calling `POST /api/admin/media` and returning `UploadedMediaResult`.

- [ ] **Step 2: Create `inquiries-tab.tsx`, `analytics-tab.tsx`, and `security-audit-tab.tsx`**

- `inquiries-tab.tsx`: Full `RetroDataTable` synced to URL params (`q`, `status`, `type`, `sort`, `dir`, `page`, `size`), expandable full inquiry message panel, Copy Email / Mark Replied / Archive / Delete actions.
- `analytics-tab.tsx`: Extracted clean 14-day cookie-free analytics tab.
- `security-audit-tab.tsx`: Preserves full 2FA/TOTP + OWASP/HIBP Passphrase rotation + upgrades Recent Admin Audit Logs to full `RetroDataTable` with search, Entity Type / Action filters (`RetroCombobox` auto-upgraded when >= 6), sort, and pagination synced to URL params.

- [ ] **Step 3: Create `projects-tab.tsx`, `notes-tab.tsx`, `nda-tab.tsx`, `careers-tab.tsx`, and `profile-tab.tsx`**

- `projects-tab.tsx`: Full `RetroDataTable` (thumbnail preview, category, year, workStatus, publishStatus, featured, actions) + URL-synced filters (`cat`, `work`, `status`, `tech`) + deep-link `?edit=<id>` + Create/Edit forms wrapped in `LiveEditSplitLayout` (`ProjectLivePreview`) with `RetroMultiCombobox` Tech Stack and `RetroMediaDropzone` for Front & Back images (with `previewImageAlt` + `shots.layout` toggle).
- `notes-tab.tsx`: Full `RetroDataTable` (category, status, read time, published date, actions) + URL-synced filters (`cat`, `status`, `tag`) + deep-link `?edit=<id>` + Create/Edit forms wrapped in `LiveEditSplitLayout` (`NoteLivePreview`) with `RetroMultiCombobox` Tags and Quick Insert Markdown Image `RetroMediaDropzone` (`slot="inline"` inserting `![alt](url)` at cursor).
- `nda-tab.tsx`: Full `RetroDataTable` (title, sector, year, status) + URL-synced filters + Edit form wrapped in `LiveEditSplitLayout` (`NdaLivePreview`) with `RetroMultiCombobox` Tech Stack.
- `careers-tab.tsx`: Full `RetroDataTable` (role/company, employmentType, period, duration, status) + URL-synced filters + Edit form wrapped in `LiveEditSplitLayout` (`CareerLivePreview`) with `RetroMultiCombobox` Tech Stack.
- `profile-tab.tsx`: Bilingual profile editor wrapped in `LiveEditSplitLayout` (`ProfileLivePreview`).

- [ ] **Step 4: Refactor `components/admin/admin-console.tsx` into modular shell**

Sync active `tab` with `?tab=<tab>` via `useUrlSearchString` + `updateUrlSearchParams` (`push: true`, clearing tab-specific filter/page/edit params on tab switch), render telemetry header, KPI summary, tab bar, toast feedback, and delegate to the 8 tab components.

- [ ] **Step 5: Verify TypeScript, ESLint, unit tests & commit**

Run: `npx tsc --noEmit && pnpm lint && pnpm test`
Expected: 0 errors, 0 warnings, all unit tests pass.
Commit:

```bash
git add components/admin/
git commit -m "refactor: modularize admin CMS with data tables, comboboxes, dropzone and live preview"
```

---

### Task 8: Static-ISR-Safe Client URL Params, Filter, Sort & Pagination on Public `/notes` and `/#projects`

**Files:**

- Modify: `components/notes/notes-list-client.tsx`
- Modify: `components/sections/projects-section.tsx`

**Interfaces:**

- Consumes: `useUrlTableState`, `applyTableQuery`, `RetroInput`, `RetroSelect` (auto-upgrades to `RetroCombobox` when >= 6 tags).
- Invariant: Neither `app/page.tsx` nor `app/notes/page.tsx` reads `searchParams` or `cookies()`; both stay static ISR (`○`).

- [ ] **Step 1: Upgrade `components/notes/notes-list-client.tsx`**

Add lightweight Amber CRT filter bar alongside existing topic `RetroTabList`:

- Search input (`q`), Tag filter (`RetroSelect` auto-upgrading to `RetroCombobox` when >= 6 unique tags), Sort selector (`Newest`, `Oldest`, `Shortest read` via `RetroSelect` `searchable={false}`), active-filter reset pill, and clean client pagination (`size = 6`, shown when `totalPages > 1`) synced to `?topic=&q=&tag=&sort=&page=` via `useUrlTableState`.

- [ ] **Step 2: Upgrade `components/sections/projects-section.tsx`**

Keep Featured Showcase + 2-column Bento grid untouched visually, and add a restrained inline utility bar alongside existing Category `RetroTabList`:

- Compact search input (`q`: filter by title, summary, tech stack), Sort selector (`Featured`, `Newest`, `A–Z` via `RetroSelect` `searchable={false}`), and `RESET` button when active — synced to `?cat=&q=&sort=` via `useUrlTableState` (preserving `#projects` hash).
- When `q` or non-default `sort` is active, show all matching cards (bypass `INITIAL_ALL_LIMIT = 5`).

- [ ] **Step 3: Verify TypeScript, ESLint, unit tests & commit**

Run: `npx tsc --noEmit && pnpm lint && pnpm test`
Commit:

```bash
git add components/notes/notes-list-client.tsx components/sections/projects-section.tsx
git commit -m "feat: sync client URL params, search and sorting on public projects and notes"
```

---

### Task 9: E2E Smoke Extensions, Production Build, Visual Verification & Live Deployment

**Files:**

- Modify: `tests/e2e-smoke.mjs`

- [ ] **Step 1: Extend `tests/e2e-smoke.mjs`**

Add automated checks for:

1. Inquiry Modal Project Type dropdown uses searchable `RetroCombobox` (`role="combobox"`) — type filter query, select option, verify 0 native `<select>` and 0 `<input type="checkbox">`.
2. `/notes?topic=ERP&sort=oldest` hydrates filter & sort state from URL params and updates URL cleanly when interacting.
3. `/?cat=ERP&q=Odoo` filters projects from URL params without breaking hydration or console errors.

- [ ] **Step 2: Stop local port 3099 daemon, run full quality gate & production build**

1. Kill running `task-5779` daemon (`manage_task kill`).
2. Run: `npx tsc --noEmit && pnpm lint && pnpm test && pnpm build`
3. Verify build output shows `0` warnings and static `○ /` and `○ /notes`.

- [ ] **Step 3: Restart local preview on port 3099 & run `pnpm test:e2e`**

Start `pnpm --dir e:\Github\Bobogeng\me start --port 3099` as background daemon, then run `pnpm test:e2e` against `http://127.0.0.1:3099`. Verify 100% pass.

- [ ] **Step 4: Visual verification via browser subagent**

Inspect desktop & mobile screenshots on `http://localhost:3099` covering:

- `/` Projects filter bar + Inquiry Modal searchable Combobox
- `/notes` toolbar + URL param filtering
- `/admin/login` (and `/admin` if logged in / verified clean)

- [ ] **Step 5: Commit E2E tests, push to `origin/main`, monitor CI, deploy VPS, purge Cloudflare & verify live `https://bobogeng.com`**

```bash
git add tests/e2e-smoke.mjs
git commit -m "test: verify combobox search and URL param sync in E2E suite"
git push origin main
```

Wait for GitHub Actions CI green, deploy to VPS `/opt/docker/bobogeng-me/deploy.sh`, purge Cloudflare cache, and run live smoke checks against `https://bobogeng.com`.
