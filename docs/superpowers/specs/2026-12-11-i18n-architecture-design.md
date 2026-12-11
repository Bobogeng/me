# i18n Architecture Design — Next.js 16 App Router + `next-intl` v4

**Date:** 2026-12-11
**Project:** Bobogeng Portfolio & Self-Hosted CMS (`bobogeng.com`)
**Status:** Design Approved — Ready for Spec Review

---

## 1. Problem Statement & Goals

The current i18n implementation ([components/i18n/locale-provider.tsx](../../../components/i18n/locale-provider.tsx) and [lib/i18n/translations.ts](../../../lib/i18n/translations.ts)) relies on a client-side cookie (`bobogeng_locale`) read via `useSyncExternalStore` with a hardcoded server snapshot (`"en"`):

- **No locale-aware URL routing:** Indonesian views cannot be linked, shared, or crawled independently.
- **SSR/Hydration flash:** Server HTML always renders `<html lang="en">` and English strings before client JS flips to Indonesian.
- **No `Accept-Language` negotiation:** First-time Indonesian visitors always land on English until they manually click the toggle.
- **Incomplete SEO:** No `hreflang` alternate links, no localized `<title>`/`<meta description>`/`openGraph.locale`, no multilingual `sitemap.xml`, and hardcoded `inLanguage: "en"` in JSON-LD.
- **Flat dictionary without i18n fundamentals:** Single flat TypeScript object with no namespacing, ICU MessageFormat (interpolation, pluralization, rich text), locale-aware date/number formatters, or Admin CMS localization.

### Goals

1. Adopt **`next-intl` v4+** integrated natively with **Next.js 16.2.6 App Router** and **`proxy.ts`**.
2. Implement **`as-needed` locale prefix routing**:
   - Default locale `en` has no URL prefix (`/`, `/projects/[slug]`, `/notes`, `/notes/[slug]`, `/resume`, `/uses`, `/status`, `/admin/*`).
   - Indonesian `id` uses the `/id` prefix (`/id`, `/id/projects/[slug]`, `/id/notes`, `/id/notes/[slug]`, `/id/resume`, `/id/uses`, `/id/status`, `/id/admin/*`).
3. Enable **automatic first-visit locale detection** via `proxy.ts` (`NEXT_LOCALE` cookie → `Accept-Language` header → `en` fallback), honoring explicit `EN` selection via cookie.
4. Preserve **100% Static SSG/ISR** (`● (SSG)`, `revalidate = 3600`) for both `en` and `id` public routes with zero hydration flash and zero client bundle bloat from Admin translations on public pages.
5. Localize **both the public portfolio and the entire `/admin/*` CMS Console** into natural English and Bahasa Indonesia, while keeping the Live Preview `EN | ID` switch inside CMS editors independent of the Admin UI locale.
6. Deliver complete **multilingual SEO**: `canonical`, `hreflang` (`en`, `id`, `x-default`), localized metadata & OpenGraph locale, multilingual `sitemap.xml`, and locale-aware JSON-LD.

---

## 2. Routing & `proxy.ts` Architecture

### 2.1 Central Routing Config (`i18n/routing.ts`)

```ts
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "id"] as const,
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: true,
  alternateLinks: true,
});

export type AppLocale = (typeof routing.locales)[number];
```

### 2.2 Locale-Aware Navigation (`i18n/navigation.ts`)

Exports `{ Link, redirect, usePathname, useRouter, getPathname }` via `createNavigation(routing)`.

- `usePathname()` always returns the locale-stripped internal path (e.g. `"/admin/projects"` on both `/admin/projects` and `/id/admin/projects`, `"/"` on both `/` and `/id`), ensuring navbar scroll-spy, command palette admin-route detection, telemetry exclusion, and active-link matching work identically in both locales.
- `<Link href="/notes">` and `useRouter().push("/admin/projects")` automatically preserve the active locale prefix (`""` for `en`, `"/id"` for `id`).
- `redirect({ href: "/admin/login", locale })` in Server Components (such as `requireAdminSession(locale)`) preserves the user's locale on auth redirects.

### 2.3 Next.js 16 `proxy.ts`

Located at the repository root (`e:\Github\Bobogeng\me\proxy.ts`):

1. **OG/Twitter Image Passthrough:** Requests ending in `/opengraph-image` or `/twitter-image` bypass `Accept-Language` redirection so social crawlers and automated checks receive direct `200 image/png`:
   - Prefixed (`/en/.../opengraph-image`, `/id/.../opengraph-image`) → `NextResponse.next()`.
   - Unprefixed (`/.../opengraph-image`) → `NextResponse.rewrite(new URL(`/en${pathname}`, request.url))`.
2. **All Other Matched Requests:** Delegated to `createMiddleware(routing)` from `next-intl/middleware`.
3. **Matcher Exclusions:** Excludes `/api/*`, `/monitoring` (Sentry tunnel), `/_next/*`, `/_vercel/*`, `/rss.xml`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/manifest.webmanifest`, and any path containing a file extension (`.*\\..*`).

### 2.4 Security & Caching Headers (`next.config.ts`)

- Wrap `nextConfig` with `createNextIntlPlugin("./i18n/request.ts")` before `withSentryConfig(...)`.
- Extend Admin security headers (`X-Frame-Options: DENY`, `Cache-Control: no-store, max-age=0`) to cover `/admin/:path*`, `/en/admin/:path*`, and `/id/admin/:path*`.
- Update `outputFileTracingIncludes` and `OG_CACHE_HEADERS` to cover both unprefixed and `/:locale(en|id)` OG/Twitter image routes (`/[locale]/opengraph-image`, `/[locale]/projects/[slug]/opengraph-image`, `/[locale]/notes/[slug]/opengraph-image`, `/[locale]/resume/opengraph-image`, `/[locale]/uses/opengraph-image`, `/[locale]/status/opengraph-image`).

---

## 3. App Router Directory Structure

### 3.1 Locale-Scoped UI Tree (`app/[locale]/`)

All human-facing pages move under `app/[locale]/`:

- `app/[locale]/layout.tsx` — owns `<html lang={locale}>`, fonts, `NextIntlClientProvider` (scoped to public namespaces), `Navbar`, `GlobalModals`, `CrtBootLoader`, `RetroCursorLoader`, `CrtOverlay`, `TelemetryBeacon`. Exports `generateStaticParams()` returning `[{ locale: "en" }, { locale: "id" }]` and validates `hasLocale(routing.locales, locale)`.
- `app/[locale]/page.tsx` — Home (`revalidate = 3600`, `generateStaticParams`, `generateMetadata`).
- `app/[locale]/projects/[slug]/page.tsx` + `opengraph-image.tsx` + `twitter-image.tsx`.
- `app/[locale]/notes/page.tsx` and `app/[locale]/notes/[slug]/page.tsx` + `opengraph-image.tsx` + `twitter-image.tsx`.
- `app/[locale]/resume/page.tsx` + `opengraph-image.tsx` + `twitter-image.tsx`.
- `app/[locale]/uses/page.tsx` + `opengraph-image.tsx` + `twitter-image.tsx`.
- `app/[locale]/status/page.tsx` + `opengraph-image.tsx` + `twitter-image.tsx`.
- `app/[locale]/opengraph-image.tsx` + `twitter-image.tsx`.
- `app/[locale]/not-found.tsx` — localized 404 screen inside the site shell.
- `app/[locale]/[...rest]/page.tsx` — catch-all calling `notFound()` so unknown routes render the localized 404.
- `app/[locale]/admin/layout.tsx` — nested `NextIntlClientProvider` injecting the `admin` message namespace exclusively for Admin routes.
- `app/[locale]/admin/login/page.tsx` — localized Operator Login + Passkey gate.
- `app/[locale]/admin/(console)/layout.tsx` and all 18 console routes (`page.tsx`, `projects/*`, `notes/*`, `nda/*`, `careers/*`, `inquiries/*`, `profile`, `media`, `revisions`, `security`).

### 3.2 Locale-Independent Root Routes (`app/`)

Remain directly under `app/`:

- `app/api/**` (REST endpoints; `/api/cv?lang=en|id` stays unchanged)
- `app/fonts/**`, `app/globals.css`, `app/favicon.ico`
- `app/global-error.tsx` (owns fallback `<html><body>`)
- `app/not-found.tsx` (minimal `<html><body>` fallback for unmatched requests outside `[locale]`)
- `app/manifest.ts`, `app/robots.ts`, `app/sitemap.ts`, `app/rss.xml/route.ts`, `app/llms.txt/route.ts`
- `app/layout.tsx` is removed so `app/[locale]/layout.tsx` is the single `<html>` root for all locale routes.

---

## 4. Message Catalogs, Bundle Isolation & Type Safety

### 4.1 Modular JSON Namespaces (`messages/`)

```text
messages/
├── en/
│   ├── common.json      # nav, footer, palette, inquiry, shared actions/status
│   ├── portfolio.json   # hero, about, projects, projectDetail, careers, resume, uses, status
│   ├── notes.json       # engineering notes index, TOC, reading chrome, CTA, code copy
│   └── admin.json       # full Admin CMS UI (auth, shell, overview, CRUD, media, revisions, analytics, security)
└── id/
    ├── common.json
    ├── portfolio.json
    ├── notes.json
    └── admin.json
```

### 4.2 Request Configuration (`i18n/request.ts`) & Static Typing (`global.d.ts`)

- `i18n/request.ts` validates `hasLocale(routing.locales, await requestLocale)` (falling back to `routing.defaultLocale`), loads the 4 JSON namespace files via static ES imports so Next.js/Turbopack bundles them cleanly into `output: "standalone"`, and configures `timeZone: "Asia/Jakarta"`.
- `global.d.ts` augments `AppConfig` (`Locale: AppLocale`, `Messages: typeof enMessages`) so every `useTranslations(...)` and `getTranslations(...)` call is strictly compile-time checked by `tsc`.

### 4.3 Client Bundle Isolation

- `app/[locale]/layout.tsx` passes only `{ common, portfolio, notes }` to `NextIntlClientProvider`. Public visitors download zero bytes of `admin.json`.
- `app/[locale]/admin/layout.tsx` loads `{ common, portfolio, notes, admin }` and wraps children in a nested `NextIntlClientProvider`, giving all Admin client components and embedded `LivePreviewPane` previews full access to every namespace without bloating the public bundle.

---

## 5. Static SSG/ISR, SEO, CMS Content & Language Switcher

### 5.1 Static SSG/ISR Preservation

- Every static public layout and page calls `setRequestLocale(locale)` at the top of both the page component and `generateMetadata`.
- `generateStaticParams` emits `{ locale: "en" }` and `{ locale: "id" }` (and `locale × slug` for `/projects/[slug]` and `/notes/[slug]`).
- `revalidatePortfolioContent()` in [lib/content/repository.ts](../../../lib/content/repository.ts) revalidates both locale prefixes (`/en`, `/id`, `/en/resume`, `/id/resume`, `/en/notes`, `/id/notes`, `/en/projects/${slug}`, `/id/projects/${slug}`, `/en/notes/${slug}`, `/id/notes/${slug}`) alongside `/rss.xml`, `/llms.txt`, and `/sitemap.xml`.

### 5.2 Bilingual SEO

- New helper `buildLocaleAlternates(locale, path)` in [lib/seo.ts](../../../lib/seo.ts):
  - Returns `canonical` (`/` or `/id` for home; `path` or `/id${path}` for subpages) and `languages: { en, id, "x-default" }`.
- Every public page's `generateMetadata` loads localized titles/descriptions via `getTranslations({ locale, namespace })`, sets `openGraph.locale` (`en_US` vs `id_ID`) + `alternateLocale`, and attaches `buildLocaleAlternates`.
- [app/sitemap.ts](../../../app/sitemap.ts) includes `alternates.languages` (`en`, `id`, `x-default`) for every static route, project, and note.
- `buildHomeJsonLd(profile, projects, locale)` and `buildProjectJsonLd(project, profile, locale)` emit `inLanguage: locale`, locale-prefixed URLs, and localized descriptions.

### 5.3 Dynamic Database Content & Language Switcher

- **Server Components** pass `locale` directly into `pickLocaleText(locale, en, id)` (removing client-only `BiText` hydration delay on SSR pages).
- **Client Components** read `useLocale()` from `next-intl` and `useTranslations(...)` directly.
- **`LocaleToggle`** ([components/i18n/locale-toggle.tsx](../../../components/i18n/locale-toggle.tsx)): uses `usePathname()` and `useRouter()` from `@/i18n/navigation` plus `useSearchParams()` (wrapped cleanly) / `window.location.hash` to call `router.replace(targetWithQueryAndHash, { locale: nextLocale })`, preserving active filters/scroll anchors and persisting the `NEXT_LOCALE` cookie via `next-intl`.
- **Admin Live Preview** ([components/admin/live-preview-pane.tsx](../../../components/admin/live-preview-pane.tsx)): retains its independent local `previewLocale` (`"en" | "id"`) toggle so operators can inspect English and Indonesian output side-by-side without changing the Admin Console's own UI language.
- Legacy `components/i18n/locale-provider.tsx` and `lib/i18n/translations.ts` are removed once all consumers are migrated.

---

## 6. Verification & Testing Plan

1. **Unit Tests (`tests/i18n.test.ts` + existing suites):**
   - Recursive 100% key parity check across all 4 namespaces in `messages/en/*.json` vs `messages/id/*.json`.
   - ICU placeholder parity check (e.g. `{count}`, `{name}`, `{year}`) so no translation drops or renames an interpolation variable.
   - `buildLocaleAlternates` tests for root `"/"`, nested paths `"/notes/foo"`, both `"en"` and `"id"`.
   - `pickLocaleText` fallback tests.
2. **Static Analysis & Build:**
   - `pnpm exec tsc --noEmit` (0 errors, verifying strict `next-intl` message keys).
   - `pnpm lint` (0 errors, 0 warnings).
   - `pnpm build` — confirm Next.js build summary marks `/[locale]`, `/[locale]/notes`, `/[locale]/notes/[slug]`, `/[locale]/projects/[slug]`, `/[locale]/resume`, and `/[locale]/uses` as `● (SSG)` for both `en` and `id`.
3. **E2E Smoke Suite (`tests/e2e-smoke.mjs`):**
   - HTTP checks: `GET /` (`<html lang="en">`, `hreflang="id"`), `GET /id` (`<html lang="id">`, `hreflang="en"`), `GET /` with `Accept-Language: id-ID,id;q=0.9` → `307` redirect to `/id`, `GET /opengraph-image` & `GET /id/opengraph-image` → `200 image/png`, `GET /admin/projects` → `307` `/admin/login`, `GET /id/admin/projects` → `307` `/id/admin/login`, `GET /sitemap.xml` includes `hreflang` alternates.
   - Browser E2E checks: EN ↔ ID toggle navigates `/` ↔ `/id` and preserves query parameters on `/notes` and `/#projects`, Indonesian `/id/notes/[slug]` renders native Bahasa Indonesia immediately in SSR HTML, `/admin/login` and `/id/admin/login` render localized UI with zero hydration/console errors.
