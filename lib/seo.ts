import type { PortfolioProject, SiteProfile } from "@/lib/content/schema";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://bobogeng.com").replace(
  /\/+$/,
  ""
);

export const SITE_NAME = "Bobogeng";
export const SITE_TITLE_DEFAULT =
  "Bobogeng — Irsal Fathi Farhat | Fullstack, Flutter & Odoo 19 Engineer";
export const SITE_DESCRIPTION =
  "Portfolio of Irsal Fathi Farhat, S. Kom. (Bobogeng) — Fullstack, Flutter & Odoo 19 Engineer with 5+ years shipping 24+ production web, HRIS, 26+ Odoo 19 ERP modules, Unity games, and Tauri desktop tools.";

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

export function buildHomeJsonLd(
  profile: SiteProfile,
  projects: readonly PortfolioProject[]
): Record<string, unknown> {
  const sameAs = profile.socials
    .filter((item) => item.href.startsWith("http"))
    .map((item) => item.href);

  const personId = `${SITE_URL}/#person`;
  const websiteId = `${SITE_URL}/#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: `${profile.fullName} Portfolio`,
        description: SITE_DESCRIPTION,
        inLanguage: "en",
        publisher: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: `${profile.fullName}, ${profile.degreeSuffix}`,
        alternateName: profile.brandName,
        url: SITE_URL,
        image: absoluteUrl(profile.portraitSrc),
        email: `mailto:${profile.email}`,
        jobTitle: profile.role,
        description: profile.tagline,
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
        "@id": `${SITE_URL}/#projects-list`,
        name: "Selected Engineering Projects",
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: project.title,
          url: `${SITE_URL}/projects/${project.slug}`,
        })),
      },
    ],
  };
}

export function buildProjectJsonLd(
  project: PortfolioProject,
  profile: SiteProfile
): Record<string, unknown> {
  const projectUrl = `${SITE_URL}/projects/${project.slug}`;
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
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Projects",
            item: `${SITE_URL}/#projects`,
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
        name: project.title,
        description: project.summary,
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
