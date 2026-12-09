# Design Specification: Admin CMS UX, Smart Combobox, Accessible Media Dropzone, Live Edit Preview, Data Tables & URL Params

- **Date:** 2026-12-09
- **Project:** `Bobogeng/me` (`https://bobogeng.com`)
- **Status:** Draft for Approval
- **Dependencies Added:** None (`0` new npm packages — reuses installed `@base-ui/react@^1.5.0` primitives: `combobox`, `dialog`, `select`, `checkbox`, `switch`)

---

## 1. Goals & Scope

Upgrade form ergonomics, media management, editing feedback, and data exploration across the Admin CMS (`/admin`) and public content lists (`/#projects`, `/notes`) while strictly preserving the Amber CRT industrial hardware aesthetic (`#11100E`, `#0B0A09`, `#181614`, `#FF6900`, `Doto` + `Geist` + `Geist Mono`, 1px chamfered edges), zero native `<select>`/`<input type="checkbox">` controls, WCAG accessibility, and Next.js static ISR (`○ /`, `○ /notes`).

### Approved Feature Pillars

1. **Smart Searchable Combobox & Multi-Combobox** — `RetroSelect` auto-upgrades to a searchable Combobox when `options.length >= 6` (configurable via `searchable?: boolean`), plus `RetroMultiCombobox` with Amber CRT chips and creatable custom values for Tech Stack, Note Tags, and multi-tag filters.
2. **Accessible Media Upload & Preview (`RetroMediaDropzone`)** — Drag-and-drop, click/keyboard (`Enter`/`Space`), clipboard paste (`Ctrl+V`), live 16:10 thumbnail preview, dimensions & file size readout, lightbox zoom dialog, copy URL, replace/remove, manual URL fallback, alt-text editor, client-side MIME/size validation, and `aria-live="polite"` announcements — applied to Project Front/Back media and Engineering Notes Quick Insert Markdown Image (`![alt](url)`).
3. **Responsive Split-Pane Live Edit Preview (`LivePreviewPane`)** — Side-by-side sticky split-pane (`Editor | Live Preview`) on desktop (`xl+`) with collapse toggle, automatic `EDIT | PREVIEW` tabs on `< xl`, `EN | ID` language preview switch, `DESKTOP | MOBILE (390px)` viewport toggle, and `UNSAVED DRAFT` badge across Projects, Engineering Notes, NDA, Careers, and Profile editors.
4. **Full-Featured Data Table, Pagination & URL Search Params** — Reusable `RetroDataTable<T>` with search, multi-filter bar, sortable columns (`aria-sort`, keyboard-focusable headers), pagination (`5 / 10 / 20 / 50`), active filter chips + reset, and responsive mobile card layout across all Admin CMS lists (`Inquiries`, `Projects`, `Notes`, `NDA`, `Careers`, `Audit Logs`), plus client-only URL param syncing + lightweight filter/sort/pagination on public `/notes` and `/#projects` without breaking static ISR.
5. **Modular Decomposition of `admin-console.tsx`** — Decompose the 2,560-line monolithic `components/admin/admin-console.tsx` into focused tab modules so each domain has clear boundaries and maintainability.

---

## 2. File & Architecture Map

### New Files

| File                                        | Responsibility                                                                                                                                                                                                                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------ | ------------------------------------------------------------------------------------------------ |
| `lib/table/query-state.ts`                  | Pure, framework-agnostic functions: parse/serialize URL search params, text search, multi-faceted filter predicate evaluation, typed asc/desc/none sorting, page clamping, pagination slice, active filter counting. Fully unit-tested.                                       |
| `lib/hooks/use-url-table-state.ts`          | Client React hook synchronizing table/filter/sort/page/size (and optional extra keys like `tab`, `edit`) with `window.location.search` via `window.history.replaceState` + `popstate` listener. Safe on both `force-dynamic` `/admin` and static ISR `/` & `/notes`.          |
| `components/retro/retro-combobox.tsx`       | `RetroCombobox` (single-select searchable) & `RetroMultiCombobox` (multi-select chips + optional `creatable`) built on `@base-ui/react/combobox` with full WAI-ARIA 1.2 compliance.                                                                                           |
| `components/retro/retro-media-dropzone.tsx` | Accessible image upload dropzone (drag-drop, click, `Ctrl+V` paste, thumbnail preview, dimensions/KB readout, lightbox modal via `@base-ui/react/dialog`, copy URL, replace/remove, manual URL + alt-text inputs, `aria-live` status).                                        |
| `components/retro/retro-data-table.tsx`     | Reusable Amber CRT Data Table with toolbar (search, filter slots, active filter chips, reset), sortable `<th>` buttons (`aria-sort`), pagination bar (`First/Prev/Pages/Next/Last` + `pageSize` `RetroSelect`), empty states, and responsive mobile cards.                    |
| `components/admin/admin-types.ts`           | Shared admin interfaces (`AdminTab`, `AdminInquiryItem`, `AdminAuditLogItem`, `ToastMessage`, shared option lists).                                                                                                                                                           |
| `components/admin/live-preview-pane.tsx`    | Responsive split-pane container (`xl+` side-by-side + collapse toggle, `< xl` `Edit                                                                                                                                                                                           | Preview`tabs,`EN | ID`switch,`Desktop | Mobile` frame) + live WYSIWYG renderers for Project, Engineering Note, NDA, Career, and Profile. |
| `components/admin/inquiries-tab.tsx`        | Inquiries Data Table (search, status filter, project-type combobox filter, sort by date/name/status, pagination, expandable message detail, quick Copy Email / Replied / Archive / Delete).                                                                                   |
| `components/admin/projects-tab.tsx`         | Projects Data Table (search, category/workStatus/publishStatus/techStack filters, sort, pagination) + Create/Edit form with `RetroMultiCombobox` tech stack, `RetroMediaDropzone` Front/Back, and `LivePreviewPane`.                                                          |
| `components/admin/notes-tab.tsx`            | Engineering Notes Data Table (search, category/status/tag filters, sort by date/read time/title, pagination) + Create/Edit form with `RetroMultiCombobox` tags, Quick Insert Markdown Image uploader (`slot="inline"`), and `LivePreviewPane` (live `MarkdownArticle` + TOC). |
| `components/admin/nda-tab.tsx`              | NDA Projects Data Table + Edit form with `RetroMultiCombobox` tech stack and `LivePreviewPane`.                                                                                                                                                                               |
| `components/admin/careers-tab.tsx`          | Careers Data Table + Edit form with `RetroMultiCombobox` tech stack and `LivePreviewPane`.                                                                                                                                                                                    |
| `components/admin/profile-tab.tsx`          | Profile editor with bilingual fields + `LivePreviewPane` (Hero bezel + About statement + Availability footer snippet).                                                                                                                                                        |
| `components/admin/analytics-tab.tsx`        | Extracted 14-day cookie-free telemetry dashboard tab.                                                                                                                                                                                                                         |
| `components/admin/security-audit-tab.tsx`   | 2FA/TOTP + Passphrase rotation (HIBP + OWASP policy) + full `RetroDataTable` for Admin Audit Logs (search, action/entityType combobox filter, sort by timestamp/action, pagination).                                                                                          |
| `tests/table-query-state.test.ts`           | Unit tests for `lib/table/query-state.ts` (URL parsing, defaults stripping, multi-filter, sort asc/desc/nulls, pagination clamping, edge cases).                                                                                                                              |
| `tests/markdown-image.test.ts`              | Unit tests for safe `![alt](url)` parsing in `MarkdownArticle` (accepts `https://` and `/`, rejects `javascript:` / `data:` / malformed URLs).                                                                                                                                |

### Modified Files

| File                                       | Changes                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/retro/retro-form-controls.tsx` | Upgrade `RetroSelect` with `searchable?: boolean` and `comboboxThreshold?: number` (default `6`). When effective searchable is true, delegate transparently to `RetroCombobox` while keeping exact prop compatibility (`value`, `onValueChange`, `options`, `label`, `menuTitle`, `placeholder`, `disabled`, `id`).    |
| `app/api/admin/media/route.ts`             | Accept `slot` values `"front"                                                                                                                                                                                                                                                                                          | "back"                                                                                                                 | "inline"`. For `"inline"`, store under `notes/{slug}/inline-{stamp}.webp`without OG crop. Read`sharp(webpBuf).metadata()`to return`{ ok, url, ogUrl, storage, bytes, width, height }`. |
| `app/api/admin/projects/route.ts`          | Persist `previewImageAlt`, preserve `shots.layout` (`"landscape"                                                                                                                                                                                                                                                       | "portrait"`), and allow explicitly clearing `shots`/`previewImage`when an admin removes media via`RetroMediaDropzone`. |
| `components/retro/markdown-article.tsx`    | Add safe block-level image parsing for standalone `![alt](url)` lines (strictly allowing `https://`, `http://`, or `/` paths) rendered in an accessible CRT-framed `<figure>` with `<figcaption>`. Export pure parser helper `parseMarkdownBlocks` for unit testing.                                                   |
| `components/admin/admin-console.tsx`       | Refactor into a clean ~220-line shell: header telemetry, tab bar synced to `?tab=...`, toast notifications, and routing to the 8 modular tab components.                                                                                                                                                               |
| `components/notes/notes-list-client.tsx`   | Add lightweight Amber CRT toolbar (search input, topic tabs, tag combobox filter when tags exist, sort selector `Newest / Oldest / Shortest`, client-side pagination when notes exceed page size) synced to URL params (`?topic=&q=&tag=&sort=&page=`) via `useUrlTableState` while keeping `/notes` static ISR (`○`). |
| `components/sections/projects-section.tsx` | Add lightweight search input + sort selector (`Featured / Newest / A–Z`) alongside existing category tabs, synced client-side to URL params (`?cat=&q=&sort=`) via `useUrlTableState` while keeping `/` static ISR (`○`) and preserving the showcase card layout.                                                      |
| `tests/e2e-smoke.mjs`                      | Extend automated E2E verification for public URL-param filtering/sorting (`/notes`, `/`), zero native `<select>`/`<input type="checkbox">`, and authenticated `/admin` flows (if admin test session or public combobox smoke is available; always verify public combobox on Inquiry Modal + `/notes` + `/`).           |

---

## 3. Detailed Component Designs

### 3.1 Smart Combobox & Multi-Combobox

#### `RetroSelect` Auto-Upgrade Contract

- Existing signature remains 100% backward-compatible.
- Added optional props:
  - `searchable?: boolean` — explicitly force Combobox (`true`) or standard Select (`false`).
  - `comboboxThreshold?: number` — defaults to `6`.
  - `searchPlaceholder?: string` — defaults to `"Filter options..."`.
  - `emptyText?: string` — defaults to `"No matching options"`.
- Resolution rule: `const useCombobox = searchable ?? options.length >= comboboxThreshold;`
- Impact across existing forms automatically:
  - `CATEGORY_OPTIONS` (6 options) in Projects → automatically searchable Combobox.
  - `PROJECT_TYPE_OPTIONS` (6 options in Inquiry Modal) → automatically searchable Combobox.
  - Small 2–5 option pickers (`Publish Status`, `Work Status`, `Page Size`) → remain crisp `RetroSelect` unless `searchable={true}` is passed.

#### `RetroCombobox` (Single-Select)

- Built with `@base-ui/react/combobox` (`Combobox.Root`, `Combobox.InputGroup`, `Combobox.Input`, `Combobox.Clear`, `Combobox.Trigger`, `Combobox.Portal`, `Combobox.Positioner`, `Combobox.Popup`, `Combobox.List`, `Combobox.Empty`, `Combobox.Item`, `Combobox.ItemIndicator`, `Combobox.Status`).
- Amber CRT Styling:
  - Input container: `border-border bg-surface-deep focus-within:border-accent-orange focus-within:ring-1 focus-within:ring-accent-orange/40` with monospace readout, optional `Clear` (`✕`) button when `clearable` is enabled, and chevron trigger.
  - Popup: `bg-popover border-accent-orange/45` with header strip (`menuTitle` + live match count `[04 / 12]`), custom scrollbar, active highlight `data-[highlighted]:bg-accent-orange/15 data-[highlighted]:text-foreground`, selected indicator `RetroCheckIcon`.
- Accessibility:
  - Full WAI-ARIA 1.2 combobox semantics managed by Base UI (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"`, `role="option"`).
  - Keyboard: `ArrowDown`/`ArrowUp` navigate, `Enter` select, `Escape` close/restore, typing filters case-insensitively on `label`, `value`, and `meta`.
  - Screen reader status via `Combobox.Status` announcing match count (`"3 options available"` / `"No matches"`).

#### `RetroMultiCombobox` (Multi-Chip + Creatable)

- Built with `@base-ui/react/combobox` in `multiple` mode (`Combobox.Chips`, `Combobox.Chip`, `Combobox.ChipRemove`, `Combobox.Input`).
- Props: `values: readonly string[]`, `onValuesChange: (next: string[]) => void`, `suggestions: readonly RetroSelectOption[]`, `creatable?: boolean`, `placeholder?: string`, `label?: string`, `menuTitle?: string`, `maxItems?: number`.
- Creatable flow:
  - When `creatable` is `true` and typed query doesn't match an existing option case-insensitively, popup displays an actionable row: `+ ADD "<trimmed>"` (also triggered by pressing `Enter` or `,`).
  - Deduplicates values case-insensitively and trims whitespace.
  - `Backspace` on an empty input removes the last chip cleanly.
- Used for:
  - **Projects** → `Tech Stack` (suggestions dynamically aggregated from all existing projects + core stack vocabulary).
  - **Engineering Notes** → `Tags` (suggestions aggregated from all existing notes + domain tags).
  - **NDA & Careers** → `Tech Stack`.
  - **Data Table Filters** → Multi-tag filter in Projects & Notes tables.

---

### 3.2 Accessible Media Upload & Preview (`RetroMediaDropzone`)

#### UX & Visual Layout

- Framed inside a 1px Amber CRT container (`bg-surface-deep border-border`) with slot header (`FRONT VIEWPORT`, `BACK VIEWPORT`, or `INLINE MARKDOWN IMAGE`) and storage badge (`CLOUDFLARE R2` in positive green or `LOCAL FALLBACK` in muted amber).
- **Empty State**:
  - Dashed dropzone (`border-dashed`), keyboard-focusable (`tabIndex={0}`, `role="button"`), responds to `Enter` / `Space` to open file picker, **Drag & Drop** (visual active state: `border-accent-orange bg-accent-orange/10` + `"DROP IMAGE TO UPLOAD"`), and **`Ctrl+V` clipboard image paste** when focused.
  - Clear constraints hint (`aria-describedby`): `"PNG, JPEG, WebP, AVIF · Max 8 MB · Auto-converted to WebP (≤1600px)"`.
- **Populated Preview State**:
  - Crisp 16:10 image preview frame (`object-contain` on subtle CRT grid backdrop so both landscape & portrait screenshots render without clipping) + overlay quick-action bar:
    - **ZOOM / INSPECT** (opens `@base-ui/react/dialog` full-resolution lightbox with filename/URL, dimensions, `Esc` to close, focus trap).
    - **REPLACE** (opens picker or accepts drag/drop directly onto preview!).
    - **COPY URL** (copies URL with `COPIED ✓` feedback).
    - **REMOVE** (clears field with confirmation-free undo-friendly clear or direct clear).
  - **Metadata strip** below preview: resolved dimensions (`1280 × 800 px`, read either from API upload response or `onLoad` `naturalWidth × naturalHeight`), file size (`142 KB` after upload), and storage tier (`R2` / `LOCAL`).
  - **Progress / Uploading state**: animated Amber CRT progress bar + `aria-busy="true"` + disabled replace button during upload.
  - **Accessible Manual URL & Alt-Text Controls**:
    - Compact `RetroInput` for direct URL override (still supports external/existing `/projects/...` paths).
    - Dedicated `Alt Text` input (when `altValue` / `onAltChange` provided) with accessibility helper hint so screen readers and `<img>` tags always have meaningful descriptions.
- **Validation & Screen Reader Announcements**:
  - Client-side pre-flight checks BEFORE network request:
    - MIME check (`image/png`, `image/jpeg`, `image/webp`, `image/avif`) → instant accessible error if invalid.
    - Size check (`> 8 * 1024 * 1024`) → instant accessible error with actual MB shown.
  - Dedicated `<div role="status" aria-live="polite" className="sr-only">` + visible monospace status strip announcing `"Uploading image..."`, `"Uploaded 1280×800 WebP (142 KB) to R2"`, or specific error reason.

#### Engineering Notes Quick Insert Markdown Image

- Inside the Notes Create/Edit form, right above the Markdown body textarea:
  - Collapsible/compact **`+ INSERT IMAGE`** bar opening a `RetroMediaDropzone` (`slot="inline"`).
  - Includes an `Alt / Caption` input; upon upload (or clicking `"Insert into Markdown"`), inserts `\n\n![<alt>](<url>)\n\n` at the textarea's current `selectionStart` cursor position and updates live preview immediately!
- In `components/retro/markdown-article.tsx`:
  - Recognizes standalone image lines matching `/^!\[([^\]]*)\]\(((?:https?:\/\/|\/)[^)\s]+)\)$/`.
  - Strictly rejects `javascript:`, `data:`, `vbscript:`, or relative untrusted schemes (falls back to escaped text).
  - Renders an Amber CRT `<figure>` with border frame, `loading="lazy"`, `decoding="async"`, `alt={alt}`, and optional `<figcaption>` if `alt` is non-empty.

---

### 3.3 Responsive Split-Pane Live Edit Preview (`LivePreviewPane`)

#### Layout & Controls

- Wraps every Create/Edit form in `/admin`:
  - **`xl:` (`>= 1280px`)**: CSS Grid `xl:grid-cols-12` (`xl:col-span-7` Editor, `xl:col-span-5` sticky `Live Preview` with `xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto`). A **`HIDE PREVIEW` / `SHOW PREVIEW`** toggle button in the form header allows collapsing the preview to give the editor full `xl:col-span-12` width when writing long Markdown articles.
  - **`< xl`**: Segmented tab control **`[ 01 EDIT ] [ 02 LIVE PREVIEW ]`** at the top of the form.
- **Preview Toolbar**:
  - Header badge: `LIVE PREVIEW // WYSIWYG` + amber `UNSAVED DRAFT` pulse dot when form state differs from saved snapshot.
  - Locale switcher: **`EN | ID`** (shows exact English or Indonesian copy fallback using `pickLocaleText` semantics).
  - Viewport switcher: **`DESKTOP | MOBILE`** (when `MOBILE` is active, constrains inner preview canvas to `max-w-[390px] mx-auto border-x border-border/80` so admin can immediately spot text wrapping or cramped cards!).

#### Per-Entity WYSIWYG Renderers

1. **Project Preview**: Renders the real `ProjectMediaBay` (front/back images, portrait/landscape framing, interactive toggle) + Amber CRT showcase card header (`MOD-PREVIEW // CATEGORY`, work status dot, year), title, localized summary, tech stack `TechTag` pills, and localized `architectureNote` callout.
2. **Engineering Note Preview**: Renders the article header (category badge, publish status, live calculated `Math.max(1, Math.round(wordCount / 220))` min read, tags), auto-extracted TOC via `extractMarkdownHeadings(contentMd)`, and full `MarkdownArticle` (including headings, code blocks, callouts, lists, and newly supported `![alt](url)` figures).
3. **NDA Project Preview**: Renders the exact Redacted NDA Dossier card (sector code, year, localized summary, bulleted scope points, tech stack tags, `REDACTED // NDA` lock chrome).
4. **Career Entry Preview**: Renders the timeline dossier card (role, company, location, employment type, period, current-role indicator, localized summary, bulleted highlights, tech stack).
5. **Profile Preview**: Renders a compact live preview of the Hero Bezel (availability indicator, role headline, localized tagline), About Lead statement, and Footer availability status card.

---

### 3.4 Data Table, Pagination & URL Search Params

#### Pure State Engine (`lib/table/query-state.ts`)

- Types:
  - `SortDirection = "asc" | "desc"`
  - `TableQueryState`: `{ q: string; filters: Record<string, string>; sort: string; dir: SortDirection; page: number; size: number }`
  - `TableQueryDefaults`: `{ defaultSort: string; defaultDir: SortDirection; defaultSize: number; allowedSizes: readonly number[]; filterKeys: readonly string[]; prefix?: string }`
- Pure functions:
  - `parseTableQuery(search: string, defaults)` — parses URL query string safely, validates `dir` (`"asc" | "desc"`), clamps `page >= 1`, validates `size` against `allowedSizes`, ignores unknown keys.
  - `serializeTableQuery(state, defaults, existingSearch)` — preserves unrelated query params (like `tab`, `edit`, `lang`), **omits keys matching defaults** so clean URLs stay concise (`/admin?tab=projects` instead of noisy default params), and returns clean `?key=value` string.
  - `applyTableQuery<T>(rows, state, config)` — applies text search across declared accessors, exact or multi-CSV filter predicates, stable comparator sorting (numbers, ISO dates, strings via `Intl.Collator`, booleans), computes `totalFiltered`, `totalPages`, clamps `safePage`, and returns `{ pageRows, totalFiltered, totalPages, safePage, startIndex, endIndex }`.

#### Client Hook (`lib/hooks/use-url-table-state.ts`)

- Built on React 19 `useSyncExternalStore` with an internal URL-search store (`getServerSnapshot = () => ""`, `getSnapshot = () => window.location.search`) so SSR renders deterministic defaults (100% static ISR `○`, zero hydration mismatch, and zero `react-hooks/set-state-in-effect` ESLint warnings).
- Updates URL via `window.history.replaceState(null, "", nextUrl)` (with optional `pushState` for tab navigation so Back/Forward moves between tabs naturally) and notifies all subscribed listeners immediately.
- Listens to `window.addEventListener("popstate", ...)` so browser Back/Forward updates filter/sort/page/tab state immediately.
- Debounces text search `q` (`180ms`) before writing to URL history while keeping typing responsive in local input state.

#### Reusable `RetroDataTable<T>` (`components/retro/retro-data-table.tsx`)

- **Props**:
  - `columns: readonly RetroTableColumn<T>[]` (`id`, `header`, `sortable`, `sortAccessor`, `align`, `widthClass`, `hideOnMobile`, `renderCell`)
  - `rows: readonly T[]`, `getRowId: (row: T) => string`
  - `searchValue`, `onSearchChange`, `searchPlaceholder`
  - `filters?: ReactNode` (filter `RetroSelect` / `RetroCombobox` / `RetroMultiCombobox` slots)
  - `activeFilters?: readonly { key: string; label: string; onClear: () => void }[]`
  - `onResetAll?: () => void`
  - `sortBy`, `sortDir`, `onSortChange`
  - `page`, `pageSize`, `totalFiltered`, `totalAll`, `pageSizeOptions` (default `[5, 10, 20, 50]`), `onPageChange`, `onPageSizeChange`
  - `renderMobileCard?: (row: T) => ReactNode` (clean stacked Amber CRT card layout below `md`, avoiding cramped horizontal table overflow on phones)
  - `renderExpandedRow?: (row: T) => ReactNode` (used in Inquiries to inspect full message inline or expand details)
  - `emptyTitle`, `emptyDescription`
  - `ariaLabel` (accessible `<table>` label)
- **Table Accessibility & UX**:
  - Proper semantic `<table>`, `<thead>`, `<tbody>`, `<th scope="col" aria-sort="ascending" | "descending" | "none">`.
  - Sortable header `<button type="button">` with clear ascending/descending/neutral Amber CRT chevron indicators (`▲`, `▼`, `↕`).
  - Active filter chips row with individual `✕` dismiss and `RESET ALL` button.
  - Pagination footer showing `"SHOWING 01–10 OF 20 (FILTERED FROM 20)"`, `ROWS PER PAGE` (`RetroSelect` with `searchable={false}`), and `« ‹ 1 2 3 › »` controls with `aria-current="page"` and `disabled` boundary states.

#### Tab-by-Tab Configuration in `/admin`

URL format: `/admin?tab=<tab>&q=...&sort=...&dir=...&page=...&size=...&<filters>&edit=<id>`

1. **Inquiries (`tab=inquiries`)**:
   - Filters: Status (`all / new / replied / archived`), Project Type (`RetroCombobox` auto-derived options).
   - Search: ticket ID, name, email, company, message.
   - Sortable columns: `Date` (default `desc`), `Ticket`, `Sender`, `Project Type`, `Status`.
   - Inline expandable message body + quick Copy Email / Mark Replied / Archive / Delete actions.
2. **Projects (`tab=projects`)**:
   - Filters: Category (`RetroCombobox` 6+ options), Work Status (`Production / Shipped / In development`), Publish Status (`published / draft`), Tech Stack (`RetroMultiCombobox`).
   - Search: title, slug, summary, tech stack.
   - Sortable columns: `Order` (default `asc`), `Project` (with thumbnail preview!), `Category`, `Year`, `Status`, `Featured`.
   - Deep-linkable `?edit=<projectId>` opens the Split-Pane editor directly!
3. **Engineering Notes (`tab=notes`)**:
   - Filters: Category (`ERP / Mobile / Infrastructure / Web / Game`), Publish Status (`published / draft`), Tags (`RetroMultiCombobox`).
   - Search: title, slug, excerpt, tags.
   - Sortable columns: `Published` (default `desc`), `Title`, `Category`, `Read Time`, `Status`.
4. **NDA Projects (`tab=nda`)**:
   - Filters: Sector (`RetroCombobox` derived from records), Publish Status.
   - Search: title, sector, summary, tech stack.
   - Sortable columns: `Order` (default `asc`), `Title`, `Sector`, `Year`, `Status`.
5. **Careers (`tab=careers`)**:
   - Filters: Employment Type, Publish Status.
   - Search: role, company, location, tech stack.
   - Sortable columns: `Order` (default `asc`), `Role / Company`, `Period`, `Duration`, `Status`.
6. **Security & Audit Logs (`tab=security`)**:
   - Audit Logs table upgraded from plain `<ul>` to full `RetroDataTable`:
   - Filters: Entity Type (`RetroSelect`/`RetroCombobox`), Action (`RetroCombobox` when `>= 6` distinct actions).
   - Search: actor email, action, entity type, entity ID.
   - Sortable columns: `Timestamp` (default `desc`), `Action`, `Entity`, `Actor`.
   - Pagination (`10 / 20 / 50`).

#### Public Pages URL Params + Filter/Sort (Static ISR Preserved)

1. **`/notes` (`components/notes/notes-list-client.tsx`)**:
   - Preserves existing `RetroTabList` topic filter + adds compact search input, Tag `RetroCombobox` filter (from all unique note tags), Sort selector (`Newest`, `Oldest`, `Shortest read`), and client pagination (page size `6`, shown automatically when filtered notes exceed 6, or always visible cleanly in footer counter).
   - Synced client-side to `?topic=...&q=...&tag=...&sort=...&page=...` via `useUrlTableState`.
   - Zero server `searchParams` access → `○ /notes` remains 100% static ISR.
2. **`/#projects` (`components/sections/projects-section.tsx`)**:
   - Preserves the signature Featured Showcase + 2-column Bento grid aesthetic + existing Category `RetroTabList`.
   - Adds a sleek, restrained utility bar right beside the category tabs: inline search input (`Filter by title or tech...`), Sort selector (`Featured`, `Newest`, `A–Z`), and active-filter `RESET` button when filtered.
   - Synced client-side to `?cat=...&q=...&sort=...` via `useUrlTableState` (preserving `#projects` hash when present).
   - When a search query or non-default sort is active, automatically shows all matching results (bypassing `INITIAL_ALL_LIMIT = 5`) so searched items are never hidden behind "Show more".
   - Zero server `searchParams` access → `○ /` remains 100% static ISR.

---

## 4. Invariants, Security & Aesthetic Guardrails

1. **Zero Native Controls Invariant**: Every single dropdown, combobox, multi-select, checkbox, and page-size selector MUST use custom Amber CRT Base UI components — zero `<select>` and zero `<input type="checkbox">` anywhere in DOM (verified by `tests/e2e-smoke.mjs`).
2. **Anti-UI-Slop & Amber CRT Discipline**: Stick strictly to existing design tokens (`--surface-deep`, `--card`, `--border`, `--accent-orange`, `--status-positive`, `--destructive`, `font-display`, `font-mono`). No purple/indigo gradients, no glassmorphism, no gratuitous animations.
3. **Static ISR Integrity**: Never import `cookies()`, `headers()`, or read server `searchParams` in `app/page.tsx` or `app/notes/page.tsx`. Build output MUST continue showing `○ /` and `○ /notes`.
4. **Media & Markdown Security**:
   - Upload API keeps `assertSameOrigin`, admin session check, MIME allowlist, 8 MB limit, and `sharp` re-encoding (strips EXIF metadata).
   - Markdown image renderer strictly allows only `https://`, `http://`, or leading `/` URLs; never renders raw HTML.
5. **Zero Build/Lint Warnings**: `pnpm lint`, `npx tsc --noEmit`, `pnpm test`, and `pnpm build` MUST exit `0` with `0` warnings.

---

## 5. Verification & Testing Plan

1. **Unit Tests (`pnpm test`)**:
   - `tests/table-query-state.test.ts`: URL param round-trip, default stripping, unknown param preservation (`tab`, `edit`), search, multi-filter, multi-type sort (`asc`/`desc`), page clamping, empty datasets.
   - `tests/markdown-image.test.ts`: valid `https://` & `/` markdown image blocks, caption/alt escaping, rejection of `javascript:` and `data:` schemes.
   - All existing 19 tests remain green.
2. **Static Analysis & Production Build**:
   - `npx tsc --noEmit` → 0 errors.
   - `pnpm lint` → 0 errors, 0 warnings.
   - `pnpm build` → 0 warnings, `○ /` and `○ /notes` verified static.
3. **Headless Chrome CDP E2E (`pnpm test:e2e`)**:
   - Verify 0 `<select>` and 0 `<input type="checkbox">` across all tested routes including Inquiry Modal (`RetroCombobox` auto-upgraded for 6 project types!), `/notes`, and `/`.
   - Verify `/notes?topic=ERP&sort=oldest` restores filter & sort state on fresh page load and updates URL when interacting.
   - Verify `/?cat=ERP&q=Odoo` restores category + search filter on `/` without breaking LCP or hydration.
   - Visual verification on local preview (`http://localhost:3099`) covering desktop + mobile layouts for public filters, Inquiry Modal combobox, and `/admin` views.
