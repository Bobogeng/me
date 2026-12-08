<div align="center">

<a href="https://bobogeng.com">
  <img src="./docs/assets/hero-banner.webp" alt="Bobogeng — Irsal Fathi Farhat | Amber CRT Workstation Portfolio" width="1000" height="525" />
</a>

<br />

# BOBOGENG // `bobogeng.com`

**Amber CRT Workstation Portfolio & Engineering Case-Study Archive of Irsal Fathi Farhat, S. Kom.**

[![Live Site](https://img.shields.io/badge/LIVE-bobogeng.com-FF6600?style=flat-square&labelColor=181614)](https://bobogeng.com)
[![Next.js](https://img.shields.io/badge/Next.js-16.2.6-F5F0E6?style=flat-square&labelColor=181614)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.4-F5F0E6?style=flat-square&labelColor=181614)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-F5F0E6?style=flat-square&labelColor=181614)](https://tailwindcss.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-F5F0E6?style=flat-square&labelColor=181614)](https://www.typescriptlang.org)
[![Docker](https://img.shields.io/badge/Docker-Standalone-4CC38A?style=flat-square&labelColor=181614)](./Dockerfile)

</div>

---

## `01 //` Overview & Design System

Source repository for **[bobogeng.com](https://bobogeng.com)** — a tactile, dark-first **Amber CRT Workstation** portfolio inspired by industrial hardware instruments (Braun / Teenage Engineering), pairing high-contrast warm obsidian surfaces with disciplined signal-orange telemetry.

| Token             | Hex       | Role                                           |
| :---------------- | :-------- | :--------------------------------------------- |
| `surface-deep`    | `#0B0A09` | Recessed bezels, monitor viewports, tick rules |
| `background`      | `#11100E` | Primary chassis canvas                         |
| `card`            | `#181614` | Chamfered hardware panels (`RetroPanel`)       |
| `foreground`      | `#F5F0E6` | Warm phosphor primary copy                     |
| `accent-orange`   | `#FF6600` | Signal indicators, active states, primary CTAs |
| `status-positive` | `#4CC38A` | Live production & shipped status diodes        |

**Typography:** Local variable [`Doto`](./app/fonts/Doto-Variable.woff2) dot-matrix display paired with `Geist` body and `Geist Mono` tabular telemetry via `next/font`.

---

## `02 //` Key Engineering Highlights

- **69 Prerendered Static Routes (`SSG`)**: Home showcase, 20 full engineering case studies (`/projects/[slug]`), 4 NDA enterprise dossiers, plus 40 prerendered OpenGraph & Twitter image routes.
- **Twin-Window Hardware Previews & Broken-CRT Carousel**: Uncropped portrait/landscape staggered hardware windows (`ProjectMediaBay`), 8-band retro CRT glitch transitions (`ProjectScreenCarousel`) with `@number-flow/react` countdowns and smooth hover rewind, plus a full-screen zoom/pan lightbox (`RetroImageViewer`).
- **Tactical Satcom Navigation Sheet**: Full-screen dual-pane sheet menu (`NavMenuContent`) powered by a custom WebGL2 procedural 18-level contour topography shader (`TopographyCanvas`) with stationary pinned elevation zones anchored to all 5 waypoints and full keyboard navigation.
- **Custom Satori OpenGraph & Twitter Cards**: Dynamic `1200×630` PNG generators ([`app/opengraph-image.tsx`](./app/opengraph-image.tsx) & [`app/projects/[slug]/opengraph-image.tsx`](./app/projects/%5Bslug%5D/opengraph-image.tsx)) featuring a real Simplex + Bayer 4×4 graphite backdrop, auto-adapting portrait/landscape twin windows, Satori-safe SVG scanlines, and bundled local WOFF fonts.
- **Instant Prev/Next Prefetch & Native Ruler Loader**: Proactive adjacent-route prefetching (`AdjacentProjectsNav`) paired with Next.js 16 `useLinkStatus()` that illuminates `RetroPanel`'s existing bottom micro-ruler (`footerRule`) directly without extra chrome.
- **Signal-Acquisition Image Loaders & Route Suspense**: Unified Amber CRT image loading states (`RetroMediaLoader`) with SSR-cached hydration guards and a route-level Suspense skeleton ([`app/projects/[slug]/loading.tsx`](./app/projects/%5Bslug%5D/loading.tsx)).
- **SEO & Observability**: Structured JSON-LD (`lib/seo.ts`), dynamic `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, security headers, and `@sentry/nextjs` with a first-party `/monitoring` tunnel route.

---

## `03 //` Tech Stack

| Layer                   | Technology                                                                                                                     |
| :---------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| **Framework & Runtime** | Next.js `16.2.6` (App Router, Turbopack, Standalone Output), React `19.2.4`, TypeScript `5`                                    |
| **Styling & Motion**    | Tailwind CSS `v4`, `Motion` `12`, `@number-flow/react`, `@base-ui/react`, `shadcn/ui`                                          |
| **Shaders & Graphics**  | `@paper-design/shaders-react` (Bayer 4×4 Graphite), custom WebGL2 GLSL topography (`TopographyCanvas`), SVGR                   |
| **Observability**       | `@sentry/nextjs` + `@sentry/profiling-node`                                                                                    |
| **Tooling & Quality**   | `pnpm`, ESLint `9` (`eslint-config-next`), Prettier + Tailwind plugin, Husky, `lint-staged`, Commitlint (Conventional Commits) |
| **Deployment**          | Multi-stage Docker (`node:22-slim`) with built-in `/robots.txt` healthcheck behind Cloudflare                                  |

---

## `04 //` Project Structure

```text
me/
├── app/
│   ├── fonts/                         # Bundled Doto-Variable.woff2 display font
│   ├── projects/[slug]/
│   │   ├── page.tsx                   # Static SSG case-study route (20 projects)
│   │   ├── loading.tsx                # Route-level Amber CRT Suspense skeleton
│   │   ├── opengraph-image.tsx        # Twin-window / blueprint 1200×630 OG card
│   │   └── twitter-image.tsx          # Re-exported Twitter summary_large_image card
│   ├── globals.css                    # Warm Obsidian tokens, chamfer geometry, CRT FX
│   ├── layout.tsx                     # Root fonts, metadata, boot shutter, CRT overlay
│   ├── opengraph-image.tsx            # Homepage 1200×630 Amber CRT OG card
│   ├── page.tsx                       # Home viewport (Hero, About, Projects, Careers, Contact)
│   ├── manifest.ts / robots.ts / sitemap.ts
├── components/
│   ├── icons/                         # Brand Ghost mark, retro UI & tech SVG icons
│   ├── retro/                         # Hardware primitives (RetroPanel, RetroButton,
│   │                                  # TopographyCanvas, ProjectMediaBay, ProjectScreenCarousel,
│   │                                  # RetroImageViewer, AdjacentProjectsNav, RetroMediaLoader...)
│   ├── sections/                      # Hero, About, Projects, Careers, ProjectDetailView, Footer
│   ├── nav-menu-content.tsx           # Dual-pane Tactical Satcom navigation sheet
│   └── navbar.tsx                     # Fixed single-row hardware header
├── lib/
│   ├── content/                       # Typed schema, repository layer & single-source seed data
│   ├── og-assets.tsx                  # Satori font loader, Simplex-Bayer PNG & SVG helpers
│   ├── og-fonts/                      # Bundled WOFF fonts for deterministic OG rendering
│   └── seo.ts                         # Metadata & JSON-LD builders
├── public/images/                     # Optimized WebP media + pre-rendered og-front/og-back JPEGs
├── docs/                              # Architecture notes, style guide & design specs
└── Dockerfile                         # Multi-stage standalone production image
```

---

## `05 //` Local Development

**Prerequisites:** Node.js `22+` and `pnpm` (`10+` / `12+`).

```bash
# 1. Install dependencies
pnpm install

# 2. Start local Turbopack dev server (http://localhost:3000)
pnpm dev

# 3. Format, lint, typecheck & run full static production build
pnpm format
pnpm lint
pnpm exec tsc --noEmit
pnpm build

# 4. Serve the production build locally
pnpm start
```

### Available Scripts

| Command       | Description                                                           |
| :------------ | :-------------------------------------------------------------------- |
| `pnpm dev`    | Run Next.js development server                                        |
| `pnpm build`  | Compile production standalone bundle & prerender all 69 static routes |
| `pnpm start`  | Start production server (`next start`)                                |
| `pnpm lint`   | Run ESLint flat config (`eslint`)                                     |
| `pnpm format` | Format codebase with Prettier + Tailwind class sorting                |
| `pnpm icon`   | Generate React components from `public/icons` via SVGR                |

### Environment Variables (Optional)

| Variable                   | Purpose                                          | Default                |
| :------------------------- | :----------------------------------------------- | :--------------------- |
| `NEXT_PUBLIC_SITE_URL`     | Canonical origin for metadata, sitemap & OG URLs | `https://bobogeng.com` |
| `NEXT_PUBLIC_SENTRY_DSN`   | Client & server Sentry DSN                       | _(disabled if unset)_  |
| `SENTRY_AUTH_TOKEN`        | Source map upload during CI/production builds    | _(optional)_           |
| `GOOGLE_SITE_VERIFICATION` | Google Search Console verification meta tag      | _(optional)_           |

---

## `06 //` Production Build (Docker)

The repository ships with a multi-stage standalone [`Dockerfile`](./Dockerfile) running as non-root user `nextjs` on port `3000`:

```bash
docker build -t bobogeng-me:latest \
  --build-arg NEXT_PUBLIC_SITE_URL=https://bobogeng.com \
  .

docker run -d --name bobogeng-me -p 3000:3000 bobogeng-me:latest
```

---

## `07 //` Author & Channels

**Irsal Fathi Farhat, S. Kom. (`@Bobogeng`)** — Fullstack, Flutter, Odoo 19 & Unity Engineer based in Depok, Indonesia (`UTC+7`).

- **Website:** [bobogeng.com](https://bobogeng.com)
- **GitHub:** [github.com/Bobogeng](https://github.com/Bobogeng)
- **LinkedIn:** [linkedin.com/in/irsal-fathi-farhat](https://www.linkedin.com/in/irsal-fathi-farhat)
- **YouTube:** [youtube.com/@b0bogeng](https://www.youtube.com/@b0bogeng)
- **Email:** [irsalfathifarhat@gmail.com](mailto:irsalfathifarhat@gmail.com)
