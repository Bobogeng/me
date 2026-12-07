import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

interface TechIconProps extends SVGProps<SVGSVGElement> {
  name: string;
}

interface BrandSpriteSpec {
  id: string;
  /** Outer <svg> viewBox MUST start at (0, 0) so <use> at (0, 0) never crops symbols with non-zero min-y. */
  viewBox?: string;
  useHeight?: string;
  extraClassName?: string;
}

const TECHNICAL_STROKE_BASE: SVGProps<SVGSVGElement> = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.45,
  strokeLinecap: "square",
  strokeLinejoin: "miter",
  "aria-hidden": true,
};

function resolveBrandSprite(key: string): BrandSpriteSpec | null {
  if (key.includes("next")) return { id: "nextjs" };
  if (key.includes("flutter")) return { id: "flutter" };
  if (key === "dart") return { id: "dart" };
  if (key.includes("laravel")) return { id: "laravel" };
  if (key.includes("react")) return { id: "react" };
  if (key.includes("odoo")) {
    return { id: "odoo", viewBox: "0 0 24 9.2", useHeight: "9.2", extraClassName: "w-5" };
  }
  if (key.includes("python")) return { id: "python" };
  if (key.includes("typescript")) return { id: "typescript" };
  if (key.includes("javascript")) return { id: "javascript" };
  if (key === "php") {
    return { id: "php", viewBox: "0 0 24 13.2", useHeight: "13.2", extraClassName: "w-4.5" };
  }
  if (key.includes("postgres")) return { id: "postgresql" };
  if (key.includes("mysql")) return { id: "mysql" };
  if (key.includes("docker")) return { id: "docker" };
  if (key.includes("fastify")) return { id: "fastify" };
  if (key.includes("prisma")) return { id: "prisma" };
  if (key.includes("tauri")) return { id: "tauri" };
  if (key.includes("tailwind")) return { id: "tailwind" };
  if (key.includes("vite")) return { id: "vite" };
  if (key.includes("gitlab")) return { id: "gitlab" };
  if (key.includes("github actions")) return { id: "github-actions" };
  if (key.includes("github")) return { id: "github" };
  if (key.includes("firebase")) return { id: "firebase" };
  if (key.includes("figma")) return { id: "figma" };
  if (key.includes("html")) return { id: "html" };
  if (key.includes("css")) return { id: "css" };
  if (key.includes("adobe")) return { id: "adobe" };
  if (key.includes("unity")) return { id: "unity" };
  if (key === "rust") return { id: "rust" };
  if (key.includes("nest")) return { id: "nestjs" };
  if (key.includes("redis")) return { id: "redis" };
  if (key.includes("hono")) return { id: "hono" };
  if (key.includes("cloudflare")) {
    return { id: "cloudflare", viewBox: "0 0 24 11.6", useHeight: "11.6", extraClassName: "w-4.5" };
  }
  if (key.includes("mongo")) return { id: "mongodb" };
  if (key.includes("vue")) return { id: "vue" };
  if (key.includes("nuxt")) return { id: "nuxt" };
  if (key.includes("kotlin") || key.includes("jetpack")) return { id: "kotlin" };
  if (key.includes("express")) return { id: "express" };
  if (key.includes("turbo")) return { id: "turborepo" };
  if (key.includes("payload")) return { id: "payload" };
  if (key.includes("android")) {
    return { id: "android", viewBox: "0 0 24 15", useHeight: "15", extraClassName: "w-4" };
  }
  if (key.includes("gsap")) {
    return { id: "gsap", viewBox: "0 0 24 9.4", useHeight: "9.4", extraClassName: "w-5" };
  }
  if (key === "pwa") {
    return { id: "pwa", viewBox: "0 0 24 9.8", useHeight: "9.8", extraClassName: "w-5" };
  }
  return null;
}

/**
 * Faithful original brand SVG replicas (served from a single browser-cached
 * SVG symbol sprite at /icons/tech-sprite.svg to avoid repeating 140 KB+ of
 * vector paths in SSR HTML) paired with crisp 1.5px wireframe glyphs for
 * non-brand engineering discipline tags.
 */
export function TechIcon({ name, className, ...props }: TechIconProps): React.JSX.Element {
  const key = name.trim().toLowerCase();
  const brand = resolveBrandSprite(key);

  if (brand) {
    return (
      <svg
        viewBox={brand.viewBox ?? "0 0 24 24"}
        fill="currentColor"
        aria-hidden="true"
        className={brand.extraClassName ? cn(className, brand.extraClassName) : className}
        {...props}
      >
        <use
          href={`/icons/tech-sprite.svg#${brand.id}`}
          x="0"
          y="0"
          width="24"
          height={brand.useHeight ?? "24"}
        />
      </svg>
    );
  }

  /* Non-brand engineering & discipline tags — crisp 1.5px technical wireframe glyphs */
  if (key === "c#") {
    return (
      <svg {...TECHNICAL_STROKE_BASE} className={className} {...props}>
        <path d="M6.25 3L4.75 13M11.25 3L9.75 13" />
        <path d="M2.5 6H13.5M2 10H13" stroke="var(--accent-orange)" />
      </svg>
    );
  }

  if (key.includes("webgl")) {
    return (
      <svg {...TECHNICAL_STROKE_BASE} className={className} {...props}>
        <path d="M8 2L13.5 5V11L8 14L2.5 11V5L8 2Z" />
        <path d="M2.5 5L8 8L13.5 5M8 8V14" stroke="var(--accent-orange)" />
      </svg>
    );
  }

  if (key.includes("xml") || key.includes("api")) {
    return (
      <svg {...TECHNICAL_STROKE_BASE} className={className} {...props}>
        <path d="M5 4.5L2 8L5 11.5" />
        <path d="M11 4.5L14 8L11 11.5" />
        <path d="M9 3.5L7 12.5" stroke="var(--accent-orange)" />
      </svg>
    );
  }

  if (key.includes("otp") || key.includes("auth") || key.includes("validation")) {
    return (
      <svg {...TECHNICAL_STROKE_BASE} className={className} {...props}>
        <path d="M8 2L13 4V8.5L8 14L3 8.5V4L8 2Z" />
        <path d="M6 8L7.5 9.5L10.25 6.5" stroke="var(--accent-orange)" />
      </svg>
    );
  }

  if (key.includes("seo")) {
    return (
      <svg {...TECHNICAL_STROKE_BASE} className={className} {...props}>
        <path d="M2.5 11.5L6 8L8.5 10L13.5 4.5" />
        <path d="M10 4.5H13.5V8" stroke="var(--accent-orange)" />
      </svg>
    );
  }

  if (
    key.includes("design") ||
    key.includes("ui") ||
    key.includes("prototyp") ||
    key.includes("responsive")
  ) {
    return (
      <svg {...TECHNICAL_STROKE_BASE} className={className} {...props}>
        <path d="M2.5 3H13.5V13H2.5V3Z" />
        <path d="M2.5 6.5H13.5" />
        <path d="M6.5 6.5V13" stroke="var(--accent-orange)" />
      </svg>
    );
  }

  if (key.includes("doc")) {
    return (
      <svg {...TECHNICAL_STROKE_BASE} className={className} {...props}>
        <path d="M3.5 2H10L12.5 4.5V14H3.5V2Z" />
        <path d="M6 7.5H10M6 10.5H9" stroke="var(--accent-orange)" />
      </svg>
    );
  }

  /* Crisp default hardware module chip for any future CMS tag */
  return (
    <svg {...TECHNICAL_STROKE_BASE} className={className} {...props}>
      <path d="M3.5 3.5H10.5L12.5 5.5V12.5H3.5V3.5Z" />
      <rect x="6.5" y="6.5" width="3" height="3" fill="var(--accent-orange)" stroke="none" />
    </svg>
  );
}
