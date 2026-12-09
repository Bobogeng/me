import type { Metadata } from "next";
import Link from "next/link";
import { T } from "@/components/i18n/locale-provider";
import { NotesListClient } from "@/components/notes/notes-list-client";
import { SectionFrame } from "@/components/retro/section-frame";
import { getPublishedNotes } from "@/lib/content/repository";
import { SITE_NAME } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Engineering Notes",
  description:
    "Architecture write-ups and field logs by Irsal Fathi Farhat (Bobogeng) covering Odoo 19 multi-branch ERP, Flutter Clean Architecture + BLoC, and self-hosted Next.js 16 + Docker VPS stacks.",
  alternates: {
    canonical: "/notes",
  },
  openGraph: {
    title: `Engineering Notes — ${SITE_NAME}`,
    description:
      "Production engineering essays on Odoo 19 ERP, Flutter Clean Architecture, and self-hosted Next.js 16 + PostgreSQL infrastructure.",
    url: "/notes",
    siteName: SITE_NAME,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Engineering Notes — ${SITE_NAME}`,
    description:
      "Production engineering essays on Odoo 19 ERP, Flutter Clean Architecture, and self-hosted Next.js 16 + PostgreSQL infrastructure.",
  },
};

export default async function NotesPage(): Promise<React.JSX.Element> {
  const notes = await getPublishedNotes();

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
            <T k="notes.backPortfolio" />
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground text-[11px] tracking-[0.06em] uppercase tabular-nums">
              CH-05 {"// FIELD LOGS · ARCHITECTURE"}
            </span>
            <a
              href="/rss.xml"
              className="border-border-strong bg-background text-text-secondary hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex shrink-0 items-center gap-1.5 border px-2 py-0.5 text-[10.5px] whitespace-nowrap uppercase transition-colors outline-none focus-visible:ring-2"
            >
              <span aria-hidden="true" className="text-accent-orange">
                ◈
              </span>
              <T k="notes.rssFeed" />
            </a>
          </div>
        </div>

        <header className="px-6 py-12 sm:px-10 sm:py-16">
          <p className="text-text-secondary font-mono text-xs tabular-nums">
            <span className="text-accent-orange">05</span> / <T k="notes.heading" /> · [
            {String(notes.length).padStart(2, "0")}]
          </p>
          <h1 className="font-display text-foreground mt-3 text-3xl font-semibold tracking-[-0.02em] sm:text-5xl">
            <T k="notes.heading" />
          </h1>
          <p className="text-text-secondary mt-4 max-w-2xl text-[15px] leading-7">
            <T k="notes.subtitle" />
          </p>
        </header>
      </SectionFrame>

      <SectionFrame
        surfaceClassName="bg-background"
        borderBottom
        innerClassName="px-6 py-12 sm:px-10 sm:py-16"
      >
        <NotesListClient notes={notes} />
      </SectionFrame>
    </main>
  );
}
