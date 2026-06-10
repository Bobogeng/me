# Engineering Style Guide

> **Last Updated:** 2026-05-31
> **Next.js 16 | React 19 | TypeScript | Tailwind CSS v4 | pnpm**

---

## Table of Contents

1. [Naming Conventions](#naming-conventions)
2. [Folder Organization Rules](#folder-organization-rules)
3. [File Naming Standards](#file-naming-standards)
4. [TypeScript Standards](#typescript-standards)
5. [React Component Standards](#react-component-standards)
6. [Server Component Guidelines](#server-component-guidelines)
7. [Client Component Guidelines](#client-component-guidelines)
8. [Server Action Guidelines](#server-action-guidelines)
9. [API Route Guidelines](#api-route-guidelines)
10. [Data Fetching Guidelines](#data-fetching-guidelines)
11. [State Management Rules](#state-management-rules)
12. [Form Handling Standards](#form-handling-standards)
13. [Validation Standards](#validation-standards)
14. [Error Handling Standards](#error-handling-standards)
15. [Accessibility Requirements](#accessibility-requirements)
16. [Styling Standards](#styling-standards)
17. [Tailwind CSS Best Practices](#tailwind-css-best-practices)
18. [Testing Standards](#testing-standards)
19. [Documentation Standards](#documentation-standards)
20. [Git Commit Standards](#git-commit-standards)
21. [Code Review Checklist](#code-review-checklist)
22. [Performance Checklist](#performance-checklist)
23. [Security Checklist](#security-checklist)

---

## Naming Conventions

| Entity              | Convention              | Example                      |
| ------------------- | ----------------------- | ---------------------------- |
| Files (components)  | kebab-case              | `user-profile.tsx`           |
| Files (utilities)   | kebab-case              | `format-date.ts`             |
| Files (types)       | kebab-case              | `api-types.ts`               |
| Directories         | kebab-case              | `user-profile/`              |
| React components    | PascalCase              | `UserProfile`                |
| Functions           | camelCase               | `getUserById`                |
| Variables           | camelCase               | `isLoading`                  |
| Constants           | SCREAMING_SNAKE         | `MAX_RETRIES`                |
| Types / Interfaces  | PascalCase              | `UserProfile`, `ApiResponse` |
| Enums               | PascalCase              | `UserRole`                   |
| CSS custom props    | kebab-case              | `--color-primary`            |
| Environment vars    | SCREAMING_SNAKE         | `DATABASE_URL`               |
| Route segments      | kebab-case or `[param]` | `user-profile/`, `[id]/`     |
| Server Action files | `actions.ts`            | `app/posts/actions.ts`       |

---

## Folder Organization Rules

### Rule 1: Feature-Colocated Structure

Group related files by feature or route, not by file type:

```
# PREFERRED — Feature-colocated
app/posts/
├── page.tsx              # List page
├── [id]/
│   └── page.tsx          # Detail page
├── actions.ts            # Server Actions for posts
├── components/           # Post-specific components
│   └── post-card.tsx
└── types.ts              # Post types

# AVOID — Type-based grouping
components/
├── PostCard.tsx
├── PostList.tsx
├── UserCard.tsx
actions/
├── postActions.ts
├── userActions.ts
```

### Rule 2: Shared Components in `components/`

Components reused across features belong in the top-level `components/` directory:

```
components/
├── ui/           # Primitive components (Button, Input, Card)
└── forms/        # Reusable form components
```

### Rule 3: Shared Utilities in `lib/`

```
lib/
├── db.ts         # Database client
├── auth.ts       # Auth utilities
├── api-client.ts # External API wrapper
└── utils.ts      # General helpers
```

### Rule 4: Route Groups for Layout Variants

Use `(groupName)/` to apply different layouts without changing URLs:

```
app/
├── (marketing)/      # Public pages — no sidebar
│   ├── layout.tsx
│   ├── page.tsx
│   └── about/page.tsx
└── (dashboard)/      # Auth'd pages — sidebar nav
    ├── layout.tsx
    └── dashboard/page.tsx
```

---

## File Naming Standards

### App Router Files (fixed names, not renameable)

| File            | Purpose                                   |
| --------------- | ----------------------------------------- |
| `page.tsx`      | Route UI (required for a route to exist)  |
| `layout.tsx`    | Shared layout wrapper                     |
| `loading.tsx`   | Suspense fallback                         |
| `error.tsx`     | Error boundary (must be Client Component) |
| `not-found.tsx` | 404 UI                                    |
| `template.tsx`  | Re-rendering layout                       |
| `default.tsx`   | Fallback for parallel routes              |
| `route.ts`      | Route Handler (API endpoint)              |
| `middleware.ts` | Request interceptor (project root only)   |

### Custom Files

| Pattern         | Convention                     |
| --------------- | ------------------------------ |
| `actions.ts`    | Server Actions for the route   |
| `types.ts`      | TypeScript types for the route |
| `*.test.ts(x)`  | Test files                     |
| `*.spec.ts(x)`  | Spec files                     |
| `*.stories.tsx` | Storybook stories              |

---

## TypeScript Standards

### Required

- **Strict mode** — Enable `"strict": true` in `tsconfig.json`.
- **No `any`** — Use `unknown` and narrow with type guards. `any` is only acceptable in migration/legacy code with a `// eslint-disable-next-line @typescript-eslint/no-explicit-any` comment.
- **Explicit return types** on exported functions and Server Actions.

```ts
// GOOD
export async function getUser(id: string): Promise<User | null> {
  return db.user.findUnique({ where: { id } });
}

// BAD
export async function getUser(id: string) {
  return db.user.findUnique({ where: { id } });
}
```

- **Use `interface` for object shapes**, `type` for unions, intersections, and computed types.

```ts
// GOOD — interface for objects
interface UserProfile {
  id: string;
  name: string;
  email: string;
}

// GOOD — type for unions
type Status = "active" | "inactive" | "suspended";
```

- **Use `as const` for immutable arrays and objects.**

```ts
const ROUTES = {
  home: "/",
  dashboard: "/dashboard",
  settings: "/settings",
} as const;
```

- **Path aliases** — Use `@/` for imports from the project root.

```ts
// GOOD
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

// BAD
import { Button } from "../../../components/ui/button";
```

### `tsconfig.json` Recommendations

```json
{
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./*"]
    },
    "plugins": [{ "name": "next" }]
  }
}
```

---

## React Component Standards

### Component Declaration

```tsx
// Named export (preferred)
export function UserProfile({ name, email }: UserProfileProps) {
  return (
    <div>
      {name} — {email}
    </div>
  );
}

// Default export only for page.tsx, layout.tsx, error.tsx, etc.
// (required by Next.js file conventions)
export default function Page() {
  return <div>Home</div>;
}
```

### Props Interface

Always define props as a typed interface or inline type:

```tsx
// GOOD — interface
interface PostCardProps {
  title: string;
  excerpt: string;
  publishedAt: Date;
}

export function PostCard({ title, excerpt, publishedAt }: PostCardProps) {
  // ...
}
```

### Composition Over Prop Drilling

```tsx
// GOOD — composition
<Card>
  <CardHeader title="Settings" />
  <CardContent>{children}</CardContent>
</Card>

// BAD — deep prop drilling
<Card title="Settings" content={content} footer={footer} action={action} />
```

---

## Server Component Guidelines

### Rules

1. **Server Components are the default** — No directive needed.
2. **Never use `'use client'` unless necessary.**
3. **Fetch data directly** using `async/await`.
4. **Keep components pure** — No side effects outside of data fetching.
5. **Props must be serializable** — No functions, class instances, or symbols.

### Example

```tsx
// app/posts/page.tsx — Server Component
import { PostList } from "./components/post-list";

export const metadata = {
  title: "Posts",
};

export default async function PostsPage() {
  const posts = await fetch("https://api.example.com/posts", {
    next: { revalidate: 60 },
  }).then((r) => r.json());

  return <PostList posts={posts} />;
}
```

---

## Client Component Guidelines

### When to Use `'use client'`

Only add `'use client'` when the component needs:

- `useState`, `useReducer`, `useEffect`
- Browser-only APIs (`window`, `document`, `localStorage`)
- Event handlers (`onClick`, `onChange`)
- React Context providers/consumers

### Rules

1. `'use client'` must be the **first line** of the file.
2. Minimize Client Components — push interactivity to leaf components.
3. Pass Server Actions as props to Client Components for mutations.

### Pattern: Thin Client Wrapper

```tsx
// components/theme-toggle.tsx
"use client";

import { useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  return <button onClick={() => setDark(!dark)}>{dark ? "Light" : "Dark"}</button>;
}
```

```tsx
// app/layout.tsx — Server Component
import { ThemeToggle } from "@/components/theme-toggle";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>
        <ThemeToggle />
        {children}
      </body>
    </html>
  );
}
```

---

## Server Action Guidelines

### File Organization

Co-locate Server Actions with their route in an `actions.ts` file:

```
app/posts/
├── page.tsx
├── actions.ts      ← Server Actions here
└── [id]/
    └── page.tsx
```

### Required Rules

1. **File must start with `'use server'`** (for file-level actions).
2. **Always authenticate** before performing mutations.
3. **Always validate input** — never trust form data.
4. **Call `revalidatePath` or `revalidateTag`** after mutations.
5. **Use `redirect()`** for post-mutation navigation.

```ts
// app/posts/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/auth";
import { unauthorized } from "next/navigation";

export async function createPost(formData: FormData): Promise<void> {
  // 1. Authenticate
  const session = await verifySession();
  if (!session) unauthorized();

  // 2. Validate
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  if (!title?.trim() || !content?.trim()) {
    throw new Error("Title and content are required");
  }

  // 3. Mutate
  await db.post.create({ data: { title, content, authorId: session.userId } });

  // 4. Revalidate
  revalidatePath("/posts");

  // 5. Redirect
  redirect("/posts");
}
```

---

## API Route Guidelines

### Structure

```ts
// app/api/users/route.ts
import { type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get("page")) || 1;

  const users = await db.user.findMany({ skip: (page - 1) * 10, take: 10 });

  return Response.json({ users });
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  // Validate
  if (!body.name || !body.email) {
    return Response.json({ error: "Name and email required" }, { status: 400 });
  }

  const user = await db.user.create({ data: body });
  return Response.json({ user }, { status: 201 });
}
```

### Rules

1. Use `NextRequest` and `Response` (Web standard APIs).
2. Return proper HTTP status codes.
3. Validate all input on the server.
4. Handle errors with try/catch and return appropriate responses.
5. Use CORS headers when needed.

---

## Data Fetching Guidelines

### Server Components (Preferred)

```tsx
// GOOD — fetch in Server Component
export default async function Page() {
  const data = await fetch("https://api.example.com/data", {
    next: { revalidate: 60 },
  }).then((r) => r.json());

  return <DataDisplay data={data} />;
}
```

### Client-Side Fetching (When Necessary)

```tsx
"use client";

import { useEffect, useState } from "react";

export function LiveWidget() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch("/api/widget")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) return <div>Loading...</div>;
  return <div>{data.value}</div>;
}
```

### Rules

1. **Prefer server-side fetching** over client-side.
2. **Set appropriate cache headers** — `force-cache`, `no-store`, or `revalidate`.
3. **Use tags** for targeted revalidation: `next: { tags: ['posts'] }`.
4. **Deduplication is automatic** — identical `fetch` calls in the same render are deduped.

---

## State Management Rules

| State Location | When to Use                                  |
| -------------- | -------------------------------------------- |
| Server (fetch) | Default — data needed for rendering          |
| URL params     | Filters, pagination, shareable state         |
| Form state     | Server Actions with `useActionState`         |
| React Context  | Theme, locale — small, infrequently changing |
| `useState`     | UI toggles, modals, form inputs              |

### Rules

1. **Never duplicate server state in client state.**
2. Use URL search params for state that should be bookmarkable.
3. Keep React Context at the lowest common ancestor — don't wrap the entire app.
4. Only reach for external state libraries (Zustand, Jotai) for complex client-side state machines.

---

## Form Handling Standards

### Use `next/form` with Server Actions

```tsx
import Form from "next/form";
import { createPost } from "./actions";

export default function NewPostPage() {
  return (
    <Form action={createPost}>
      <label htmlFor="title">Title</label>
      <input id="title" name="title" type="text" required />

      <label htmlFor="content">Content</label>
      <textarea id="content" name="content" required />

      <button type="submit">Create</button>
    </Form>
  );
}
```

### Rules

1. Use `next/form` (not plain `<form>`) for built-in progressive enhancement.
2. Use `name` attributes on inputs — Server Actions read `FormData` by name.
3. Use `required`, `minLength`, `pattern` for client-side hints.
4. **Always re-validate on the server** — HTML validation is a UX hint, not security.

---

## Validation Standards

### Server-Side (Required)

```ts
// lib/validation.ts
export function validateEmail(email: unknown): string {
  if (typeof email !== "string") throw new Error("Email must be a string");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Invalid email");
  return email;
}

export function validateRequiredString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} is required`);
  }
  return value.trim();
}
```

### Rules

1. **Server validation is mandatory.** Client validation is optional UX.
2. Validate in Server Actions and Route Handlers.
3. Use a validation library (Zod, Valibot) for complex schemas.
4. Return clear error messages but don't leak internal details.

---

## Error Handling Standards

### Server Components

```tsx
// Use notFound() for missing resources (before Suspense!)
import { notFound } from "next/navigation";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPost(id);

  if (!post) notFound(); // Returns 404

  return <PostContent post={post} />;
}
```

### Client Components

```tsx
"use client";

import { useState } from "react";

export function SubmitButton({ action }: { action: (fd: FormData) => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (fd: FormData) => {
    try {
      setError(null);
      await action(fd);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <button formAction={handleSubmit}>Submit</button>
    </>
  );
}
```

### Error Boundary Files

```tsx
// app/error.tsx
"use client";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <div role="alert">
      <h2>Something went wrong</h2>
      <button onClick={unstable_retry}>Try again</button>
    </div>
  );
}
```

### Rules

1. Every route segment can have its own `error.tsx`.
2. `global-error.tsx` handles errors in the root layout.
3. Use `error.digest` to correlate with server logs.
4. Always use `try/catch` in Route Handlers.
5. Never expose stack traces in production.

---

## Accessibility Requirements

| Requirement          | Implementation                                      |
| -------------------- | --------------------------------------------------- |
| Semantic HTML        | Use `<nav>`, `<main>`, `<article>`, `<aside>`       |
| Image alt text       | Required on all `<img>` and `next/image`            |
| Form labels          | `<label htmlFor>` or `aria-label`                   |
| Error announcements  | Use `role="alert"` for error messages               |
| Keyboard navigation  | All interactive elements must be focusable          |
| Color contrast       | WCAG AA minimum (4.5:1 for text)                    |
| Focus management     | Move focus after route changes and modal open/close |
| Skip navigation link | First focusable element on the page                 |

### Example

```tsx
export function SearchInput() {
  return (
    <>
      <label htmlFor="search" className="sr-only">
        Search
      </label>
      <input id="search" type="search" placeholder="Search..." aria-describedby="search-help" />
      <p id="search-help">Press Enter to search</p>
    </>
  );
}
```

---

## Styling Standards

### CSS Variables for Theming

```css
/* app/globals.css */
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}
```

### Rules

1. Use Tailwind utility classes — avoid custom CSS unless necessary.
2. Use CSS variables for colors, spacing, and fonts that change by theme.
3. Use `@theme inline` in `globals.css` to map CSS variables to Tailwind tokens.
4. Prefer `dark:` variant over manual media queries.
5. Use `sr-only` for visually hidden but screen-reader-accessible content.

---

## Tailwind CSS Best Practices

### Utility-First

```tsx
// GOOD — utilities
<div className="flex items-center gap-4 rounded-lg bg-white p-4 shadow-md dark:bg-zinc-900">
  <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
    Title
  </h2>
</div>

// BAD — arbitrary values when utilities exist
<div className="flex items-center gap-[16px] rounded-[8px] bg-[#ffffff] p-[16px]">
```

### Rules

1. **Use existing utilities** before reaching for arbitrary values.
2. **Group classes logically:** layout → spacing → sizing → typography → color → effects.
3. **Use `dark:` variant** for dark mode — not separate CSS files.
4. **Use `@theme inline`** for custom design tokens, not `tailwind.config.js`.
5. **Extract components** when the same class combination repeats 3+ times.
6. **Avoid `@apply`** — prefer component extraction or just use utility classes inline.

### Extracting Reusable Components

```tsx
// components/ui/button.tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
}

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  const base = "rounded-full px-5 py-3 font-medium transition-colors";
  const variants = {
    primary: "bg-foreground text-background hover:bg-zinc-700 dark:hover:bg-zinc-300",
    secondary:
      "border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900",
  };

  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}
```

---

## Testing Standards

> **Note:** No test framework is currently configured. The following are recommendations for when tests are added.

### Recommended Setup

- **Vitest** — Unit and integration tests
- **React Testing Library** — Component tests
- **Playwright** — End-to-end tests

### Conventions

| Test Type   | Location                  | Naming         |
| ----------- | ------------------------- | -------------- |
| Unit        | `__tests__/` or colocated | `*.test.ts(x)` |
| Integration | `__tests__/`              | `*.test.ts(x)` |
| E2E         | `e2e/`                    | `*.spec.ts`    |

### Rules

1. Test behavior, not implementation.
2. Use `@testing-library` queries (`getByRole`, `getByText`) — not `getByTestId`.
3. Mock `fetch` in tests, not the component.
4. Server Actions should be tested independently.

---

## Documentation Standards

### Rules

1. **Code comments** — Explain _why_, not _what_. The code explains what.
2. **JSDoc** on exported functions and complex utilities.
3. **README.md** — Keep up to date with setup and run instructions.
4. **CLAUDE.md** — Project guidance for AI assistants.
5. **ADR** — Document significant architectural decisions in the architecture doc.

### Comment Examples

```ts
// GOOD — explains why
// Retry 3 times because the payment provider has intermittent 503s
const MAX_RETRIES = 3;

// BAD — explains what (the code already says this)
// Set max retries to 3
const MAX_RETRIES = 3;
```

---

## Git Commit Standards

### Format

```
type(scope): description

[optional body]

[optional footer]
```

### Types

| Type       | Use For                                 |
| ---------- | --------------------------------------- |
| `feat`     | New feature                             |
| `fix`      | Bug fix                                 |
| `docs`     | Documentation changes                   |
| `style`    | Formatting, whitespace (no logic)       |
| `refactor` | Code restructuring (no behavior change) |
| `perf`     | Performance improvement                 |
| `test`     | Adding or updating tests                |
| `chore`    | Build, config, dependencies             |
| `ci`       | CI/CD changes                           |

### Examples

```
feat(posts): add post creation form
fix(auth): redirect to login on expired session
docs: update architecture doc with caching strategy
refactor(components): extract shared Button component
chore(deps): update Next.js to 16.2.6
```

### Rules

1. Use imperative mood: "add" not "added", "fix" not "fixed".
2. Keep subject line under 72 characters.
3. Don't commit directly to `main` — use branches and PRs.

---

## Code Review Checklist

### Correctness

- [ ] Does the code do what the PR/issue describes?
- [ ] Are edge cases handled?
- [ ] Are error states handled gracefully?

### Server/Client Boundaries

- [ ] Is `'use client'` only on components that need it?
- [ ] Are Server Actions properly authenticated?
- [ ] Is data fetched on the server when possible?

### TypeScript

- [ ] No `any` types without justification?
- [ ] Are return types explicit on exported functions?
- [ ] Are props properly typed?

### Performance

- [ ] Are images using `next/image`?
- [ ] Are heavy components wrapped in `<Suspense>`?
- [ ] Is caching configured appropriately?

### Security

- [ ] Server Actions validate input?
- [ ] Sensitive data is not exposed to the client?
- [ ] Auth checks are present on protected routes?

### Accessibility

- [ ] Images have `alt` text?
- [ ] Forms have labels?
- [ ] Color contrast is sufficient?
- [ ] Interactive elements are keyboard accessible?

---

## Performance Checklist

| Optimization                 | Implementation                                  |
| ---------------------------- | ----------------------------------------------- |
| Server Components by default | No `'use client'` unless needed                 |
| Streaming                    | `<Suspense>` boundaries in pages                |
| Font optimization            | `next/font/google` with `display: 'swap'`       |
| Image optimization           | `next/image` with `priority` for LCP            |
| Static generation            | `generateStaticParams()` for known routes       |
| Bundle size                  | Run `@next/bundle-analyzer` periodically        |
| Caching                      | Set `revalidate` or `tags` on fetch calls       |
| Metadata / SEO               | `export const metadata` or `generateMetadata()` |
| Third-party scripts          | Use `next/script` with appropriate `strategy`   |
| CSS                          | Tailwind purges unused utilities automatically  |

---

## Security Checklist

| Area                        | Practice                                               |
| --------------------------- | ------------------------------------------------------ |
| **Server Actions**          | Validate all input, authenticate before mutating       |
| **Route Handlers**          | Validate body/params, return proper status codes       |
| **Environment variables**   | Only `NEXT_PUBLIC_*` reaches the client                |
| **Secrets**                 | Never in client code, never in git                     |
| **Middleware**              | Protect routes at the edge before they reach the app   |
| **Headers**                 | Configure `X-Frame-Options`, `X-Content-Type-Options`  |
| **CORS**                    | Restrict to known origins                              |
| **XSS**                     | React auto-escapes; avoid `dangerouslySetInnerHTML`    |
| **CSRF**                    | Built-in to Server Actions                             |
| **SQL Injection**           | Use parameterized queries / ORM                        |
| **Rate limiting**           | Implement in middleware or at the infrastructure level |
| **Content Security Policy** | Set via `next.config.ts` headers                       |
