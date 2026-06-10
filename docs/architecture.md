# Architecture

> **Last Updated:** 2026-05-31
> **Next.js Version:** 16.x | **React:** 19.x | **Tailwind CSS:** v4

---

## Executive Summary

This application is a **Next.js 16** web application built with the **App Router**, leveraging React 19 Server Components, Server Actions, and Tailwind CSS v4. The architecture prioritizes server-side rendering by default, streaming, progressive enhancement, and type safety through TypeScript. Every route is a Server Component unless explicitly marked with `'use client'`.

---

## Technology Stack

| Layer           | Technology              | Version | Purpose                          |
| --------------- | ----------------------- | ------- | -------------------------------- |
| Framework       | Next.js                 | 16.x    | Full-stack React framework       |
| UI Library      | React                   | 19.x    | Component-based UI               |
| Language        | TypeScript              | 5.x     | Type safety                      |
| Styling         | Tailwind CSS            | 4.x     | Utility-first CSS (PostCSS)      |
| Package Manager | pnpm                    | 9.x+    | Fast, disk-efficient installs    |
| Linting         | ESLint                  | 9.x     | Code quality                     |
| Fonts           | Geist Sans / Geist Mono | —       | Optimized via `next/font/google` |

---

## High-Level Architecture

```mermaid
graph TB
    subgraph Client["Client (Browser)"]
        UI["React 19 UI"]
        CC["Client Components<br/>'use client'"]
    end

    subgraph Server["Next.js Server"]
        RSC["Server Components<br/>(default)"]
        SA["Server Actions<br/>'use server'"]
        RH["Route Handlers<br/>app/api/"]
        MW["Middleware<br/>middleware.ts"]
    end

    subgraph Data["Data Layer"]
        DB["Database / ORM"]
        EXT["External APIs"]
        CACHE["Next.js Cache<br/>(fetch, 'use cache')"]
    end

    UI --> CC
    CC -->|form action / invoke| SA
    RSC -->|async fetch| DB
    RSC -->|async fetch| EXT
    SA -->|mutate| DB
    SA -->|revalidatePath/tag| CACHE
    RH -->|GET/POST| DB
    RH -->|GET/POST| EXT
    MW -->|request intercept| RSC
    MW -->|request intercept| RH

    RSC -->|render| CC
    RSC -->|render| UI
```

---

## Folder Structure

```
project-root/
├── app/                      # App Router — routes, layouts, pages
│   ├── (auth)/               # Route group — auth pages (no URL segment)
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── layout.tsx        # Auth-specific layout
│   ├── (dashboard)/          # Route group — authenticated pages
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── settings/
│   │   │   └── page.tsx
│   │   └── layout.tsx        # Dashboard layout with nav
│   ├── api/                  # Route Handlers (REST endpoints)
│   │   └── health/
│   │       └── route.ts
│   ├── layout.tsx            # Root layout (required)
│   ├── page.tsx              # Home page (/)
│   ├── loading.tsx           # Root loading UI
│   ├── error.tsx             # Root error boundary
│   ├── not-found.tsx         # 404 page
│   └── globals.css           # Global styles + Tailwind
├── components/               # Shared React components
│   ├── ui/                   # Primitive UI components (Button, Card, etc.)
│   └── forms/                # Form-related components
├── lib/                      # Shared utilities and helpers
│   ├── db.ts                 # Database client / ORM
│   ├── auth.ts               # Authentication utilities
│   └── utils.ts              # General utility functions
├── hooks/                    # Custom React hooks
├── types/                    # Shared TypeScript types/interfaces
├── public/                   # Static assets served at /
├── docs/                     # Project documentation
├── middleware.ts              # Next.js middleware (auth, redirects)
├── next.config.ts            # Next.js configuration
├── postcss.config.mjs        # PostCSS + Tailwind v4
├── eslint.config.mjs         # ESLint flat config
├── tsconfig.json             # TypeScript configuration
├── package.json
└── pnpm-workspace.yaml
```

### Key Conventions

| Path                   | Purpose                                               |
| ---------------------- | ----------------------------------------------------- |
| `app/**/page.tsx`      | Route page — must be default export                   |
| `app/**/layout.tsx`    | Shared layout — wraps all pages in that segment       |
| `app/**/loading.tsx`   | Suspense fallback while the page loads                |
| `app/**/error.tsx`     | Error boundary — **must** be a Client Component       |
| `app/**/not-found.tsx` | 404 UI for that segment                               |
| `app/api/**/route.ts`  | Route Handler — exports GET, POST, PUT, DELETE, etc.  |
| `middleware.ts`        | Runs before every request (auth, redirects, headers)  |
| `(groupName)/`         | Route group — groups routes without affecting the URL |

---

## App Router Architecture

### Routing Model

Next.js 16 uses **file-system routing** within the `app/` directory. Folders define route segments; special files (`page.tsx`, `layout.tsx`, etc.) define the behavior at each segment.

```mermaid
graph LR
    A["app/layout.tsx<br/>(Root Layout)"] --> B["app/page.tsx<br/>(Home /)"]
    A --> C["app/(dashboard)/layout.tsx"]
    C --> D["app/(dashboard)/dashboard/page.tsx<br/>/dashboard"]
    C --> E["app/(dashboard)/settings/page.tsx<br/>/settings"]
    A --> F["app/(auth)/layout.tsx"]
    F --> G["app/(auth)/login/page.tsx<br/>/login"]
```

### Layouts

Layouts wrap pages and persist across navigation (no re-render). The **root layout** (`app/layout.tsx`) is required and must contain `<html>` and `<body>`.

```tsx
// app/layout.tsx — Root Layout (Server Component by default)
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "My App",
  description: "Description here",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
```

### Templates

Unlike layouts, **templates** (`template.tsx`) re-render on navigation. Use them when you need fresh state on each visit (e.g., animations, tracking).

---

## Server Components vs Client Components

### Decision Flow

```mermaid
flowchart TD
    A[Need a component?] --> B{Interactivity?}
    B -->|No| C[Server Component<br/>default — no directive needed]
    B -->|Yes| D{Need browser APIs?}
    D -->|Yes| E['use client'<br/>Client Component]
    D -->|No| F{Can server handle it?}
    F -->|Yes| C
    F -->|No| E
```

### Rules

| Aspect                  | Server Component (default)    | Client Component (`'use client'`) |
| ----------------------- | ----------------------------- | --------------------------------- |
| Runs on                 | Server only                   | Server (SSR) + Client             |
| Async / await           | Yes                           | No                                |
| `useState`, `useEffect` | No                            | Yes                               |
| Browser APIs            | No                            | Yes                               |
| `fetch` directly        | Yes                           | Yes (but runs on client)          |
| Import other components | Server or Client              | Client only                       |
| Serialize to client     | Props must be serializable    | N/A                               |
| Best for                | Data fetching, static content | Interactivity, event handlers     |

### Example: Server Component (data fetching)

```tsx
// app/dashboard/page.tsx — Server Component (default)
export default async function DashboardPage() {
  const data = await fetch("https://api.example.com/stats", {
    next: { revalidate: 60 }, // Revalidate every 60 seconds
  });
  const stats = await data.json();

  return (
    <div>
      <h1>Dashboard</h1>
      <StatsCard stats={stats} />
    </div>
  );
}
```

### Example: Client Component (interactivity)

```tsx
// components/counter.tsx
"use client";

import { useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}
```

### Composition Pattern

Server Components can import and render Client Components. Pass server-fetched data as serializable props:

```tsx
// app/dashboard/page.tsx — Server Component
import { InteractiveChart } from "@/components/interactive-chart";

export default async function Page() {
  const data = await fetchChartData(); // Runs on the server
  return <InteractiveChart data={data} />; // Passes data to client component
}
```

---

## Data Fetching Strategy

### Principles

1. **Fetch on the server** — Server Components can be `async` and `await` data directly.
2. **No `getServerSideProps` / `getStaticProps`** — Those are Pages Router APIs. Use `fetch()` with cache options.
3. **Automatic deduplication** — Next.js deduplicates identical `fetch` requests in the same render pass.

### Cache Strategies

```tsx
// Static — cached indefinitely (default for fetch)
const data = await fetch("https://api.example.com/data");

// Equivalent to force-cache (explicit)
const data = await fetch("https://api.example.com/data", { cache: "force-cache" });

// Dynamic — refetched on every request
const data = await fetch("https://api.example.com/data", { cache: "no-store" });

// Time-based revalidation — refresh every 60 seconds
const data = await fetch("https://api.example.com/data", {
  next: { revalidate: 60 },
});

// Tag-based revalidation — invalidate on demand
const data = await fetch("https://api.example.com/data", {
  next: { tags: ["posts"] },
});
```

### When to Use Which

| Strategy         | Use Case                              | Cache Option              |
| ---------------- | ------------------------------------- | ------------------------- |
| Static (default) | Content that rarely changes           | `force-cache` or omit     |
| Dynamic          | Real-time data, user-specific content | `no-store`                |
| Time-based       | Content that updates on a schedule    | `next: { revalidate: N }` |
| On-demand        | Content that updates after a mutation | `next: { tags: [...] }`   |

---

## Server Actions Strategy

Server Actions are async functions that run on the server, defined with the `'use server'` directive. They handle form submissions and mutations.

### File-Level Server Actions

```ts
// app/posts/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createPost(formData: FormData) {
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;

  // Validate
  if (!title || !content) {
    throw new Error("Title and content are required");
  }

  // Mutate
  await db.post.create({ data: { title, content } });

  // Revalidate and redirect
  revalidatePath("/posts");
  redirect("/posts");
}

export async function deletePost(id: string) {
  await db.post.delete({ where: { id } });
  revalidatePath("/posts");
}
```

### Using with Forms

```tsx
// app/posts/new/page.tsx
import Form from "next/form";
import { createPost } from "../actions";

export default function NewPostPage() {
  return (
    <Form action={createPost}>
      <input name="title" type="text" required />
      <textarea name="content" required />
      <button type="submit">Create Post</button>
    </Form>
  );
}
```

### Using in Client Components

```tsx
// components/delete-button.tsx
"use client";

import { deletePost } from "@/app/posts/actions";

export function DeleteButton({ id }: { id: string }) {
  return (
    <button
      onClick={async () => {
        await deletePost(id);
      }}
    >
      Delete
    </button>
  );
}
```

### Security Considerations

- **Always validate input** — Server Actions are public API endpoints.
- **Authenticate first** — Verify the session before mutating.
- **Use `unauthorized()`** — Return a proper 401 when unauthenticated.

```ts
"use server";

import { verifySession } from "@/lib/auth";
import { unauthorized } from "next/navigation";

export async function updateProfile(data: FormData) {
  const session = await verifySession();
  if (!session) {
    unauthorized(); // Returns 401
  }
  // Proceed with mutation
}
```

---

## State Management Strategy

| State Type           | Recommended Approach              | Example                     |
| -------------------- | --------------------------------- | --------------------------- |
| Server state         | Server Components + `fetch`       | `async function Page()`     |
| Form state           | Server Actions + `useActionState` | `formAction={serverAction}` |
| URL state            | `useSearchParams`, `useRouter`    | Filters, pagination         |
| Client-only UI state | `useState`, `useReducer`          | Toggles, modals             |
| Shared client state  | React Context                     | Theme, locale               |
| Complex client state | Zustand, Jotai (optional)         | Complex client-side apps    |

### Rule of Thumb

**Prefer the server.** If data can be fetched on the server, don't duplicate it in client state. Use URL search params for state that should be shareable/bookmarkable.

---

## Authentication & Authorization

### Architecture

```mermaid
sequenceDiagram
    participant Browser
    participant Middleware
    participant Server
    participant AuthProvider

    Browser->>Middleware: Request
    Middleware->>AuthProvider: Check session
    alt Session valid
        Middleware->>Server: Continue
        Server->>Browser: Response
    else No session
        Middleware->>Browser: Redirect to /login
    end
```

### Middleware Protection

```ts
// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const session = request.cookies.get("session-token");

  // Protect dashboard routes
  if (request.nextUrl.pathname.startsWith("/dashboard")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/settings/:path*"],
};
```

### Server-Side Auth Checks

Always re-verify authentication on the server, even if middleware checks exist (defense in depth):

```ts
// In Server Actions
"use server";
import { verifySession } from "@/lib/auth";
import { unauthorized } from "next/navigation";

export async function sensitiveAction() {
  const session = await verifySession();
  if (!session) unauthorized();
  // ...
}

// In Route Handlers
export async function GET() {
  const session = await verifySession();
  if (!session) return new Response(null, { status: 401 });
  if (session.user.role !== "admin") return new Response(null, { status: 403 });
  // ...
}
```

---

## API Integration Pattern

### Route Handlers

Route Handlers in `app/api/` replace the Pages Router `pages/api/` pattern:

```ts
// app/api/health/route.ts
export async function GET() {
  return Response.json({ status: "ok" });
}
```

### External API Client

Centralize external API calls in `lib/`:

```ts
// lib/api-client.ts
const API_BASE = process.env.API_BASE_URL ?? "https://api.example.com";

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json() as Promise<T>;
}
```

---

## Caching & Revalidation Strategy

### Overview

```mermaid
flowchart LR
    Request[Incoming Request] --> Cache{Cache exists?}
    Cache -->|Yes + fresh| Response[Return cached response]
    Cache -->|Yes + stale| Revalidate[Revalidate in background]
    Cache -->|No| Fetch[Fetch from source]
    Fetch --> Store[Store in cache]
    Store --> Response
    Revalidate --> Response
```

### Revalidation Methods

| Method     | API                             | Use Case                         |
| ---------- | ------------------------------- | -------------------------------- |
| Time-based | `next: { revalidate: N }`       | Content updates on a schedule    |
| Path-based | `revalidatePath('/path')`       | After a specific page mutation   |
| Tag-based  | `revalidateTag('tag')`          | After a category of data changes |
| Full       | `revalidatePath('/', 'layout')` | Clear all caches                 |

### `'use cache'` Directive

Next.js 16 introduces the `'use cache'` directive for caching entire component or function outputs:

```tsx
// Cached component — output is cached and served from cache
async function ProductList() {
  "use cache";
  const products = await fetchProducts();
  return (
    <ul>
      {products.map((p) => (
        <li key={p.id}>{p.name}</li>
      ))}
    </ul>
  );
}
```

---

## Error Handling Strategy

### Error Hierarchy

```mermaid
graph TD
    A["error.tsx<br/>(Runtime errors in segment)"] --> B["not-found.tsx<br/>(404 — resource not found)"]
    C["global-error.tsx<br/>(Errors in root layout)"]
    D["Route Handler try/catch<br/>(API errors)"]
```

### Implementation

```tsx
// app/error.tsx — Must be a Client Component
"use client";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <div>
      <h2>Something went wrong!</h2>
      <p>{error.message}</p>
      <button onClick={() => unstable_retry()}>Try again</button>
    </div>
  );
}
```

```tsx
// app/not-found.tsx
export default function NotFound() {
  return (
    <div>
      <h1>404 — Page Not Found</h1>
    </div>
  );
}
```

### Guidelines

- `error.tsx` catches runtime errors within its segment and all children.
- `global-error.tsx` catches errors in the root layout (replaces the entire page).
- `notFound()` throws a 404 that `not-found.tsx` catches.
- **Call `notFound()` before any Suspense boundary** to return a proper 404 HTTP status.
- Use `error.digest` to correlate with server-side logs.

---

## Logging & Monitoring Strategy

### Server-Side Logging

```ts
// lib/logger.ts
export const logger = {
  error(message: string, error?: unknown) {
    console.error(`[ERROR] ${message}`, error);
    // In production, send to monitoring service (Sentry, Datadog, etc.)
  },
  warn(message: string, data?: unknown) {
    console.warn(`[WARN] ${message}`, data);
  },
  info(message: string, data?: unknown) {
    if (process.env.NODE_ENV === "development") {
      console.log(`[INFO] ${message}`, data);
    }
  },
};
```

### Error Tracking Integration

For production applications, integrate an error tracking service in the root layout or a dedicated instrumentation file:

```ts
// instrumentation.ts (if supported)
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("../sentry.server.config");
  }
}
```

---

## Security Best Practices

### Checklist

| Area                  | Practice                                            |
| --------------------- | --------------------------------------------------- |
| Server Actions        | Always validate and authenticate before mutating    |
| Input validation      | Validate on the server — never trust client input   |
| Auth                  | Re-check on server even after middleware            |
| Secrets               | Use `process.env` — never expose to client          |
| Environment variables | Only `NEXT_PUBLIC_*` prefix is sent to client       |
| Headers               | Configure security headers in `next.config.ts`      |
| CORS                  | Restrict origins in Route Handlers                  |
| XSS                   | React auto-escapes; avoid `dangerouslySetInnerHTML` |
| CSRF                  | Server Actions have built-in CSRF protection        |

### Security Headers Configuration

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
```

---

## Performance Optimization

### Streaming with Suspense

Use `loading.tsx` or `<Suspense>` boundaries to stream pages progressively:

```tsx
// app/dashboard/page.tsx
import { Suspense } from "react";

export default function DashboardPage() {
  return (
    <div>
      <h1>Dashboard</h1>
      <Suspense fallback={<p>Loading stats...</p>}>
        <Stats /> {/* Async Server Component */}
      </Suspense>
      <Suspense fallback={<p>Loading recent activity...</p>}>
        <RecentActivity /> {/* Async Server Component */}
      </Suspense>
    </div>
  );
}
```

### Font Optimization

Use `next/font` to automatically optimize fonts (no layout shift, self-hosted):

```tsx
import { Geist } from "next/font/google";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});
```

### Image Optimization

Use `next/image` for automatic optimization, lazy loading, and responsive sizing:

```tsx
import Image from "next/image";

<Image
  src="/hero.jpg"
  alt="Hero image"
  width={1200}
  height={600}
  priority // For above-the-fold images
/>;
```

### Performance Checklist

| Technique          | Implementation                                  |
| ------------------ | ----------------------------------------------- |
| Streaming          | `<Suspense>` + `loading.tsx`                    |
| Font optimization  | `next/font/google` or `next/font/local`         |
| Image optimization | `next/image` with `priority` for LCP images     |
| Code splitting     | Automatic via App Router dynamic imports        |
| Metadata / SEO     | `export const metadata` or `generateMetadata()` |
| Static generation  | `generateStaticParams()` for known routes       |
| Bundle analysis    | `@next/bundle-analyzer`                         |

---

## Scalability Considerations

1. **Server Components reduce client JS** — Ship less JavaScript to the browser.
2. **Streaming** — Don't block the entire page on the slowest data source.
3. **On-demand revalidation** — Scale caching without full rebuilds.
4. **Route Handlers** — Offload to dedicated API services when traffic grows.
5. **Edge runtime** — Use `export const runtime = 'edge'` for low-latency routes.
6. **Database connections** — Use connection pooling (e.g., Prisma with pgbouncer).

---

## Deployment Architecture

### Recommended: Vercel

```mermaid
graph LR
    User[User Request] --> CDN[Vercel Edge CDN]
    CDN --> SSR[Serverless Function]
    SSR --> DB[(Database)]
    SSR --> API[External APIs]
    CDN --> Static[Static Assets<br/>/_next/static/]
```

### Environment Variables

| Prefix          | Available on    | Example                      |
| --------------- | --------------- | ---------------------------- |
| `NEXT_PUBLIC_*` | Server + Client | `NEXT_PUBLIC_API_URL`        |
| No prefix       | Server only     | `DATABASE_URL`, `SECRET_KEY` |

### Build Commands

```bash
pnpm build          # Production build
pnpm start          # Start production server
```

---

## Development Workflow

```bash
# Start development
pnpm dev

# Type checking
pnpm tsc --noEmit        # (add script to package.json if needed)

# Linting
pnpm lint

# Build
pnpm build
```

---

## Architectural Decision Records (ADR)

### ADR-001: App Router over Pages Router

**Context:** Next.js 16 supports both App Router and Pages Router.
**Decision:** Use App Router exclusively.
**Reasoning:** Server Components, streaming, nested layouts, and Server Actions are only available in the App Router. The Pages Router is in maintenance mode.

### ADR-002: Tailwind CSS v4 with PostCSS

**Context:** Tailwind CSS v4 changed its configuration model.
**Decision:** Use `@tailwindcss/postcss` plugin and `@theme inline` directive in CSS.
**Reasoning:** Tailwind v4 drops the `tailwind.config.js` file in favor of CSS-first configuration. This is the official recommended setup for Next.js 16.

### ADR-003: Server Components by Default

**Context:** Every component in the App Router is a Server Component by default.
**Decision:** Only add `'use client'` when truly needed (interactivity, browser APIs).
**Reasoning:** Server Components reduce client-side JavaScript, improve performance, and allow direct data fetching. Overusing Client Components negates these benefits.

### ADR-004: Server Actions over API Routes for Mutations

**Context:** Mutations can be handled via Route Handlers or Server Actions.
**Decision:** Use Server Actions for form submissions and mutations co-located with routes.
**Reasoning:** Server Actions provide progressive enhancement (work without JavaScript), built-in CSRF protection, and tighter integration with `revalidatePath`/`revalidateTag`.
