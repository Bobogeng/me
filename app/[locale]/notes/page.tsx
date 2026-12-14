import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RetroRssIcon } from "@/components/icons/retro-ui-icons";
import { NoteSubscribeBox } from "@/components/notes/note-subscribe-box";
import { NotesListClient } from "@/components/notes/notes-list-client";
import { SectionFrame } from "@/components/retro/section-frame";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPublishedNotes } from "@/lib/content/repository";
import {
  buildBreadcrumbJsonLd,
  buildLocaleAlternates,
  localizePath,
  serializeJsonLd,
  SITE_NAME,
} from "@/lib/seo";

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

  const t = await getTranslations({ locale, namespace: "notes" });
  const title = t("metaTitle");
  const description = t("metaDescription");

  return {
    title,
    description,
    alternates: buildLocaleAlternates(locale, "/notes"),
    openGraph: {
      title: `${title} — ${SITE_NAME}`,
      description,
      url: localizePath(locale, "/notes"),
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

export default async function NotesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [notes, t] = await Promise.all([
    getPublishedNotes(),
    getTranslations({ locale, namespace: "notes" }),
  ]);

  const breadcrumbLd = buildBreadcrumbJsonLd(
    [
      { name: locale === "id" ? "Beranda" : "Home", path: "/" },
      { name: t("heading"), path: "/notes" },
    ],
    locale
  );

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbLd) }}
      />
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
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground text-[11px] tracking-[0.06em] uppercase tabular-nums">
              CH-05 {"// FIELD LOGS · ARCHITECTURE"}
            </span>
            <a
              href={locale === "id" ? "/id/rss.xml" : "/rss.xml"}
              className="border-border-strong bg-background text-text-secondary hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex shrink-0 items-center gap-1.5 border px-2.5 py-1 text-[10.5px] whitespace-nowrap uppercase transition-colors outline-none focus-visible:ring-2"
            >
              <RetroRssIcon className="size-3.5 shrink-0" />
              <span>{t("rssFeed")}</span>
            </a>
          </div>
        </div>

        <header className="px-6 py-12 sm:px-10 sm:py-16">
          <p className="text-text-secondary font-mono text-xs tabular-nums">
            <span className="text-accent-orange">05</span> / {t("heading")} · [
            {String(notes.length).padStart(2, "0")}]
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
        <div className="space-y-12">
          <NotesListClient notes={notes} />
          <div className="mx-auto max-w-3xl">
            <NoteSubscribeBox showQueryBanner />
          </div>
        </div>
      </SectionFrame>
    </main>
  );
}
