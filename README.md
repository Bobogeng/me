<div align="center">

<a href="https://bobogeng.com">
  <img src="./docs/assets/hero-banner.webp" alt="Bobogeng — Irsal Fathi Farhat | Amber CRT Workstation Portfolio" width="1000" height="525" />
</a>

<br />

# BOBOGENG // `bobogeng.com`

**Full-Stack Amber CRT Workstation Portfolio, Self-Hosted PostgreSQL 16 CMS & Engineering Field Logs of Irsal Fathi Farhat, S. Kom.**

[![Live Site](https://img.shields.io/badge/LIVE-bobogeng.com-FF6600?style=flat-square&labelColor=181614)](https://bobogeng.com)
[![Next.js](https://img.shields.io/badge/Next.js-16.2.6-F5F0E6?style=flat-square&labelColor=181614)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.4-F5F0E6?style=flat-square&labelColor=181614)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4CC38A?style=flat-square&labelColor=181614)](https://www.postgresql.org)
[![Cloudflare R2](https://img.shields.io/badge/Cloudflare_R2-Media_%26_Backups-FF6600?style=flat-square&labelColor=181614)](https://developers.cloudflare.com/r2/)
[![CI](https://img.shields.io/badge/CI-Lint_%2B_Unit_%2B_E2E-4CC38A?style=flat-square&labelColor=181614)](./.github/workflows/ci.yml)

</div>

---

## `01 //` Overview & Design System

Production source repository for **[bobogeng.com](https://bobogeng.com)** — a self-hosted **Amber CRT Workstation** portfolio platform inspired by Braun & Teenage Engineering hardware instruments, backed by **PostgreSQL 16**, **Cloudflare R2**, **Telegram Ops alerts**, and a full **Admin CMS v2** with TOTP 2FA.

| Token             | Hex       | Role                                           |
| :---------------- | :-------- | :--------------------------------------------- |
| `surface-deep`    | `#0B0A09` | Recessed bezels, monitor viewports, tick rules |
| `background`      | `#11100E` | Primary chassis canvas                         |
| `card`            | `#181614` | Chamfered hardware panels (`RetroPanel`)       |
| `foreground`      | `#F5F0E6` | Warm phosphor primary copy                     |
| `accent-orange`   | `#FF6600` | Signal indicators, active states, primary CTAs |
| `status-positive` | `#4CC38A` | Live production, operational & shipped diodes  |

**Typography:** Local variable [`Doto`](./app/fonts/Doto-Variable.woff2) dot-matrix display paired with `Geist` body copy and `Geist Mono` tabular telemetry via `next/font`. Zero native browser `<select>` or `<input type="checkbox">` controls anywhere — all form widgets use bespoke Amber CRT primitives built on `@base-ui/react`.

---

## `02 //` Platform Capabilities (111+ Routes)

- **Full Bilingual Portfolio (`EN | ID`)**: Instant client locale switcher (`[EN | ID]`) translating Hero, About, 20 Public Projects, 4 Enterprise NDA dossiers, 9 Career Roles, `/projects/[slug]`, `/resume`, `/notes`, `/uses`, `/status`, Command Palette (`Ctrl+K`), and Project Brief modal while preserving 100% static ISR (`1h`) on public routes.
- **Engineering Notes (`/notes` & `/rss.xml`)**: 5 long-form production essays (Odoo 19 multi-branch ERP, Flutter Clean Architecture + BLoC, Next.js 16 + Docker VPS, Tauri 2 + Rust isolation, Unity 6 URP WebGL) with a 60fps sticky reading progress bar, auto-generated Table of Contents, code-block copy buttons, copy-link share bar, interactive architecture diagrams, dynamic `1200×630` OG/Twitter cards, and valid RSS 2.0 feed.
- **Interactive Architecture Topology Diagrams**: Clickable 3-tier Amber CRT hardware topology inspector (`ArchitectureDiagram`) embedded on flagship project case studies and Engineering Notes showing live upstream/downstream signal links.
- **Live Bilingual ATS Resume (`/resume` & `/api/cv`)**: Printable A4 web dossier paired with pure-Node `pdf-lib` PDF synthesis straight from PostgreSQL — supporting both `/api/cv` (EN) and `/api/cv?lang=id` (ID) with zero headless browser overhead inside Docker.
- **Workstation Spec (`/uses`) & Live System Diagnostics (`/status` · `/api/status`)**: Dedicated `/uses` hardware/toolchain specification page and real-time `/status` telemetry probing internal PostgreSQL 16 latency, Cloudflare R2 media delivery (`media.bobogeng.com`), off-site R2 database snapshots, and automated weekly restore-drill results.
- **Protected Admin CMS v2 (`/admin`)**:
  - **Authentication**: `scrypt` password hashing, NIST SP 800-63B-4 passphrase policy + HIBP k-Anonymity breach check, opt-in **RFC 6238 TOTP 2FA** (QR enrollment + 8 single-use Crockford recovery codes stored as SHA-256 hashes), IP rate limiting, same-origin CSRF checks, and audit logs.
  - **Content & Media**: Full CRUD for Projects (with bilingual ID overrides), NDA dossiers, Careers, Engineering Notes, Site Profile, and Client Inquiries with optimistic locking (`expectedUpdatedAt`) and instant tag-based ISR cache revalidation (`revalidateTag` / `revalidatePath`). Image uploads auto-convert via `sharp` to WebP + OG JPG straight to **Cloudflare R2** (`media.bobogeng.com`).
  - **First-Party Cookie-Free Analytics**: Daily aggregated PostgreSQL counters (`analytics_events` — zero PII, zero cookies, bot-filtered) displaying 30-day KPIs, 14-day pageview bars, CV downloads, inquiry conversions, and top projects/notes inside `/admin`.
- **Tactile CRT Hardware UX**: Twin-window previews (`ProjectMediaBay`), 8-band CRT carousel (`ProjectScreenCarousel`), lazy zoom/pan lightbox (`RetroImageViewer`), WebGL2 procedural 18-level contour topography navigation sheet (`TopographyCanvas`), and `Ctrl+K` Command Palette.

---

## `03 //` Production Infrastructure & Quality Gates

| Layer                                | Implementation                                                                                                                                                                                                                                                                                                                                                                               |
| :----------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Runtime**                          | Next.js `16.2.6` (App Router, Turbopack, Standalone), React `19.2.4`, TypeScript `5`, Tailwind CSS `v4`                                                                                                                                                                                                                                                                                      |
| **Database**                         | Self-hosted `postgres:16-alpine` on private Docker bridge network (`256M` cap, port `5432` never exposed)                                                                                                                                                                                                                                                                                    |
| **Object Storage & Edge**            | Cloudflare DNS + SSL + Bot Fight Mode + R2 (`bobogeng-media` -> `media.bobogeng.com`, `bobogeng-backup` private)                                                                                                                                                                                                                                                                             |
| **Backups & Disaster Recovery**      | Daily compressed `pg_dump -Fc \| gzip`, daily off-site R2 sync (`30d` retention, min `5` snapshots), and **weekly automated scratch-DB restore drill** with Telegram failure alerts                                                                                                                                                                                                          |
| **Observability**                    | `@sentry/nextjs` (deferred idle boot + `/monitoring` tunnel), live `/api/status`, and real-time Telegram Bot notifications for inquiries & deploys                                                                                                                                                                                                                                           |
| **Testing & CI/CD**                  | ESLint `9`, Prettier, Commitlint, **18+ Node unit & security tests** (`crypto/TOTP`, NIST password policy, SSRF guard, rate limiter, bilingual seed & analytics allowlist), plus **zero-bloat Headless Chrome CDP E2E smoke suite** in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) and manual release workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) |
| **Live Lighthouse (`bobogeng.com`)** | Desktop Performance **95**, Accessibility **100**, SEO **100**, CLS **0**                                                                                                                                                                                                                                                                                                                    |

---

## `04 //` Project Structure

```text
me/
├── .github/workflows/
│   ├── ci.yml                         # ESLint, 18+ unit tests, tsc, Next.js build & Headless Chrome E2E
│   └── deploy.yml                     # Manual dispatch production deploy + live E2E verification
├── app/
│   ├── admin/                         # Protected Admin CMS v2 + TOTP 2FA login flow
│   ├── api/                           # Admin CRUD, R2 media upload, /api/cv (EN/ID), /api/contact,
│   │                                  # /api/telemetry (cookie-free), /api/status (live health JSON)
│   ├── notes/                         # Engineering Notes index, [slug] reader UX + dynamic OG/Twitter
│   ├── projects/[slug]/               # 20 SSG bilingual case studies + architecture diagrams + OG cards
│   ├── resume/                        # Printable bilingual A4 dossier + OG/Twitter card
│   ├── uses/                          # Workstation & toolchain spec (/uses) + OG/Twitter card
│   ├── status/                        # Live infrastructure telemetry (/status) + OG/Twitter card
│   ├── rss.xml/route.ts               # Valid RSS 2.0 feed for Engineering Notes
│   ├── llms.txt/route.ts              # Machine-readable portfolio & notes summary for AI agents
│   └── page.tsx                       # Bilingual ISR homepage (Hero, About, Projects, Careers, Footer)
├── components/
│   ├── admin/                         # Admin Console (Inquiries, Analytics, Projects, NDA, Careers, Notes, Security)
│   ├── i18n/                          # Static-ISR-safe EN/ID LocaleProvider (<T>, <BiText>, LocaleToggle)
│   ├── notes/                         # Reading progress bar, TOC, share bar, code-copy button
│   ├── retro/                         # Amber CRT primitives, forms, media bay, architecture diagram, telemetry
│   └── sections/                      # Hero, About, Projects, Careers, ProjectDetailView, Footer
├── lib/
│   ├── analytics/                     # Path allowlist & daily PostgreSQL telemetry aggregator
│   ├── auth/                          # scrypt hashing, sessions, RFC 6238 TOTP, NIST password policy
│   ├── content/                       # Typed schema, bilingual seed, notes seed, architecture blueprints, repository
│   ├── db/                            # Connection pool & idempotent schema bootstrapper
│   ├── notifications/                 # Telegram Bot ops alerting
│   ├── security/                      # Sliding-window rate limiter & SSRF webhook guard
│   ├── status/                        # Live PostgreSQL, R2 & backup restore-drill health collector
│   ├── storage/                       # Cloudflare R2 S3-compatible uploader + Sharp WebP pipeline
│   └── cv-pdf.ts                      # Pure-Node pdf-lib EN/ID ATS CV generator
├── tests/                             # Unit, security, bilingual coverage & Headless Chrome CDP E2E suite
└── Dockerfile                         # Multi-stage non-root Node 22 standalone production image
```

---

## `05 //` Local Development & Verification

**Prerequisites:** Node.js `22+`, `pnpm 12+`, and Chrome/Edge (for E2E smoke tests). Works out-of-the-box without PostgreSQL (gracefully falling back to built-in seed datasets); set `DATABASE_URL` in `.env.local` to enable Admin CMS persistence and first-party analytics locally.

```bash
# 1. Install dependencies
pnpm install

# 2. Start local Turbopack dev server (http://localhost:3000)
pnpm dev

# 3. Full quality gate (format, lint, unit/security tests, typecheck, production build)
pnpm format
pnpm lint
pnpm test
pnpm exec tsc --noEmit
pnpm build

# 4. Run Headless Chrome CDP E2E smoke suite against a running server
E2E_BASE_URL=http://127.0.0.1:3099 pnpm test:e2e
```

---

## `06 //` License & Attribution

© 2026 **Irsal Fathi Farhat, S. Kom. (`Bobogeng`)** — Depok, West Java, Indonesia (`UTC+7`).
Portfolio copy, personal photography, and bespoke brand marks are reserved; feel free to inspect the architecture and implementation patterns for learning.
