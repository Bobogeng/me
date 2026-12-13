export const CV_PDF_FILENAME = "Irsal-Fathi-Farhat-CV-2026.pdf" as const;
export const CV_PDF_FILENAME_ID = "Irsal-Fathi-Farhat-CV-2026-ID.pdf" as const;
/** Live PostgreSQL-backed ATS PDF endpoint (always synced with Admin CMS edits). */
export const CV_PDF_PATH = "/api/cv" as const;
/** Static snapshot generated via `pnpm cv`. */
export const CV_STATIC_PDF_PATH = `/cv/${CV_PDF_FILENAME}` as const;

export function getCvDownloadProps(locale: "en" | "id"): { href: string; download: string } {
  if (locale === "id") {
    return { href: `${CV_PDF_PATH}?lang=id`, download: CV_PDF_FILENAME_ID };
  }
  return { href: CV_PDF_PATH, download: CV_PDF_FILENAME };
}

export interface CvSkillGroup {
  readonly label: string;
  readonly labelId: string;
  readonly value: string;
}

export const CV_SKILL_GROUPS: readonly CvSkillGroup[] = [
  {
    label: "Fullstack Web",
    labelId: "Web Fullstack",
    value:
      "Next.js 16, React 19, TypeScript, Laravel, PHP, NestJS, Fastify, Hono, Tailwind CSS, Vue/Nuxt, Payload CMS",
  },
  {
    label: "Mobile & Desktop",
    labelId: "Mobile & Desktop",
    value:
      "Flutter, Dart (Clean Architecture & BLoC), Android (Kotlin / Jetpack Compose), Tauri 2, Rust, Offline-first PWA",
  },
  {
    label: "ERP & Interactive",
    labelId: "ERP & Interaktif",
    value:
      "Odoo 19 (26+ custom modules, Python ORM, XML, OWL), Unity 6 URP, C#, WebGL, Figma, UI/UX Design Systems",
  },
  {
    label: "Data & DevOps",
    labelId: "Data & DevOps",
    value:
      "PostgreSQL, MySQL, MongoDB, Redis, Prisma ORM, Docker, GitLab CI, GitHub Actions, Cloudflare R2, Nginx",
  },
] as const;

export interface CvEducationEntry {
  readonly institution: string;
  readonly program: string;
  readonly programId: string;
  readonly location: string;
}

export const CV_EDUCATION: readonly CvEducationEntry[] = [
  {
    institution: "STT Terpadu Nurul Fikri",
    program: "B.Sc. in Informatics (S. Kom.) · GPA 3.95 / 4.00 (Cumlaude)",
    programId: "S1 Teknik Informatika (S. Kom.) · IPK 3.95 / 4.00 (Cumlaude)",
    location: "Depok, Indonesia",
  },
  {
    institution: "SMK Al Muhajirin",
    program: "Computer & Network Engineering",
    programId: "Teknik Komputer & Jaringan",
    location: "Depok, Indonesia",
  },
] as const;

export const CV_FLAGSHIP_SLUGS = [
  "sihris-platform",
  "mflash-odoo-19-erp",
  "claude-switcher",
  "rakit-ai-platform",
  "craftboard-heroes",
] as const;
