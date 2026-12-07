import type { CareerEntry, PortfolioProject, SiteProfile } from "./schema";

/**
 * Local single-source-of-truth dataset populated from
 * CV ATS_Irsal Fathi Farhat_2026_Final.docx.
 * Swap `lib/content/repository.ts` to Supabase once the Admin CMS is connected.
 */

export const SITE_PROFILE_SEED: SiteProfile = {
  id: "profile-bobogeng",
  brandName: "BOBOGENG",
  fullName: "Irsal Fathi Farhat",
  degreeSuffix: "S. Kom.",
  role: "Fullstack, Flutter & Odoo 19 Engineer",
  tagline:
    "I engineer production web, Flutter, and Odoo 19 systems — turning complex company operations into software teams rely on daily.",
  availabilityLabel: "Available for fullstack, Flutter & Odoo 19 consulting",
  availabilityDetail:
    "Open for fullstack architecture, Flutter mobile releases, Odoo 19 ERP customization, and technical leadership.",
  availabilityNote:
    "Need an enterprise HRIS or ERP rollout, a resilient mobile app, or a fast Next.js and Laravel platform? Let's scope it together.",
  location: "Depok, Indonesia",
  timezone: "UTC+7",
  email: "irsalfathifarhat@gmail.com",
  domain: "bobogeng.com",
  portraitSrc: "/images/me.JPG",
  portraitCaption: "irsal_fathi.raw · 4x4 bayer",
  aboutLead:
    "Five years shipping HRIS apps for thousands of employees, 18+ Odoo 19 ERP modules, and multi-tenant SaaS — while leading teams at Coding Folks and OnTable Studio.",
  aboutParagraphs: [
    "I'm Irsal Fathi Farhat, S. Kom. (Bobogeng), a Fullstack Engineer working end-to-end across Laravel, React/Next.js, Flutter, and Odoo 19. From messy operational spreadsheets to CI/CD-backed releases, I focus on clean architecture and software that stays maintainable long after handoff.",
    "Cumlaude Informatics graduate from STT Terpadu Nurul Fikri (GPA 3.95 / 4.00) with four national and campus design/engineering competition awards.",
  ],
  specs: [
    { label: "Focus", value: "Fullstack Web, Flutter Mobile, Odoo 19 ERP" },
    {
      label: "Core stack",
      value: "Laravel, Next.js, React, Flutter, Odoo 19, Fastify, Prisma, Tauri",
    },
    { label: "Infrastructure", value: "PostgreSQL, MySQL, Docker, GitLab CI, GitHub Actions" },
    {
      label: "Education",
      value: "B.Sc. Informatics · STT Terpadu Nurul Fikri (GPA 3.95, Cumlaude)",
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
      detail: "2021 — 2026 · Web, mobile & ERP",
    },
    {
      id: "stat-odoo",
      index: "S-02",
      value: "18",
      accentSuffix: "+",
      label: "Odoo 19 modules",
      detail: "mflash-erp · Live automotive ops",
    },
    {
      id: "stat-roles",
      index: "S-03",
      value: "9",
      label: "Roles & engagements",
      detail: "Founder, Tech Lead, Fullstack, UI",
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
      title: "2nd Place — Technology Optimization (KMIPN VII, Ketik Mancing)",
      issuer: "National Informatics Competition · Padang",
    },
    {
      id: "cred-bnsp",
      year: "2025",
      title: "Certified Junior Web Developer (Valid through 2028)",
      issuer: "Badan Nasional Sertifikasi Profesi (BNSP)",
    },
    {
      id: "cred-bangkit",
      year: "2024",
      title: "Bangkit Academy 2023 Batch 2 — Android Learning Path",
      issuer: "Google, Tokopedia, Gojek & Traveloka",
    },
    {
      id: "cred-astro",
      year: "2022",
      title: "1st Place — Astro 2022 UI Design & Outstanding Student Award",
      issuer: "STT Terpadu Nurul Fikri · Depok",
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
      handle: "@Bobogeng",
      href: "https://youtube.com/@Bobogeng",
      iconSrc: "/icons/youtube.svg",
    },
  ],
  updatedAt: "2026-12-06T00:00:00.000Z",
};

export const PROJECTS_SEED: readonly PortfolioProject[] = [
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
      "Solo-built Flutter employee self-service app (Clean Architecture) used by thousands of employees for live attendance, time-off, reimbursement, and notifications — paired with Laravel, React, and Next.js HRIS modules covering payroll, RBAC, and approval flows.",
    overview: [
      "SiHRIS serves daily human-resource operations for PT. Amanah Karya Indonesia and client organizations, bringing live attendance tracking, leave requests, expense reimbursement, and operational notifications into a single employee self-service workflow.",
      "On mobile, I architected and shipped the Flutter application solo using Clean Architecture so domain logic, API repositories, and presentation states remain testable and easy to extend. On web, I engineered supporting Laravel, React, and Next.js modules for payroll administration, role-based access control, and multi-stage approval pipelines.",
    ],
    role: "Fullstack & Solo Mobile Engineer",
    scope: "Flutter ESS App · Web HRIS · CI/CD",
    highlights: [
      {
        title: "Employee Self-Service Mobile App",
        detail:
          "Solo-built Flutter application structured with Clean Architecture covering live attendance check-in/out, time-off requests, reimbursement claims, and push notifications.",
      },
      {
        title: "Payroll, RBAC & Approval Modules",
        detail:
          "Web administration modules built with Laravel, React, and Next.js for payroll runs, granular role permissions, and hierarchical approval workflows.",
      },
      {
        title: "Automated Release Pipeline",
        detail:
          "Configured GitLab CI/CD and Firebase App Distribution so QA testers and stakeholders receive versioned builds automatically on every release branch.",
      },
    ],
    outcomes: [
      "Adopted in production by thousands of active employees for daily attendance and HR self-service.",
      "Clean Architecture separation reduced regression risk across mobile feature iterations.",
      "Automated GitLab CI/CD + Firebase App Distribution eliminated manual APK/IPA packaging overhead.",
    ],
    architectureStack: [
      {
        layer: "Mobile Client",
        detail: "Flutter · Dart · Clean Architecture · Firebase Messaging",
      },
      { layer: "Web & Admin UI", detail: "Next.js · React · Role-Based HRIS Dashboards" },
      { layer: "Backend & API", detail: "Laravel REST API · RBAC · Payroll & Approval Workflows" },
      { layer: "Delivery & Ops", detail: "GitLab CI/CD · Firebase App Distribution" },
    ],
    architectureNote: "Flutter Clean Architecture · Laravel · Next.js · GitLab CI/CD",
    techStack: ["Flutter", "Dart", "Laravel", "Next.js", "React", "GitLab CI", "Firebase"],
    previewImage: "/images/projects.png",
    previewImageAlt: "SiHRIS Mobile & Web workstation preview",
    shots: {
      front: "/images/projects.png",
      back: "/images/home.png",
    },
    credits: [
      { label: "Client", value: "PT. Amanah Karya Indonesia" },
      { label: "Role", value: "Fullstack & Solo Mobile Engineer" },
      { label: "Delivery", value: "GitLab CI/CD + Firebase Distribution" },
    ],
    links: [
      { label: "Discuss project", href: "/#contact", kind: "live" },
      { label: "GitHub profile", href: "https://github.com/Bobogeng", kind: "source" },
    ],
    gallery: [
      {
        src: "/images/projects.png",
        alt: "SiHRIS Mobile & Web engineering workstation overview",
        caption: "01 // Workstation & Mobile Build Bench",
      },
      {
        src: "/images/home.png",
        alt: "Dual-display system architecture workspace",
        caption: "02 // Web HRIS & API Console Environment",
      },
      {
        src: "/images/about.png",
        alt: "Release pipeline & QA verification desk",
        caption: "03 // GitLab CI/CD & Distribution Setup",
      },
    ],
    updatedAt: "2026-12-06T00:00:00.000Z",
  },
  {
    id: "proj-mflash-erp",
    slug: "mflash-odoo-19-erp",
    title: "mflash-erp — 18+ Custom Odoo 19 Modules",
    category: "ERP",
    status: "published",
    workStatus: "Production",
    year: 2026,
    featured: false,
    sortOrder: 2,
    summary:
      "End-to-end automotive repair ERP suite on Odoo 19 covering repair orders, inventory, invoicing, sales dashboards, financial reports, expense approvals, RBAC, master-data approvals, auto SKU/barcode, and membership loyalty.",
    overview: [
      "mflash-erp is a comprehensive custom Odoo 19 enterprise suite tailored for live automotive repair workshop operations — connecting service intake, spare-part stock control, billing, accounting oversight, and customer retention in a single database.",
      "I engineered 18+ custom production modules across Odoo 19's Python ORM and XML view layer, introducing approval gates for master data and expenses, automated SKU/barcode generation, executive sales dashboards, and containerized deployment scripts.",
    ],
    role: "Odoo 19 & Backend Engineer",
    scope: "18+ Custom ERP Modules · Operations & Finance",
    highlights: [
      {
        title: "Workshop Repair Orders & Inventory Sync",
        detail:
          "Connected automotive repair orders directly to spare-part inventory movements, invoicing, and automated SKU/barcode generation.",
      },
      {
        title: "Governance, RBAC & Multi-Level Approvals",
        detail:
          "Implemented fine-grained role-based access control alongside structured approval workflows for operational expenses and master-data changes.",
      },
      {
        title: "Sales Dashboards, Financial Reports & Loyalty",
        detail:
          "Delivered custom operational sales dashboards, financial reporting views, and integrated customer membership loyalty tracking.",
      },
    ],
    outcomes: [
      "18+ custom Odoo 19 modules running live across daily automotive repair operations.",
      "Standardized inventory tracking via automated SKU & barcode assignment.",
      "Repeatable Docker-backed deployment scripts streamlined module rollouts and staging checks.",
    ],
    architectureStack: [
      { layer: "ERP Framework", detail: "Odoo 19 · 18+ Custom Addon Modules" },
      { layer: "Business Logic", detail: "Python ORM · Workflow State Machines · RBAC Rules" },
      { layer: "Views & Reports", detail: "XML Views · QWeb Financial Reports · Sales Dashboards" },
      { layer: "Data & Infra", detail: "PostgreSQL · Docker · Automated Deploy Scripts" },
    ],
    architectureNote: "Odoo 19 · Python ORM · XML Views · Automated Deploy Scripts",
    techStack: ["Odoo 19", "Python", "XML", "PostgreSQL", "Docker"],
    credits: [
      { label: "Scope", value: "18+ Custom Production Modules" },
      { label: "Domain", value: "Automotive Workshop ERP" },
      { label: "Year", value: "2025 — 2026" },
    ],
    links: [{ label: "Case inquiry", href: "/#contact", kind: "case-study" }],
    gallery: [],
    updatedAt: "2026-12-06T00:00:00.000Z",
  },
  {
    id: "proj-kasaba-kspps",
    slug: "kasaba-kspps-saas",
    title: "Kasaba — KSPPS Cooperative Accounting SaaS",
    category: "Web",
    status: "published",
    workStatus: "Production",
    year: 2026,
    featured: false,
    sortOrder: 3,
    summary:
      "Multi-tenant cooperative add-on built for Kasaba accounting SaaS: financing contracts, profit sharing calculations, OTP-secured member portal, WhatsApp/email reminders, PDF statements, and expanded automated test coverage.",
    overview: [
      "Kasaba KSPPS extends a multi-tenant cloud accounting SaaS platform to meet the specific financial workflows of Sharia savings-and-loan cooperatives (KSPPS), where strict tenant isolation and calculation precision are non-negotiable.",
      "I built core cooperative modules covering financing contracts, profit-sharing schedules, an OTP-authenticated member self-service portal, automated WhatsApp and email payment reminders, downloadable PDF member statements, and expanded automated test suites.",
    ],
    role: "Fullstack Engineer",
    scope: "Multi-Tenant Cooperative SaaS Add-on",
    highlights: [
      {
        title: "Financing Contracts & Profit Sharing",
        detail:
          "Implemented structured KSPPS financing contract lifecycle management and accurate profit-sharing calculations across multi-tenant ledgers.",
      },
      {
        title: "OTP-Secured Member Portal & Statements",
        detail:
          "Built a member-facing portal protected by OTP verification with on-demand PDF statement generation.",
      },
      {
        title: "Automated Reminders & Test Hardening",
        detail:
          "Integrated WhatsApp and email billing notifications alongside expanded automated test coverage protecting financial logic.",
      },
    ],
    outcomes: [
      "Shipped production multi-tenant KSPPS modules cleanly integrated into Kasaba SaaS.",
      "Reduced manual member follow-ups through automated WhatsApp/email payment reminders.",
      "Expanded automated test coverage increased release confidence on financial calculations.",
    ],
    architectureStack: [
      { layer: "Application", detail: "Laravel · PHP · Multi-Tenant Module Architecture" },
      { layer: "Auth & Security", detail: "OTP Verification · Tenant-Scoped Data Isolation" },
      { layer: "Comms & Docs", detail: "WhatsApp & Email Notification Pipelines · PDF Engine" },
      { layer: "Data & QA", detail: "MySQL · REST API · Expanded Automated Test Suite" },
    ],
    architectureNote: "Multi-tenant SaaS · Laravel · Automated Test Suite · PDF Engine",
    techStack: ["Laravel", "PHP", "MySQL", "REST API", "OTP Auth"],
    credits: [
      { label: "Role", value: "Fullstack Engineer" },
      { label: "Architecture", value: "Multi-Tenant SaaS" },
      { label: "Year", value: "2025 — 2026" },
    ],
    links: [{ label: "Case inquiry", href: "/#contact", kind: "case-study" }],
    gallery: [],
    updatedAt: "2026-12-06T00:00:00.000Z",
  },
  {
    id: "proj-claude-switcher",
    slug: "claude-switcher",
    title: "Claude Switcher (Open Source)",
    category: "Tools",
    status: "published",
    workStatus: "Shipped",
    year: 2026,
    featured: false,
    sortOrder: 4,
    summary:
      "Open-source Windows desktop application built with Tauri for running multiple Claude Desktop accounts side-by-side, complete with bilingual UI and automated GitHub release pipelines.",
    overview: [
      "Power users and engineers working across personal and client workspaces often need to keep multiple Claude Desktop accounts accessible without constantly logging out and losing session context.",
      "Built under Coding Folks as an open-source Windows utility, Claude Switcher uses Tauri, React, and TypeScript to provide isolated side-by-side account profiles with a lightweight native footprint, bilingual UI support, and automated GitHub Actions release builds.",
    ],
    role: "Founder & Lead Developer",
    scope: "Open-Source Windows Desktop Utility",
    highlights: [
      {
        title: "Side-by-Side Account Isolation",
        detail:
          "Enables switching and running multiple Claude Desktop profiles cleanly on Windows without manual credential resets.",
      },
      {
        title: "Lightweight Tauri Native Shell",
        detail:
          "Paired a fast React + TypeScript interface with Tauri's native OS bridge for minimal RAM overhead and snappy launch times.",
      },
      {
        title: "Bilingual UI & Automated Releases",
        detail:
          "Shipped with Indonesian/English interface switching and CI-driven GitHub Actions pipelines for reproducible installers.",
      },
    ],
    outcomes: [
      "Released publicly as an open-source Windows desktop tool under Coding Folks.",
      "Automated GitHub Actions release workflow generates versioned installers with zero manual packaging.",
      "Bilingual UI ensures immediate accessibility for both Indonesian and international developers.",
    ],
    architectureStack: [
      { layer: "Desktop Runtime", detail: "Tauri · Native Windows Process & Profile Handling" },
      { layer: "Frontend UI", detail: "React · TypeScript · Bilingual Interface" },
      { layer: "CI/CD Release", detail: "GitHub Actions Automated Installer Builds" },
    ],
    architectureNote: "Tauri Desktop · TypeScript · Automated CI Releases",
    techStack: ["Tauri", "TypeScript", "React", "GitHub Actions"],
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "License", value: "Open Source" },
      { label: "Year", value: "2026" },
    ],
    links: [{ label: "Source code", href: "https://github.com/Bobogeng", kind: "source" }],
    gallery: [],
    updatedAt: "2026-12-06T00:00:00.000Z",
  },
  {
    id: "proj-sakinahplan",
    slug: "sakinahplan",
    title: "SakinahPlan — Wedding & Finance Planner",
    category: "Mobile",
    status: "published",
    workStatus: "In development",
    year: 2026,
    featured: false,
    sortOrder: 5,
    summary:
      "Mobile wedding and personal finance planner engineered with Flutter, Fastify, and Prisma — backed by a 58-screen design system and automated iOS and Android build pipelines.",
    overview: [
      "SakinahPlan helps couples plan wedding milestones, vendor budgets, and joint personal finances from one cohesive mobile companion — replacing scattered spreadsheets with structured savings targets and preparation checklists.",
      "As Founder & Lead Developer at Coding Folks, I architected the full cross-platform stack: a Flutter client built atop a 58-screen design system, a type-safe Fastify + Prisma + PostgreSQL API backend, and automated iOS and Android CI build pipelines.",
    ],
    role: "Founder & Lead Developer",
    scope: "Flutter Mobile · Fastify API · 58-Screen System",
    highlights: [
      {
        title: "58-Screen Unified Design System",
        detail:
          "Designed and structured a complete 58-screen component specification keeping budgeting, checklist, and couple collaboration flows consistent.",
      },
      {
        title: "Type-Safe Fastify & Prisma Backend",
        detail:
          "Engineered a high-throughput TypeScript REST API backed by Prisma ORM and PostgreSQL for wedding budgets and personal finance tracking.",
      },
      {
        title: "Dual-Platform Mobile CI Pipelines",
        detail:
          "Configured automated Android and iOS build workflows to keep internal testing builds synced across development milestones.",
      },
    ],
    outcomes: [
      "58-screen mobile design system established as the single blueprint for frontend implementation.",
      "End-to-end TypeScript + Prisma schema guarantees strict API data integrity across mobile releases.",
      "Automated iOS and Android build pipelines accelerate QA validation cycles.",
    ],
    architectureStack: [
      { layer: "Mobile App", detail: "Flutter · 58-Screen Design System · Cross-Platform UI" },
      { layer: "Backend API", detail: "Fastify · TypeScript · REST Contracts" },
      { layer: "Database Layer", detail: "Prisma ORM · PostgreSQL" },
      { layer: "Build & CI", detail: "Automated iOS & Android Build Pipelines" },
    ],
    architectureNote: "Flutter · Fastify · Prisma · 58-Screen Design System",
    techStack: ["Flutter", "Fastify", "Prisma", "TypeScript", "PostgreSQL"],
    credits: [
      { label: "Team", value: "Coding Folks" },
      { label: "Scope", value: "58-Screen Mobile + API" },
      { label: "Year", value: "2026" },
    ],
    links: [{ label: "Project details", href: "/#contact", kind: "case-study" }],
    gallery: [],
    updatedAt: "2026-12-06T00:00:00.000Z",
  },
  {
    id: "proj-ontable-colgate",
    slug: "ontable-colgate-booth",
    title: "OnTable Studio & Colgate Vitamin C Blast",
    category: "Web",
    status: "published",
    workStatus: "Shipped",
    year: 2026,
    featured: false,
    sortOrder: 6,
    summary:
      "Delivered an offline touchscreen portrait-TV booth game for Colgate alongside OnTable Studio's bilingual (ID/EN) portfolio website, reusable component system, and SEO architecture.",
    overview: [
      "At OnTable Studio, I led technical architecture and full-stack delivery across two distinct client and studio initiatives: an interactive on-site brand activation for Colgate and the studio's own bilingual digital showcase.",
      "For Colgate 'Vitamin C Blast', I engineered an offline-capable portrait-TV touchscreen game resilient to venue connectivity drops, paired with an on-site deployment guide. In parallel, I built OnTable Studio's ID/EN portfolio site with reusable UI primitives and structured SEO.",
    ],
    role: "Tech Lead, Full Stack & Game Developer",
    scope: "Offline TV Booth Game · Bilingual Studio Platform",
    highlights: [
      {
        title: "Offline Portrait-TV Touchscreen Game",
        detail:
          "Engineered Colgate 'Vitamin C Blast' as an offline-ready PWA optimized for vertical touchscreen TV kiosks at live event booths.",
      },
      {
        title: "On-Site Venue Installation Playbook",
        detail:
          "Delivered turnkey setup documentation and kiosk configuration guidelines for reliable booth operations without internet dependency.",
      },
      {
        title: "Bilingual Studio Web Platform & SEO",
        detail:
          "Architected OnTable Studio's Indonesian/English website with reusable component primitives, crisp retro visual craft, and structured SEO metadata.",
      },
    ],
    outcomes: [
      "Shipped Colgate 'Vitamin C Blast' ready for offline vertical-TV touchscreen booth activations.",
      "Launched OnTable Studio's bilingual (ID/EN) portfolio with reusable UI components and clean SEO architecture.",
      "Established code-review and delivery standards across studio client engagements.",
    ],
    architectureStack: [
      { layer: "Interactive Booth", detail: "React · TypeScript · Offline PWA Portrait-TV Game" },
      { layer: "Studio Web", detail: "React · Tailwind CSS · Bilingual (ID/EN) Component System" },
      { layer: "Build & SEO", detail: "Vite · Structured Metadata · Venue Install Guide" },
    ],
    architectureNote: "React · TypeScript · Offline PWA Booth · Bilingual SEO",
    techStack: ["React", "TypeScript", "Tailwind CSS", "Vite", "PWA"],
    credits: [
      { label: "Studio", value: "OnTable Studio" },
      { label: "Role", value: "Tech Lead & Fullstack" },
      { label: "Year", value: "2026" },
    ],
    links: [{ label: "Studio work", href: "/#contact", kind: "case-study" }],
    gallery: [],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Founded and lead a software engineering team owning technical architecture, end-to-end delivery, and CI/CD standards.",
    highlights: [
      "Released Claude Switcher, an open-source Windows desktop app (Tauri) for running multiple Claude Desktop accounts side-by-side with automated releases and bilingual UI.",
      "Architecting SakinahPlan, a wedding and finance planner (Flutter, Fastify, Prisma) backed by a 58-screen design system and iOS/Android build pipelines.",
      "Built the team website and internal Hub CMS in Next.js with SEO, analytics, and security hardening.",
    ],
    projects: ["Claude Switcher (Tauri)", "SakinahPlan Mobile & API", "Coding Folks Web & Hub CMS"],
    techStack: ["Next.js", "Flutter", "Fastify", "Prisma", "Tauri", "TypeScript", "GitHub Actions"],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Lead technical architecture, delivery quality, and code reviews across client interactive activations and studio web platforms.",
    highlights: [
      "Delivered Colgate 'Vitamin C Blast', an offline touchscreen booth game for vertical TV displays along with the on-site installation guide.",
      "Built OnTable Studio's bilingual (ID/EN) portfolio website featuring reusable UI primitives, CRT visual craft, and structured SEO.",
    ],
    projects: ["Colgate Vitamin C Blast (TV Booth)", "OnTable Studio Bilingual Platform"],
    techStack: ["React", "TypeScript", "Tailwind CSS", "Vite", "PWA", "SEO"],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Delivered production HRIS mobile/web platforms, 18+ custom Odoo 19 ERP modules, and multi-tenant cooperative accounting SaaS features.",
    highlights: [
      "Solo-built SiHRIS Mobile (Flutter, Clean Architecture) serving thousands of employees across attendance, time-off, reimbursement, and notifications, automated with GitLab CI/CD and Firebase App Distribution.",
      "Built HRIS web features in Laravel, React.js, and Next.js covering live attendance, payroll, approval workflows, RBAC, and the SiHRIS landing page.",
      "Developed and maintained 18+ custom Odoo 19 modules (mflash-erp) for an automotive repair enterprise: repair orders, inventory, invoicing, sales dashboards, financial reports, RBAC, master-data approvals, auto SKU/barcode, loyalty, bilingual guidebooks, and deploy scripts.",
      "Built the KSPPS cooperative add-on for Kasaba multi-tenant accounting SaaS: financing, profit sharing, OTP member portal, WhatsApp/email reminders, PDF documents, UAT fixes, and expanded automated tests.",
    ],
    projects: ["SiHRIS Mobile & Web", "mflash-erp (18+ Odoo 19 Modules)", "Kasaba KSPPS Add-on"],
    techStack: [
      "Flutter",
      "Laravel",
      "Next.js",
      "React",
      "Odoo 19",
      "Python",
      "PostgreSQL",
      "GitLab CI",
    ],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Built core internal web operations modules and real-time event check-in dashboards on Laravel.",
    highlights: [
      "Developed core application features including announcements, reimbursement policy management, and internal ticketing workflows.",
      "Implemented QR code–based event check-in paired with admin live-scan dashboards and spreadsheet reporting via Laravel Excel.",
    ],
    projects: ["HR Operations Modules", "QR Event Check-in & Live Scan Dashboard"],
    techStack: ["Laravel", "PHP", "MySQL", "Laravel Excel", "JavaScript"],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Taught Web Programming (PHP & Laravel) and UI/UX foundations across hands-on practical classes.",
      "Produced structured learning modules, code walkthroughs, and recorded tutorial videos for students.",
    ],
    projects: ["PHP & Laravel Lab Curriculum", "UI/UX Tutorial Video Series"],
    techStack: ["PHP", "Laravel", "Figma", "HTML5", "CSS3"],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Designed and implemented responsive public web interfaces for Jakarta tourism and cultural event platforms.",
    highlights: [
      "Built responsive frontend components for Jakarta tourism and event platforms commissioned by Disparekraf.",
      "Designed interactive UI/UX prototypes and visual assets using Figma and Adobe Creative Suite.",
    ],
    projects: ["Jakarta Tourism & Event Platforms (Disparekraf)"],
    techStack: ["JavaScript", "HTML5", "CSS3", "Figma", "Adobe Creative Suite"],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Owned end-to-end UI/UX direction for a multi-platform HR product spanning desktop web and mobile.",
    highlights: [
      "Led UI/UX design for an all-in-one HR platform across web and mobile in Figma.",
      "Collaborated directly with Next.js frontend engineers to guarantee accurate component handoff and interaction states.",
    ],
    projects: ["Karejo All-in-One HR Platform (Web & Mobile)"],
    techStack: ["Figma", "Design Systems", "Next.js Handoff", "Prototyping"],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Crafted a structured corporate web identity and responsive page layouts aligned with company branding.",
    highlights: [
      "Designed the corporate company-profile website with clean visual hierarchy aligned to stakeholder brand guidelines.",
    ],
    projects: ["Corporate Company Profile Website"],
    techStack: ["Figma", "UI Design", "Responsive Systems"],
    updatedAt: "2026-12-06T00:00:00.000Z",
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
      "Supported mission-critical system implementation, validation, and delivery documentation for national defense projects.",
    highlights: [
      "Supported system implementation deliverables for the Indonesian National Military Force.",
      "Executed FATP and SPE validation, technical documentation reviews, and field technical support.",
    ],
    projects: ["Defense System Implementation & FATP/SPE Validation"],
    techStack: ["System Implementation", "FATP & SPE Validation", "Technical Documentation"],
    updatedAt: "2026-12-06T00:00:00.000Z",
  },
];
