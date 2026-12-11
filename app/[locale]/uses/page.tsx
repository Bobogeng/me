import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";
import { FooterSection } from "@/components/sections/footer-section";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getSiteProfile } from "@/lib/content/repository";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { buildLocaleAlternates, localizePath, SITE_NAME } from "@/lib/seo";

export const revalidate = 3600;

export function generateStaticParams(): Array<{ locale: string }> {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "portfolio.uses" });
  const title = t("metaTitle");
  const description = t("metaDescription");

  return {
    title,
    description,
    alternates: buildLocaleAlternates(locale, "/uses"),
    openGraph: {
      title: `${title} — ${SITE_NAME}`,
      description,
      url: localizePath(locale, "/uses"),
      siteName: SITE_NAME,
      locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: locale === "id" ? ["en_US"] : ["id_ID"],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — ${SITE_NAME}`,
      description,
    },
  };
}

interface UsesCategory {
  code: string;
  titleEn: string;
  titleId: string;
  items: Array<{
    name: string;
    role: string;
    noteEn: string;
    noteId: string;
  }>;
}

const USES_SECTIONS: UsesCategory[] = [
  {
    code: "BAY-01 // CORE WORKSTATION & EDITOR",
    titleEn: "Editor, Shell & Daily Workflow",
    titleId: "Editor, Shell & Alur Kerja Harian",
    items: [
      {
        name: "VS Code + Antigravity / AI Agentic Workflow",
        role: "IDE & Code Review",
        noteEn:
          "TypeScript strict mode, ESLint 9 flat config, Prettier Tailwind sorting, and Husky + Commitlint guardrails on every repo.",
        noteId:
          "TypeScript mode ketat, ESLint 9 flat config, Prettier Tailwind, serta Husky + Commitlint di setiap repositori.",
      },
      {
        name: "PowerShell 7 + Windows Terminal + Bash (Linux VPS)",
        role: "Shell & Automation",
        noteEn:
          "Cross-platform scripting across local Windows dev machines and Ubuntu 24.04 production Docker servers over Tailscale SSH.",
        noteId:
          "Skrip lintas platform antara workstation Windows lokal dan server Docker Ubuntu 24.04 lewat Tailscale SSH.",
      },
      {
        name: "Claude Switcher (Self-Built Tauri 2 + Rust)",
        role: "Account Isolation",
        noteEn:
          "Custom open-source Windows system-tray utility to isolate multiple Claude Desktop accounts cleanly side-by-side.",
        noteId:
          "Utilitas system-tray Windows open-source buatan sendiri untuk mengisolasi beberapa akun Claude Desktop secara bersamaan.",
      },
      {
        name: "GitHub Actions + GitLab CI",
        role: "CI/CD Pipelines",
        noteEn:
          "Automated lint, unit/security tests, TypeScript checks, headless Chrome E2E smoke tests, and signed Flutter APK builds.",
        noteId:
          "Otomatisasi lint, unit/security test, cek TypeScript, E2E headless Chrome, dan build APK Flutter bertanda tangan.",
      },
    ],
  },
  {
    code: "BAY-02 // PRODUCTION APPLICATION STACK",
    titleEn: "Web, Mobile, ERP & Desktop Frameworks",
    titleId: "Framework Web, Mobile, ERP & Desktop",
    items: [
      {
        name: "Next.js 16 (Turbopack) + React 19 + Tailwind CSS v4",
        role: "Web & SaaS Frontend",
        noteEn:
          "Standalone server builds, tag-based ISR caching, Base UI headless primitives, and custom Amber CRT design tokens.",
        noteId:
          "Build standalone ramping, caching ISR berbasis tag, primitif headless Base UI, dan token desain Amber CRT kustom.",
      },
      {
        name: "Laravel + NestJS + Fastify / Hono",
        role: "Backend & REST APIs",
        noteEn:
          "Powers enterprise HRIS backends, multi-tenant cooperative accounting SaaS, payment webhooks, and event ticketing engines.",
        noteId:
          "Menopang backend HRIS perusahaan, SaaS akuntansi koperasi multi-tenant, webhook pembayaran, dan mesin tiket acara.",
      },
      {
        name: "Flutter + Dart (Clean Architecture & BLoC)",
        role: "Cross-Platform Mobile",
        noteEn:
          "Production employee self-service apps with deterministic BLoC state machines, GPS geofencing, and Firebase distribution.",
        noteId:
          "Aplikasi ESS produksi dengan state machine BLoC deterministik, geofencing GPS, dan distribusi otomatis Firebase.",
      },
      {
        name: "Odoo 19 + Python + PostgreSQL 16 + Redis",
        role: "Enterprise ERP",
        noteEn:
          "Modular multi-branch automotive workshop & retail ERP suites (26+ custom addons) with position-driven RBAC and REST integrations.",
        noteId:
          "Suite ERP bengkel & ritel otomotif multi-cabang modular (26+ addon kustom) dengan RBAC berbasis jabatan dan REST API.",
      },
    ],
  },
  {
    code: "BAY-03 // GAME DEV & VISUAL CRAFT",
    titleEn: "Unity 6 URP, Shaders & Design Systems",
    titleId: "Unity 6 URP, Shader & Sistem Desain",
    items: [
      {
        name: "Unity 6 (URP) + C# + DOTween",
        role: "Game Engineering",
        noteEn:
          "Used at OnTable Studio for Craftboard Heroes, Ketik Mancing (2nd Place KMIPN VII), OxShiftGen, and commercial booth activations.",
        noteId:
          "Dipakai di OnTable Studio untuk Craftboard Heroes, Ketik Mancing (Juara 2 KMIPN VII), OxShiftGen, dan game aktivasi brand.",
      },
      {
        name: "Figma + Design Systems + Custom SVG Iconography",
        role: "UI/UX & Prototyping",
        noteEn:
          "High-contrast component systems, responsive design tokens, interactive prototypes, and bespoke pixel/hardware icon kits.",
        noteId:
          "Sistem komponen kontras tinggi, token desain responsif, prototipe interaktif, dan set ikon hardware kustom.",
      },
      {
        name: "Sharp + pdf-lib + Satori OG Pipeline",
        role: "Media & Document Ops",
        noteEn:
          "Headless WebP conversion, dynamic 1200×630 Open Graph card synthesis, and live database-backed A4 ATS PDF resume generation.",
        noteId:
          "Konversi WebP otomatis, pembuatan kartu Open Graph 1200×630 dinamis, dan generator PDF CV A4 ATS langsung dari database.",
      },
    ],
  },
  {
    code: "BAY-04 // SELF-HOSTED INFRASTRUCTURE & OPS",
    titleEn: "VPS, Containers, Storage & Observability",
    titleId: "VPS, Container, Penyimpanan & Observabilitas",
    items: [
      {
        name: "Ubuntu 24.04 VPS + Docker Compose + Traefik",
        role: "Compute & Ingress",
        noteEn:
          "Strict per-container memory caps (512MB app / 256MB Postgres / 128MB backup), non-root runners, and zero exposed DB ports.",
        noteId:
          "Batas memori ketat per container (512MB app / 256MB Postgres / 128MB backup), user non-root, tanpa port DB terbuka ke publik.",
      },
      {
        name: "Cloudflare DNS + Bot Fight + R2 Object Storage",
        role: "Edge & Object Storage",
        noteEn:
          "Global caching, SSL, custom R2 media CDN (media.bobogeng.com), and private off-site PostgreSQL backup bucket with 30-day retention.",
        noteId:
          "Caching global, SSL, CDN media R2 (media.bobogeng.com), dan bucket backup PostgreSQL off-site privat retensi 30 hari.",
      },
      {
        name: "Tailscale Private Mesh + Telegram Ops Bot + Sentry",
        role: "Security & Alerting",
        noteEn:
          "SSH locked to private Tailscale IP, instant Telegram alerts for client briefs and backup failures, plus deferred Sentry error tracing.",
        noteId:
          "SSH terkunci di IP privat Tailscale, notifikasi Telegram instan untuk brief klien dan kegagalan backup, plus Sentry error tracing.",
      },
    ],
  },
];

export default async function UsesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [profile, t] = await Promise.all([
    getSiteProfile(),
    getTranslations({ locale, namespace: "portfolio.uses" }),
  ]);

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <SectionFrame
        surfaceClassName="bg-background"
        marksBottom
        borderBottom
        outerClassName="pt-16"
        innerClassName="relative flex flex-col"
      >
        <div className="border-border bg-surface-deep/95 flex flex-wrap items-center justify-between gap-3 border-b px-6 py-2.5 font-mono text-xs sm:px-10">
          <Link
            href="/"
            className="text-text-secondary hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm transition-colors outline-none focus-visible:ring-2"
          >
            <span aria-hidden="true" className="text-accent-orange">
              ←
            </span>
            <span>{t("backPortfolio")}</span>
          </Link>
          <span className="text-muted-foreground text-[11px] tracking-[0.06em] uppercase tabular-nums">
            SPEC-USES {"// WORKSTATION & TOOLCHAIN · REV 2026"}
          </span>
        </div>

        <header className="px-6 py-12 sm:px-10 sm:py-16">
          <p className="text-text-secondary font-mono text-xs tabular-nums">
            <span className="text-accent-orange">06</span> / {t("eyebrow")} · [04 BAYS]
          </p>
          <h1 className="font-display text-foreground mt-3 text-3xl font-semibold tracking-[-0.02em] sm:text-5xl">
            {t("heading")}
          </h1>
          <p className="text-text-secondary mt-4 max-w-2xl text-[15px] leading-7">
            {t("subtitle")}
          </p>
        </header>
      </SectionFrame>

      <SectionFrame
        surfaceClassName="bg-background"
        borderBottom
        innerClassName="px-6 py-12 sm:px-10 sm:py-16"
      >
        <div className="space-y-8">
          {USES_SECTIONS.map((section) => (
            <RetroPanel
              key={section.code}
              chamfer="md"
              footerRule
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span className="text-foreground">{section.code}</span>
                </>
              }
              headerRight={
                <span className="text-muted-foreground tabular-nums">
                  [{String(section.items.length).padStart(2, "0")} ITEMS]
                </span>
              }
            >
              <div className="border-border border-b px-5 py-4 sm:px-6">
                <h2 className="font-display text-foreground text-xl font-semibold sm:text-2xl">
                  {pickLocaleText(locale, section.titleEn, section.titleId)}
                </h2>
              </div>

              <dl className="divide-border divide-y">
                {section.items.map((item, idx) => (
                  <div
                    key={item.name}
                    className="grid grid-cols-1 gap-2 px-5 py-4 sm:grid-cols-[16rem_1fr] sm:gap-6 sm:px-6 sm:py-5"
                  >
                    <dt className="min-w-0">
                      <span className="text-accent-orange font-mono text-[10.5px] tabular-nums">
                        {String(idx + 1).padStart(2, "0")} · {item.role.toUpperCase()}
                      </span>
                      <p className="text-foreground mt-1 text-sm font-semibold">{item.name}</p>
                    </dt>
                    <dd className="text-text-secondary text-sm leading-6">
                      {pickLocaleText(locale, item.noteEn, item.noteId)}
                    </dd>
                  </div>
                ))}
              </dl>
            </RetroPanel>
          ))}
        </div>
      </SectionFrame>

      <FooterSection profile={profile} />
    </main>
  );
}
