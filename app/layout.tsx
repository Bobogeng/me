import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import ConsoleTrademark from "@/components/console-trademark";
import { Navbar } from "@/components/navbar";
import { CommandPalette } from "@/components/retro/command-palette";
import { CrtBootLoader } from "@/components/retro/crt-boot-loader";
import { CrtOverlay } from "@/components/retro/crt-overlay";
import { ProjectInquiryModal } from "@/components/retro/project-inquiry-modal";
import { RetroCursor } from "@/components/retro/retro-cursor";
import { getPortfolioContent } from "@/lib/content/repository";
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE_DEFAULT,
  SITE_URL,
} from "@/lib/seo";
import "./globals.css";

const doto = localFont({
  src: "./fonts/Doto-Variable.woff2",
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

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE_DEFAULT,
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Irsal Fathi Farhat, S. Kom.", url: SITE_URL }],
  creator: "Irsal Fathi Farhat (Bobogeng)",
  publisher: SITE_NAME,
  category: "technology",
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION,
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
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): Promise<React.JSX.Element> {
  const { profile, projects, careers } = await getPortfolioContent();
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
    role: c.role,
    company: c.company,
    period: c.period,
  }));

  return (
    <html
      lang="en"
      className={`${doto.variable} ${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="bg-background text-foreground flex min-h-full flex-col">
        <a
          href="#main-content"
          className="bg-accent-orange text-accent-orange-foreground sr-only fixed top-3 left-3 z-[80] rounded-lg px-4 py-2 text-sm font-medium focus:not-sr-only focus:outline-none"
        >
          Skip to content
        </a>
        <CrtBootLoader />
        <RetroCursor />
        <CrtOverlay />
        <ConsoleTrademark />
        <Navbar />
        <CommandPalette email={profile.email} projects={paletteProjects} careers={paletteCareers} />
        <ProjectInquiryModal email={profile.email} />
        {children}
      </body>
    </html>
  );
}
