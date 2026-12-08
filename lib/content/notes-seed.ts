export interface EngineeringNote {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: "ERP" | "Mobile" | "Infrastructure" | "Web" | "Game";
  tags: string[];
  contentMd: string;
  readingMinutes: number;
  status: "published" | "draft";
  publishedAt: string;
  updatedAt: string;
}

export const NOTES_SEED: EngineeringNote[] = [
  {
    id: "note-odoo-19-multi-branch",
    slug: "odoo-19-multi-branch-automotive-erp",
    title: "Architecting 26+ Custom Odoo 19 Modules for Multi-Branch Automotive Operations",
    excerpt:
      "How I structured Python ORM boundaries, position-based RBAC, automated SKU barcodes, and a login-free repair tracker across 4 live workshop branches.",
    category: "ERP",
    tags: ["Odoo 19", "Python", "PostgreSQL", "Redis", "RBAC", "REST API"],
    readingMinutes: 6,
    status: "published",
    publishedAt: "2026-11-18T08:00:00.000Z",
    updatedAt: "2026-12-08T00:00:00.000Z",
    contentMd: `## Why Monolithic ERP Customizations Break Under Multi-Branch Scale

When a single-location automotive workshop grows into a multi-branch service & spare-part retail operation, standard ERP setups quickly fracture. Technicians need shift-scoped views, warehouse teams need deterministic SKU/barcode rules, finance needs strict COA mapping with approval gates, and customers expect live vehicle progress without registering yet another password.

In **mflash-erp**, rather than dumping all business logic into a single giant module, I split the deployment into **26+ focused \`mflash_*\` Odoo 19 addon modules** (with 18+ core modules running daily in production).

## 1. Strict Domain Boundaries Across Addons

Each module owns a single operational contract so upgrades and branch rollouts never entangle unrelated departments:

- \`mflash_repair_order\` — vehicle intake, service/part pricing lines, technician shift filtering, and unified invoice generation
- \`mflash_branch_transfer\` — inter-branch spare-part transfer approvals with stock reservation guards
- \`mflash_sku_barcode\` — deterministic SKU prefixing, barcode generation, and bulk Excel import/export validation
- \`mflash_rbac_position\` — dynamic menu visibility and approval gates driven directly by HR job positions
- \`mflash_repair_tracking\` — public, token-scoped repair progress page with zero customer login friction
- \`mflash_membership_api\` — JWT-authenticated loyalty REST API backed by Redis for the native Android app

## 2. Position-Based RBAC Without Maintaining 40 Manual Groups

Default Odoo security groups work well until branch managers rotate roles frequently. By tying access rules and navbar filtering to HR \`hr.job\` positions with explicit server-side \`ir.rule\` record domains, onboarding a new service advisor or branch cashier requires assigning **one job position**, not hand-checking 30 checkboxes.

\`\`\`python
# Record-level branch isolation enforced at ORM layer
domain = [
    "|",
    ("branch_id", "=", False),
    ("branch_id", "in", user.allowed_branch_ids.ids),
]
\`\`\`

## 3. Repeatable Deployment & Operator Readiness

Enterprise software fails most often at handoff, not during coding. Every release pairs versioned Docker + PostgreSQL + Redis + Nginx deployment scripts with bilingual (ID/EN) operator guidebooks so workshop leads can run branch closing, stock audits, and period reconciliations without waiting on an engineer.

> **Takeaway:** Treat custom ERP addons like composable microservices inside one transactional PostgreSQL boundary — clear module ownership, server-enforced branch rules, and zero-friction customer endpoints.`,
  },
  {
    id: "note-flutter-clean-bloc-hris",
    slug: "flutter-clean-architecture-bloc-offline-hris",
    title: "Solo-Building an Enterprise Flutter HRIS App with Clean Architecture, BLoC & GitLab CI",
    excerpt:
      "Lessons from shipping SiHRIS Mobile for thousands of daily employees across live GPS/face attendance, approvals, push notifications, and zero-drama CI/CD releases.",
    category: "Mobile",
    tags: ["Flutter", "Dart", "Clean Architecture", "BLoC", "GitLab CI", "Firebase"],
    readingMinutes: 5,
    status: "published",
    publishedAt: "2026-11-26T08:00:00.000Z",
    updatedAt: "2026-12-08T00:00:00.000Z",
    contentMd: `## Designing for 08:00 AM Attendance Spikes

An Employee Self-Service (ESS) mobile app has a brutal traffic shape: thousands of employees open the app within the same five-minute morning check-in window, often on patchy basement or commuter cellular networks.

When solo-building **SiHRIS Mobile** for PT. Amanah Karya Indonesia, I structured the codebase around **Clean Architecture + BLoC** so UI polish, GPS/camera hardware access, and Laravel REST contracts evolve independently.

## 1. Pragmatic Feature-First Clean Architecture

Over-abstracted Clean Architecture can drown a solo engineer in boilerplate. The sweet spot that kept velocity high across Attendance, Time-Off, Reimbursement, Overtime, and Announcements:

- **Domain Layer**: pure Dart entities, failure sealed classes, and repository interfaces
- **Data Layer**: Dio interceptors (token refresh + structured retry), DTO mappers, and local cache
- **Presentation Layer**: focused \`Bloc\` / \`Cubit\` state machines emitting immutable UI states

\`\`\`dart
sealed class AttendanceState extends Equatable {
  const AttendanceState();
}

final class AttendanceReady extends AttendanceState {
  const AttendanceReady({
    required this.withinGeofence,
    required this.distanceMeters,
    required this.shiftWindow,
  });

  final bool withinGeofence;
  final double distanceMeters;
  final ShiftWindow shiftWindow;

  @override
  List<Object?> get props => [withinGeofence, distanceMeters, shiftWindow];
}
\`\`\`

## 2. Hardening Live GPS & Camera Check-In

Real-world Android devices exhibit wildly different GPS warm-up times and camera orientation quirks. Key guardrails that eliminated support tickets:

- **Mock-location & accuracy checks**: reject stale cached coordinates and surface clear guidance when GPS accuracy exceeds the geofence threshold.
- **Idempotent check-in payloads**: client-generated request keys prevent duplicate clock-ins when a user taps twice on slow 4G.
- **Immediate visual state feedback**: compress captured selfies off the main isolate before multipart upload so the shutter feels instantaneous.

## 3. Automated GitLab CI + Firebase App Distribution

Manual APK builds from a developer laptop inevitably ship the wrong flavor or stale API base URL. Wiring GitLab CI to run \`flutter analyze\`, unit tests, signed flavor builds, and automatic Firebase App Distribution uploads turned stakeholder UAT into a 1-click commit workflow.

> **Takeaway:** Good mobile architecture is invisible to employees — they just tap clock-in at 07:59 AM, see instant confirmation, and get on with their day.`,
  },
  {
    id: "note-nextjs-16-docker-postgres-vps",
    slug: "self-hosted-nextjs-16-docker-postgres-vps",
    title: "Running Next.js 16 Standalone + Self-Hosted PostgreSQL 16 + Cloudflare on One VPS",
    excerpt:
      "Architecture notes behind bobogeng.com: multi-stage Docker builds, strict memory caps, internal-only Postgres, ISR on-demand revalidation, and automated R2 backups.",
    category: "Infrastructure",
    tags: ["Next.js 16", "Docker", "PostgreSQL 16", "Cloudflare R2", "Security", "Performance"],
    readingMinutes: 5,
    status: "published",
    publishedAt: "2026-12-08T00:00:00.000Z",
    updatedAt: "2026-12-08T00:00:00.000Z",
    contentMd: `## Why Self-Host a Modern Next.js App on a Single VPS?

Managed PaaS platforms are effortless to start with, yet self-hosting a **Next.js 16 standalone** container beside a dedicated **PostgreSQL 16 Alpine** instance behind Traefik + Cloudflare gives you predictable flat costs, full filesystem/SQL control, sub-millisecond localhost DB latency, and zero cold-start surprises.

Here is the exact production architecture powering **bobogeng.com**.

## 1. Slim Multi-Stage Standalone Docker Build

Next.js \`output: "standalone"\` trims the runtime container down to only the traced server bundle and static chunks — running comfortably inside a **512 MB RAM cap** on \`node:22-slim\`:

- **Stage 1 (\`deps\`)**: deterministic \`pnpm install --frozen-lockfile\` cached separately from source edits.
- **Stage 2 (\`builder\`)**: runs \`pnpm build\` with graceful fallback to static seed data when \`DATABASE_URL\` is omitted in CI.
- **Stage 3 (\`runner\`)**: non-root \`nextjs\` user, healthcheck polling \`/robots.txt\`, zero devDependencies shipped.

## 2. Internal-Only PostgreSQL 16 + Automated Off-Site Backups

The database container (\`bobogeng-db\`, \`postgres:16-alpine\`, capped at **256 MB RAM**) joins ONLY a private Docker bridge network (\`bobogeng-internal\`) — **port 5432 is never exposed to the host or internet**.

A sibling \`bobogeng-backup\` container runs daily compressed \`pg_dump -Fc | gzip\` snapshots with rolling local retention plus off-site upload to **Cloudflare R2**, keeping recovery straightforward even in a total VPS loss.

## 3. ISR Caching + Instant Admin Revalidation

Public pages (\`/\`, \`/resume\`, \`/notes\`, \`/projects/[slug]\`) use Next.js \`unstable_cache\` tagged by domain (\`portfolio:profile\`, \`portfolio:projects\`, \`portfolio:careers\`, \`portfolio:notes\`). Whenever an edit is saved inside \`/admin\`, the API writes to PostgreSQL with optimistic locking (\`expectedUpdatedAt\`), logs the action to \`admin_audit_logs\`, and fires \`revalidateTag\` + \`revalidatePath\` so updates go live in milliseconds without sacrificing static TTFB.

> **Takeaway:** You don't need Kubernetes or a sprawling cloud bill to run a secure, fast, observable full-stack web platform — disciplined container boundaries, connection pooling, automated backups, and Cloudflare edge caching carry remarkably far.`,
  },
];
