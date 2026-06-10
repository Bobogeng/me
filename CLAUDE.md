# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
pnpm dev        # Dev server (http://localhost:3000)
pnpm build      # Production build
pnpm start      # Production server
pnpm lint       # ESLint
```

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 (PostCSS) · Geist fonts · pnpm

## Key Facts

- **Tailwind v4**: No `tailwind.config.js` — config is CSS-first via `@theme inline` in `app/globals.css`. CSS variables drive theming (light/dark).
- **App Router only**: No Pages Router. All components are Server Components by default.
- **No tests** configured yet.
- **Docs**: `docs/architecture.md` and `docs/style-guide.md` contain full architecture and coding standards.
