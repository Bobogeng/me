import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { NoteDetailContent } from "@/components/notes/note-detail-content";
import { NoteReadingProgress } from "@/components/notes/note-reading-chrome";
import { routing } from "@/i18n/routing";
import { verifyDraftPreviewToken } from "@/lib/auth/preview-token";
import { getCurrentAdminSession } from "@/lib/auth/session";
import { hasArchitectureBlueprint } from "@/lib/content/architecture-blueprints";
import {
  getNoteBySlugIncludingDrafts,
  getPublishedNotes,
  getPublishedProjects,
  getSiteProfile,
} from "@/lib/content/repository";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { resolveRelatedProjectsForNote } from "@/lib/notes/relations";
import { localizePath, SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

function isFutureTimestamp(iso?: string | null): boolean {
  if (!iso) return false;
  const ms = Date.parse(iso);
  return !Number.isNaN(ms) && ms > Date.now();
}

interface NotePreviewPageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ token?: string }>;
}

export async function generateMetadata({ params }: NotePreviewPageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  return {
    title: locale === "id" ? `Pratinjau Draf — ${slug}` : `Draft Preview — ${slug}`,
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
      },
    },
  };
}

export default async function NoteDraftPreviewPage({
  params,
  searchParams,
}: NotePreviewPageProps): Promise<React.JSX.Element> {
  const [{ locale, slug }, query] = await Promise.all([params, searchParams]);
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const token = typeof query.token === "string" ? query.token.trim() : "";
  const tokenCheck = token ? verifyDraftPreviewToken(token, slug) : { valid: false };
  const adminSession = tokenCheck.valid ? null : await getCurrentAdminSession();

  if (!tokenCheck.valid && !adminSession) {
    notFound();
  }

  const [note, allNotes, allProjects, profile] = await Promise.all([
    getNoteBySlugIncludingDrafts(slug),
    getPublishedNotes(),
    getPublishedProjects(),
    getSiteProfile(),
  ]);

  if (!note) notFound();

  const related = allNotes.filter((item) => item.slug !== note.slug).slice(0, 2);
  const relatedProjects = resolveRelatedProjectsForNote(note, allProjects, 2);
  const localizedPath = localizePath(locale, `/notes/${note.slug}`);
  const canonicalUrl = `${SITE_URL}${localizedPath}`;
  const isId = locale === "id";
  const isScheduled = note.status === "published" && isFutureTimestamp(note.scheduledPublishAt);

  const statusTag =
    note.status === "draft"
      ? isId
        ? "DRAF"
        : "DRAFT"
      : isScheduled
        ? isId
          ? "TERJADWAL"
          : "SCHEDULED"
        : isId
          ? "TERBIT"
          : "PUBLISHED";

  const expiryDisplay = tokenCheck.expiresAt
    ? new Intl.DateTimeFormat(isId ? "id-ID" : "en-US", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(tokenCheck.expiresAt))
    : null;

  const scheduleDisplay =
    isScheduled && note.scheduledPublishAt
      ? new Intl.DateTimeFormat(isId ? "id-ID" : "en-US", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(note.scheduledPublishAt))
      : null;

  const activeTitle = pickLocaleText(locale, note.title, note.titleId);

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <NoteReadingProgress />

      {/* Signed Draft Preview Security Banner */}
      <div
        role="status"
        data-testid="draft-preview-banner"
        className="border-accent-orange/60 bg-accent-orange/12 mt-16 border-y px-4 py-2.5 font-mono text-[11px] sm:px-8"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="bg-accent-orange text-background px-1.5 py-0.5 text-[10px] font-semibold uppercase">
              {isId ? "PRATINJAU DRAF" : "DRAFT PREVIEW"} · {statusTag}
            </span>
            <span className="text-foreground max-w-[38ch] truncate">{activeTitle}</span>
          </div>
          <div className="text-text-secondary flex flex-wrap items-center gap-3 text-[10.5px] uppercase tabular-nums">
            <span>NOINDEX</span>
            {scheduleDisplay ? (
              <span className="text-accent-orange">
                {isId ? "TERBIT OTOMATIS:" : "AUTO-PUBLISH:"} {scheduleDisplay}
              </span>
            ) : null}
            {expiryDisplay ? (
              <span>
                {isId ? "TAUTAN BERLAKU S/D:" : "LINK EXPIRES:"} {expiryDisplay}
              </span>
            ) : (
              <span>{isId ? "SESI ADMIN AKTIF" : "ADMIN SESSION"}</span>
            )}
          </div>
        </div>
      </div>

      <NoteDetailContent
        note={note}
        related={related}
        relatedProjects={relatedProjects}
        canonicalUrl={canonicalUrl}
        brandName={profile.brandName}
        location={profile.location}
        hasDiagram={hasArchitectureBlueprint(note.slug)}
        isPreview
      />
    </main>
  );
}
