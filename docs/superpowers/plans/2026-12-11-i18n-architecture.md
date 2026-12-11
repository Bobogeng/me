# Next.js 16 + `next-intl` v4 i18n Architecture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the client-cookie-only flat dictionary with an idiomatic Next.js 16 App Router + `next-intl` v4 architecture featuring `as-needed` locale routing (`/` for EN, `/id/...` for ID), `proxy.ts` `Accept-Language` negotiation, Static SSG/ISR for both locales, full bilingual SEO (`hreflang`, metadata, sitemap, JSON-LD), and full EN/ID localization across both public pages and the `/admin/*` CMS console.

**Architecture:** All UI pages move under `app/[locale]/` with `i18n/routing.ts` (`localePrefix: "as-needed"`, `localeDetection: true`), `i18n/navigation.ts`, `i18n/request.ts`, and root `proxy.ts` (including OG/Twitter image passthrough and Sentry `/monitoring` exclusion). Message catalogs split into 4 modular JSON namespaces (`common`, `portfolio`, `notes`, `admin`) under `messages/en/` and `messages/id/`, with `app/[locale]/layout.tsx` exposing only public namespaces to public visitors and `app/[locale]/admin/layout.tsx` adding `admin` in a nested `NextIntlClientProvider`.

**Tech Stack:** Next.js 16.2.6 (App Router, `proxy.ts`, `output: "standalone"`), React 19.2.4, TypeScript 5, `next-intl` v4, Node native test runner (`node --experimental-strip-types --test`), Headless Chrome CDP E2E (`tests/e2e-smoke.mjs`).

## Global Constraints

- Design spec: `docs/superpowers/specs/2026-12-11-i18n-architecture-design.md`
- Locales: `["en", "id"]`, defaultLocale: `"en"`, `localePrefix: "as-needed"`, `localeDetection: true`, `alternateLinks: true`
- Public routes (`/`, `/projects/[slug]`, `/notes`, `/notes/[slug]`, `/resume`, `/uses`) MUST remain Static SSG/ISR (`● (SSG)`) for both `en` and `id`
- Public client bundle MUST NOT include `messages/*/admin.json`
- `/admin/:path*`, `/en/admin/:path*`, and `/id/admin/:path*` MUST retain `X-Frame-Options: DENY` and `Cache-Control: no-store, max-age=0`
- `/monitoring` (Sentry tunnel), `/api/*`, `/rss.xml`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/manifest.webmanifest`, and dotted static files MUST bypass locale redirects
- Admin `LivePreviewPane` MUST keep its independent local `previewLocale` (`"en" | "id"`) toggle
- Zero TypeScript errors (`pnpm exec tsc --noEmit`), zero ESLint errors/warnings (`pnpm lint`), zero native `<select>` or `<input type="checkbox">` elements, and zero `Co-Authored-By:` trailers in commits

---

### Task 1: Install `next-intl` v4, Core `i18n/*` Plumbing, `proxy.ts`, `next.config.ts`, & Modular Message Catalogs

**Files:**

- Modify: `package.json`, `pnpm-lock.yaml`
- Create: `i18n/routing.ts`
- Create: `i18n/navigation.ts`
- Create: `i18n/request.ts`
- Create: `lib/i18n/locale-text.ts`
- Create: `global.d.ts`
- Create: `proxy.ts`
- Create: `messages/en/common.json`, `messages/en/portfolio.json`, `messages/en/notes.json`, `messages/en/admin.json`
- Create: `messages/id/common.json`, `messages/id/portfolio.json`, `messages/id/notes.json`, `messages/id/admin.json`
- Modify: `next.config.ts`
- Test: `tests/i18n.test.ts`

**Interfaces:**

- Produces:
  - `i18n/routing.ts`: `export const routing`, `export type AppLocale = "en" | "id"`
  - `i18n/navigation.ts`: `export { Link, redirect, usePathname, useRouter, getPathname }`
  - `i18n/request.ts`: `export type AppMessages`, `export function getPublicMessages(locale: AppLocale)`, `export function getAllMessages(locale: AppLocale)`, `export default getRequestConfig(...)`
  - `lib/i18n/locale-text.ts`: `export function pickLocaleText(locale: AppLocale | string, en: string, id?: string): string`, `export function isAppLocale(value: string): value is AppLocale`

- [ ] **Step 1: Install `next-intl` v4**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me add next-intl
```

Expected: `next-intl` v4.x added to `dependencies` in `package.json`.

- [ ] **Step 2: Write the failing unit test `tests/i18n.test.ts`**

Create `e:\Github\Bobogeng\me\tests\i18n.test.ts`:

```ts
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { isAppLocale, pickLocaleText } from "../lib/i18n/locale-text.ts";

const MESSAGES_DIR = path.join(process.cwd(), "messages");
const NAMESPACES = ["common", "portfolio", "notes", "admin"] as const;

type JsonValue = string | number | boolean | null | JsonValue[] | { [k: string]: JsonValue };

function flattenKeys(obj: Record<string, JsonValue>, prefix = ""): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      result.set(fullKey, value);
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const [childKey, childVal] of flattenKeys(value, fullKey)) {
        result.set(childKey, childVal);
      }
    } else {
      throw new Error(`Unexpected non-string/non-object value at key "${fullKey}"`);
    }
  }
  return result;
}

function extractPlaceholders(template: string): string[] {
  const found = new Set<string>();
  const re = /\{([a-zA-Z0-9_]+)(?:,|\})/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(template)) !== null) {
    found.add(match[1]);
  }
  return [...found].sort();
}

test("messages/en and messages/id have 100% key and ICU placeholder parity across all namespaces", () => {
  for (const ns of NAMESPACES) {
    const enPath = path.join(MESSAGES_DIR, "en", `${ns}.json`);
    const idPath = path.join(MESSAGES_DIR, "id", `${ns}.json`);
    assert.ok(fs.existsSync(enPath), `Missing ${enPath}`);
    assert.ok(fs.existsSync(idPath), `Missing ${idPath}`);

    const enMap = flattenKeys(JSON.parse(fs.readFileSync(enPath, "utf8")));
    const idMap = flattenKeys(JSON.parse(fs.readFileSync(idPath, "utf8")));

    assert.ok(enMap.size > 0, `Namespace ${ns} must not be empty`);

    for (const [key, enVal] of enMap) {
      assert.ok(idMap.has(key), `Missing ID translation key "${ns}.${key}"`);
      const idVal = idMap.get(key)!;
      assert.ok(idVal.trim().length > 0, `Empty ID translation for "${ns}.${key}"`);
      assert.deepEqual(
        extractPlaceholders(idVal),
        extractPlaceholders(enVal),
        `ICU placeholder mismatch at "${ns}.${key}"`
      );
    }

    for (const key of idMap.keys()) {
      assert.ok(enMap.has(key), `Extra ID translation key "${ns}.${key}" not in EN`);
    }
  }
});

test("pickLocaleText returns Indonesian when locale=id and ID text is non-empty, else falls back to EN", () => {
  assert.equal(pickLocaleText("en", "Hello", "Halo"), "Hello");
  assert.equal(pickLocaleText("id", "Hello", "Halo"), "Halo");
  assert.equal(pickLocaleText("id", "Hello", "   "), "Hello");
  assert.equal(pickLocaleText("id", "Hello", undefined), "Hello");
  assert.equal(isAppLocale("en"), true);
  assert.equal(isAppLocale("id"), true);
  assert.equal(isAppLocale("fr"), false);
});
```

- [ ] **Step 3: Run failing test to confirm TDD red state**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me test
```

Expected: FAIL (`Cannot find module '../lib/i18n/locale-text.ts'`).

- [ ] **Step 4: Create `lib/i18n/locale-text.ts`, `i18n/routing.ts`, `i18n/navigation.ts`, `i18n/request.ts`, `global.d.ts`, and `proxy.ts`**

Create `e:\Github\Bobogeng\me\lib\i18n\locale-text.ts`:

```ts
export const SUPPORTED_LOCALES = ["en", "id"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "en";

export function isAppLocale(value: string | undefined | null): value is AppLocale {
  return value === "en" || value === "id";
}

export function pickLocaleText(locale: string, en: string, id?: string | null): string {
  return locale === "id" && id && id.trim().length > 0 ? id : en;
}
```

Create `e:\Github\Bobogeng\me\i18n\routing.ts`:

```ts
import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locale-text";

export const routing = defineRouting({
  locales: SUPPORTED_LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  localeDetection: true,
  alternateLinks: true,
});

export type { AppLocale } from "@/lib/i18n/locale-text";
```

Create `e:\Github\Bobogeng\me\i18n\navigation.ts`:

```ts
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
```

Create `e:\Github\Bobogeng\me\i18n\request.ts`:

```ts
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import enAdmin from "@/messages/en/admin.json";
import enCommon from "@/messages/en/common.json";
import enNotes from "@/messages/en/notes.json";
import enPortfolio from "@/messages/en/portfolio.json";
import idAdmin from "@/messages/id/admin.json";
import idCommon from "@/messages/id/common.json";
import idNotes from "@/messages/id/notes.json";
import idPortfolio from "@/messages/id/portfolio.json";
import { routing, type AppLocale } from "./routing";

const PUBLIC_MESSAGES = {
  en: { common: enCommon, portfolio: enPortfolio, notes: enNotes },
  id: { common: idCommon, portfolio: idPortfolio, notes: idNotes },
} as const;

const ALL_MESSAGES = {
  en: { ...PUBLIC_MESSAGES.en, admin: enAdmin },
  id: { ...PUBLIC_MESSAGES.id, admin: idAdmin },
} as const;

export type AppMessages = typeof ALL_MESSAGES.en;

export function getPublicMessages(locale: AppLocale) {
  return PUBLIC_MESSAGES[locale];
}

export function getAllMessages(locale: AppLocale) {
  return ALL_MESSAGES[locale];
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale: AppLocale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    timeZone: "Asia/Jakarta",
    messages: getAllMessages(locale),
  };
});
```

Create `e:\Github\Bobogeng\me\global.d.ts`:

```ts
import type { AppMessages } from "./i18n/request";
import type { AppLocale } from "./i18n/routing";

declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: AppMessages;
  }
}
```

Create `e:\Github\Bobogeng\me\proxy.ts`:

```ts
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

function isOgImagePath(pathname: string): boolean {
  return pathname.endsWith("/opengraph-image") || pathname.endsWith("/twitter-image");
}

export default function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  if (isOgImagePath(pathname)) {
    if (pathname.startsWith("/en/") || pathname.startsWith("/id/")) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = `/en${pathname}`;
    return NextResponse.rewrite(url);
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: [
    "/((?!api|monitoring|_next|_vercel|rss\\.xml|sitemap\\.xml|robots\\.txt|llms\\.txt|manifest\\.webmanifest|.*\\..*).*)",
  ],
};
```

- [ ] **Step 5: Create all 8 JSON message catalogs (`messages/en/*.json` & `messages/id/*.json`)**

Populate:

- `messages/en/common.json` & `messages/id/common.json` (nested groups: `nav`, `footer`, `palette`, `inquiry`, `notFound`, `meta`, `actions`)
- `messages/en/portfolio.json` & `messages/id/portfolio.json` (nested groups: `hero`, `about`, `projects`, `projectDetail`, `careers`, `resume`, `uses`, `status`)
- `messages/en/notes.json` & `messages/id/notes.json` (all Engineering Notes listing, detail, TOC, CTA, copy, filter, sort, and metadata keys)
- `messages/en/admin.json` & `messages/id/admin.json` (nested groups: `auth`, `shell`, `overview`, `table`, `confirm`, `dropzone`, `preview`, `projects`, `notes`, `nda`, `careers`, `inquiries`, `profile`, `analytics`, `media`, `revisions`, `security`, `palette`, `unsaved`)

Every single key must have natural English in `messages/en/*.json` and natural Bahasa Indonesia in `messages/id/*.json` with matching ICU placeholders (`{count}`, `{title}`, `{slug}`, `{total}`, `{shown}`, etc.).

- [ ] **Step 6: Update `next.config.ts` to register `createNextIntlPlugin` and localized headers/tracing**

In `e:\Github\Bobogeng\me\next.config.ts`:

- Import `createNextIntlPlugin from "next-intl/plugin"` and create `const withNextIntl = createNextIntlPlugin("./i18n/request.ts");`
- Update `outputFileTracingIncludes` keys to include `/[locale]/opengraph-image`, `/[locale]/twitter-image`, `/[locale]/resume/opengraph-image`, `/[locale]/resume/twitter-image`, `/[locale]/projects/[slug]/opengraph-image`, `/[locale]/projects/[slug]/twitter-image`, `/[locale]/notes/[slug]/opengraph-image`, `/[locale]/notes/[slug]/twitter-image`, `/[locale]/uses/opengraph-image`, `/[locale]/uses/twitter-image`, `/[locale]/status/opengraph-image`, `/[locale]/status/twitter-image`.
- Extend `headers()` with `OG_CACHE_HEADERS` for `/:locale(en|id)/opengraph-image`, `/:locale(en|id)/twitter-image`, `/:locale(en|id)/resume/...`, `/:locale(en|id)/projects/:slug/...`, `/:locale(en|id)/notes/:slug/...`, `/:locale(en|id)/uses/...`, `/:locale(en|id)/status/...`, AND add `X-Frame-Options: DENY` + `Cache-Control: no-store, max-age=0` for `/en/admin/:path*` and `/id/admin/:path*` alongside `/admin/:path*`.
- Export `withSentryConfig(withNextIntl(nextConfig), { ... })`.

- [ ] **Step 7: Run tests and commit**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me test
```

Expected: ALL unit tests PASS including `tests/i18n.test.ts` (100% key + ICU parity across all 4 namespaces).

Commit:

```bash
git add package.json pnpm-lock.yaml i18n lib/i18n/locale-text.ts global.d.ts proxy.ts messages next.config.ts tests/i18n.test.ts
git commit -m "feat(i18n): add next-intl v4 config, proxy.ts routing, and modular message catalogs"
```

---

### Task 2: Locale-Aware SEO Helpers, Multilingual Sitemap, Dual-Locale Revalidation, & `LocaleToggle`

**Files:**

- Modify: `lib/seo.ts`
- Modify: `app/sitemap.ts`
- Modify: `lib/content/repository.ts`
- Create: `components/i18n/locale-toggle.tsx`
- Modify: `tests/i18n.test.ts`

**Interfaces:**

- Consumes: `AppLocale`, `pickLocaleText` from `lib/i18n/locale-text.ts`; `Link`, `usePathname`, `useRouter` from `i18n/navigation.ts`
- Produces:
  - `lib/seo.ts`:
    - `export function localizePath(locale: AppLocale, path: string): string`
    - `export function buildLocaleAlternates(locale: AppLocale, path: string): { canonical: string; languages: Record<"en" | "id" | "x-default", string> }`
    - `export function buildHomeJsonLd(profile: SiteProfile, projects: readonly PortfolioProject[], locale?: AppLocale): Record<string, unknown>`
    - `export function buildProjectJsonLd(project: PortfolioProject, profile: SiteProfile, locale?: AppLocale): Record<string, unknown>`
  - `components/i18n/locale-toggle.tsx`: `export function LocaleToggle({ className }: { className?: string }): React.JSX.Element`

- [ ] **Step 1: Add failing SEO helper tests to `tests/i18n.test.ts`**

Append to `e:\Github\Bobogeng\me\tests\i18n.test.ts`:

```ts
import { buildLocaleAlternates, localizePath } from "../lib/seo.ts";

test("localizePath and buildLocaleAlternates generate canonical and hreflang links for as-needed routing", () => {
  assert.equal(localizePath("en", "/"), "/");
  assert.equal(localizePath("id", "/"), "/id");
  assert.equal(localizePath("en", "/notes/odoo"), "/notes/odoo");
  assert.equal(localizePath("id", "/notes/odoo"), "/id/notes/odoo");

  assert.deepEqual(buildLocaleAlternates("en", "/"), {
    canonical: "/",
    languages: { en: "/", id: "/id", "x-default": "/" },
  });
  assert.deepEqual(buildLocaleAlternates("id", "/notes/odoo"), {
    canonical: "/id/notes/odoo",
    languages: { en: "/notes/odoo", id: "/id/notes/odoo", "x-default": "/notes/odoo" },
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me test
```

Expected: FAIL (`buildLocaleAlternates` / `localizePath` not exported from `lib/seo.ts`).

- [ ] **Step 3: Implement locale-aware helpers in `lib/seo.ts`**

In `e:\Github\Bobogeng\me\lib\seo.ts`:

- Add `SITE_TITLE_DEFAULT_ID` and `SITE_DESCRIPTION_ID`.
- Add `localizePath(locale: AppLocale, path: string): string`:

  ```ts
  export function localizePath(locale: AppLocale, path: string): string {
    const normalized = path.startsWith("/") ? path : `/${path}`;
    if (locale === "en") return normalized;
    return normalized === "/" ? "/id" : `/id${normalized}`;
  }

  export function buildLocaleAlternates(locale: AppLocale, path: string) {
    const enPath = localizePath("en", path);
    const idPath = localizePath("id", path);
    return {
      canonical: locale === "id" ? idPath : enPath,
      languages: {
        en: enPath,
        id: idPath,
        "x-default": enPath,
      },
    };
  }
  ```

- Update `buildHomeJsonLd(profile, projects, locale = "en")` to set `inLanguage: locale`, localize `url` (`absoluteUrl(localizePath(locale, "/"))`), localize `description`, `jobTitle`, and `ItemList` URLs (`absoluteUrl(localizePath(locale, `/projects/${project.slug}`))`).
- Update `buildProjectJsonLd(project, profile, locale = "en")` to set `inLanguage: locale`, localized breadcrumb labels & URLs, and localized `description` (`pickLocaleText(locale, project.summary, project.summaryId)`).

- [ ] **Step 4: Update `app/sitemap.ts` with multilingual `alternates.languages`**

In `e:\Github\Bobogeng\me\app\sitemap.ts`, add a helper `buildSitemapAlternates(path: string)`:

```ts
function buildSitemapAlternates(path: string): { languages: Record<string, string> } {
  const enUrl = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  const idUrl = path === "/" ? `${SITE_URL}/id` : `${SITE_URL}/id${path}`;
  return {
    languages: {
      en: enUrl,
      id: idUrl,
      "x-default": enUrl,
    },
  };
}
```

Attach `alternates: buildSitemapAlternates(...)` to every static route, project route, and note route.

- [ ] **Step 5: Update `revalidatePortfolioContent` in `lib/content/repository.ts`**

In `e:\Github\Bobogeng\me\lib\content\repository.ts`, revalidate both locale prefixes:

```ts
for (const locale of ["en", "id"] as const) {
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/resume`);
  revalidatePath(`/${locale}/notes`);
  revalidatePath(`/${locale}/uses`);
  revalidatePath(`/${locale}/status`);
  if (slug) {
    revalidatePath(`/${locale}/projects/${slug}`);
    revalidatePath(`/${locale}/notes/${slug}`);
  }
}
revalidatePath("/rss.xml");
revalidatePath("/llms.txt");
revalidatePath("/sitemap.xml");
```

- [ ] **Step 6: Create `components/i18n/locale-toggle.tsx`**

Create `e:\Github\Bobogeng\me\components\i18n\locale-toggle.tsx`:

```tsx
"use client";

import { useTransition } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { SUPPORTED_LOCALES, type AppLocale } from "@/lib/i18n/locale-text";
import { cn } from "@/lib/utils";

export function LocaleToggle({ className }: { className?: string }): React.JSX.Element {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSwitch = (nextLocale: AppLocale): void => {
    if (nextLocale === locale) return;
    const search = typeof window !== "undefined" ? window.location.search : "";
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const target = `${pathname}${search}${hash}`;
    startTransition(() => {
      router.replace(target, { locale: nextLocale });
    });
  };

  return (
    <div
      role="group"
      aria-label="Language switch"
      data-pending={isPending ? "true" : undefined}
      className={cn(
        "border-border-strong bg-card inline-flex h-9 shrink-0 items-center border p-0.5 font-mono text-[11px]",
        className
      )}
    >
      {SUPPORTED_LOCALES.map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => handleSwitch(code)}
            disabled={isPending}
            aria-pressed={active}
            aria-label={code === "en" ? "Switch language to English" : "Ganti bahasa ke Indonesia"}
            className={cn(
              "focus-visible:ring-accent-orange inline-flex h-full cursor-pointer items-center justify-center px-2 uppercase transition-colors outline-none focus-visible:ring-2",
              active
                ? "bg-accent-orange text-accent-orange-foreground font-semibold"
                : "text-text-secondary hover:text-foreground"
            )}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 7: Run tests and commit**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me test
```

Expected: PASS.

Commit:

```bash
git add lib/seo.ts app/sitemap.ts lib/content/repository.ts components/i18n/locale-toggle.tsx tests/i18n.test.ts
git commit -m "feat(i18n): add locale-aware SEO alternates, multilingual sitemap, revalidation, and LocaleToggle"
```

---

### Task 3: Migrate Public App Router Routes into `app/[locale]/` with Static SSG/ISR & Localized Metadata

**Files:**

- Delete: `app/layout.tsx`
- Modify: `app/not-found.tsx` (minimal standalone `<html><body>` fallback)
- Create: `app/[locale]/layout.tsx`
- Create: `app/[locale]/not-found.tsx`
- Create: `app/[locale]/[...rest]/page.tsx`
- Move & Update:
  - `app/page.tsx` → `app/[locale]/page.tsx`
  - `app/opengraph-image.tsx` & `app/twitter-image.tsx` → `app/[locale]/opengraph-image.tsx` & `app/[locale]/twitter-image.tsx`
  - `app/projects/[slug]/*` → `app/[locale]/projects/[slug]/*`
  - `app/notes/page.tsx` & `app/notes/[slug]/*` → `app/[locale]/notes/page.tsx` & `app/[locale]/notes/[slug]/*`
  - `app/resume/*` → `app/[locale]/resume/*`
  - `app/uses/*` → `app/[locale]/uses/*`
  - `app/status/*` → `app/[locale]/status/*`

**Interfaces:**

- Consumes: `routing`, `AppLocale` from `@/i18n/routing`; `getPublicMessages` from `@/i18n/request`; `buildLocaleAlternates`, `localizePath` from `@/lib/seo`
- Produces: Static SSG/ISR routes for both `en` and `id` under `app/[locale]/` with `<html lang={locale}>`, scoped public `NextIntlClientProvider`, and localized `generateMetadata`.

- [ ] **Step 1: Create `app/[locale]/layout.tsx`, `app/[locale]/not-found.tsx`, `app/[locale]/[...rest]/page.tsx`, and update `app/not-found.tsx`**

In `app/[locale]/layout.tsx`:

- Import `Doto`, `Geist`, `Geist_Mono` (note font path changes from `./fonts/Doto-Variable.woff2` to `../fonts/Doto-Variable.woff2`, and CSS import changes to `../globals.css`!).
- Export `generateStaticParams()` returning `routing.locales.map((locale) => ({ locale }))`.
- Implement `generateMetadata({ params })`: validate `hasLocale(routing.locales, locale)`, call `setRequestLocale(locale)`, load `t = await getTranslations({ locale, namespace: "common.meta" })`, emit localized `title`, `description`, `openGraph.locale` (`locale === "id" ? "id_ID" : "en_US"` + `alternateLocale`), and `alternates` with `buildLocaleAlternates(locale, "/")` + RSS link.
- In `LocaleLayout({ children, params })`:
  - `const { locale } = await params;`
  - `if (!hasLocale(routing.locales, locale)) notFound();`
  - `setRequestLocale(locale);`
  - Load `publicMessages = getPublicMessages(locale);`
  - Render `<html lang={locale} ...><body><NextIntlClientProvider locale={locale} messages={publicMessages}>...</NextIntlClientProvider></body></html>`.
  - Pass localized skip-to-content text from `getTranslations({ locale, namespace: "common.nav" })` directly on the server (no client `<T>` needed!).
  - Localize `paletteNotes` titles with `pickLocaleText(locale, n.title, n.titleId)` so `GlobalModals` command palette displays Indonesian note titles on `/id`!
- Remove `app/layout.tsx`.
- Create `app/[locale]/[...rest]/page.tsx` calling `notFound()`.
- Create `app/[locale]/not-found.tsx` rendering localized retro 404 panel with `@/i18n/navigation` `<Link href="/">`.
- Update root `app/not-found.tsx` to render a minimal `<html lang="en"><body>...</body></html>` fallback link to `/`.

- [ ] **Step 2: Move & upgrade public pages (`page.tsx`, `projects/[slug]`, `notes`, `notes/[slug]`, `resume`, `uses`, `status`) + OG/Twitter image files into `app/[locale]/`**

For each static page (`page.tsx`, `notes/page.tsx`, `resume/page.tsx`, `uses/page.tsx`):

- Export `generateStaticParams()` returning `routing.locales.map((locale) => ({ locale }))`.
- Accept `{ params }: { params: Promise<{ locale: string }> }`.
- Call `setRequestLocale(locale)` in both `generateMetadata` and the page component.
- Use `buildLocaleAlternates(locale, path)` and localized title/description from `getTranslations`.
- Pass `locale` to Server Component sections (`HeroSection`, `AboutSection`, `FooterSection`, `Resume`, `Uses`, `Status`) so server HTML renders directly in the active locale.

For dynamic slug pages (`projects/[slug]/page.tsx`, `notes/[slug]/page.tsx`):

- `generateStaticParams()` emits all `{ locale, slug }` pairs across `routing.locales` × published slugs.
- `generateMetadata` calls `setRequestLocale(locale)`, uses `pickLocaleText(locale, ...)` for title/description, sets `buildLocaleAlternates(locale, `/projects/${slug}`)` or `/notes/${slug}`, and sets `openGraph.locale`.

For `status/page.tsx` (`export const dynamic = "force-dynamic"`):

- Accept `{ params }`, call `setRequestLocale(locale)`, use `getTranslations({ locale, namespace: "portfolio.status" })`, and `buildLocaleAlternates(locale, "/status")`.

For all `opengraph-image.tsx` & `twitter-image.tsx`:

- Move into `app/[locale]/...` and keep relative imports updated (`@/lib/...` already uses `@/` alias!).

- [ ] **Step 3: Commit Step (route tree migration before component cleanup)**

Note: Temporarily keep `components/i18n/locale-provider.tsx` untouched until Task 4 updates all component imports so each commit stays cohesive; or verify imports before committing!

```bash
git add app
git commit -m "feat(i18n): move public routes and OG images into app/[locale] with SSG and hreflang metadata"
```

---

### Task 4: Migrate All Public Components to `next-intl` & `@/i18n/navigation` and Remove Legacy Cookie Provider

**Files:**

- Modify: `components/navbar.tsx`
- Modify: `components/nav-menu-content.tsx`
- Modify: `components/retro/retro-button.tsx`
- Modify: `components/retro/retro-action-menu.tsx`
- Modify: `components/retro/command-palette.tsx`
- Modify: `components/retro/telemetry-beacon.tsx`
- Modify: `components/retro/project-inquiry-modal.tsx`
- Modify: `components/retro/cv-download-button.tsx`
- Modify: `components/retro/resume-actions.tsx`
- Modify: `components/retro/adjacent-projects-nav.tsx`
- Modify: `components/retro/architecture-diagram.tsx`
- Modify: `components/sections/hero-section.tsx`
- Modify: `components/sections/about-section.tsx`
- Modify: `components/sections/projects-section.tsx`
- Modify: `components/sections/careers-section.tsx`
- Modify: `components/sections/footer-section.tsx`
- Modify: `components/sections/project-detail-view.tsx`
- Modify: `components/notes/notes-list-client.tsx`
- Modify: `components/notes/note-detail-content.tsx`
- Modify: `components/notes/note-reading-chrome.tsx`
- Modify: `components/notes/note-cta-button.tsx`
- Modify: `components/notes/code-copy-button.tsx`
- Modify: `components/admin/live-preview-pane.tsx` (switch `pickLocaleText` import to `@/lib/i18n/locale-text`)
- Delete: `components/i18n/locale-provider.tsx`, `lib/i18n/translations.ts`

**Interfaces:**

- Consumes: `useTranslations`, `useLocale` from `next-intl`; `getTranslations` from `next-intl/server`; `Link`, `usePathname`, `useRouter` from `@/i18n/navigation`; `LocaleToggle` from `@/components/i18n/locale-toggle`; `pickLocaleText` from `@/lib/i18n/locale-text`.

- [ ] **Step 1: Upgrade core shared navigation & retro components**
  - `components/retro/retro-button.tsx`: import `Link` from `@/i18n/navigation`, and exclude `.xml` and `.txt` from `isInternalRoute` (`!href.endsWith(".xml") && !href.endsWith(".txt")`).
  - `components/retro/retro-action-menu.tsx`: import `Link` from `@/i18n/navigation`.
  - `components/navbar.tsx` & `components/nav-menu-content.tsx`: import `Link`, `usePathname` from `@/i18n/navigation`, `useTranslations("common.nav")` from `next-intl`, and `LocaleToggle` from `@/components/i18n/locale-toggle`.
  - `components/retro/command-palette.tsx`: import `usePathname`, `useRouter` from `@/i18n/navigation`, `useTranslations("common.palette")` + `useLocale()` from `next-intl`.
  - `components/retro/telemetry-beacon.tsx`: import `usePathname` from `@/i18n/navigation` (so `/id/admin/*` is properly ignored as `pathname.startsWith("/admin")`).
  - `components/retro/project-inquiry-modal.tsx`, `cv-download-button.tsx`, `resume-actions.tsx`, `adjacent-projects-nav.tsx`, `architecture-diagram.tsx`: switch to `next-intl` hooks + `@/i18n/navigation` `Link`.

- [ ] **Step 2: Upgrade all section & engineering notes components**
  - Server Components (`hero-section.tsx`, `about-section.tsx`, `footer-section.tsx`): accept `locale: AppLocale` (or call `await getLocale()` + `await getTranslations(...)`), render localized text directly in SSR HTML using `pickLocaleText(locale, en, id)` and `t(...)`, and use `<Link>` from `@/i18n/navigation`.
  - Client Components (`projects-section.tsx`, `careers-section.tsx`, `project-detail-view.tsx`, `notes-list-client.tsx`, `note-detail-content.tsx`, `note-reading-chrome.tsx`, `note-cta-button.tsx`, `code-copy-button.tsx`): use `useLocale()` + `useTranslations(...)` from `next-intl`, `pickLocaleText` from `@/lib/i18n/locale-text`, and `Link` from `@/i18n/navigation`.
  - Update `components/admin/live-preview-pane.tsx` to import `pickLocaleText` & `AppLocale` from `@/lib/i18n/locale-text` instead of legacy files.

- [ ] **Step 3: Delete legacy `components/i18n/locale-provider.tsx` and `lib/i18n/translations.ts`**

Verify zero remaining references via:

```bash
git grep -n "locale-provider\|lib/i18n/translations" -- app components lib tests
```

Expected: 0 matches.

- [ ] **Step 4: Run typecheck & tests and commit**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me exec tsc --noEmit && pnpm --dir e:\Github\Bobogeng\me test
```

Expected: 0 TS errors and all unit tests PASS.

Commit:

```bash
git add components lib app
git commit -m "refactor(i18n): migrate public components to next-intl and remove legacy cookie provider"
```

---

### Task 5: Migrate `/admin/*` Routes into `app/[locale]/admin/` with Scoped Nested Provider & Locale-Aware Auth Redirects

**Files:**

- Create: `app/[locale]/admin/layout.tsx`
- Move & Update:
  - `app/admin/login/page.tsx` → `app/[locale]/admin/login/page.tsx`
  - `app/admin/(console)/layout.tsx` → `app/[locale]/admin/(console)/layout.tsx`
  - All 18 console pages under `app/admin/(console)/**` → `app/[locale]/admin/(console)/**`
- Modify: `lib/admin/queries.ts` (`requireAdminSession(locale)` uses locale-aware `redirect`)
- Delete: old `app/admin/` directory

**Interfaces:**

- Consumes: `getAllMessages` from `@/i18n/request`; `redirect` from `@/i18n/navigation`; `getTranslations`, `setRequestLocale` from `next-intl/server`
- Produces:
  - `app/[locale]/admin/layout.tsx`: nested `NextIntlClientProvider` supplying `{ common, portfolio, notes, admin }` exclusively to `/admin/*` and `/id/admin/*`
  - `lib/admin/queries.ts`: `export async function requireAdminSession(locale?: AppLocale): Promise<AdminSession>`

- [ ] **Step 1: Create `app/[locale]/admin/layout.tsx`**

```tsx
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { getAllMessages } from "@/i18n/request";
import { routing } from "@/i18n/routing";

export default async function AdminRootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const messages = getAllMessages(locale);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
```

- [ ] **Step 2: Update `requireAdminSession` in `lib/admin/queries.ts`**

Update `requireAdminSession(locale: AppLocale = "en")` to import `redirect` from `@/i18n/navigation` and call `redirect({ href: "/admin/login", locale })` when unauthenticated.

- [ ] **Step 3: Move `app/admin/login/page.tsx` and all 19 `app/admin/(console)/**`files to`app/[locale]/admin/`\*\*

In `app/[locale]/admin/login/page.tsx`:

- Read `const { locale } = await params;`
- Call `setRequestLocale(locale)` and `getTranslations({ locale, namespace: "admin.auth" })`
- If authenticated, `redirect({ href: "/admin", locale })`
- Localize heading, intro copy, back-to-portfolio link (`<Link href="/">` from `@/i18n/navigation`), and `generateMetadata`.

In `app/[locale]/admin/(console)/layout.tsx`:

- Read `const { locale } = await params;`
- Pass `locale` to `requireAdminSession(locale)`
- Localize `generateMetadata` title template (`%s — Admin Console` vs `%s — Konsol Admin`) with `robots: { index: false, follow: false }`.

In `app/[locale]/admin/(console)/page.tsx` and all detail/new pages:

- Update legacy `?tab=...` redirects to use `redirect({ href: ..., locale })` from `@/i18n/navigation`.
- Localize `generateMetadata` titles via `getTranslations({ locale, namespace: "admin.shell" })`.

- [ ] **Step 4: Delete old `app/admin/` directory, verify `tsc`, and commit**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me exec tsc --noEmit
```

Expected: 0 TS errors.

Commit:

```bash
git add app lib/admin/queries.ts
git commit -m "feat(i18n): move admin routes into app/[locale]/admin with scoped message provider"
```

---

### Task 6: Full EN/ID Localization of All Admin CMS & Shared Interactive Components

**Files:**

- Modify:
  - `components/admin/admin-login-form.tsx`
  - `components/admin/admin-shell.tsx`
  - `components/admin/admin-command-palette.tsx`
  - `components/admin/admin-types.ts`
  - `components/admin/projects-list-client.tsx`
  - `components/admin/project-editor-client.tsx`
  - `components/admin/notes-list-client.tsx`
  - `components/admin/note-editor-client.tsx`
  - `components/admin/nda-list-client.tsx`
  - `components/admin/nda-editor-client.tsx`
  - `components/admin/careers-list-client.tsx`
  - `components/admin/career-editor-client.tsx`
  - `components/admin/inquiries-list-client.tsx`
  - `components/admin/inquiry-detail-client.tsx`
  - `components/admin/profile-tab.tsx`
  - `components/admin/profile-page-client.tsx`
  - `components/admin/analytics-tab.tsx`
  - `components/admin/media-library-client.tsx`
  - `components/admin/revision-history-panel.tsx`
  - `components/admin/revisions-page-client.tsx`
  - `components/admin/security-audit-tab.tsx`
  - `components/admin/security-page-client.tsx`
  - `components/admin/live-preview-pane.tsx`
  - `components/retro/retro-data-table.tsx`
  - `components/retro/retro-confirm-dialog.tsx`
  - `components/retro/retro-media-dropzone.tsx`

**Interfaces:**

- Consumes: `useTranslations("admin")` & `useTranslations("common")` from `next-intl`; `Link`, `usePathname`, `useRouter` from `@/i18n/navigation`.
- Preserves: `LiveEditSplitLayout`'s independent `previewLocale` (`"en" | "id"`) toggle so operators can preview both content languages regardless of active Admin UI language.

- [ ] **Step 1: Localize Admin Auth, Shell, Command Palette, & Shared Retro Table/Dialog/Dropzone Chrome**
  - Replace all `next/link` and `next/navigation` (`usePathname`, `useRouter`) imports with `@/i18n/navigation`.
  - Wire `useTranslations("admin.auth")`, `useTranslations("admin.shell")`, `useTranslations("admin.palette")`, `useTranslations("admin.table")`, `useTranslations("admin.confirm")`, `useTranslations("admin.dropzone")`, and `useTranslations("admin.unsaved")`.
  - Pass localized unsaved-changes confirmation string into `useUnsavedChangesGuard(isDirty, tUnsaved("confirmLeave"))`.

- [ ] **Step 2: Localize All Admin List & Editor Clients (Projects, Notes, NDA, Careers, Inquiries)**
  - Wire `useTranslations("admin.projects")`, `admin.notes`, `admin.nda`, `admin.careers`, `admin.inquiries` across headers, table columns, filter labels, action menus, form labels/placeholders, toast feedback, and delete confirmation dialogs.
  - Keep `LiveEditSplitLayout` preview toolbar labels localized via `admin.preview`, while keeping `previewLocale` local state independent (`en` | `id`).

- [ ] **Step 3: Localize Overview, Profile, Analytics, Media Library, Revisions, & Security/Passkey Panels**
  - Wire `useTranslations("admin.overview")`, `admin.profile`, `admin.analytics`, `admin.media`, `admin.revisions`, `admin.security`.
  - Use `useLocale()` from `next-intl` for date/time formatting (`toLocaleString(locale === "id" ? "id-ID" : "en-US", ...)`) across Audit Logs, Revisions, Inquiries, and Media Library.

- [ ] **Step 4: Run `tsc`, `lint`, and `test` and commit**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me exec tsc --noEmit && pnpm --dir e:\Github\Bobogeng\me lint && pnpm --dir e:\Github\Bobogeng\me test
```

Expected: 0 TS errors, 0 ESLint errors/warnings, all unit tests PASS (including 100% key parity check in `tests/i18n.test.ts`).

Commit:

```bash
git add components messages
git commit -m "feat(i18n): localize full admin console and shared retro controls in EN and ID"
```

---

### Task 7: Upgrade E2E Smoke Suite, Production Build Verification, & Local Preview Check

**Files:**

- Modify: `tests/e2e-smoke.mjs`

**Interfaces:**

- Verifies all routing, negotiation, SEO, SSG/ISR, public UI, and Admin UI contracts from the spec end-to-end.

- [ ] **Step 1: Upgrade `tests/e2e-smoke.mjs` with full i18n routing & SEO assertions**

Add HTTP checks:

- `GET /` (with `Accept-Language: en-US,en;q=0.9`) → `200`, contains `<html lang="en"`, `hrefLang="id"` or `hreflang="id"`, `hrefLang="x-default"` or `hreflang="x-default"`.
- `GET /id` → `200`, contains `<html lang="id"`, `hreflang="en"`, Indonesian SSR heading text.
- `GET /` with `Accept-Language: id-ID,id;q=0.9` (no cookie, `redirect: "manual"`) → `307` redirecting to `/id`.
- `GET /opengraph-image` and `GET /id/opengraph-image` → `200`, `content-type` starts with `image/png`.
- `GET /sitemap.xml` → `200`, contains `hreflang="id"` and `/id/notes/`.
- `GET /admin/projects` → `307` to `/admin/login`; `GET /id/admin/projects` → `307` to `/id/admin/login`.
- `GET /id/admin/login` → `200`, `<html lang="id"`, `X-Frame-Options: DENY`, `Cache-Control` includes `no-store`.

Update Browser CDP checks:

- Clicking `ID` toggle on `/` navigates URL to `/id` and sets `document.documentElement.lang === "id"` with Indonesian copy across Hero, About, Projects, Careers.
- Clicking `EN` toggle on `/id` navigates URL back to `/` and sets `NEXT_LOCALE=en` cookie (reloading `/` stays EN).
- Filtering `/notes?category=...` then clicking `ID` navigates to `/id/notes?category=...` preserving query parameters!
- Navigating directly to `/id/notes/odoo-19-multi-branch-automotive-erp` renders Indonesian article directly in SSR HTML with TOC, progress, copy buttons, and zero hydration/console errors.
- Navigating to `/id/admin/login` renders Indonesian Operator Login + Passkey UI with zero console errors.

- [ ] **Step 2: Run full static analysis, unit tests, and production build**

Run:

```bash
pnpm --dir e:\Github\Bobogeng\me exec tsc --noEmit && pnpm --dir e:\Github\Bobogeng\me lint && pnpm --dir e:\Github\Bobogeng\me test && pnpm --dir e:\Github\Bobogeng\me build
```

Expected:

- 0 TS errors, 0 ESLint errors/warnings, all unit tests PASS.
- `pnpm build` output confirms `● (SSG)` for `/[locale]`, `/[locale]/notes`, `/[locale]/notes/[slug]`, `/[locale]/projects/[slug]`, `/[locale]/resume`, `/[locale]/uses` covering both `en` and `id`.

- [ ] **Step 3: Restart local preview on `:3099` and run full E2E smoke test**

Run:

```bash
$env:E2E_BASE_URL="http://localhost:3099"; pnpm --dir e:\Github\Bobogeng\me test:e2e
```

Expected: `ALL E2E SMOKE CHECKS PASSED.` with zero console/hydration errors.

- [ ] **Step 4: Commit E2E updates**

```bash
git add tests/e2e-smoke.mjs
git commit -m "test(i18n): verify locale routing, Accept-Language negotiation, hreflang, and bilingual admin E2E"
```
