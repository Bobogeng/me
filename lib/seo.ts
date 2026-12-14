import type { PortfolioProject, SiteProfile } from "@/lib/content/schema";
import type { AppLocale } from "@/lib/i18n/locale-text";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://bobogeng.com").replace(
  /\/+$/,
  ""
);

export const SITE_NAME = "Bobogeng";
export const SITE_TITLE_DEFAULT =
  "Bobogeng — Irsal Fathi Farhat | Fullstack, Flutter & Odoo 19 Engineer";
export const SITE_DESCRIPTION =
  "Portfolio of Irsal Fathi Farhat, S. Kom. (Bobogeng) — Fullstack, Flutter & Odoo 19 Engineer with 5+ years shipping 24+ production web, HRIS, 26+ Odoo 19 ERP modules, Unity games, and Tauri desktop tools.";
export const SITE_DESCRIPTION_ID =
  "Portofolio Irsal Fathi Farhat, S. Kom. (Bobogeng) — Fullstack, Flutter & Odoo 19 Engineer dengan 5+ tahun pengalaman merilis 24+ sistem produksi web, HRIS, 26+ modul ERP Odoo 19, game Unity, dan alat desktop Tauri.";

export const SITE_KEYWORDS: string[] = [
  "Bobogeng",
  "Irsal Fathi Farhat",
  "Fullstack Developer Indonesia",
  "Flutter Engineer",
  "Odoo 19 Developer",
  "Next.js Developer",
  "Laravel Engineer",
  "ERP Consultant Indonesia",
  "Tauri Desktop Developer",
  "Depok Software Engineer",
  "Coding Folks",
  "OnTable Studio",
];

/**
 * Resolves a route path under `as-needed` locale prefix routing:
 * `en` stays unprefixed (`/` or `/notes`), while `id` prefixes with `/id`.
 */
export function localizePath(locale: AppLocale, path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (locale === "en") return normalized;
  return normalized === "/" ? "/id" : `/id${normalized}`;
}

/**
 * Builds Next.js Metadata `alternates` (`canonical`, `hreflang` map, and
 * locale-matched RSS autodiscovery) so child pages never drop parent RSS links.
 */
export function buildLocaleAlternates(
  locale: AppLocale,
  path: string
): {
  canonical: string;
  languages: Record<"en" | "id" | "x-default", string>;
  types: Record<string, Array<{ url: string; title: string }>>;
} {
  const enPath = localizePath("en", path);
  const idPath = localizePath("id", path);
  return {
    canonical: locale === "id" ? idPath : enPath,
    languages: {
      en: enPath,
      id: idPath,
      "x-default": enPath,
    },
    types: {
      "application/rss+xml": [
        {
          url: locale === "id" ? "/id/rss.xml" : "/rss.xml",
          title: locale === "id" ? "RSS Catatan Teknis Bobogeng" : "Bobogeng Engineering Notes RSS",
        },
      ],
    },
  };
}

/**
 * Safely serializes JSON-LD payloads for inline <script type="application/ld+json">
 * by escaping `<` so user/CMS strings can never close the script tag.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${normalized}`;
}

function pickLocalized(locale: AppLocale, en: string, id?: string): string {
  return locale === "id" && id && id.trim().length > 0 ? id : en;
}

export interface BreadcrumbTrailItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(
  items: readonly BreadcrumbTrailItem[],
  locale: AppLocale = "en"
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: entry.name,
      item: absoluteUrl(localizePath(locale, entry.path)),
    })),
  };
}

export function buildHomeJsonLd(
  profile: SiteProfile,
  projects: readonly PortfolioProject[],
  locale: AppLocale = "en"
): Record<string, unknown> {
  const sameAs = profile.socials
    .filter((item) => item.href.startsWith("http"))
    .map((item) => item.href);

  const homeUrl = absoluteUrl(localizePath(locale, "/"));
  const personId = `${SITE_URL}/#person`;
  const websiteId = `${homeUrl}#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: homeUrl,
        name: SITE_NAME,
        alternateName: `${profile.fullName} Portfolio`,
        description: locale === "id" ? SITE_DESCRIPTION_ID : SITE_DESCRIPTION,
        inLanguage: locale,
        publisher: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: `${profile.fullName}, ${profile.degreeSuffix}`,
        alternateName: profile.brandName,
        url: homeUrl,
        image: absoluteUrl(profile.portraitSrc),
        email: `mailto:${profile.email}`,
        jobTitle: profile.role,
        description: pickLocalized(locale, profile.tagline, profile.taglineId),
        address: {
          "@type": "PostalAddress",
          addressLocality: "Depok",
          addressRegion: "West Java",
          addressCountry: "ID",
        },
        alumniOf: {
          "@type": "CollegeOrUniversity",
          name: "STT Terpadu Nurul Fikri",
        },
        knowsAbout: [
          "Laravel",
          "Next.js",
          "React",
          "TypeScript",
          "Flutter",
          "Dart",
          "Odoo 19",
          "Python",
          "Fastify",
          "NestJS",
          "Prisma",
          "Tauri",
          "Rust",
          "Unity",
          "C#",
          "PostgreSQL",
          "MySQL",
          "Redis",
          "Docker",
          "Cloudflare Workers",
          "UI/UX Design",
          "CI/CD",
        ],
        sameAs,
      },
      {
        "@type": "ItemList",
        "@id": `${homeUrl}#projects-list`,
        name: locale === "id" ? "Proyek Rekayasa Pilihan" : "Selected Engineering Projects",
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: project.title,
          url: absoluteUrl(localizePath(locale, `/projects/${project.slug}`)),
        })),
      },
    ],
  };
}

export function buildProjectJsonLd(
  project: PortfolioProject,
  profile: SiteProfile,
  locale: AppLocale = "en"
): Record<string, unknown> {
  const homeUrl = absoluteUrl(localizePath(locale, "/"));
  const projectUrl = absoluteUrl(localizePath(locale, `/projects/${project.slug}`));
  const personId = `${SITE_URL}/#person`;
  const imageUrl = project.previewImage
    ? absoluteUrl(project.previewImage)
    : `${projectUrl}/opengraph-image`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: locale === "id" ? "Beranda" : "Home",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: locale === "id" ? "Proyek" : "Projects",
            item: `${homeUrl}#projects`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.title,
            item: projectUrl,
          },
        ],
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${projectUrl}#project`,
        inLanguage: locale,
        name: project.title,
        description: pickLocalized(locale, project.summary, project.summaryId),
        url: projectUrl,
        image: imageUrl,
        applicationCategory:
          project.category === "ERP"
            ? "BusinessApplication"
            : project.category === "Tools"
              ? "DeveloperApplication"
              : project.category === "Game"
                ? "GameApplication"
                : project.category === "UI/UX"
                  ? "DesignApplication"
                  : "WebApplication",
        operatingSystem:
          project.category === "Mobile"
            ? "Android, iOS"
            : project.category === "Tools"
              ? "Windows"
              : project.category === "Game"
                ? "WebGL, Android, iOS"
                : project.category === "UI/UX"
                  ? "Web, Mobile"
                  : "Web",
        datePublished: `${project.year}-01-01`,
        dateModified: project.updatedAt,
        keywords: project.techStack.join(", "),
        author: {
          "@type": "Person",
          "@id": personId,
          name: `${profile.fullName}, ${profile.degreeSuffix}`,
          url: SITE_URL,
        },
      },
    ],
  };
}
