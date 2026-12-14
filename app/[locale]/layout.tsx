import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ConsoleTrademark from "@/components/console-trademark";
import { Navbar } from "@/components/navbar";
import { CrtBootLoader } from "@/components/retro/crt-boot-loader";
import { CrtOverlay } from "@/components/retro/crt-overlay";
import { GlobalModals } from "@/components/retro/global-modals";
import { PwaRegistrar } from "@/components/retro/pwa-registrar";
import { PwaStatusBanner } from "@/components/retro/pwa-status-banner";
import { RetroCursorLoader } from "@/components/retro/retro-cursor-loader";
import { TelemetryBeacon } from "@/components/retro/telemetry-beacon";
import { getPublicMessages } from "@/i18n/request";
import { routing } from "@/i18n/routing";
import { getPortfolioContent, getPublishedNotes } from "@/lib/content/repository";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { buildLocaleAlternates, localizePath, SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/seo";
import "../globals.css";

const doto = localFont({
  src: "../fonts/Doto-Variable.woff2",
  variable: "--font-doto",
  weight: "100 900",
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#11100e",
  colorScheme: "dark",
};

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

  const tMeta = await getTranslations({ locale, namespace: "common.meta" });
  const titleDefault = tMeta("titleDefault");
  const description = tMeta("description");
  const homePath = localizePath(locale, "/");
  const alternates = buildLocaleAlternates(locale, "/");

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: titleDefault,
      template: `%s — ${SITE_NAME}`,
    },
    description,
    applicationName: SITE_NAME,
    authors: [{ name: "Irsal Fathi Farhat, S. Kom.", url: SITE_URL }],
    creator: "Irsal Fathi Farhat (Bobogeng)",
    publisher: SITE_NAME,
    category: "technology",
    keywords: SITE_KEYWORDS,
    alternates: {
      ...alternates,
      types: {
        "application/rss+xml": [
          {
            url: locale === "id" ? "/id/rss.xml" : "/rss.xml",
            title: tMeta("rssTitle"),
          },
        ],
      },
    },
    openGraph: {
      type: "website",
      locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: locale === "id" ? ["en_US"] : ["id_ID"],
      url: homePath,
      siteName: SITE_NAME,
      title: titleDefault,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: titleDefault,
      description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png" },
        { url: "/web-app-manifest-512x512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      title: SITE_NAME,
      statusBarStyle: "black-translucent",
    },
    verification: process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : undefined,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const [{ profile, projects, careers }, notes, tNav] = await Promise.all([
    getPortfolioContent(),
    getPublishedNotes(),
    getTranslations({ locale, namespace: "common.nav" }),
  ]);

  const publicMessages = getPublicMessages(locale);

  const paletteProjects = projects.map((p) => ({
    slug: p.slug,
    title: p.title,
    category: p.category,
    year: p.year,
    workStatus: p.workStatus,
    techStack: p.techStack,
  }));
  const paletteCareers = careers.map((c) => ({
    id: c.id,
    role: pickLocaleText(locale, c.role, c.roleId),
    company: c.company,
    period: c.period,
  }));
  const paletteNotes = notes.map((n) => ({
    slug: n.slug,
    title: pickLocaleText(locale, n.title, n.titleId),
    category: n.category,
    readingMinutes: n.readingMinutes,
    tags: n.tags,
  }));

  return (
    <html
      lang={locale}
      className={`${doto.variable} ${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="bg-background text-foreground flex min-h-full flex-col">
        <NextIntlClientProvider locale={locale} messages={publicMessages}>
          <a
            href="#main-content"
            className="bg-accent-orange text-accent-orange-foreground sr-only fixed top-3 left-3 z-[80] rounded-lg px-4 py-2 text-sm font-medium focus:not-sr-only focus:outline-none"
          >
            {tNav("skip")}
          </a>
          <CrtBootLoader />
          <RetroCursorLoader />
          <CrtOverlay />
          <ConsoleTrademark />
          <PwaRegistrar />
          <PwaStatusBanner />
          <TelemetryBeacon />
          <Navbar />
          <GlobalModals
            email={profile.email}
            projects={paletteProjects}
            careers={paletteCareers}
            notes={paletteNotes}
          />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
