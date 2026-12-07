# Bobogeng Retro Portfolio Redesign — Design Spec

> **Date:** 2026-12-06
> **Project:** `e:\Github\Bobogeng\me` (Next.js 16 · React 19 · Tailwind CSS v4 · shadcn v4 + `@base-ui/react`)
> **Direction:** Amber CRT Workstation (Anti-Slop Retro-Editorial)

---

## 1. Design Direction (5-Line Brief)

- **Product:** Personal portfolio of Irsal Fathi Farhat (Bobogeng) — Fullstack, Flutter, and Odoo ERP developer — showcasing production engineering work and converting consulting/hiring inquiries.
- **Character:** Tactile, precise, phosphor-warm, quietly playful.
- **World:** 1980s–90s amber-phosphor CRT workstation and printed hardware specification manual (warm carbon surfaces, off-white phosphor ink, `1px` architectural gridlines, ordered Bayer dithering, `#FF6600` amber signal accent).
- **Moments:**
  1. Interactive **WebGL Bayer Noise Dither Shader** (`@paper-design/shaders-react`) as the Hero backdrop, masked calmly behind typography.
  2. **Static 4×4 Bayer-Dithered Portrait** (`public/images/me.JPG`) in About Me and a **Featured Project Viewport** in Projects.
- **Signature:** Crisp `1px` architectural frame hairlines with `9px` corner crosshair registration marks (`+`), tabular `Geist Mono` section indices (`01`–`04`), and the animated Bobogeng `GhostIcon`.

---

## 2. Visual System & Design Tokens

### 2.1 Dark-First Warm Obsidian Palette (`app/globals.css`)

Unifies the theme mismatch in `app/globals.css` by setting dark warm-obsidian tokens directly on `:root` (keeping `.dark` aligned). Every text/surface pair meets or exceeds WCAG AA (≥ 4.5:1 for body text, ≥ 3:1 for large display/icons).

| Token                | Value                       | Role                                                                              | Contrast vs `#11100E`      |
| -------------------- | --------------------------- | --------------------------------------------------------------------------------- | -------------------------- |
| `--surface-deep`     | `#0B0A09`                   | Top bar, footer floor, recessed code/preview frames                               | —                          |
| `--background`       | `#11100E`                   | Primary page canvas                                                               | —                          |
| `--card`             | `#181614`                   | Cards, ledger panels, spec rows                                                   | —                          |
| `--surface-raised`   | `#221F1C`                   | Active rows, secondary buttons, hover steps                                       | —                          |
| `--border`           | `rgba(239, 233, 222, 0.09)` | Architectural hairlines and section dividers                                      | —                          |
| `--border-strong`    | `rgba(239, 233, 222, 0.18)` | Hover/focus frame outlines                                                        | —                          |
| `--foreground`       | `#EFE9DE`                   | Primary text and headings (warm phosphor paper)                                   | 15.8:1                     |
| `--text-secondary`   | `#AAA296`                   | Body paragraphs, descriptions                                                     | 7.4:1                      |
| `--muted-foreground` | `#8A8378`                   | Indices, timestamps, mono metadata, icons                                         | 5.0:1                      |
| `--accent-orange`    | `#FF6600`                   | Selective signal accent (primary CTA, active indicator, Ghost mark, shader front) | 6.7:1 (with `#11100E` ink) |
| `--status-positive`  | `#4CC38A`                   | Quiet 6px live/shipped indicator dot (no neon pill)                               | —                          |

**Anti-Slop Color Rules:**

- `#FF6600` is restricted to primary actions, active selections, Ghost mascot, and restrained shader ink — never flooded across every border, card title, or footer text.
- Text on `--accent-orange` always uses `#11100E` (`6.7:1` contrast), never white.
- Zero hue gradients, zero gradient text, zero `blur-3xl` background halos, zero neon glows.

### 2.2 Typography (`app/layout.tsx` + `app/globals.css`)

| Role                                 | Font Family                       | Weights            | Scale & Rules                                                                                                                       |
| ------------------------------------ | --------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Display (`--font-display`)**       | `Doto` (`next/font/google`)       | 500, 600           | Hero wordmark (`clamp(3rem, 8vw, 5.5rem)`, `-0.02em`), section titles (`32–40px`, `-0.015em`). Never used for body or small labels. |
| **Interface / Body (`--font-sans`)** | `Geist` (`next/font/google`)      | 400, 500 (max 600) | Subhead `18–20px / 28px`, card titles `20–24px`, body `15px / 24px`, buttons/nav `14px`. Sentence case everywhere.                  |
| **Technical / Meta (`--font-mono`)** | `Geist Mono` (`next/font/google`) | 400, 500           | Indices (`01`), dates (`2024 — Present`), stack tags, coordinates `12px / 16px`, `tabular-nums`, tracking `0` to `+0.01em`.         |

### 2.3 Spacing, Radii, Icons & Motion

- **Grid:** Strict `4px` spacing scale (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96`). Centered `max-w-6xl` (`1152px`) architectural frame with `1px` outer vertical rails (`border-x border-border`) on desktop.
- **Nested Radii:** Panels/cards `12px` (`rounded-xl`), controls/buttons `8px` (`rounded-lg`), compact tags/keycaps `4px` (`rounded-sm`). Chamfered 45° clip-paths are removed in favor of crisp architectural frames and `9px` crosshair ticks (`+`).
- **Icons:** Single set (`lucide-react`), `16px` (`size-4`), stroke `1.5`, inheriting secondary/muted text color, plus existing brand SVGs (`ghost.tsx`, `github.svg`, `linkedin.svg`, `youtube.svg`). Zero emoji in UI.
- **Motion:** Single curve `cubic-bezier(0.22, 1, 0.36, 1)` — `150ms` hover/press (`active:scale-[0.98]`), `350–450ms` entrance fade+rise (`8px`). Explicit properties only (`transition-colors`, `transition-[transform,opacity,border-color]`). Zero `transition-all`, zero `hover:scale` on cards, full `prefers-reduced-motion` compliance.

---

## 3. Architectural Framing & CMS-Ready Content Layer

### 3.1 Three-Zone `SectionFrame` (`components/retro/section-frame.tsx`)

Inspired by the architectural discipline of `OnTable/landing-page`, adapted to Bobogeng's dark Amber CRT palette:

- **Outer Gutters:** Subtle diagonal hatch (`hatch-gutter-dark`, `rgba(239, 233, 222, 0.045)` at `-45deg`, `10px` pitch) marking non-interactive outer margins on wide viewports.
- **Inner Canvas:** Solid warm-obsidian surface (`max-w-6xl` / `1152px`) bounded by continuous `1px` vertical rails (`border-x border-border`) and horizontal section seams (`border-t border-border`).
- **Corner Nodes:** Pixel-centered `9px` crosshair registration marks (`+`) sitting mathematically on the top/bottom rail intersections (`-left-[0.5px] -translate-x-1/2`).
- **Optional CRT Overlay (`components/retro/crt-overlay.tsx`):** Whisper-subtle scanlines (`1px` every `4px` at `2.5%` opacity) + soft edge vignette, toggleable via a compact `CRT` switch in the top bar (defaults subtle ON, zero blur, `pointer-events-none`, honors `prefers-reduced-motion`).

### 3.2 CMS-Ready Content Repository (`lib/content/`)

Designed so a separate Admin Dashboard + Supabase CMS (mirroring `OnTable/admin-dashboard` & `OnTable/landing-page`) can plug in later with **zero UI component changes**:

- **`lib/content/schema.ts`**: Strongly-typed, database-aligned interfaces (`SiteProfile`, `PortfolioProject`, `ProjectCategory`, `CareerEntry`, `SocialLink`, `PortfolioContent`) including `id`, `slug`, `status` (`"published" | "draft"`), `sortOrder`, `featured`, `year`, `credits`, `gallery`, `links`, and `updatedAt` — ready to map 1-to-1 to Supabase tables and future EN/ID localization.
- **`lib/content/seed.ts`**: Local static seed dataset (single source of truth while running standalone without DB keys).
- **`lib/content/repository.ts`**: Async server-side loader (`getPortfolioContent()`, `getPublishedProjects()`, `getPublishedCareers()`, `getSiteProfile()`) called inside Server Component `app/page.tsx`, structured with clear adapter points for future Supabase queries and Next.js cache revalidation tags (`projects`, `careers`, `profile`).
- **Strict Decoupling**: All section components accept serializable typed props only — never importing seed data directly.

---

## 4. Section Architecture (`app/page.tsx`)

Single-page portfolio at `/` with semantic anchor sections (`#top`, `#about`, `#projects`, `#careers`, `#contact`), keeping and refining the existing fullscreen `Navbar` drawer.

### 4.1 Header & Fullscreen Navigation (`components/navbar.tsx`, `components/nav-menu-content.tsx`)

- **Fixed Top Bar (`h-16`):** `bg-background/85 backdrop-blur-sm border-b border-border`.
  - Left: Animated `GhostIcon` (`#FF6600`) + `Bobogeng` link (`#top`).
  - Center (`hidden md:flex`): Quiet inline section links (`01 About`, `02 Projects`, `03 Careers`, `04 Contact`) with active section state driven by `IntersectionObserver`.
  - Right: Existing `LiquidButton` drawer trigger styled to match the warm hairline border and `8px` control radius.
- **Fullscreen Drawer (`NavMenuContent`):**
  - Preserves the signature 2-column floating studio photography (`home.png`, `about.png`, `projects.png`, `contact.png`), `WavySplitText`, and `RollingText`.
  - Updates routes to smooth-scroll anchors (`/#top`, `/#about`, `/#projects`, `/#careers`, `/#contact`).
  - Updates social links from `#` to real URLs (`github.com/Bobogeng`, `linkedin.com/in/irsal-fathi-farhat`, `youtube.com/@Bobogeng`).
  - Replaces `transition-all` with explicit `transition-[transform,opacity]` and respects `prefers-reduced-motion`.

### 4.2 Hero (`components/sections/hero-section.tsx` + `components/retro/dither-backdrop.tsx`)

- Full-viewport composed hero (`min-h-[calc(100svh-4rem)] mt-16 flex flex-col justify-between`).
- **WebGL Noise Dither Shader (`DitherBackdrop`):**
  - Uses `<Dithering />` from `@paper-design/shaders-react` (`type="4x4"`, `shape="simplex"`, `size={2.5}`, `scale={0.85}`, `colorBack="#11100E"`, `colorFront="#FF6600"`, controlled opacity `0.32`).
  - Wrapped in `"use client"` with radial vignette masking centered behind the text block so copy sits on calm dark space.
  - Auto-pauses (`speed={0}`) when out of viewport via `IntersectionObserver` and freezes permanently under `prefers-reduced-motion`.
  - Includes a lightweight static CSS dot-grid fallback while mounting or if WebGL is unavailable.
- **Center Copy Block:**
  - Quiet live availability line: `6px` `#4CC38A` dot + mono `Available for fullstack & ERP consulting · Indonesia`.
  - `Doto` display wordmark: `BOBOGENG` (`#EFE9DE`).
  - Subhead (`Geist`, `18–20px`, `#AAA296`, `max-w-xl`): _"From business requirements to production deployment — building web, Flutter mobile, and Odoo ERP systems."_
  - Two actions (`h-11 px-5 rounded-lg`): Primary `View projects` (`bg-accent-orange text-background` with subtle `inset 0 1px 0 rgba(255,255,255,0.2)`) and Secondary `Get in touch` (`bg-surface-raised border border-border-strong text-foreground`).
- **Bottom Telemetry Bar:**
  - Left: Compact brand mark (`GhostIcon` + `bobogeng.dev`).
  - Right: Social links (`GitHub`, `LinkedIn`, `YouTube`) with `RollingText` + quiet scroll anchor `01 ↓`.

### 4.3 Section `01` — About Me (`components/sections/about-section.tsx` + `components/retro/dithered-portrait.tsx`)

- Asymmetric 12-column grid (`lg:col-span-7` bio + spec ledger, `lg:col-span-5` dithered portrait).
- **Bio & Spec Ledger:**
  - Mono index `01 / About` + `Doto` heading `About`.
  - Two readable paragraphs introducing Irsal Fathi Farhat, specializing in Flutter, Laravel, Next.js, and Odoo ERP.
  - Structured 3-row hairline ledger replacing floating chips: `Focus`, `Core stack`, and `Location / TZ`.
- **Static Bayer-Dithered Portrait (`DitheredPortrait`):**
  - Renders `public/images/me.JPG` **once on load** onto an HTML `<canvas>` (DPR capped at 2, zero animation loop) using a 4×4 Bayer threshold matrix quantized to warm-carbon + phosphor-paper tones, with a clean smooth hover reveal to monochrome photography.
  - Framed in a `1px` architectural bezel with corner `+` ticks and mono footer bar (`irsal_fathi.raw · 4×4 bayer`).

### 4.4 Section `02` — Projects (`components/sections/projects-section.tsx`)

- Header with `02 / Projects`, `Doto` heading `Projects`, and `@base-ui/react/tabs` (`components/ui/tabs.tsx`) category filter (`All`, `Web`, `Mobile`, `ERP`, `Tools`) with active `#FF6600` indicator.
- **Varied Layout Rhythm:**
  - **Featured Project Spotlight (top):** Full-width 12-column split card featuring a clean retro viewport preview frame on the left (structured UI preview or studio visual in warm palette — never a flat orange placeholder box) and metadata/copy/actions on the right.
  - **Secondary Projects Grid (below):** 2-column architectural grid (`grid-cols-1 md:grid-cols-2`), consistent `24px` padding, quiet `6px` status dot + mono status label (`Shipped` / `In production`), stack mono tags, concise 2-line description, and clean action links (`Live ↗`, `Source`).

### 4.5 Section `03` — Careers (`components/sections/careers-section.tsx`)

- **Vertical Interactive Retro Ledger** built on `@base-ui/react/tabs` (`orientation="vertical"` on desktop, full keyboard arrow-key navigation):
  - **Left Rail (`lg:col-span-4`):** Chronological role selector rows showing tabular date range (`2024 — Present`), company name, and role title; active item shows subtle raised surface (`--surface-raised`) and a `2px` `#FF6600` left accent bar.
  - **Right Detail Panel (`lg:col-span-8`):** Role header, employment type & location, achievement bullets with generous line height, `Key projects` list, and compact `4px`-radius mono tech stack tags.
  - **Mobile (`< lg`):** Renders as clean stacked vertical ledger cards (no horizontal scroll trap).

### 4.6 Section `04` — Footer & Contact (`components/sections/footer-section.tsx`)

- Deep warm obsidian (`#0B0A09`) separated by `1px` top hairline.
- 3-column architectural layout:
  1. Brand block: `GhostIcon` + `BOBOGENG`, copyright `Irsal Fathi Farhat · © 2026`, and interactive `Copy email` button (inline clipboard feedback).
  2. Availability note: Clear consulting/project availability copy in secondary/primary warm ink.
  3. Contact links: 4 hairline-divided rows (`isalfathifarhat@gmail.com`, `GitHub / @Bobogeng`, `LinkedIn / irsal-fathi-farhat`, `YouTube / @Bobogeng`) using `RollingText` and `ArrowUpRight` (`16px`, stroke `1.5`).

---

## 5. File & Module Structure

```text
me/
├── app/
│   ├── globals.css                      # Warm obsidian tokens, Doto/Geist/Geist Mono theme, hatch-gutter-dark, reduced-motion
│   ├── layout.tsx                       # Load Doto + Geist + Geist_Mono, CrtProvider, skip link, metadata
│   └── page.tsx                         # Async Server Component: awaits getPortfolioContent() & composes sections
├── components/
│   ├── navbar.tsx                       # Fixed quiet top bar + active section indicator + CRT toggle + LiquidButton drawer
│   ├── nav-menu-content.tsx             # Refined anchors, real social links, explicit transitions
│   ├── retro/
│   │   ├── crt-provider.tsx             # Toggleable whisper-subtle CRT scanline + vignette overlay context
│   │   ├── section-frame.tsx            # 3-zone hatched gutter container with 1px rails & corner '+' ticks
│   │   ├── dither-backdrop.tsx          # Client wrapper for @paper-design/shaders-react <Dithering />
│   │   └── dithered-portrait.tsx        # One-shot canvas 4×4 Bayer dithering for me.JPG
│   └── sections/
│       ├── hero-section.tsx
│       ├── about-section.tsx
│       ├── projects-section.tsx
│       ├── careers-section.tsx
│       └── footer-section.tsx
└── lib/
    └── content/
        ├── schema.ts                    # CMS/Supabase-aligned TypeScript interfaces (id, slug, status, sortOrder, etc.)
        ├── seed.ts                      # Structured starter data (single source of truth before CMS hookup)
        └── repository.ts                # Async content loader (swap to Supabase + revalidateTag later with zero UI edits)
```

**New Dependency (1 package only):**

- `@paper-design/shaders-react` (installed via `pnpm add @paper-design/shaders-react`).

---

## 6. Verification Plan

1. `pnpm lint` and `pnpm build` pass with zero TypeScript or ESLint errors.
2. Visual inspection in browser (desktop `1440×900` + mobile `390×844`) verifying:
   - WebGL Noise Dither Shader renders smoothly in Hero and pauses offscreen.
   - `me.JPG` renders with crisp 4×4 Bayer dithering and clean hover state.
   - Category tabs in Projects and vertical Career ledger switch cleanly via mouse and keyboard.
   - Contrast, alignment, spacing (4px scale), and fullscreen Navbar drawer all work seamlessly.
   - Full `anti-ui-slop` and `unslop` checklist pass.
