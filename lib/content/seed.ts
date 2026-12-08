import type { CareerEntry, ConfidentialProject, PortfolioProject, SiteProfile } from "./schema";

/**
 * Local single-source-of-truth dataset synthesized from:
 * - CV ATS_Irsal Fathi Farhat_2026_Final.docx (and 2024–2026 CV archives)
 * - Coding Folks public showcase, owned products & confidential enterprise work
 * - OnTable Studio selected works (Craftboard Heroes, Ketik Mancing, OxShiftGen,
 *   Colgate Vitamin C Blast, Landing Page & 9-Module Admin CMS)
 * - Verified repositories across PT. Amanah Karya Indonesia, Medarya & Design archives
 *
 * Swap `lib/content/repository.ts` to Supabase once the Admin CMS is connected.
 */

export const SITE_PROFILE_SEED: SiteProfile = {
  id: "profile-bobogeng",
  brandName: "BOBOGENG",
  fullName: "Irsal Fathi Farhat",
  degreeSuffix: "S. Kom.",
  role: "Fullstack, Flutter, Odoo 19 & Game Engineer",
  tagline:
    "I engineer production web, Flutter, Odoo 19, and Unity systems — turning complex operations and interactive concepts into software teams rely on daily.",
  availabilityLabel: "Available for fullstack, Flutter & Odoo 19 consulting",
  availabilityDetail:
    "Open for fullstack architecture, Flutter mobile releases, Odoo 19 ERP customization, Unity interactive builds, and technical leadership.",
  availabilityNote:
    "Need an enterprise HRIS or ERP rollout, a resilient mobile app, a fast Next.js/Laravel platform, or an interactive web/game experience? Let's scope it together.",
  location: "Depok, Indonesia",
  timezone: "UTC+7",
  email: "irsalfathifarhat@gmail.com",
  domain: "bobogeng.com",
  portraitSrc: "/images/me.JPG",
  portraitCaption: "irsal_fathi.raw · 4x4 bayer",
  aboutLead:
    "Five years shipping HRIS apps for thousands of employees, 26+ custom Odoo 19 ERP modules, multi-tenant SaaS, and award-winning Unity games — while leading teams at Coding Folks and OnTable Studio.",
  aboutParagraphs: [
    "I'm Irsal Fathi Farhat, S. Kom. (Bobogeng), a Fullstack Engineer working end-to-end across Laravel, Next.js/React, NestJS, Flutter, Odoo 19, Tauri, and Unity 6. From messy operational spreadsheets and government tourism portals to offline-first PWAs and 3D games, I focus on clean architecture, CI/CD discipline, and craft that stays maintainable long after handoff.",
    "Cumlaude Informatics graduate from STT Terpadu Nurul Fikri (GPA 3.95 / 4.00) with four national and campus engineering/UI competition awards — including 2nd Place at KMIPN VII Padang (2025) for Ketik Mancing and 1st Place at Astro 2022 Chaos UI Design.",
  ],
  specs: [
    { label: "Focus", value: "Fullstack Web, Flutter Mobile, Odoo 19 ERP, Unity 6 Games & UI/UX" },
    {
      label: "Core stack",
      value: "Laravel, Next.js, React, Flutter, Odoo 19, NestJS, Fastify, Hono, Unity 6, Tauri",
    },
    {
      label: "Infrastructure",
      value: "PostgreSQL, MySQL, MongoDB, Redis, Docker, GitLab CI, GitHub Actions, Cloudflare R2",
    },
    {
      label: "Education",
      value:
        "B.Sc. Informatics · STT Terpadu Nurul Fikri (GPA 3.95, Cumlaude) · SMK Al Muhajirin (Network Eng.)",
    },
    { label: "Location", value: "Depok, West Java · Indonesia (UTC+7)" },
  ],
  statistics: [
    {
      id: "stat-experience",
      index: "S-01",
      value: "5",
      accentSuffix: "+",
      label: "Years shipping",
      detail: "2021 — 2026 · Web, mobile, ERP & games",
    },
    {
      id: "stat-odoo",
      index: "S-02",
      value: "26",
      accentSuffix: "+",
      label: "Odoo 19 modules",
      detail: "mflash-erp · 18+ live automotive ops",
    },
    {
      id: "stat-projects",
      index: "S-03",
      value: "24",
      accentSuffix: "+",
      label: "Shipped systems",
      detail: "20 showcase · 4 NDA enterprise",
    },
    {
      id: "stat-academic",
      index: "S-04",
      value: "3.95",
      label: "Cumlaude GPA",
      detail: "B.Sc. Informatics · 4× awards",
    },
  ],
  credentials: [
    {
      id: "cred-kmipn",
      year: "2025",
      title: "2nd Place — Technology Optimization (KMIPN VII · Ketik Mancing)",
      issuer: "National Informatics Competition · Padang",
    },
    {
      id: "cred-bnsp",
      year: "2025",
      title: "Certified Junior Web Developer (Valid through Jan 2028)",
      issuer: "Badan Nasional Sertifikasi Profesi (BNSP)",
    },
    {
      id: "cred-bangkit",
      year: "2024",
      title: "Bangkit Academy 2023 Batch 2 — Android Learning Path",
      issuer: "Google, Tokopedia, Gojek & Traveloka",
    },
    {
      id: "cred-dicoding",
      year: "2023–2026",
      title: "Multiple Learning Paths — Android Jetpack Compose, React, Backend, SOLID & AWS Cloud",
      issuer: "Dicoding Indonesia",
    },
    {
      id: "cred-astro-2022",
      year: "2022",
      title: "1st Place — Astro 2022 Chaos UI Design Division (Expilon Mobile App)",
      issuer: "STT Terpadu Nurul Fikri · South Jakarta",
    },
    {
      id: "cred-outstanding",
      year: "2022",
      title: "Outstanding Student Award (GPA 4.00 / 4.00, AY 2021/2022)",
      issuer: "STT Terpadu Nurul Fikri · Depok",
    },
    {
      id: "cred-astro-2021",
      year: "2021",
      title: "2nd Place — Astro 2021 IPTEK UI/UX Division (Covid Guide Web Design)",
      issuer: "STT Terpadu Nurul Fikri · South Jakarta",
    },
  ],
  socials: [
    {
      id: "social-email",
      platform: "email",
      label: "Email",
      handle: "irsalfathifarhat@gmail.com",
      href: "mailto:irsalfathifarhat@gmail.com",
    },
    {
      id: "social-github",
      platform: "github",
      label: "GitHub",
      handle: "@Bobogeng",
      href: "https://github.com/Bobogeng",
      iconSrc: "/icons/github.svg",
    },
    {
      id: "social-linkedin",
      platform: "linkedin",
      label: "LinkedIn",
      handle: "irsal-fathi-farhat",
      href: "https://www.linkedin.com/in/irsal-fathi-farhat",
      iconSrc: "/icons/linkedin.svg",
    },
    {
      id: "social-youtube",
      platform: "youtube",
      label: "YouTube",
      handle: "@b0bogeng",
      href: "https://www.youtube.com/@b0bogeng",
      iconSrc: "/icons/youtube.svg",
    },
  ],
  updatedAt: "2026-12-07T00:00:00.000Z",
};

export const PROJECTS_SEED: readonly PortfolioProject[] = [
  /* --------------------------------------------------------------------------
   * 01. SiHRIS Mobile & Web Platform (Featured Flagship — Mobile / HRIS)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-sihris",
    slug: "sihris-platform",
    title: "SiHRIS Mobile & Web Platform",
    category: "Mobile",
    status: "published",
    workStatus: "Production",
    year: 2026,
    featured: true,
    sortOrder: 1,
    summary:
      "Solo-built Flutter employee self-service app (Clean Architecture & BLoC) serving thousands of employees for live GPS/camera attendance, time-off, reimbursement, and notifications — paired with Laravel, React, and Next.js HRIS modules and landing page.",
    overview: [
      "SiHRIS powers daily human-resource operations for PT. Amanah Karya Indonesia and client organizations, unifying live attendance tracking with location and face validation, leave requests, expense reimbursement, and operational notifications inside a single self-service experience.",
      "On mobile, I architected and shipped the Flutter application solo using modular Clean Architecture and BLoC state management so domain logic, API repositories, and presentation layers remain replaceable and testable. On web, I engineered supporting Laravel, React, and Next.js modules for payroll, RBAC, multi-stage approvals, and the API-driven SiHRIS landing page.",
    ],
    role: "Fullstack & Solo Mobile Engineer",
    scope: "Flutter ESS App · Web HRIS · CI/CD",
    highlights: [
      {
        title: "Solo-Built Flutter Clean Architecture App",
        detail:
          "Modular Flutter ESS client built with BLoC covering live GPS/camera attendance, shift management, leave requests, reimbursement claims, and push inbox.",
      },
      {
        title: "Payroll, RBAC & Multi-Stage Web Modules",
        detail:
          "Web administration modules and public marketing site built with Laravel, React, and Next.js for payroll runs, granular permissions, and approval pipelines.",
      },
      {
        title: "Automated GitLab CI/CD & Firebase Releases",
        detail:
          "Configured staged GitLab CI/CD builds with Firebase App Distribution so QA teams and stakeholders receive versioned builds automatically.",
      },
    ],
    outcomes: [
      "Adopted in daily production by thousands of employees across client organizations.",
      "Modular Clean Architecture isolated feature changes and accelerated regression testing.",
      "Automated GitLab CI/CD + Firebase App Distribution eliminated manual release packaging.",
    ],
    architectureStack: [
      {
        layer: "Mobile Client",
        detail: "Flutter · Dart · Clean Architecture · BLoC · Firebase Messaging",
      },
      { layer: "Web & Landing UI", detail: "Next.js · React · Role-Based HRIS Dashboards" },
      { layer: "Backend & API", detail: "Laravel REST API · RBAC · Payroll & Approval Workflows" },
      { layer: "Delivery & Ops", detail: "GitLab CI/CD · Firebase App Distribution" },
    ],
    architectureNote: "Flutter Clean Architecture · BLoC · Laravel · Next.js · GitLab CI",
    techStack: ["Flutter", "Dart", "Laravel", "Next.js", "React", "GitLab CI", "Firebase"],
    previewImage: "/images/projects/sihris-platform/01-hero-dark.webp",
    previewImageAlt: "SiHRIS HR management public landing page in dark mode",
    shots: {
      front: "/images/projects/sihris-platform/01-hero-dark.webp",
      back: "/images/projects/sihris-platform/02-features-dark.webp",
    },
    credits: [
      { label: "Client", value: "PT. Amanah Karya Indonesia" },
      { label: "Role", value: "Fullstack & Solo Mobile Engineer" },
      { label: "Delivery", value: "GitLab CI/CD + Firebase Distribution" },
    ],
    links: [{ label: "Discuss project", href: "/#contact", kind: "live" }],
    gallery: [
      {
        src: "/images/projects/sihris-platform/01-hero-dark.webp",
        alt: "SiHRIS dark-mode public landing hero and web dashboard preview",
        caption: "01 // SiHRIS Public Landing · Dark Mode Hero & Web Dashboard",
      },
      {
        src: "/images/projects/sihris-platform/02-features-dark.webp",
        alt: "SiHRIS comprehensive HR modules showcasing Flutter mobile attendance, time-off, and overtime",
        caption: "02 // HR Feature Matrix · Flutter Mobile Attendance & Requests",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 02. Craftboard Heroes (OnTable Studio — Game)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-craftboard-heroes",
    slug: "craftboard-heroes",
    title: "Craftboard Heroes",
    category: "Game",
    status: "published",
    workStatus: "Shipped",
    year: 2026,
    featured: false,
    sortOrder: 2,
    summary:
      "Top-down 3D action-roguelike arena survival game built in Unity 6 URP for WebGL & Desktop: fight waves of playground monsters in a cardboard world and trigger Quick Draw to slow time while tracing weapon blueprints.",
    overview: [
      "Craftboard Heroes turns a child's imagination into playable combat mechanics. When an old playground comes alive with cardboard monsters, the player fights back using hand-drawn cardboard swords, guns, and shields assembled from glue, paint, and stickers.",
      "Its signature Quick Draw system slows enemies and projectiles to a crawl while you trace a weapon blueprint on-screen to forge or refresh weapon durability mid-combat — balancing risk, positioning, and instant free switching across active weapons.",
    ],
    role: "Tech Lead & Unity Game Developer",
    scope: "Unity 6 URP · 3D Roguelike · WebGL & Desktop",
    highlights: [
      {
        title: "Quick Draw Time-Slow Blueprint System",
        detail:
          "Interactive on-screen blueprint tracing popup that slows battlefield time while forging cardboard weapons with durability-driven combat strategy.",
      },
      {
        title: "Stylized 3D Playground Arena & Waves",
        detail:
          "Top-down isometric 3D combat built on Unity 6 Universal Render Pipeline with escalating playground monster waves and boss encounters.",
      },
      {
        title: "Browser-Ready WebGL & Desktop Builds",
        detail:
          "Engineered clean MainMenu-to-Arena production flow published and playable directly in browser on itch.io.",
      },
    ],
    outcomes: [
      "Published playable WebGL & Desktop build on itch.io under OnTable Studio.",
      "Complete Game Design, Art Design, and Technical Design documentation guiding production.",
      "Responsive time-dilation and gesture-tracing feedback loop tuned for rapid game-jam playtesting.",
    ],
    architectureStack: [
      { layer: "Game Engine", detail: "Unity 6 (6000.3.18f1) · Universal Render Pipeline (URP)" },
      { layer: "Gameplay Systems", detail: "C# · Quick Draw Blueprint Tracer · Wave & Boss AI" },
      { layer: "Build Targets", detail: "WebGL (Browser HTML5) · Windows Desktop" },
    ],
    architectureNote: "Unity 6 URP · C# · Quick Draw Time-Slow · WebGL",
    techStack: ["Unity", "C#", "WebGL"],
    previewImage: "/images/projects/craftboard-heroes/02-main-menu.webp",
    previewImageAlt: "Craftboard Heroes 3D cardboard playground main menu",
    shots: {
      front: "/images/projects/craftboard-heroes/02-main-menu.webp",
      back: "/images/projects/craftboard-heroes/03-combat.webp",
    },
    credits: [
      { label: "Studio", value: "OnTable Studio" },
      { label: "Platform", value: "WebGL (HTML), Desktop" },
      { label: "Year", value: "2026" },
    ],
    links: [
      {
        label: "Play on itch.io",
        href: "https://ontable-studio.itch.io/craftboard-heroes",
        kind: "live",
      },
    ],
    gallery: [
      {
        src: "/images/projects/craftboard-heroes/01-title.webp",
        alt: "Craftboard Heroes title screen artwork",
        caption: "01 // Title Banner — Craftboard Heroes",
      },
      {
        src: "/images/projects/craftboard-heroes/02-main-menu.webp",
        alt: "Craftboard Heroes main menu with hero standing in the playground",
        caption: "02 // Main Menu · 3D Cardboard Playground",
      },
      {
        src: "/images/projects/craftboard-heroes/03-combat.webp",
        alt: "Fighting playground monsters inside a fenced sandbox arena",
        caption: "03 // Sandbox Arena Combat Waves",
      },
      {
        src: "/images/projects/craftboard-heroes/04-quick-draw-popup.webp",
        alt: "Quick Draw canvas open over the battlefield during a boss fight",
        caption: "04 // Quick Draw Blueprint Overlay (Time-Slow)",
      },
      {
        src: "/images/projects/craftboard-heroes/05-about-the-game.webp",
        alt: "About the game overview panel",
        caption: "05 // Concept & World Overview",
      },
      {
        src: "/images/projects/craftboard-heroes/06-quick-draw-steps.webp",
        alt: "Four-step Quick Draw tutorial guide",
        caption: "06 // Quick Draw 4-Step Combat Mechanic",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 03. Ketik Mancing — 2nd Place KMIPN VII (OnTable Studio — Game)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-ketik-mancing",
    slug: "ketik-mancing",
    title: "Ketik Mancing — 2nd Place KMIPN VII",
    category: "Game",
    status: "published",
    workStatus: "In development",
    year: 2025,
    featured: false,
    sortOrder: 3,
    summary:
      "National award-winning Indonesian typing-fishing educational game built in Unity URP: collect bait by typing words on worms, reel in fish through timed typing challenges, and complete an illustrated species journal across locations.",
    overview: [
      "Ketik Mancing blends relaxing fishing progression with fast Indonesian touch-typing practice — earning 2nd Place in the Technology Optimization category at KMIPN VII Padang (October 2025).",
      "Engineered in Unity with URP, C#, DOTween, and TextMeshPro, the game orchestrates state-driven fishing phases: gathering bait worms against the clock, casting at scenic Indonesian fishing spots, typing words/sentences to reel in catches, and cataloging habitat, length, weight, and rarity stars inside the Fish Journal.",
    ],
    role: "Lead Game Programmer & Systems Designer",
    scope: "Unity URP · Educational Typing Game · KMIPN VII",
    highlights: [
      {
        title: "2nd Place — KMIPN VII Padang (Oct 2025)",
        detail:
          "Recognized nationally in the Technology Optimization category for turning touch-typing skill training into an engaging fishing loop.",
      },
      {
        title: "Multi-Phase State-Driven Gameplay",
        detail:
          "Seamless flow across bait-worm typing minigames, active casting/reeling challenges, rarity scoring, and multi-spot location selection.",
      },
      {
        title: "Interactive Fish Journal & Polish",
        detail:
          "Catalogs unlocked species with habitat notes, length, weight, and rarity stars, enhanced with DOTween animations and exposed AudioMixer controls.",
      },
    ],
    outcomes: [
      "Won 2nd Place (Technology Optimization) at KMIPN VII National Competition in Padang (2025).",
      "Complete playable vertical slice with 8 distinct gameplay & journal views under active expansion.",
      "State-based GameManager architecture simplifies adding new Indonesian fishing spots and word banks.",
    ],
    architectureStack: [
      { layer: "Game Engine", detail: "Unity · Universal Render Pipeline (URP) · C#" },
      { layer: "UI & Motion", detail: "Unity UGUI · TextMeshPro · DOTween · SoftMask" },
      { layer: "Audio & State", detail: "State-Based GameManager · Unity AudioMixer" },
    ],
    architectureNote: "Unity URP · C# · DOTween · 2nd Place KMIPN VII",
    techStack: ["Unity", "C#", "Figma"],
    previewImage: "/images/projects/ketik-mancing/05-typing-to-fish.webp",
    previewImageAlt: "Ketik Mancing active fishing and typing challenge gameplay",
    shots: {
      front: "/images/projects/ketik-mancing/05-typing-to-fish.webp",
      back: "/images/projects/ketik-mancing/02-main-menu.webp",
    },
    credits: [
      { label: "Award", value: "2nd Place KMIPN VII (2025)" },
      { label: "Studio", value: "OnTable Studio" },
      { label: "Platform", value: "Desktop (Indonesian)" },
    ],
    links: [{ label: "Discuss project", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/ketik-mancing/01-title.webp",
        alt: "Ketik Mancing title artwork",
        caption: "01 // Title Art — Ketik Mancing",
      },
      {
        src: "/images/projects/ketik-mancing/02-main-menu.webp",
        alt: "Main menu showing fisherman on a boat",
        caption: "02 // Main Menu · Boat & River Scene",
      },
      {
        src: "/images/projects/ketik-mancing/03-village-bridge.webp",
        alt: "Village bridge fishing spot with HUD counters",
        caption: "03 // Village Bridge Spot · Time, Bait & Catch HUD",
      },
      {
        src: "/images/projects/ketik-mancing/04-bait-worms.webp",
        alt: "Typing words on worms to collect fishing bait",
        caption: "04 // Bait Minigame · Timed Worm Typing",
      },
      {
        src: "/images/projects/ketik-mancing/05-typing-to-fish.webp",
        alt: "Typing an Indonesian sentence to reel in a hooked fish",
        caption: "05 // Active Catch · Sentence Typing Challenge",
      },
      {
        src: "/images/projects/ketik-mancing/06-catch-result.webp",
        alt: "Catch result popup showing fish rarity stars",
        caption: "06 // Catch Result & Rarity Stars",
      },
      {
        src: "/images/projects/ketik-mancing/07-fish-journal.webp",
        alt: "Fish journal displaying caught species habitat, length, and weight",
        caption: "07 // Species Journal · Habitat, Length & Weight",
      },
      {
        src: "/images/projects/ketik-mancing/08-location-select.webp",
        alt: "Fishing spot selection map",
        caption: "08 // Fishing Location Selector",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 04. mflash-erp — 26+ Custom Odoo 19 Modules & Android App (ERP)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-mflash-erp",
    slug: "mflash-odoo-19-erp",
    title: "mflash-erp — 26+ Custom Odoo 19 Modules",
    category: "ERP",
    status: "published",
    workStatus: "Production",
    year: 2026,
    featured: false,
    sortOrder: 4,
    summary:
      "Self-hosted Odoo 19 ERP suite powering multi-branch automotive repair & retail operations (26+ custom addons in repo, 18+ live in daily production): repair orders, branch transfers, invoicing, sales dashboards, RBAC, auto SKU/barcode, loyalty REST API, public repair tracker, and native Android member app.",
    overview: [
      "mflash-erp is a full-scale custom Odoo 19 enterprise deployment engineered for multi-branch automotive repair workshops and spare-part retail — connecting intake orders, technician shift scheduling, spare-part pricing, inventory transfers, accounting invoices, and customer loyalty in one database.",
      "Across 26+ custom `mflash_*` addon modules (with 18+ core modules running daily in live production), I implemented Python ORM workflows, job-position-based RBAC menus, automated SKU/barcode generation, bilingual guidebooks, a public login-free repair tracking portal, and a loyalty REST API backing the native Android customer app (`madinah-mobile`).",
    ],
    role: "Odoo 19 & Backend Engineer",
    scope: "26+ Custom Odoo 19 Modules · Loyalty API · Android",
    highlights: [
      {
        title: "End-to-End Repair Orders, Pricing & Multi-Branch Stock",
        detail:
          "Unified repair orders, technician shift filtering, spare-part/service pricing, unified invoice lines, purchase billing, and multi-branch stock transfers.",
      },
      {
        title: "Governance, Position-Based RBAC & Financial Reporting",
        detail:
          "Custom role access and navbar visibility tied to job position, master-data & expense approval gates, COA payment mapping, period closing, and executive sales dashboards.",
      },
      {
        title: "Customer Loyalty API, Public Tracker & Android App",
        detail:
          "Built membership/loyalty REST API (`mflash_membership_api`), login-free repair status page (`mflash_repair_tracking`), and native Android customer integration.",
      },
    ],
    outcomes: [
      "26+ custom `mflash_*` Odoo 19 modules engineered across repo branches, with 18+ live in daily workshop operations.",
      "Standardized spare-part operations with automatic SKU/barcode generation and bulk import/export templates.",
      "Repeatable Docker + Redis + Nginx deployment scripts and bilingual operator guidebooks.",
    ],
    architectureStack: [
      { layer: "ERP Core", detail: "Odoo 19 · 26+ Custom `mflash_*` Python/XML Modules" },
      {
        layer: "Business Logic",
        detail: "Python ORM · Multi-Branch Stock · RBAC · COA Accounting",
      },
      {
        layer: "Customer Channels",
        detail: "Loyalty REST API · Public Repair Tracker · Native Android",
      },
      { layer: "Infrastructure", detail: "PostgreSQL · Redis · Nginx · Docker Deploy Scripts" },
    ],
    architectureNote: "Odoo 19 · Python ORM · 26+ Custom Modules · Android Loyalty API",
    techStack: ["Odoo 19", "Python", "XML", "PostgreSQL", "Redis", "Docker", "Android"],
    previewImage: "/images/projects/mflash-odoo-19-erp/01-repair-orders.webp",
    previewImageAlt:
      "mflash-erp Odoo 19 Enterprise multi-branch automotive repair order control desk",
    shots: {
      front: "/images/projects/mflash-odoo-19-erp/01-repair-orders.webp",
      back: "/images/projects/mflash-odoo-19-erp/02-loyalty-tracker.webp",
    },
    credits: [
      { label: "Scope", value: "26+ Custom Modules (18+ Live)" },
      { label: "Domain", value: "Multi-Branch Automotive ERP" },
      { label: "Year", value: "2025 — 2026" },
    ],
    links: [{ label: "Case inquiry", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/mflash-odoo-19-erp/01-repair-orders.webp",
        alt: "mflash-erp Odoo 19 multi-branch automotive repair order queue, auto-SKU, and unified invoicing view",
        caption: "01 // mflash-erp · Multi-Branch Repair Orders & Custom Odoo 19 Control Desk",
      },
      {
        src: "/images/projects/mflash-odoo-19-erp/02-loyalty-tracker.webp",
        alt: "mflash-erp login-free public repair tracker and Madinah Android loyalty REST API payload",
        caption: "02 // Public Repair Tracker & Native Android Loyalty REST API",
      },
    ],
    updatedAt: "2026-12-08T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 05. Rakit — Modular AI Business Platform (Coding Folks — Web)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-rakit-ai",
    slug: "rakit-ai-platform",
    title: "Rakit — Modular AI Business Platform",
    category: "Web",
    status: "published",
    workStatus: "In development",
    year: 2026,
    featured: false,
    sortOrder: 5,
    summary:
      "Self-hosted & Cloud SaaS modular AI operations suite engineered under Coding Folks (Phases 1–3 complete): shared multi-workspace RBAC core, AI gateway, agent workflows, and a full Social Studio across Meta, LinkedIn, X, Threads, Pinterest, TikTok & YouTube.",
    overview: [
      "Rakit is Coding Folks' flagship modular AI business platform designed to run cleanly as both a self-hosted Docker Compose stack and a multi-tenant Cloud SaaS from a single monorepo codebase.",
      "Phases 1 through 3 are complete: a shared core (session auth, workspaces, RBAC, audit trails, AI gateway with usage metering, S3 asset vault, and agent workflows) powering Social Studio — complete with AI captioning, team approval flows, scheduling calendar, BullMQ publishing workers, unified comments/DMs inbox, multi-network analytics, and competitor tracking.",
    ],
    role: "Founder & Principal Architect",
    scope: "Next.js 16 · NestJS 12 · BullMQ · Social AI Studio",
    highlights: [
      {
        title: "Phase 1 Shared Core & AI Gateway",
        detail:
          "Multi-workspace identity, granular RBAC, append-only audit logging, module registry, AI provider gateway with usage tracking, and S3-compatible asset storage.",
      },
      {
        title: "Phase 2–3 Full Social Studio & Workers",
        detail:
          "Multi-platform publishing (Meta, LinkedIn, X, Threads, Pinterest, TikTok, YouTube), BullMQ scheduling workers, team approvals, unified inbox, analytics, and competitor insights.",
      },
      {
        title: "Production Self-Hosting & Architecture Guards",
        detail:
          "Turborepo pnpm monorepo enforced by dependency-cruiser architecture checks, Vitest/Playwright E2E tests, and turnkey Docker self-host install & backup guides.",
      },
    ],
    outcomes: [
      "Completed Phase 1 (Shared Core), Phase 2 (Social Studio MVP), and Phase 3 (10-slice Studio Expansion).",
      "Single codebase serves both self-hosted Docker deployments and multi-tenant SaaS workspaces.",
      "Documented via 19+ Architecture Decision Records (ADRs) with automated OpenAPI `/api/docs`.",
    ],
    architectureStack: [
      { layer: "Web Frontend", detail: "Next.js 16 (App Router) · React 19 · Tailwind CSS v4" },
      { layer: "API & Workers", detail: "NestJS 12 REST API (`/api/v1`) · BullMQ Job Workers" },
      { layer: "Data & Storage", detail: "PostgreSQL 17 · Prisma 7 · Redis 8 · S3 / RustFS" },
      { layer: "Monorepo & Ops", detail: "Turborepo · TypeScript · Docker Self-Host · Playwright" },
    ],
    architectureNote: "Next.js 16 · NestJS 12 · BullMQ · PostgreSQL 17 · Prisma 7 · Redis 8",
    techStack: [
      "Next.js",
      "NestJS",
      "TypeScript",
      "PostgreSQL",
      "Prisma",
      "Redis",
      "Docker",
      "Turborepo",
    ],
    previewImage: "/images/projects/rakit-ai-platform/01-hero-dark.webp",
    previewImageAlt: "Rakit AI modular workspace assembly board in dark mode",
    shots: {
      front: "/images/projects/rakit-ai-platform/01-hero-dark.webp",
      back: "/images/projects/rakit-ai-platform/02-signin-dark.webp",
    },
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "Milestone", value: "Phases 1–3 Complete" },
      { label: "Year", value: "2026" },
    ],
    links: [{ label: "Architecture inquiry", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/rakit-ai-platform/01-hero-dark.webp",
        alt: "Rakit AI dark-mode landing hero with modular studio assembly board",
        caption: "01 // Rakit AI · Modular Studio Assembly & Shared Core",
      },
      {
        src: "/images/projects/rakit-ai-platform/02-signin-dark.webp",
        alt: "Rakit AI dark-mode workspace authentication view",
        caption: "02 // Workspace Authentication · Dark Grid UI",
      },
      {
        src: "/images/projects/rakit-ai-platform/03-studios.webp",
        alt: "Rakit AI Social, Product, Game, and Web & App studios architecture",
        caption: "03 // Pluggable Studios & Shared Core Capabilities",
      },
      {
        src: "/images/projects/rakit-ai-platform/04-workflow.webp",
        alt: "Rakit AI four-step onboarding flow and self-host Docker Compose snippet",
        caption: "04 // Onboarding Flow & Open-Core Self-Host CLI",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 06. Teskra v3.5 — Craft Pattern & Pixel Art PWA Studio (Coding Folks — Tools)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-teskra",
    slug: "teskra-studio",
    title: "Teskra v3.5 — Craft Pattern & Pixel Studio",
    category: "Tools",
    status: "published",
    workStatus: "Shipped",
    year: 2026,
    featured: false,
    sortOrder: 6,
    summary:
      "Offline-first PWA studio (< 156 kB gzip initial JS) for Fuse Beads (Perler/Hama/Artkal), Seed Beads (Miyuki Delica/Toho), Cross-Stitch (.oxs), Tapestry Crochet & Pixel Art — paired with Teskra Community backend on Hono, PostgreSQL 16 & Cloudflare R2.",
    overview: [
      "Teskra is a local-first progressive web studio crafted under Coding Folks for makers, bead artists, cross-stitch crafters, and pixel-art animators — running smoothly offline with under 156 kB gzip initial JavaScript.",
      "Beyond rich canvas tools (non-destructive floating selection, pixel Bézier curves, reference tracing, EPX 2× upscaling, pegboard focus `A1–Bn`, and PDF print guides), v3.5 introduces Teskra Community: pattern publishing, 1-click remix with attribution, creator `@handle` profiles, NIST SP 800-63B-4 + HIBP k-Anonymity authentication, and a Hono + PostgreSQL 16 + Cloudflare R2 API.",
    ],
    role: "Founder & Lead Engineer",
    scope: "Offline-First PWA Studio · Hono + R2 Community API",
    highlights: [
      {
        title: "Multi-Craft Authentic Palette Engine",
        detail:
          "Supports Fuse Beads (Perler, Hama, Artkal, Mard-Coco), Seed Beads (Miyuki Delica 11/0 `DBxxxx`, Toho 11/0), Cross-Stitch (DMC/Anchor + `.oxs` import/export), Tapestry Crochet, and sprite animation.",
      },
      {
        title: "High-Performance Canvas & Print Guides",
        detail:
          "Ships under 156 kB gzip initial JS with floating selections, pixel Bézier curves, image-to-bead conversion, EPX 2× upscaling, and printable PDF pegboard guides.",
      },
      {
        title: "Teskra Community & Hardened Security",
        detail:
          "Full-stack Hono + PostgreSQL 16 + Cloudflare R2 backend featuring remix attribution, creator handles, 3-report auto-moderation, and NIST + HIBP password screening.",
      },
    ],
    outcomes: [
      "Ultra-lean `< 156 kB` gzip initial bundle with full offline-first PWA App Shortcuts.",
      "Unified 5 traditional & digital pixel crafts inside one browser-native studio.",
      "End-to-end community publishing & remix backend deployed on Hono, Postgres 16, and Cloudflare R2.",
    ],
    architectureStack: [
      {
        layer: "Studio Frontend",
        detail: "TypeScript · HTML5 Canvas · Offline-First PWA (<156 kB)",
      },
      { layer: "Community API", detail: "Hono · NIST SP 800-63B-4 Auth · HIBP k-Anonymity" },
      { layer: "Data & Media", detail: "PostgreSQL 16 · Cloudflare R2 Object Storage" },
    ],
    architectureNote: "Offline-First PWA (<156 kB) · Hono · PostgreSQL 16 · Cloudflare R2",
    techStack: ["TypeScript", "PWA", "Hono", "PostgreSQL", "Cloudflare R2", "Tailwind CSS"],
    previewImage: "/images/projects/teskra-studio/01-canvas-editor.webp",
    previewImageAlt: "Teskra live dark-mode bead and pixel art canvas editor",
    shots: {
      front: "/images/projects/teskra-studio/01-canvas-editor.webp",
      back: "/images/projects/teskra-studio/02-community.webp",
    },
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "Release", value: "v3.6 + Community" },
      { label: "Bundle", value: "< 156 kB gzip PWA" },
    ],
    links: [{ label: "Discuss project", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/teskra-studio/01-canvas-editor.webp",
        alt: "Teskra live interactive 16x16 pixel and bead canvas with layer and RotSprite tools",
        caption: "01 // Live Studio Canvas · Layers, Rulers & EPX 2× Tools",
      },
      {
        src: "/images/projects/teskra-studio/02-community.webp",
        alt: "Teskra Community pattern explorer with craft filters and remix counts",
        caption: "02 // Komunitas Teskra · Curated Pattern Publishing & Remix",
      },
      {
        src: "/images/projects/teskra-studio/03-studio-home.webp",
        alt: "Teskra local-first workspace hub with templates and UMKM shop modules",
        caption: "03 // Local Workspace Hub · Templates & UMKM Shop Tools",
      },
      {
        src: "/images/projects/teskra-studio/01-overview.webp",
        alt: "Teskra brand identity graphic",
        caption: "04 // Teskra Brand Card · Coding Folks",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 07. Claude Switcher (Coding Folks — Open Source Tools)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-claude-switcher",
    slug: "claude-switcher",
    title: "Claude Switcher (Open Source)",
    category: "Tools",
    status: "published",
    workStatus: "Shipped",
    year: 2026,
    featured: false,
    sortOrder: 7,
    summary:
      "Open-source Windows system-tray desktop app built with Tauri 2 and Rust for running multiple Claude Desktop accounts side-by-side — featuring live RAM telemetry, bilingual ID/EN UI, dark/light themes, and automated GitHub Releases.",
    overview: [
      "Engineers juggling personal, agency, and client Claude Desktop workspaces often lose flow when signing in and out repeatedly. Built under Coding Folks as an MIT-licensed open-source utility, Claude Switcher keeps isolated account slots running side-by-side directly from the Windows tray.",
      "Combining a Rust + Tauri 2 native backend with a clean React + TypeScript tray panel, it tracks per-instance RAM usage and headroom, supports instant Ctrl+Alt+K toggle, bilingual EN/ID UI, and reproducible GitHub Actions installer releases.",
    ],
    role: "Founder & Lead Developer",
    scope: "Open-Source Windows Tray App · Tauri 2 + Rust",
    highlights: [
      {
        title: "Side-by-Side Isolated Account Slots",
        detail:
          "Launches and switches multiple isolated Claude Desktop profiles concurrently on Windows 10/11 with one-click Show, Open, and Repair actions.",
      },
      {
        title: "Live RAM Telemetry & Native Tray UX",
        detail:
          "Displays real-time per-profile RAM usage and remaining system headroom with instant global hotkey (`Ctrl+Alt+K`) and dark/light modes.",
      },
      {
        title: "Bilingual UI & Automated GitHub Releases",
        detail:
          "Ships Indonesian/English language switching and CI-driven GitHub Actions pipelines generating signed-ready Windows installers automatically.",
      },
    ],
    outcomes: [
      "Published publicly under MIT License at github.com/Coding-Folks/claude-switcher.",
      "Automated GitHub Actions CI & release workflow eliminates manual installer builds.",
      "Lightweight Tauri 2 + Rust runtime keeps memory footprint negligible in the system tray.",
    ],
    architectureStack: [
      { layer: "Native Core", detail: "Tauri 2 · Rust · Isolated Windows Profile Processes" },
      { layer: "Tray Interface", detail: "React · TypeScript · Dark/Light & Bilingual ID/EN" },
      { layer: "Release Ops", detail: "GitHub Actions CI · Automated Versioned Releases" },
    ],
    architectureNote: "Tauri 2 · Rust · React · TypeScript · MIT Open Source",
    techStack: ["Tauri", "Rust", "TypeScript", "React", "GitHub Actions"],
    previewImage: "/images/projects/claude-switcher/02-tray-dark.webp",
    previewImageAlt:
      "Claude Switcher dark Windows tray panel showing active accounts and live RAM meter",
    shots: {
      front: "/images/projects/claude-switcher/02-tray-dark.webp",
      back: "/images/projects/claude-switcher/03-add-account.webp",
      layout: "portrait",
    },
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "License", value: "MIT Open Source" },
      { label: "Platform", value: "Windows 10/11" },
    ],
    links: [
      {
        label: "GitHub Repo",
        href: "https://github.com/Coding-Folks/claude-switcher",
        kind: "source",
      },
    ],
    gallery: [
      {
        src: "/images/projects/claude-switcher/02-tray-dark.webp",
        alt: "Claude Switcher dark tray panel showing active accounts and RAM meter",
        caption: "01 // Dark Tray Panel · Active Slots & Live RAM Headroom",
      },
      {
        src: "/images/projects/claude-switcher/03-add-account.webp",
        alt: "Add account slot dialog in Claude Switcher",
        caption: "02 // Isolated Account Slot Provisioning",
      },
      {
        src: "/images/projects/claude-switcher/04-tray-light.webp",
        alt: "Claude Switcher light theme panel",
        caption: "03 // Light Theme & Bilingual Switcher",
      },
      {
        src: "/images/projects/claude-switcher/01-cover.webp",
        alt: "Claude Switcher social preview banner",
        caption: "04 // Claude Switcher · Open Source by Coding Folks",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 08. SakinahPlan — Wedding & Finance Planner (Coding Folks — Mobile)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-sakinahplan",
    slug: "sakinahplan",
    title: "SakinahPlan — Wedding & Finance Planner",
    category: "Mobile",
    status: "published",
    workStatus: "In development",
    year: 2026,
    featured: false,
    sortOrder: 8,
    summary:
      "Couple wedding & personal finance companion engineered with Flutter (Android, iOS, Web PWA), Fastify 5, and Prisma 7 — backed by a 58-screen FigCraft design system inspired by Indonesia's green/maroon Buku Nikah color coding.",
    overview: [
      "SakinahPlan gives couples (CPP & CPW) a shared encrypted ledger for wedding savings (Kantong Jago, Bibit portfolios, gold mahar tracking), KUA bureaucracy checklists, vendor budgets, and ijab qabul preparation.",
      "As Founder & Lead Developer at Coding Folks, I designed the complete 58-screen FigCraft design system (using emerald green for CPP, maroon for CPW, and gold strictly for mahar & akad milestones) alongside a Fastify 5 + Prisma 7 + PostgreSQL 16 API with append-only audit triggers and automated iOS/Android CI pipelines.",
    ],
    role: "Founder & Lead Developer",
    scope: "Flutter Mobile/PWA · Fastify 5 API · 58-Screen System",
    highlights: [
      {
        title: "58-Screen FigCraft Brand & Design System",
        detail:
          "Data-meaningful Buku Nikah palette (green CPP, maroon CPW, gold mahar) across dark & light themes with tabular financial typography.",
      },
      {
        title: "Fastify 5, Prisma 7 & Encrypted Audit Ledger",
        detail:
          "Type-safe PostgreSQL 16 backend featuring AES-256-GCM document encryption, partner deep-link invites, and append-only database audit triggers.",
      },
      {
        title: "Cross-Platform Flutter & CI Verification",
        detail:
          "Targets Android, iOS, and Web PWA from one Flutter codebase with Gitleaks secret scanning, Postgres integration CI, and automated builds.",
      },
    ],
    outcomes: [
      "Complete 58-screen dark & light UI blueprint and token system established prior to sprint execution.",
      "Append-only database audit triggers guarantee transparent financial tracking between partners.",
      "Unified GitHub Actions CI covers security scanning, backend migrations, and Flutter builds.",
    ],
    architectureStack: [
      {
        layer: "Mobile & PWA",
        detail: "Flutter · go_router · ID/EN i18n · 58-Screen Design System",
      },
      { layer: "Backend API", detail: "Node 22 · Fastify 5 · TypeScript Strict · AES-256-GCM" },
      { layer: "Database", detail: "PostgreSQL 16 · Prisma 7 · Append-Only Audit Triggers" },
      {
        layer: "CI & Security",
        detail: "GitHub Actions · Gitleaks · Android & iOS Build Pipelines",
      },
    ],
    architectureNote: "Flutter · Fastify 5 · Prisma 7 · PostgreSQL 16 · 58-Screen System",
    techStack: ["Flutter", "Fastify", "Prisma", "TypeScript", "PostgreSQL", "Figma"],
    previewImage: "/images/projects/sakinahplan/01-beranda-dark.webp",
    previewImageAlt: "SakinahPlan dark-mode Beranda wedding countdown and shared savings dashboard",
    shots: {
      front: "/images/projects/sakinahplan/01-beranda-dark.webp",
      back: "/images/projects/sakinahplan/02-keuangan-jago-dark.webp",
      layout: "portrait",
    },
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "Design System", value: "58 Screens (Dark & Light)" },
      { label: "Year", value: "2026" },
    ],
    links: [{ label: "Project details", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/sakinahplan/01-beranda-dark.webp",
        alt: "SakinahPlan dark-mode home screen showing akad countdown, savings progress, and CPP/CPW ratio",
        caption: "01 // Beranda Dark · Akad Countdown & Shared Savings",
      },
      {
        src: "/images/projects/sakinahplan/02-keuangan-jago-dark.webp",
        alt: "SakinahPlan Kantong Jago shared wedding pockets and recent transaction ledger",
        caption: "02 // Keuangan · Kantong Jago Shared Pockets",
      },
      {
        src: "/images/projects/sakinahplan/03-keuangan-bibit-dark.webp",
        alt: "SakinahPlan Bibit investment portfolio and SBN yield tracker",
        caption: "03 // Keuangan · Portofolio Bibit & SBN Tracking",
      },
      {
        src: "/images/projects/sakinahplan/04-onboarding-budget-dark.webp",
        alt: "SakinahPlan onboarding budget target and CPP/CPW savings ratio slider",
        caption: "04 // Onboarding · Target Budget & Ratio Calculator",
      },
      {
        src: "/images/projects/sakinahplan/05-pin-biometric-dark.webp",
        alt: "SakinahPlan dark-mode 6-digit PIN and biometric security lock screen",
        caption: "05 // Security · 6-Digit PIN & Biometric Unlock",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 09. Kasaba — KSPPS Cooperative Accounting SaaS (ERP)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-kasaba-kspps",
    slug: "kasaba-kspps-saas",
    title: "Kasaba — KSPPS Cooperative Accounting SaaS",
    category: "ERP",
    status: "published",
    workStatus: "Production",
    year: 2026,
    featured: false,
    sortOrder: 9,
    summary:
      "Multi-tenant Sharia cooperative (KSPPS) add-on built for Kasaba SME accounting SaaS (PSAK CoA, e-Faktur DJP): financing contracts, profit-sharing schedules, OTP-secured member portal, WhatsApp/email reminders, PDF statements, and expanded automated tests.",
    overview: [
      "Kasaba is a multi-tenant cloud accounting platform built for Indonesian SMEs with PSAK-compliant chart of accounts and e-Faktur DJP integration. I engineered the specialized KSPPS cooperative add-on where strict tenant isolation and financial calculation accuracy are mission-critical.",
      "Deliverables included Sharia financing contract workflows, profit-sharing calculation schedules, an OTP-authenticated member self-service portal, automated WhatsApp and email billing notifications, downloadable PDF statements, UAT hardening, and expanded automated regression tests.",
    ],
    role: "Fullstack Engineer",
    scope: "Multi-Tenant SaaS Add-on · Sharia Financing · OTP Portal",
    highlights: [
      {
        title: "Sharia Financing Contracts & Profit Sharing",
        detail:
          "Structured KSPPS financing contract lifecycle management and deterministic profit-sharing ledgers cleanly isolated per tenant.",
      },
      {
        title: "OTP Member Portal & PDF Statements",
        detail:
          "Member self-service portal protected by OTP verification with instant PDF financial statement generation.",
      },
      {
        title: "Automated Reminders & Automated Test Hardening",
        detail:
          "Integrated WhatsApp and email installment reminders alongside expanded automated test suites covering UAT edge cases.",
      },
    ],
    outcomes: [
      "Shipped production multi-tenant KSPPS modules cleanly integrated into Kasaba SME SaaS.",
      "Automated WhatsApp/email notifications reduced manual cooperative member follow-ups.",
      "Expanded automated test coverage protected financial accuracy across releases.",
    ],
    architectureStack: [
      { layer: "Application", detail: "Laravel · PHP · Multi-Tenant Industry Add-on Architecture" },
      { layer: "Auth & Isolation", detail: "OTP Verification · Strict Tenant-Scoped Queries" },
      { layer: "Comms & Docs", detail: "WhatsApp & Email Notification Pipelines · PDF Engine" },
      { layer: "Data & QA", detail: "MySQL · REST API · Expanded Automated Test Suite" },
    ],
    architectureNote: "Multi-Tenant SaaS · Laravel · PSAK Accounting · OTP & PDF",
    techStack: ["Laravel", "PHP", "MySQL", "REST API", "OTP Auth"],
    previewImage: "/images/projects/kasaba-kspps-saas/01-financing-ledger.webp",
    previewImageAlt:
      "Kasaba KSPPS multi-tenant Sharia cooperative financing contracts and profit-sharing ledger",
    shots: {
      front: "/images/projects/kasaba-kspps-saas/01-financing-ledger.webp",
      back: "/images/projects/kasaba-kspps-saas/02-member-portal.webp",
    },
    credits: [
      { label: "Client", value: "PT. Amanah Karya Indonesia" },
      { label: "Architecture", value: "Multi-Tenant SaaS" },
      { label: "Year", value: "2025 — 2026" },
    ],
    links: [{ label: "Case inquiry", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/kasaba-kspps-saas/01-financing-ledger.webp",
        alt: "Kasaba KSPPS multi-tenant Sharia financing contract ledger with PSAK CoA and tenant isolation",
        caption: "01 // Kasaba KSPPS · Sharia Financing Contracts & Profit-Sharing Ledger",
      },
      {
        src: "/images/projects/kasaba-kspps-saas/02-member-portal.webp",
        alt: "Kasaba OTP-authenticated member portal, WhatsApp/email reminders, and instant PDF statement preview",
        caption: "02 // OTP Member Portal · Automated Reminders & Instant PDF Statements",
      },
    ],
    updatedAt: "2026-12-08T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 10. KompetisiKu — Competition & Event Platform (Coding Folks — Web)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-kompetisiku",
    slug: "kompetisiku-platform",
    title: "KompetisiKu — Competition & Event Platform",
    category: "Web",
    status: "published",
    workStatus: "Shipped",
    year: 2025,
    featured: false,
    sortOrder: 10,
    summary:
      "End-to-end competition & event ecosystem where organizers publish timelines and prizes, participants register and pay, and leaderboards drive engagement — built across Next.js, Express, MongoDB, Turborepo, and an Android Kotlin client in dark & light themes.",
    overview: [
      "KompetisiKu unifies competitions and academic/tech events for participants, organizers, and platform administrators inside one multilingual (ID/EN), dark-and-light themed platform.",
      "I designed the full interface system in Figma (80+ screens across web, backoffice, and mobile) and built the Turborepo monorepo spanning the Next.js participant web app, Next.js admin backoffice, Express + MongoDB REST API, plus an Android Kotlin companion application.",
    ],
    role: "Fullstack Engineer & UI/UX Designer",
    scope: "Turborepo Web + Admin + API · Android Kotlin · UI/UX",
    highlights: [
      {
        title: "Organizer Publishing, Registration & Payments",
        detail:
          "Structured competition listings with timelines, prize breakdowns, eligibility requirements, registration forms, and payment verification flows.",
      },
      {
        title: "Leaderboards, Achievements & Dual-Theme UI",
        detail:
          "Gamified participant engagement with live rankings, achievement badges, Indonesian/English localization, and full dark/light mode parity.",
      },
      {
        title: "Turborepo Fullstack Monorepo + Android Client",
        detail:
          "Shared UI packages across Next.js web and admin backoffice backed by Express + MongoDB, paired with a dedicated Android Kotlin app.",
      },
    ],
    outcomes: [
      "Delivered complete 4-part ecosystem (Web, Admin Backoffice, Express API, Android Kotlin).",
      "14+ production web views and 22 mobile screens crafted with cohesive dark/light design tokens.",
      "Turborepo shared component library eliminated UI drift between participant and admin apps.",
    ],
    architectureStack: [
      { layer: "Web & Admin", detail: "Next.js · TypeScript · Tailwind CSS · Turborepo Shared UI" },
      { layer: "Backend API", detail: "Express.js · MongoDB · Registration & Payment Flows" },
      { layer: "Mobile & Design", detail: "Android · Kotlin · Figma Dual-Theme System" },
    ],
    architectureNote: "Next.js · Express · MongoDB · Turborepo · Kotlin Android",
    techStack: [
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Express",
      "MongoDB",
      "Turborepo",
      "Kotlin",
    ],
    previewImage: "/images/projects/kompetisiku-platform/front.webp",
    previewImageAlt: "KompetisiKu competition platform home screen",
    shots: {
      front: "/images/projects/kompetisiku-platform/front.webp",
      back: "/images/projects/kompetisiku-platform/back.webp",
    },
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "Role", value: "Fullstack & UI/UX" },
      { label: "Year", value: "2025" },
    ],
    links: [{ label: "Case inquiry", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/kompetisiku-platform/01.webp",
        alt: "KompetisiKu landing and discovery homepage",
        caption: "01 // Discovery Homepage · Featured Competitions",
      },
      {
        src: "/images/projects/kompetisiku-platform/02.webp",
        alt: "KompetisiKu authentication login screen in dark and light themes",
        caption: "02 // Authentication · Dark & Light Login",
      },
      {
        src: "/images/projects/kompetisiku-platform/04.webp",
        alt: "Competition detail view with timeline and prize breakdown",
        caption: "03 // Competition Detail · Timeline & Prizes",
      },
      {
        src: "/images/projects/kompetisiku-platform/06.webp",
        alt: "Participant registration and payment checkout interface",
        caption: "04 // Registration & Payment Verification",
      },
      {
        src: "/images/projects/kompetisiku-platform/09.webp",
        alt: "Leaderboard and participant achievement profile",
        caption: "05 // Leaderboard & Achievement Profile",
      },
      {
        src: "/images/projects/kompetisiku-platform/12.webp",
        alt: "Organizer and administrator dashboard view",
        caption: "06 // Organizer & Admin Management View",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 11. OxShiftGen — Global Game Jam '26 (OnTable Studio — Game)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-oxshiftgen",
    slug: "oxshiftgen",
    title: "OxShiftGen — Global Game Jam '26",
    category: "Game",
    status: "published",
    workStatus: "Shipped",
    year: 2026,
    featured: false,
    sortOrder: 11,
    summary:
      "Local 2-player 3D co-op puzzle-platformer built in Unity 6 for Global Game Jam 2026: coordinate around one Cursed Mask that grants speed boosts before triggering timed side effects (slippery, stun, invert) while hauling oxygen canisters.",
    overview: [
      "Built for Global Game Jam 2026 under OnTable Studio, OxShiftGen drops two local players inside a hazardous industrial facility where survival depends on sharing a single Cursed Mask and carrying oxygen canisters across switches and platforms.",
      "The mask holder gains a speed boost while the partner moves at 50% speed — but after 10 seconds the curse triggers random Slippery, Stun, or Invert side effects and forces a transfer, creating intense real-time communication and cooperative timing.",
    ],
    role: "Tech Lead & Unity Game Developer",
    scope: "Unity 6 URP · 2P Local Co-op · Global Game Jam '26",
    highlights: [
      {
        title: "Cursed Mask Push-and-Pull Co-op Mechanic",
        detail:
          "Timed 10-second power-up cycle alternating between speed boost and randomized Slippery, Stun, and Invert curses with manual & forced transfers.",
      },
      {
        title: "Dual Local Input & Oxygen Canister Puzzles",
        detail:
          "Two independent local player controllers with camera-relative movement, individual gas-mask oxygen meters, pressure pads, switches, and fall-safety resets.",
      },
      {
        title: "Rapid Game-Jam Delivery & itch.io Release",
        detail:
          "Shipped a complete playable 3D industrial co-op build within Global Game Jam '26 time constraints.",
      },
    ],
    outcomes: [
      "Shipped and published on itch.io under OnTable Studio for Global Game Jam 2026.",
      "Cleanly structured Unity 6 co-op input and mask state systems supporting rapid level iteration.",
    ],
    architectureStack: [
      { layer: "Game Engine", detail: "Unity 6 (6000.3.6f1) · Universal Render Pipeline (URP)" },
      { layer: "Co-op Systems", detail: "C# · Dual Local Input · Cursed Mask State Machine" },
      { layer: "Level & Safety", detail: "CharacterController · Switch Puzzles · Fall Reset" },
    ],
    architectureNote: "Unity 6 URP · C# · 2P Local Co-op · Global Game Jam '26",
    techStack: ["Unity", "C#"],
    previewImage: "/images/projects/oxshiftgen/02-carrying-canister.webp",
    previewImageAlt: "OxShiftGen two-player co-op oxygen canister hauling gameplay",
    shots: {
      front: "/images/projects/oxshiftgen/02-carrying-canister.webp",
      back: "/images/projects/oxshiftgen/01-title.webp",
    },
    credits: [
      { label: "Studio", value: "OnTable Studio" },
      { label: "Event", value: "Global Game Jam '26" },
      { label: "Mode", value: "2P Local Co-op (Desktop)" },
    ],
    links: [
      {
        label: "Play on itch.io",
        href: "https://ontable-studio.itch.io/oxshiftgen",
        kind: "live",
      },
    ],
    gallery: [
      {
        src: "/images/projects/oxshiftgen/01-title.webp",
        alt: "OxShiftGen title screen artwork",
        caption: "01 // Title Art — OxShiftGen",
      },
      {
        src: "/images/projects/oxshiftgen/02-carrying-canister.webp",
        alt: "Two players carrying an oxygen canister across a platform with oxygen meters",
        caption: "02 // Co-op Oxygen Canister Hauling & HUD Meters",
      },
      {
        src: "/images/projects/oxshiftgen/03-platform-room.webp",
        alt: "Industrial platform room with pressure pads and switches",
        caption: "03 // Switch & Pressure-Pad Puzzle Room",
      },
      {
        src: "/images/projects/oxshiftgen/04-ledge-route.webp",
        alt: "Player traversing an industrial ledge route",
        caption: "04 // Ledge Traversal & Mask Timing",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 12. Colgate 95% Vitamin C Blast — TV Booth Game (OnTable Studio — Game)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-colgate-booth",
    slug: "colgate-vitamin-c-blast",
    title: "Colgate 95% Vitamin C Blast — Booth Game",
    category: "Game",
    status: "published",
    workStatus: "Shipped",
    year: 2026,
    featured: false,
    sortOrder: 12,
    summary:
      "Offline-first portrait touchscreen arcade game built for Colgate Optic White Vitamin C on 43-inch vertical Android TV booths: tap floating Vitamin C molecules for 30 seconds to fill the toothbrush meter to 95%, complete with a turnkey venue install playbook.",
    overview: [
      "Commissioned through OnTable Studio for Colgate Optic White Vitamin C live brand activations, 95% Vitamin C Blast transforms a 43-inch portrait Android TV into an instant-play touchscreen kiosk.",
      "Built as an offline-first React + TypeScript PWA resilient to venue Wi-Fi drops, it features an animated attract loop, weighted molecule scoring (+3/+2/+1), a live 30-second toothbrush purity gauge, victory/time-up result screens, and a printable PDF venue setup guide.",
    ],
    role: "Tech Lead & Fullstack Game Developer",
    scope: 'Offline Portrait PWA · 43" TV Kiosk · Venue Playbook',
    highlights: [
      {
        title: "Offline-First 43-Inch Portrait TV PWA",
        detail:
          "Engineered zero-dependency offline caching and vertical 9:16 kiosk layout tuned for 43-inch Android TV touchscreen displays.",
      },
      {
        title: "30-Second Arcade Loop & Toothbrush Meter",
        detail:
          "Responsive floating molecule spawner (+3/+2/+1 scoring), visual feedback bursts, attract screen, and 95% purity victory states.",
      },
      {
        title: "Turnkey On-Site Installation Guide",
        detail:
          "Delivered structured `INSTALL.md` + printable PDF setup playbook so venue staff can deploy and operate kiosks reliably without engineering support.",
      },
    ],
    outcomes: [
      "Shipped production offline-first kiosk build ready for live Colgate event activations.",
      "Zero internet dependency prevented venue connectivity interruptions during high-traffic booths.",
    ],
    architectureStack: [
      { layer: "Game Client", detail: "React · TypeScript · Tailwind CSS · 9:16 Portrait Canvas" },
      { layer: "Offline Kiosk", detail: 'Vite · Service Worker PWA · 43" Android TV Target' },
      { layer: "Operations", detail: "Turnkey Venue Install Playbook (Markdown + PDF)" },
    ],
    architectureNote: 'React · TypeScript · Offline PWA · 43" Portrait TV Booth',
    techStack: ["React", "TypeScript", "Tailwind CSS", "Vite", "PWA"],
    previewImage: "/images/projects/colgate-vitamin-c-blast/01-title.webp",
    previewImageAlt: "Colgate 95% Vitamin C Blast booth game cover",
    shots: {
      front: "/images/projects/colgate-vitamin-c-blast/01-title.webp",
      back: "/images/projects/colgate-vitamin-c-blast/03-gameplay-flow.webp",
    },
    credits: [
      { label: "Client", value: "Colgate (via OnTable Studio)" },
      { label: "Hardware", value: '43" Portrait Android TV' },
      { label: "Year", value: "2026" },
    ],
    links: [{ label: "Studio inquiry", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/colgate-vitamin-c-blast/01-title.webp",
        alt: "Colgate 95% Vitamin C Blast title cover",
        caption: "01 // Brand Activation Title — Colgate 95% Vitamin C Blast",
      },
      {
        src: "/images/projects/colgate-vitamin-c-blast/02-booth-screens.webp",
        alt: "Attract screen, live gameplay, and 95% victory screens on vertical booth displays",
        caption: "02 // Portrait Booth Screens · Attract, Gameplay & Victory",
      },
      {
        src: "/images/projects/colgate-vitamin-c-blast/03-gameplay-flow.webp",
        alt: "How to Play scoring guide beside live 30-second toothbrush meter gameplay",
        caption: "03 // Scoring Guide (+3/+2/+1) & Live Toothbrush Gauge",
      },
      {
        src: "/images/projects/colgate-vitamin-c-blast/04-results.webp",
        alt: "95% victory screen and time-up screen with Home and Play Again buttons",
        caption: "04 // Victory & Time-Up Result States",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 13. OnTable Studio Web & 9-Module Admin CMS (OnTable Studio — Web)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-ontable-platform",
    slug: "ontable-studio-platform",
    title: "OnTable Studio Web & Admin CMS",
    category: "Web",
    status: "published",
    workStatus: "Production",
    year: 2026,
    featured: false,
    sortOrder: 13,
    summary:
      "Bilingual (ID/EN) retro CRT studio portfolio website paired with a standalone 9-module Admin Dashboard CMS featuring dual Warm Light/CRT Dark themes, RBAC, Audit Log, Revision History, Social Share Preview, Media Picker/Image Crop, and Command Palette.",
    overview: [
      "As Tech Lead at OnTable Studio, I architected two cleanly separated web platforms: the public bilingual (ID/EN) CRT console portfolio (`landing-page-ontable.vercel.app`) and a dedicated internal Studio Operations & Content Management System (`admin-dashboard`).",
      "The public site features toggleable CRT shaders, structured JSON-LD SEO, lightbox galleries, and a live design-system route; the Admin CMS spans 9 full modules with role-based permissions, audit trails, revision rollback, live social share previews, image cropping, keyboard command palette, and guided onboarding.",
    ],
    role: "Tech Lead & Fullstack Developer",
    scope: "Bilingual CRT Studio Web · 9-Module Admin CMS",
    highlights: [
      {
        title: "Bilingual CRT Console Portfolio & SEO",
        detail:
          "Vite 8 + React 19 + TypeScript 6 + Tailwind v4 studio site with EN/ID localization, toggleable CRT shader overlay, JSON-LD metadata, and interactive design system.",
      },
      {
        title: "9-Module Standalone Admin Dashboard CMS",
        detail:
          "Includes Overview KPIs, Project Editor with live Social Share Preview, Media Picker & Image Crop Modal, Revision History, Audit Log, and RBAC Manager.",
      },
      {
        title: "Keyboard-First Studio UX & Dual Theme",
        detail:
          "Warm Studio Light default + Warm Charcoal CRT Dark toggle, Command Palette, keyboard shortcuts modal, and interactive feature onboarding tour.",
      },
    ],
    outcomes: [
      "Launched live OnTable Studio portfolio at landing-page-ontable.vercel.app with full Vitest coverage.",
      "Decoupled 9-module Admin CMS keeps marketing bundles lean while giving studio staff full content control.",
    ],
    architectureStack: [
      {
        layer: "Public Showcase",
        detail: "Vite 8 · React 19 · TypeScript 6 · Tailwind CSS v4 · i18n",
      },
      {
        layer: "Admin CMS (9 Mods)",
        detail: "RBAC · Audit Log · Revisions · Image Crop · Command Palette",
      },
      { layer: "Quality & CI", detail: "Vitest · Testing Library · ESLint Flat · GitHub Actions" },
    ],
    architectureNote: "Vite 8 · React 19 · TypeScript 6 · Bilingual CRT · 9-Module CMS",
    techStack: ["React", "TypeScript", "Tailwind CSS", "Vite", "SEO"],
    previewImage: "/images/projects/ontable-studio-platform/01-admin-overview.webp",
    previewImageAlt: "OnTable Studio 9-module Admin Desk dashboard overview",
    shots: {
      front: "/images/projects/ontable-studio-platform/01-admin-overview.webp",
      back: "/images/projects/ontable-studio-platform/02-landing-hero.webp",
    },
    credits: [
      { label: "Studio", value: "OnTable Studio" },
      { label: "Scope", value: "Public Web + 9-Module CMS" },
      { label: "Year", value: "2026" },
    ],
    links: [
      {
        label: "Live studio site",
        href: "https://landing-page-ontable.vercel.app/",
        kind: "live",
      },
    ],
    gallery: [
      {
        src: "/images/projects/ontable-studio-platform/01-admin-overview.webp",
        alt: "OnTable Studio Admin Desk telemetry overview with KPI cards and studio activity chart",
        caption: "01 // OnTable Admin Desk · Telemetry KPIs & Activity Charts",
      },
      {
        src: "/images/projects/ontable-studio-platform/02-landing-hero.webp",
        alt: "OnTable Studio public bilingual landing page hero featuring Craftboard Heroes",
        caption: "02 // OnTable Public Web · Bilingual Hero & Featured Deck",
      },
      {
        src: "/images/projects/ontable-studio-platform/03-admin-cms.webp",
        alt: "OnTable Admin CMS side-by-side English and Indonesian content editor",
        caption: "03 // Bilingual Content Editor · EN / ID Side-by-Side CMS",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 14. Coding Folks Web & Hub CMS (Coding Folks — Web)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-coding-folks-platform",
    slug: "coding-folks-platform",
    title: "Coding Folks Web & Hub CMS",
    category: "Web",
    status: "published",
    workStatus: "Production",
    year: 2026,
    featured: false,
    sortOrder: 14,
    summary:
      "Bilingual (EN/ID) agency landing page (codingfolks.dev) engineered with Vite 8, React 19, TypeScript 6, Tailwind v4, and strict Nginx CSP/security headers — paired with Coding Folks Hub, an internal Payload CMS 3 + Next.js + PostgreSQL portal.",
    overview: [
      "Coding Folks' digital presence pairs a high-craft bilingual marketing site (interactive project sliders, isometric Journey canvas, quote estimator, design system showcase, and automated i18n parity tests) with Coding Folks Hub as the team's internal source of truth.",
      "Built on Payload CMS 3, Next.js standalone, PostgreSQL, and Docker, Coding Folks Hub manages landing-page data imports, internal revenue/marketing operations, and automated TypeScript type generation.",
    ],
    role: "Founder & Lead Developer",
    scope: "Bilingual Agency Site · Payload CMS 3 Internal Hub",
    highlights: [
      {
        title: "High-Craft Bilingual Agency Site (`codingfolks.dev`)",
        detail:
          "Vite 8 + React 19 + TS 6 + Tailwind v4 with EN/ID parity testing, Storybook documentation, interactive quote flow, and strict Nginx CSP/security hardening.",
      },
      {
        title: "Coding Folks Hub (Payload CMS 3 + Next.js)",
        detail:
          "Internal team portal and CMS backed by PostgreSQL, automated landing-page importers, Vitest unit/integration suites, and Docker standalone builds.",
      },
      {
        title: "Cohesive Brand Ecosystem & Chrome Theme",
        detail:
          "Unified brand tokens across the web platform, reusable `starter-landing` agency template, and the Coding Folks Chrome Theme.",
      },
    ],
    outcomes: [
      "Shipped bilingual agency flagship backed by strict automated lint, typecheck, and Vitest pipelines.",
      "Nginx CSP + real-IP + security-header hardening applied across production Docker images.",
    ],
    architectureStack: [
      { layer: "Agency Web", detail: "Vite 8 · React 19 · TypeScript 6 · Tailwind v4 · i18next" },
      { layer: "Internal Hub CMS", detail: "Payload CMS 3 · Next.js · PostgreSQL · Docker" },
      { layer: "Security & QA", detail: "Nginx CSP Hardening · Vitest · Husky · Commitlint" },
    ],
    architectureNote: "Vite 8 · React 19 · Payload CMS 3 · Next.js · PostgreSQL · Docker",
    techStack: [
      "Next.js",
      "React",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "Payload CMS",
      "PostgreSQL",
      "Docker",
    ],
    previewImage: "/images/projects/coding-folks-platform/01-hero.webp",
    previewImageAlt: "Coding Folks agency website dark hero showcase",
    shots: {
      front: "/images/projects/coding-folks-platform/01-hero.webp",
      back: "/images/projects/coding-folks-platform/02-services.webp",
    },
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "Scope", value: "Agency Web + Payload Hub CMS" },
      { label: "Year", value: "2026" },
    ],
    links: [{ label: "codingfolks.dev", href: "https://codingfolks.dev", kind: "live" }],
    gallery: [
      {
        src: "/images/projects/coding-folks-platform/01-hero.webp",
        alt: "Coding Folks desktop hero section with metrics strip",
        caption: "01 // Coding Folks · Desktop Hero & Engineering Metrics",
      },
      {
        src: "/images/projects/coding-folks-platform/02-services.webp",
        alt: "Coding Folks dark bento services showcase covering web, mobile, UI/UX, and APIs",
        caption: "02 // Services Bento · Web, Mobile, UI/UX & API Integration",
      },
      {
        src: "/images/projects/coding-folks-platform/03-design-system.webp",
        alt: "Coding Folks design system tokens, color palette, and typography showcase",
        caption: "03 // Design System · Reusable Tokens & Type Scale",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 15. Jakarta Tourism — Enjoy Jakarta Portal (Coding Folks / Medarya — Web)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-jakarta-tourism",
    slug: "jakarta-tourism-portal",
    title: "Jakarta Tourism — Enjoy Jakarta",
    category: "Web",
    status: "published",
    workStatus: "Production",
    year: 2023,
    featured: false,
    sortOrder: 15,
    summary:
      "Official multilingual tourism portal of Jakarta (enjoy.jakarta.go.id) unifying city destinations, seasonal events, hotel directories, travel articles, and 360° virtual tours — designed in Figma and delivered with Nuxt, Vue.js, and GSAP.",
    overview: [
      "Enjoy Jakarta serves domestic and international travelers planning trips across DKI Jakarta — bringing destinations, culinary spots, hotels, curated cultural events, and interactive 360° virtual tours into one accessible portal.",
      "Working under PT. Medarya Technology for Disparekraf DKI Jakarta (and featured in Coding Folks' public showcase), I designed responsive Figma layouts, custom tourism iconography, and interactive UI components built with Nuxt, Vue.js, and GSAP.",
    ],
    role: "UI Designer & Frontend Developer",
    scope: "Government Tourism Portal · Multilingual · 360° Tours",
    highlights: [
      {
        title: "City-Wide Destination & Event Discovery",
        detail:
          "Structured editorial discovery across landmarks, heritage quarters, hotels, culinary guides, and seasonal Jakarta event calendars.",
      },
      {
        title: "Multilingual & 360° Virtual Tour Integration",
        detail:
          "Designed multilingual navigation and embedded 360° virtual destination previews for international visitors.",
      },
      {
        title: "Bespoke Visual & Motion Assets",
        detail:
          "Created custom vector tourism icons, Jakarta map graphics, and promotional motion assets in Figma, Illustrator, and After Effects.",
      },
    ],
    outcomes: [
      "Live government tourism portal serving Jakarta visitors at enjoy.jakarta.go.id.",
      "Unified UI design language across desktop, mobile, and campaign sub-themes.",
    ],
    architectureStack: [
      { layer: "Frontend", detail: "Nuxt · Vue.js · GSAP Animations · Responsive UI" },
      { layer: "Design & Assets", detail: "Figma · Adobe Illustrator · After Effects Motion" },
      { layer: "Features", detail: "Multilingual Content · 360° Virtual Tours · Event Directory" },
    ],
    architectureNote: "Nuxt · Vue.js · GSAP · Multilingual Portal · Figma",
    techStack: ["Nuxt", "Vue.js", "GSAP", "Figma", "Adobe Creative Suite"],
    previewImage: "/images/projects/jakarta-tourism-portal/front.webp",
    previewImageAlt: "Jakarta Tourism Enjoy Jakarta homepage preview",
    shots: {
      front: "/images/projects/jakarta-tourism-portal/front.webp",
      back: "/images/projects/jakarta-tourism-portal/back.webp",
    },
    credits: [
      { label: "Client", value: "Disparekraf DKI Jakarta" },
      { label: "Role", value: "UI Designer & Frontend" },
      { label: "Year", value: "2022 — 2023" },
    ],
    links: [{ label: "enjoy.jakarta.go.id", href: "https://enjoy.jakarta.go.id/", kind: "live" }],
    gallery: [
      {
        src: "/images/projects/jakarta-tourism-portal/01.webp",
        alt: "Enjoy Jakarta hero and featured city destinations",
        caption: "01 // Enjoy Jakarta Homepage",
      },
      {
        src: "/images/projects/jakarta-tourism-portal/02.webp",
        alt: "Destination exploration grid",
        caption: "02 // City Destinations Directory",
      },
      {
        src: "/images/projects/jakarta-tourism-portal/03.webp",
        alt: "Events and cultural agenda listing",
        caption: "03 // Events & Cultural Agenda",
      },
      {
        src: "/images/projects/jakarta-tourism-portal/05.webp",
        alt: "Accommodation and hotel recommendations",
        caption: "04 // Places to Stay & Recommendations",
      },
      {
        src: "/images/projects/jakarta-tourism-portal/07.webp",
        alt: "Travel articles and editorial stories",
        caption: "05 // Editorial Travel Articles",
      },
      {
        src: "/images/projects/jakarta-tourism-portal/08.webp",
        alt: "Interactive city guide view",
        caption: "06 // Interactive Guide & Footer",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 16. Disparekraf DKI Jakarta Official Portal (Coding Folks / Medarya — Web)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-disparekraf",
    slug: "disparekraf-jakarta",
    title: "Disparekraf DKI Jakarta Portal",
    category: "Web",
    status: "published",
    workStatus: "Production",
    year: 2023,
    featured: false,
    sortOrder: 16,
    summary:
      "Official provincial portal of Jakarta's Office of Tourism and Creative Economy (disparekraf.jakarta.go.id) covering agency policies, public announcements, news, activity calendars, and PPID public information — plus seasonal Jakcation event themes.",
    overview: [
      "Disparekraf DKI Jakarta's official portal centralizes regulatory policies, press releases, creative-economy programs, activity calendars, and public information disclosures (PPID) for citizens, tourism operators, and creative entrepreneurs.",
      "I designed the responsive Figma prototypes, agency vector graphics, and interactive frontend components alongside seasonal Jakcation website themes and motion-graphic campaign ads.",
    ],
    role: "UI Designer & Frontend Developer",
    scope: "Provincial Gov Portal · Jakcation Themes · Motion Ads",
    highlights: [
      {
        title: "Structured Public Information & Policy Portal",
        detail:
          "Clear information architecture for provincial announcements, creative-economy news, agency profiles, regulatory docs, and PPID services.",
      },
      {
        title: "Responsive Frontend & Seasonal Jakcation Themes",
        detail:
          "Built responsive UI components across Nuxt/Vue, Tailwind CSS, and Alpine.js/React/Angular event campaign themes matching national & Jakarta holidays.",
      },
      {
        title: "Visual Identity, Maps & Campaign Motion",
        detail:
          "Produced Disparekraf Jakarta vector maps, event booklets, banners, and Independence/Travel motion ads in Illustrator, Photoshop, Premiere Pro & After Effects.",
      },
    ],
    outcomes: [
      "Live provincial government portal running at disparekraf.jakarta.go.id.",
      "Consistent accessible layouts across 12+ core public portal sections and seasonal campaigns.",
    ],
    architectureStack: [
      { layer: "Portal Frontend", detail: "Nuxt · Vue.js · Tailwind CSS · Responsive Components" },
      { layer: "Design & Motion", detail: "Figma · Adobe Illustrator · Photoshop · After Effects" },
      { layer: "Governance", detail: "Public Information (PPID) · News · Event Calendar" },
    ],
    architectureNote: "Nuxt · Vue.js · Tailwind CSS · Gov Portal · Figma",
    techStack: ["Nuxt", "Vue.js", "Tailwind CSS", "Figma", "Adobe Creative Suite"],
    previewImage: "/images/projects/disparekraf-jakarta/front.webp",
    previewImageAlt: "Disparekraf DKI Jakarta portal homepage",
    shots: {
      front: "/images/projects/disparekraf-jakarta/front.webp",
      back: "/images/projects/disparekraf-jakarta/back.webp",
    },
    credits: [
      { label: "Client", value: "Disparekraf DKI Jakarta" },
      { label: "Role", value: "UI Designer & Frontend" },
      { label: "Year", value: "2022 — 2023" },
    ],
    links: [
      {
        label: "disparekraf.jakarta.go.id",
        href: "https://disparekraf.jakarta.go.id/",
        kind: "live",
      },
    ],
    gallery: [
      {
        src: "/images/projects/disparekraf-jakarta/01.webp",
        alt: "Disparekraf DKI Jakarta homepage",
        caption: "01 // Provincial Agency Homepage",
      },
      {
        src: "/images/projects/disparekraf-jakarta/02.webp",
        alt: "Agency news and press releases",
        caption: "02 // News & Official Announcements",
      },
      {
        src: "/images/projects/disparekraf-jakarta/04.webp",
        alt: "Creative economy programs and policies",
        caption: "03 // Policies & Creative Economy Programs",
      },
      {
        src: "/images/projects/disparekraf-jakarta/06.webp",
        alt: "Activity calendar and public events",
        caption: "04 // Activity Calendar",
      },
      {
        src: "/images/projects/disparekraf-jakarta/09.webp",
        alt: "Agency profile and organizational structure",
        caption: "05 // Agency Profile & Structure",
      },
      {
        src: "/images/projects/disparekraf-jakarta/12.webp",
        alt: "PPID public information office page",
        caption: "06 // Public Information Office (PPID)",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 17. Casa Varya Residences (Coding Folks / Freelance — Web)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-casavarya",
    slug: "casavarya-residences",
    title: "Casa Varya Residences — Property Web",
    category: "Web",
    status: "published",
    workStatus: "Production",
    year: 2024,
    featured: false,
    sortOrder: 17,
    summary:
      "Editorial residential property website for Casa Varya Residences by Mudaya Land in West Jakarta (casavarya.com): master plan showcase, interactive house-type floor plans, neighborhood highlights, and direct sales lead capture built with Next.js & TypeScript.",
    overview: [
      "Casa Varya Residences needed an elevated digital showcase tailored to homebuyers evaluating location, architectural character, site master plans, and multi-floor unit specifications.",
      "I designed the complete brand iconography and page layouts in Figma/Illustrator and engineered the responsive Next.js, React, TypeScript, Tailwind CSS, and Swiper build focused on smooth gallery browsing and direct WhatsApp/sales conversion.",
    ],
    role: "UI/UX Designer & Frontend Developer",
    scope: "Next.js Property Showcase · Floor Plans · Lead Funnel",
    highlights: [
      {
        title: "Architectural Master Plan & House Floor Plans",
        detail:
          "Structured unit comparison showcasing room layouts, dimensions, and Swiper-powered visual walkthroughs for every residential type.",
      },
      {
        title: "Buyer-Centric Location & Sales Lead Flow",
        detail:
          "Highlights West Jakarta connectivity, nearby amenities, and frictionless direct inquiry touchpoints to the Mudaya Land sales team.",
      },
      {
        title: "Custom Brand Iconography & Responsive Craft",
        detail:
          "Created bespoke Casa Varya vector icons in Adobe Illustrator paired with optimized Sharp image rendering in Next.js.",
      },
    ],
    outcomes: [
      "Launched production property showcase for Mudaya Land at casavarya.com.",
      "Clean component hierarchy delivered fast mobile load times for property-ad traffic.",
    ],
    architectureStack: [
      { layer: "Frontend", detail: "Next.js 14 · React · TypeScript · Tailwind CSS · Swiper" },
      { layer: "Design", detail: "Figma · Custom Casa Varya Illustrator Icons" },
      { layer: "Conversion", detail: "Interactive Floor Plans · Direct Sales Lead Capture" },
    ],
    architectureNote: "Next.js · React · TypeScript · Tailwind CSS · Swiper",
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Figma"],
    previewImage: "/images/projects/casavarya-residences/front.webp",
    previewImageAlt: "Casa Varya Residences property website hero",
    shots: {
      front: "/images/projects/casavarya-residences/front.webp",
      back: "/images/projects/casavarya-residences/back.webp",
    },
    credits: [
      { label: "Client", value: "Mudaya Land (West Jakarta)" },
      { label: "Role", value: "UI/UX & Next.js Dev" },
      { label: "Year", value: "2024" },
    ],
    links: [{ label: "casavarya.com", href: "https://www.casavarya.com/", kind: "live" }],
    gallery: [
      {
        src: "/images/projects/casavarya-residences/01.webp",
        alt: "Casa Varya Residences hero and architectural story",
        caption: "01 // Casa Varya Residences · Hero & Site Overview",
      },
      {
        src: "/images/projects/casavarya-residences/02.webp",
        alt: "Casa Varya house types, floor plans, and inquiry section",
        caption: "02 // Master Plan, House Types & Floor Plans",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 18. Expilon — 1st Place Astro 2022 UI Design (UI/UX)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-expilon",
    slug: "expilon-mobile-ui",
    title: "Expilon — 1st Place Astro 2022 UI Design",
    category: "UI/UX",
    status: "published",
    workStatus: "Shipped",
    year: 2022,
    featured: false,
    sortOrder: 18,
    summary:
      "1st Place winning mobile app design at Astro 2022 Chaos UI Design Division: a dark-mode developer social & code-portfolio platform where engineers share project feeds, browse code snippets, and connect with peers.",
    overview: [
      "Expilon ('Gather Code Portfolio') won 1st Place in the Astro 2022 Chaos UI Design competition (December 2022). Designed as a dark-first mobile community tailored for developers, it blends rich project feed cards, peer stories, tag-based discovery, and direct messaging.",
      "The complete design package covers brand identity (custom Expilon monogram in Illustrator), splash/auth onboarding, feed creation, search discovery, and peer chat interfaces in Figma.",
    ],
    role: "UI/UX Designer",
    scope: "Award-Winning Mobile App UI · Brand Identity",
    highlights: [
      {
        title: "1st Place — Astro 2022 Chaos UI Design",
        detail:
          "Recognized for cohesive dark-mode visual hierarchy, crisp developer-oriented interaction patterns, and original brand execution.",
      },
      {
        title: "Complete Mobile User Journey",
        detail:
          "Designed 8 core screens covering Splash, Login/Register, Developer Story Feed, Project Publishing (`Add Feed`), Tag Search, and Messaging.",
      },
    ],
    outcomes: [
      "Awarded 1st Place in the Astro 2022 Chaos UI Design Division (STT Terpadu Nurul Fikri).",
      "Established reusable dark emerald/obsidian mobile card and navigation patterns.",
    ],
    architectureStack: [
      { layer: "UI/UX Design", detail: "Figma · Mobile Prototyping · Dark-Mode Design Tokens" },
      { layer: "Brand Identity", detail: "Adobe Illustrator · Custom Expilon Monogram" },
    ],
    architectureNote: "Figma · Adobe Illustrator · 1st Place Astro 2022 UI Design",
    techStack: ["Figma", "Adobe Creative Suite", "UI Design", "Prototyping"],
    previewImage: "/images/projects/expilon-mobile-ui/02-homepage.webp",
    previewImageAlt: "Expilon dark emerald mobile app developer feed",
    shots: {
      front: "/images/projects/expilon-mobile-ui/02-homepage.webp",
      back: "/images/projects/expilon-mobile-ui/03-search.webp",
      layout: "portrait",
    },
    credits: [
      { label: "Award", value: "1st Place · Astro 2022" },
      { label: "Deliverable", value: "Mobile UI + Brand Logo" },
      { label: "Year", value: "2022" },
    ],
    links: [{ label: "Discuss design", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/expilon-mobile-ui/02-homepage.webp",
        alt: "Expilon mobile homepage developer feed",
        caption: "01 // Developer Stories & Code Portfolio Feed",
      },
      {
        src: "/images/projects/expilon-mobile-ui/03-search.webp",
        alt: "Expilon search and tag discovery screen",
        caption: "02 // Search & Tech Tag Discovery",
      },
      {
        src: "/images/projects/expilon-mobile-ui/04-add-feeds.webp",
        alt: "Expilon add feed project composer screen",
        caption: "03 // Project Post & Media Composer",
      },
      {
        src: "/images/projects/expilon-mobile-ui/01-mockup.webp",
        alt: "Expilon isometric dark mobile mockup presentation",
        caption: "04 // Expilon Presentation Mockup · 1st Place Astro 2022",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 19. Covid Guide — 2nd Place Astro 2021 UI/UX (UI/UX)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-covid-guide",
    slug: "covid-guide-ui",
    title: "Covid Guide — 2nd Place Astro 2021 UI/UX",
    category: "UI/UX",
    status: "published",
    workStatus: "Shipped",
    year: 2021,
    featured: false,
    sortOrder: 19,
    summary:
      "2nd Place winning public-health web platform design at Astro 2021 IPTEK UI/UX Division: live pandemic statistics dashboard, verified Indonesian & global news, illustrated 8-step hygiene education, and regional vaccination schedule discovery.",
    overview: [
      "Covid Guide earned 2nd Place in the Astro 2021 IPTEK UI/UX Division (December 2021), designed to make critical pandemic telemetry, health guidance, and vaccination registration schedules clear and scannable for everyday Indonesian citizens.",
      "The interface balances high-contrast live case charts in the hero with calm, editorial step-by-step preventive education and filterable vaccination clinic schedules across Depok, Jakarta, Bandung, and Bogor.",
    ],
    role: "UI/UX Designer",
    scope: "Public Health Web UI/UX · Data Visualization",
    highlights: [
      {
        title: "2nd Place — Astro 2021 IPTEK UI/UX Division",
        detail:
          "Recognized for clear information hierarchy translating dense public-health data into an approachable civic web experience.",
      },
      {
        title: "Telemetry Dashboard, Education & Vaccine Schedules",
        detail:
          "Combines live global/Indonesia trend graphs, verified health news, an 8-point preventive guide, and regional vaccination booking listings.",
      },
    ],
    outcomes: [
      "Awarded 2nd Place in Astro 2021 IPTEK UI/UX Division during freshman year.",
      "Demonstrated clear visual contrast between urgent data readouts and calm instructional content.",
    ],
    architectureStack: [
      { layer: "UI/UX Design", detail: "Figma · Civic Information Architecture · Data UI" },
      { layer: "Visual Assets", detail: "Adobe Creative Suite · Illustrated Health Guides" },
    ],
    architectureNote: "Figma · Civic Health Data UI · 2nd Place Astro 2021 UI/UX",
    techStack: ["Figma", "UI Design", "Responsive Systems"],
    previewImage: "/images/projects/covid-guide-ui/01-hero-stats.webp",
    previewImageAlt: "Covid Guide dark-mode public health statistics dashboard hero",
    shots: {
      front: "/images/projects/covid-guide-ui/01-hero-stats.webp",
      back: "/images/projects/covid-guide-ui/02-berita-dark.webp",
    },
    credits: [
      { label: "Award", value: "2nd Place · Astro 2021" },
      { label: "Domain", value: "Civic Public Health UI" },
      { label: "Year", value: "2021" },
    ],
    links: [{ label: "Discuss design", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/covid-guide-ui/01-hero-stats.webp",
        alt: "Covid Guide dark hero showing global statistics and live trend chart",
        caption: "01 // Live Pandemic Telemetry & Trend Graph Hero",
      },
      {
        src: "/images/projects/covid-guide-ui/02-berita-dark.webp",
        alt: "Covid Guide curated Indonesian and global verified news cards",
        caption: "02 // Verified Indonesia & World Health News",
      },
      {
        src: "/images/projects/covid-guide-ui/03-vaksinasi-dark.webp",
        alt: "Covid Guide regional vaccination booking listings across West Java and Jakarta",
        caption: "03 // Regional Vaccination Schedule Listings",
      },
      {
        src: "/images/projects/covid-guide-ui/01-overview.webp",
        alt: "Covid Guide full web showcase covering live stats, news, 8-step guide, and vaccination schedules",
        caption: "04 // Full Overview Presentation · 2nd Place Astro 2021",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },

  /* --------------------------------------------------------------------------
   * 20. Axen, Boffax & GiBo — 3D Product UI Concepts (Coding Folks — UI/UX)
   * ------------------------------------------------------------------------ */
  {
    id: "proj-3d-product-concepts",
    slug: "3d-product-concepts",
    title: "Axen, Boffax & GiBo — 3D Product UI Trio",
    category: "UI/UX",
    status: "published",
    workStatus: "Shipped",
    year: 2022,
    featured: false,
    sortOrder: 20,
    summary:
      "Curated Coding Folks Figma showcase of three high-contrast 3D product landing & e-commerce systems: Axen (compact Bluetooth speaker), Boffax (refillable medical syringe), and GiBo (sporty electric scooter store).",
    overview: [
      "Featured on Coding Folks' portfolio, this trio of Figma product-marketing concepts explores distinct visual languages across hardware audio, medical precision, and electric mobility.",
      "Axen pairs dark industrial contrast with hardware callouts on volume/bass dials; Boffax contrasts authoritative clinical red-and-white hero storytelling with doctor endorsements and medicine carousels; GiBo energizes an electric scooter shop with deep navy surfaces, electric green accents, and oversized outline typography.",
    ],
    role: "UI/UX & Product Visual Designer",
    scope: "3 Complete Product Landing & Shop Concepts in Figma",
    highlights: [
      {
        title: "Axen — Dark Hardware Audio Landing & Shop",
        detail:
          "Annotated 3D Bluetooth speaker hero with sliding volume, bass, and treble callouts, spec grids, best-sellers, and customer stories.",
      },
      {
        title: "Boffax — Clinical Medical Device Showcase",
        detail:
          "Bold red-and-white hero opening directly on a customizable refillable syringe, transitioning into dark technical features and clinician endorsements.",
      },
      {
        title: "GiBo — Electric Scooter Storefront",
        detail:
          "Deep navy & electric green sporty storefront with interactive colorway specs, oversized outline section watermarks, filterable product grid, and reviews.",
      },
    ],
    outcomes: [
      "Featured across Coding Folks' public UI/UX portfolio showcase.",
      "Demonstrates adaptable art direction across consumer electronics, medtech, and EV commerce.",
    ],
    architectureStack: [
      {
        layer: "Interface Systems",
        detail: "Figma · Reusable Product Sections & Component Variants",
      },
      {
        layer: "Art Direction",
        detail: "3D Product Callout Layouts · High-Contrast E-Commerce UI",
      },
    ],
    architectureNote: "Figma · 3D Product Callouts · E-Commerce & Brand Concepts",
    techStack: ["Figma", "UI Design", "Design Systems", "Prototyping"],
    previewImage: "/images/projects/3d-product-concepts/axen-front.webp",
    previewImageAlt: "Axen, Boffax, and GiBo 3D product UI concepts",
    shots: {
      front: "/images/projects/3d-product-concepts/axen-front.webp",
      back: "/images/projects/3d-product-concepts/gibo-front.webp",
    },
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "Collection", value: "Axen · Boffax · GiBo" },
      { label: "Year", value: "2022" },
    ],
    links: [{ label: "Discuss UI/UX", href: "/#contact", kind: "case-study" }],
    gallery: [
      {
        src: "/images/projects/3d-product-concepts/axen-front.webp",
        alt: "Axen Bluetooth speaker dark hero with hardware callouts",
        caption: "01 // Axen · Bluetooth Speaker Hero & Spec Callouts",
      },
      {
        src: "/images/projects/3d-product-concepts/axen-full.webp",
        alt: "Axen full landing page and audio storefront",
        caption: "02 // Axen · Full Landing Page & Storefront",
      },
      {
        src: "/images/projects/3d-product-concepts/boffax-front.webp",
        alt: "Boffax medical refillable syringe red-and-white hero",
        caption: "03 // Boffax · Medical Syringe Hero",
      },
      {
        src: "/images/projects/3d-product-concepts/boffax-full.webp",
        alt: "Boffax complete clinical product landing page",
        caption: "04 // Boffax · Full Product Storytelling & Endorsements",
      },
      {
        src: "/images/projects/3d-product-concepts/gibo-front.webp",
        alt: "GiBo electric scooter navy and green hero",
        caption: "05 // GiBo · Electric Scooter Hero & Color Specs",
      },
      {
        src: "/images/projects/3d-product-concepts/gibo-full.webp",
        alt: "GiBo full e-commerce storefront and product grid",
        caption: "06 // GiBo · Full Electric Mobility Storefront",
      },
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
];

/**
 * NDA-protected enterprise systems engineered in production — documented factually
 * without disclosing client names, internal branding, or restricted UI screenshots.
 */
export const CONFIDENTIAL_PROJECTS_SEED: readonly ConfidentialProject[] = [
  {
    id: "conf-marketplace-events",
    slug: "confidential-marketplace-events",
    sector: "E-Commerce & Events",
    title: "Marketplace, QR Event Ticketing & Link-in-Bio Suite",
    year: "2024 — 2025",
    summary:
      "Multi-product digital commerce and live-event operations platform spanning an online marketplace, QR-based event check-in with real-time admin scan dashboards, and customizable link-in-bio pages.",
    points: [
      "Marketplace checkout flow with cart, product reviews, wishlists, and multi-courier shipping options",
      "QR code event ticketing paired with admin live-scan dashboards, waiting lists, invitations, and certificates",
      "Themeable link-in-bio pages with real-time visit analytics",
      "Xendit payment gateway integration backed by Redis & Laravel Horizon workers, WhatsApp notices, and PDF/Excel exports",
    ],
    techStack: ["Laravel", "React", "Redis", "MySQL", "REST API"],
    status: "published",
    sortOrder: 1,
  },
  {
    id: "conf-recruitment",
    slug: "confidential-recruitment-platform",
    sector: "Recruitment",
    title: "Multi-Role Job Application & Recruitment Platform",
    year: "2025 — 2026",
    summary:
      "Bilingual hiring portal connecting employers and job seekers across three distinct roles (Superadmin, Company, Applicant), including frictionless guest applications without mandatory account registration.",
    points: [
      "Frictionless guest job applications alongside authenticated applicant profiles",
      "Company hiring dashboard with interactive data tables, analytics charts, and drag-and-drop pipelines",
      "Role-based Laravel REST API with token authentication, audit activity logs, and auto-generated interactive API docs",
      "Bilingual Next.js + TypeScript + Tailwind CSS frontend packaged in Docker",
    ],
    techStack: ["Laravel", "Next.js", "TypeScript", "Tailwind CSS", "Docker"],
    status: "published",
    sortOrder: 2,
  },
  {
    id: "conf-manufacturing",
    slug: "confidential-manufacturing-cms-crm",
    sector: "Manufacturing",
    title: "Bilingual Manufacturing Site with Custom CRM & CMS",
    year: "2026",
    summary:
      "Animated Indonesian/English marketing website for a packaging manufacturer paired with a bespoke standalone Next.js + Prisma + PostgreSQL CMS and lead-capture CRM built from scratch without third-party CMS lock-in.",
    points: [
      "Bilingual marketing website engineered with Next.js, Framer Motion, and GSAP animations",
      "Purpose-built TipTap rich-text CMS and media manager running natively on Next.js & PostgreSQL",
      "Lead CRM fed via a hardened public contact API with reCAPTCHA spam protection and automated email notifications",
      "Containerized PostgreSQL + Prisma migrations shipped as standalone Docker images",
    ],
    techStack: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "GSAP", "Docker"],
    status: "published",
    sortOrder: 3,
  },
  {
    id: "conf-payroll",
    slug: "confidential-hr-payroll-suite",
    sector: "HR & Payroll (Karejo)",
    title: "All-in-One HR Payroll & Employee Self-Service Suite",
    year: "2022 — 2023",
    summary:
      "Multi-platform HR and payroll product (CV Karejo Indonesia) combining Figma web & mobile UI/UX leadership with a Next.js HR admin portal, Express/MongoDB API, and React Native employee app.",
    points: [
      "Payslip engine supporting income/deduction components, tax, and holiday allowance (THR) configuration",
      "Annual, special, permit, and sick-leave balances paired with shift schedules and overtime rules",
      "Internal announcements, events, task tracking, and field client visit logs",
      "Role-based JWT authorization, scheduled background jobs, and complete web + mobile Figma handoff",
    ],
    techStack: ["Next.js", "Express", "MongoDB", "React", "Figma"],
    status: "published",
    sortOrder: 4,
  },
];

export const CAREERS_SEED: readonly CareerEntry[] = [
  {
    id: "career-coding-folks",
    slug: "coding-folks",
    company: "Coding Folks",
    role: "Founder & Lead Developer",
    employmentType: "Founder",
    location: "Remote",
    period: "Oct 2026 — Present",
    durationMonths: 3,
    isCurrent: true,
    status: "published",
    sortOrder: 1,
    summary:
      "Founded and lead a software engineering studio owning system architecture, open-source tooling, AI SaaS products, design systems, and CI/CD standards.",
    highlights: [
      "Architected Rakit (`modular-ai-platform`), completing Phases 1–3 of a self-hosted & Cloud SaaS modular AI business platform and multi-network Social Studio (Next.js 16, NestJS 12, BullMQ, PostgreSQL 17, Prisma 7, Redis 8).",
      "Shipped Teskra v3.5, an offline-first PWA craft pattern & pixel-art studio (< 156 kB gzip) backed by a Hono + PostgreSQL 16 + Cloudflare R2 community API.",
      "Released Claude Switcher (MIT open-source Windows tray app in Tauri 2 & Rust) and lead SakinahPlan (Flutter + Fastify 5 + Prisma 7 + 58-screen FigCraft design system).",
      "Built codingfolks.dev (Vite 8, React 19, TS 6, Nginx CSP) and Coding Folks Hub internal CMS (Payload CMS 3, Next.js, PostgreSQL).",
    ],
    projects: [
      "Rakit Modular AI Platform",
      "Teskra v3.5 PWA & Community",
      "Claude Switcher (Tauri 2)",
      "SakinahPlan Mobile & API",
      "Coding Folks Web & Payload Hub CMS",
    ],
    techStack: [
      "Next.js",
      "NestJS",
      "Flutter",
      "Fastify",
      "Hono",
      "Prisma",
      "Tauri",
      "Rust",
      "Payload CMS",
      "GitHub Actions",
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "career-ontable-studio",
    slug: "ontable-studio",
    company: "OnTable Studio",
    role: "Tech Lead, Full Stack & Game Developer",
    employmentType: "Tech Lead",
    location: "Remote",
    period: "Oct 2026 — Present",
    durationMonths: 3,
    isCurrent: true,
    status: "published",
    sortOrder: 2,
    summary:
      "Lead technical architecture, gameplay programming, delivery quality, and studio web/CMS infrastructure across commercial activations and indie game releases.",
    highlights: [
      "Engineered three Unity 6 URP titles: Craftboard Heroes (3D action roguelike with Quick Draw time-slow, live on itch.io), Ketik Mancing (2nd Place KMIPN VII Padang 2025 typing-fishing game), and OxShiftGen (Global Game Jam '26 2P local co-op puzzle-platformer).",
      "Delivered Colgate '95% Vitamin C Blast', an offline-first portrait touchscreen PWA booth game for 43-inch vertical Android TV displays with a turnkey venue install playbook.",
      "Built OnTable Studio's bilingual (ID/EN) CRT portfolio site and standalone 9-module Admin Dashboard CMS (RBAC, Audit Log, Revision History, Image Crop, Command Palette).",
    ],
    projects: [
      "Craftboard Heroes (Unity 6)",
      "Ketik Mancing — 2nd Place KMIPN VII",
      "OxShiftGen (Global Game Jam '26)",
      "Colgate 95% Vitamin C Blast (TV Booth)",
      "OnTable Landing Page & 9-Module Admin CMS",
    ],
    techStack: ["Unity", "C#", "React", "TypeScript", "Tailwind CSS", "Vite", "PWA", "SEO"],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "career-amanah-fullstack",
    slug: "amanah-karya-fullstack",
    company: "PT. Amanah Karya Indonesia",
    role: "Fullstack Developer",
    employmentType: "Freelance",
    location: "Depok",
    period: "Sep 2025 — Present",
    durationMonths: 15,
    isCurrent: true,
    status: "published",
    sortOrder: 3,
    summary:
      "Delivered production HRIS mobile/web platforms, 26+ custom Odoo 19 ERP modules, multi-tenant cooperative accounting SaaS, and confidential client web/CRM platforms.",
    highlights: [
      "Solo-built SiHRIS Mobile (Flutter, Clean Architecture, BLoC) serving thousands of employees across live GPS/face attendance, time-off, reimbursement, and notifications, automated with GitLab CI/CD and Firebase App Distribution.",
      "Built HRIS web modules in Laravel, React.js, and Next.js covering live attendance, payroll, approval workflows, RBAC, and the API-driven SiHRIS landing page.",
      "Developed and maintained 26+ custom Odoo 19 modules (mflash-erp, 18+ live in daily production) for multi-branch automotive operations — plus loyalty REST API, public repair tracking, native Android integration, bilingual guidebooks, and deploy scripts.",
      "Built the KSPPS Sharia cooperative add-on for Kasaba multi-tenant SME accounting SaaS alongside confidential recruitment and bilingual manufacturing CMS/CRM client platforms.",
    ],
    projects: [
      "SiHRIS Mobile & Web",
      "mflash-erp (26+ Odoo 19 Modules + Android)",
      "Kasaba KSPPS Cooperative SaaS",
      "Confidential Recruitment & Manufacturing CRM/CMS",
    ],
    techStack: [
      "Flutter",
      "Laravel",
      "Next.js",
      "React",
      "Odoo 19",
      "Python",
      "PostgreSQL",
      "Redis",
      "Android",
      "GitLab CI",
    ],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "career-amanah-intern",
    slug: "amanah-karya-intern",
    company: "PT. Amanah Karya Indonesia",
    role: "Web Developer",
    employmentType: "Internship",
    location: "Depok",
    period: "Sep 2024 — Mar 2025",
    durationMonths: 7,
    isCurrent: false,
    status: "published",
    sortOrder: 4,
    summary:
      "Built core internal web operations modules, marketplace/event ticketing features, and real-time QR event check-in dashboards on Laravel and React.",
    highlights: [
      "Developed core application features including announcements, reimbursement policy management, and internal ticketing workflows.",
      "Implemented QR code–based event check-in paired with admin live-scan dashboards (React + Redux Toolkit) and spreadsheet reporting via Laravel Excel.",
      "Supported high-volume marketplace and link-in-bio event pipelines integrated with Xendit and Redis/Horizon queues.",
    ],
    projects: [
      "HR Operations & Ticketing Modules",
      "QR Event Check-in & Live Scan Dashboard",
      "Marketplace & Event Commerce Support",
    ],
    techStack: ["Laravel", "PHP", "React", "MySQL", "Redis", "JavaScript"],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "career-sttnf-lecturer",
    slug: "stt-nurul-fikri-assistant-lecturer",
    company: "STT Terpadu Nurul Fikri",
    role: "Assistant Lecturer — Web Programming & UI/UX",
    employmentType: "Part-time",
    location: "South Jakarta",
    period: "Feb 2024 — Jul 2024",
    durationMonths: 6,
    isCurrent: false,
    status: "published",
    sortOrder: 5,
    summary:
      "Taught undergraduate lab sessions on fullstack web development and practical UI/UX engineering.",
    highlights: [
      "Taught Web Programming (PHP & Laravel) and UI/UX foundations across hands-on practical classes and open discussion sessions.",
      "Produced structured learning modules, code walkthroughs, and recorded tutorial videos for undergraduate students.",
    ],
    projects: ["PHP & Laravel Lab Curriculum", "UI/UX Tutorial Video Series"],
    techStack: ["PHP", "Laravel", "Figma", "HTML5", "CSS3"],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "career-medarya-disparekraf",
    slug: "medarya-technology-disparekraf",
    company: "PT. Medarya Technology (Client: Disparekraf)",
    role: "Frontend Developer / UI Designer",
    employmentType: "Government Contract",
    location: "East Jakarta",
    period: "May 2022 — Dec 2023",
    durationMonths: 20,
    isCurrent: false,
    status: "published",
    sortOrder: 6,
    summary:
      "Designed and built responsive public web portals, seasonal event themes, and motion campaign assets for Jakarta's provincial tourism and creative economy platforms.",
    highlights: [
      "Designed and contributed frontend interfaces for Enjoy Jakarta (`enjoy.jakarta.go.id`) and Disparekraf DKI Jakarta (`disparekraf.jakarta.go.id`) across Nuxt/Vue, React, Angular, and Alpine.js.",
      "Maintained seasonal Jakcation website themes aligned with Indonesian and Jakarta cultural events alongside operator manual books.",
      "Produced bespoke vector maps, iconography, social kits, and motion-graphic campaign ads using Figma, Illustrator, Photoshop, Premiere Pro, and After Effects.",
    ],
    projects: [
      "Enjoy Jakarta Tourism Portal",
      "Disparekraf DKI Jakarta Portal",
      "Jakcation Themes & Motion Ads",
    ],
    techStack: ["Nuxt", "Vue.js", "React", "GSAP", "JavaScript", "Figma", "Adobe Creative Suite"],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "career-karejo",
    slug: "karejo-indonesia",
    company: "CV Karejo Indonesia",
    role: "Lead Design UI/UX",
    employmentType: "Contract",
    location: "East Jakarta",
    period: "Sep 2022 — Aug 2023",
    durationMonths: 12,
    isCurrent: false,
    status: "published",
    sortOrder: 7,
    summary:
      "Owned end-to-end UI/UX direction and frontend collaboration for an all-in-one HR and payroll product spanning Next.js desktop web and React Native mobile.",
    highlights: [
      "Led UI/UX design for Karejo's all-in-one HR & payroll platform across web and mobile in Figma, including custom brand icon sets.",
      "Collaborated directly with Next.js, Express/MongoDB, and React Native engineering teams to guarantee accurate component handoff and interaction states.",
    ],
    projects: ["Karejo All-in-One HR & Payroll Platform (Web & Mobile)"],
    techStack: ["Figma", "Design Systems", "Next.js", "Express", "MongoDB"],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "career-cipta-teknologi",
    slug: "cipta-teknologi-sistem-indonesia",
    company: "CV Cipta Teknologi Sistem Indonesia",
    role: "UI Designer",
    employmentType: "Contract",
    location: "East Jakarta",
    period: "Aug 2022 — Jan 2023",
    durationMonths: 6,
    isCurrent: false,
    status: "published",
    sortOrder: 8,
    summary:
      "Crafted a structured corporate web identity and responsive dark/light page layouts aligned with company branding.",
    highlights: [
      "Designed the corporate company-profile website in Figma across dark and light presentations with clean hierarchy aligned to stakeholder brand guidelines.",
    ],
    projects: ["CTSI Corporate Company Profile Website"],
    techStack: ["Figma", "UI Design", "Responsive Systems"],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "career-jarvis-integrasi",
    slug: "jarvis-integrasi-solusi",
    company: "PT Jarvis Integrasi Solusi",
    role: "Implementation Engineer",
    employmentType: "Freelance",
    location: "South Jakarta",
    period: "Sep 2021 — May 2022",
    durationMonths: 9,
    isCurrent: false,
    status: "published",
    sortOrder: 9,
    summary:
      "Supported mission-critical network system implementation, validation, topology documentation, and visual deliverables for national defense projects.",
    highlights: [
      "Supported enterprise network implementation deliverables for the Indonesian National Military Force (Cisco/Nokia hardware topologies).",
      "Executed FATP and SPE validation, technical documentation reviews, and field backup engineering alongside visual deliverables.",
    ],
    projects: ["Defense Network Implementation & FATP/SPE Validation"],
    techStack: ["System Implementation", "FATP & SPE Validation", "Technical Documentation"],
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
];
