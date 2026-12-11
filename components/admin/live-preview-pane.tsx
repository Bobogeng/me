"use client";

import { useState, type ReactNode } from "react";
import { Eye, EyeOff, Lock, Monitor, Smartphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { extractMarkdownHeadings, MarkdownArticle } from "@/components/retro/markdown-article";
import { ProjectMediaBay } from "@/components/retro/project-media-bay";
import { RetroPanel } from "@/components/retro/retro-panel";
import { TechTag } from "@/components/retro/tech-tag";
import {
  CAREER_ID_COPY,
  NDA_ID_COPY,
  NOTES_ID_COPY,
  PROFILE_ID_COPY,
  PROJECT_ID_COPY,
} from "@/lib/content/bilingual-seed";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import type {
  CareerEntry,
  ConfidentialProject,
  PortfolioProject,
  SiteProfile,
} from "@/lib/content/schema";
import { useUnsavedChangesGuard } from "@/lib/hooks/use-unsaved-changes-guard";
import { cn } from "@/lib/utils";

export interface LiveEditSplitLayoutProps {
  title: string;
  subtitle?: string;
  isDirty?: boolean;
  showLocaleToggle?: boolean;
  onCancel?: () => void;
  editor: ReactNode;
  renderPreview: (ctx: { locale: "en" | "id"; viewport: "desktop" | "mobile" }) => ReactNode;
}

/**
 * Responsive split-pane container for Admin CMS editors:
 * - Desktop xl+: side-by-side Editor (7 cols) + sticky Live Preview (5 cols), with collapse toggle.
 * - Mobile/tablet (< xl): clean EDIT | LIVE PREVIEW segmented tabs.
 * - Preview toolbar includes EN | ID switcher, Desktop | Mobile (390px) frame toggle, and draft badge.
 */
export function LiveEditSplitLayout({
  title,
  subtitle,
  isDirty = false,
  showLocaleToggle = true,
  onCancel,
  editor,
  renderPreview,
}: LiveEditSplitLayoutProps): React.JSX.Element {
  const tPreview = useTranslations("admin.preview");
  const tUnsaved = useTranslations("admin.unsaved");
  const [desktopPreviewOpen, setDesktopPreviewOpen] = useState(true);
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");
  const [previewLocale, setPreviewLocale] = useState<"en" | "id">("en");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");

  useUnsavedChangesGuard(isDirty, tUnsaved("confirmLeave"));

  return (
    <div
      className="border-accent-orange bg-card space-y-4 border p-4 sm:p-6"
      data-live-edit-split="true"
    >
      {/* Top Form Chrome */}
      <div className="border-border flex flex-wrap items-center justify-between gap-3 border-b pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <p className="text-accent-orange font-mono text-xs uppercase">{title}</p>
            {isDirty ? (
              <span className="border-accent-orange/50 bg-accent-orange/15 text-accent-orange border px-1.5 py-0.5 font-mono text-[9.5px] uppercase">
                {tPreview("unsavedDraft")}
              </span>
            ) : null}
          </div>
          {subtitle ? (
            <p className="text-muted-foreground mt-1 truncate font-mono text-[11px]">{subtitle}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setDesktopPreviewOpen((p) => !p)}
            className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground hidden cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 text-[11px] uppercase transition-colors xl:inline-flex"
          >
            {desktopPreviewOpen ? (
              <>
                <EyeOff className="size-3.5" aria-hidden="true" />
                <span>HIDE PREVIEW</span>
              </>
            ) : (
              <>
                <Eye className="size-3.5" aria-hidden="true" />
                <span>SHOW PREVIEW</span>
              </>
            )}
          </button>

          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="border-border text-muted-foreground hover:border-accent-orange hover:text-foreground cursor-pointer border px-2.5 py-1.5 text-[11px] uppercase transition-colors"
            >
              CLOSE
            </button>
          ) : null}
        </div>
      </div>

      {/* Mobile/Tablet (< xl) Tab Switcher */}
      <div
        role="tablist"
        aria-label="Editor and live preview switcher"
        className="grid grid-cols-2 gap-2 font-mono text-xs uppercase xl:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "edit"}
          onClick={() => setMobilePane("edit")}
          className={cn(
            "cursor-pointer border px-3 py-2 text-center transition-colors",
            mobilePane === "edit"
              ? "border-accent-orange bg-accent-orange/15 text-foreground"
              : "border-border bg-surface-deep text-muted-foreground hover:text-foreground"
          )}
        >
          01 // EDIT
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "preview"}
          onClick={() => setMobilePane("preview")}
          className={cn(
            "cursor-pointer border px-3 py-2 text-center transition-colors",
            mobilePane === "preview"
              ? "border-accent-orange bg-accent-orange/15 text-foreground"
              : "border-border bg-surface-deep text-muted-foreground hover:text-foreground"
          )}
        >
          02 // LIVE PREVIEW
        </button>
      </div>

      {/* Main Responsive Split Grid */}
      <div className={cn("grid grid-cols-1 gap-6", desktopPreviewOpen && "xl:grid-cols-12")}>
        {/* Editor Pane */}
        <div
          className={cn(
            desktopPreviewOpen ? "xl:col-span-7" : "xl:col-span-12",
            mobilePane === "preview" && "hidden xl:block"
          )}
        >
          {editor}
        </div>

        {/* Sticky Live Preview Pane */}
        <aside
          aria-label="Live WYSIWYG Preview"
          className={cn(
            "border-border-strong bg-surface-deep/75 flex flex-col border",
            desktopPreviewOpen
              ? "xl:sticky xl:top-20 xl:col-span-5 xl:max-h-[calc(100vh-6.5rem)]"
              : "xl:hidden",
            mobilePane === "edit" && "hidden xl:flex"
          )}
        >
          {/* Preview Controls Header */}
          <div className="border-border retro-hatch-header flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 font-mono text-[10.5px] uppercase">
            <span className="text-foreground inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
              <span>LIVE PREVIEW // WYSIWYG</span>
            </span>

            <div className="flex items-center gap-2">
              {showLocaleToggle ? (
                <div
                  role="group"
                  aria-label="Preview language"
                  className="border-border bg-surface-deep inline-flex border"
                >
                  {(["en", "id"] as const).map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setPreviewLocale(loc)}
                      aria-pressed={previewLocale === loc}
                      className={cn(
                        "cursor-pointer px-2 py-0.5 text-[10px] uppercase transition-colors",
                        previewLocale === loc
                          ? "bg-accent-orange text-accent-orange-foreground font-semibold"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              ) : null}

              <div
                role="group"
                aria-label="Preview viewport size"
                className="border-border bg-surface-deep inline-flex border"
              >
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  aria-pressed={viewport === "desktop"}
                  aria-label="Desktop preview width"
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[10px] transition-colors",
                    viewport === "desktop"
                      ? "bg-accent-orange/20 text-accent-orange"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Monitor className="size-3" aria-hidden="true" />
                  <span className="hidden sm:inline">DESK</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  aria-pressed={viewport === "mobile"}
                  aria-label="Mobile preview width (390px)"
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[10px] transition-colors",
                    viewport === "mobile"
                      ? "bg-accent-orange/20 text-accent-orange"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Smartphone className="size-3" aria-hidden="true" />
                  <span className="hidden sm:inline">390PX</span>
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Preview Canvas */}
          <div className="bg-background/85 flex-1 overflow-y-auto p-3.5 sm:p-4">
            <div
              data-preview-locale={previewLocale}
              data-preview-viewport={viewport}
              className={cn(
                "transition-all",
                viewport === "mobile" &&
                  "border-accent-orange/45 bg-background mx-auto max-w-[390px] border shadow-[4px_4px_0px_#060504]"
              )}
            >
              {viewport === "mobile" ? (
                <div className="border-accent-orange/35 retro-hatch-header text-accent-orange flex items-center justify-between border-b px-3 py-1.5 font-mono text-[9.5px] uppercase">
                  <span>MOBILE FRAME // 390PX</span>
                  <span className="text-muted-foreground">1-COL VIEWPORT</span>
                </div>
              ) : null}
              <div className={cn(viewport === "mobile" && "p-3")}>
                {renderPreview({ locale: previewLocale, viewport })}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function LocalePreviewNotice({
  locale,
  source,
}: {
  locale: "en" | "id";
  source: "custom" | "seed" | "fallback-en";
}): React.JSX.Element | null {
  if (locale !== "id") return null;

  return (
    <div
      data-preview-locale-source={source}
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 border px-2.5 py-1.5 font-mono text-[10px] uppercase",
        source === "custom"
          ? "border-status-positive/40 bg-status-positive/10 text-status-positive"
          : source === "seed"
            ? "border-accent-orange/45 bg-accent-orange/10 text-accent-orange"
            : "border-border bg-surface-deep text-muted-foreground"
      )}
    >
      <span>
        {source === "custom"
          ? "ID // CUSTOM OVERRIDE AKTIF"
          : source === "seed"
            ? "ID // TERJEMAHAN BAWAAN AKTIF"
            : "ID // BELUM ADA OVERRIDE ID (FALLBACK EN)"}
      </span>
      <span className="text-muted-foreground">
        {source === "custom" ? "CMS DB" : source === "seed" ? "DEFAULT SEED" : "ISI KOLOM (ID)"}
      </span>
    </div>
  );
}

function isNextImageSafeUrl(url: string | undefined): boolean {
  if (!url) return true;
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.hostname === "media.bobogeng.com" || parsed.hostname === "bobogeng.com";
  } catch {
    return false;
  }
}

export function ProjectLivePreview({
  project,
  locale,
}: {
  project: PortfolioProject;
  locale: "en" | "id";
}): React.JSX.Element {
  const isPositive = project.workStatus === "Production" || project.workStatus === "Shipped";
  const seedSummaryId = PROJECT_ID_COPY[project.slug]?.summaryId;
  const customSummaryId = project.summaryId?.trim();
  const effectiveSummaryId = customSummaryId || seedSummaryId;
  const localeSource: "custom" | "seed" | "fallback-en" = customSummaryId
    ? "custom"
    : seedSummaryId
      ? "seed"
      : "fallback-en";

  const summaryText = pickLocaleText(locale, project.summary, effectiveSummaryId);
  const archText = pickLocaleText(locale, project.architectureNote, project.architectureNoteId);

  const canUseMediaBay =
    isNextImageSafeUrl(project.previewImage) &&
    isNextImageSafeUrl(project.shots?.front) &&
    isNextImageSafeUrl(project.shots?.back);

  const fallbackImg = project.shots?.front || project.previewImage || "";

  return (
    <div className="space-y-3">
      <LocalePreviewNotice locale={locale} source={localeSource} />

      <RetroPanel
        chamfer="md"
        footerRule
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span className="text-foreground/90 truncate">
              MOD-{String(project.sortOrder || 1).padStart(2, "0")} {"// "}
              {project.featured ? (locale === "id" ? "UNGGULAN · " : "FEATURED · ") : ""}
              {project.category.toUpperCase()}
            </span>
          </>
        }
        headerRight={
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase">
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 shrink-0",
                  isPositive ? "bg-status-positive" : "bg-accent-orange"
                )}
              />
              <span className="text-text-secondary">{project.workStatus}</span>
            </span>
            <span className="text-foreground/80 font-mono text-[10.5px] tabular-nums">
              {project.year}
            </span>
          </div>
        }
      >
        {/* Media Viewport */}
        <div className="border-border bg-surface-deep border-b">
          {canUseMediaBay ? (
            <ProjectMediaBay project={project} variant="card" />
          ) : fallbackImg ? (
            <div className="bg-background/70 flex aspect-[16/10] items-center justify-center p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fallbackImg}
                alt={project.previewImageAlt || project.title}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="text-muted-foreground flex aspect-[16/10] items-center justify-center font-mono text-xs">
              {locale === "id" ? "BELUM ADA GAMBAR PRATINJAU" : "NO PREVIEW IMAGE SET"}
            </div>
          )}
        </div>

        {/* Card Content */}
        <div className="space-y-3.5 p-4">
          <div>
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
              <span className="text-muted-foreground">/projects/{project.slug || "slug"}</span>
              <span
                className={
                  project.status === "published" ? "text-status-positive" : "text-accent-orange"
                }
              >
                {locale === "id"
                  ? project.status === "published"
                    ? "TERBIT"
                    : "DRAF"
                  : project.status}
              </span>
            </div>
            <h3 className="font-display text-foreground mt-1 text-lg font-semibold">
              {project.title || (locale === "id" ? "Proyek Tanpa Judul" : "Untitled Project")}
            </h3>
            <p className="text-text-secondary mt-2 text-xs leading-relaxed">
              {summaryText ||
                (locale === "id"
                  ? "Ringkasan proyek akan tampil di sini..."
                  : "Project summary appears here...")}
            </p>
          </div>

          {archText ? (
            <p className="border-accent-orange/45 bg-surface-deep/80 text-foreground/90 border-l-2 px-3 py-2 font-mono text-[11px]">
              {archText}
            </p>
          ) : null}

          {project.techStack.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {project.techStack.map((tech) => (
                <TechTag key={tech} label={tech} size="sm" />
              ))}
            </div>
          ) : null}

          {(project.outcomes ?? []).filter(Boolean).length > 0 ? (
            <div className="border-border space-y-1.5 border-t pt-3">
              <p className="text-muted-foreground font-mono text-[10px] uppercase">
                {locale === "id" ? "HASIL UTAMA" : "KEY OUTCOMES"}
              </p>
              <ul className="space-y-1 text-xs">
                {(project.outcomes ?? [])
                  .map((o) => o.trim())
                  .filter(Boolean)
                  .slice(0, 4)
                  .map((item, idx) => (
                    <li key={idx} className="text-text-secondary flex items-start gap-2">
                      <span className="text-accent-orange font-mono">&gt;</span>
                      <span>{item}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}
        </div>
      </RetroPanel>
    </div>
  );
}

export function NoteLivePreview({
  note,
  locale = "en",
}: {
  note: Pick<
    EngineeringNote,
    | "title"
    | "titleId"
    | "slug"
    | "category"
    | "status"
    | "tags"
    | "excerpt"
    | "excerptId"
    | "contentMd"
    | "contentMdId"
  >;
  locale?: "en" | "id";
}): React.JSX.Element {
  const seed = NOTES_ID_COPY[note.slug];
  const hasCustomId = Boolean(
    note.titleId?.trim() || note.excerptId?.trim() || note.contentMdId?.trim()
  );
  const localeSource: "custom" | "seed" | "fallback-en" = hasCustomId
    ? "custom"
    : seed
      ? "seed"
      : "fallback-en";

  const activeTitle = pickLocaleText(locale, note.title, note.titleId?.trim() || seed?.titleId);
  const activeExcerpt = pickLocaleText(
    locale,
    note.excerpt,
    note.excerptId?.trim() || seed?.excerptId
  );
  const activeMd = pickLocaleText(
    locale,
    note.contentMd,
    note.contentMdId?.trim() || seed?.contentMdId
  );

  const words = activeMd.trim() ? activeMd.trim().split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.round(words / 220));
  const headings = extractMarkdownHeadings(activeMd);

  return (
    <div className="space-y-3">
      <LocalePreviewNotice locale={locale} source={localeSource} />

      <RetroPanel
        chamfer="sm"
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>{note.category.toUpperCase()}</span>
          </>
        }
        headerRight={
          <span className="text-muted-foreground tabular-nums">
            {readingMinutes} {locale === "id" ? "MENIT BACA" : "MIN READ"} ·{" "}
            {locale === "id"
              ? note.status === "published"
                ? "TERBIT"
                : "DRAF"
              : note.status.toUpperCase()}
          </span>
        }
        showVents={false}
      >
        <div className="space-y-4 p-4">
          <div>
            <p className="text-muted-foreground font-mono text-[10.5px]">
              /notes/{note.slug || "article-slug"}
            </p>
            <h3 className="font-display text-foreground mt-1 text-xl leading-snug font-semibold">
              {activeTitle ||
                (locale === "id" ? "Catatan Tanpa Judul" : "Untitled Engineering Note")}
            </h3>
            <p className="text-text-secondary mt-2 text-xs leading-relaxed">
              {activeExcerpt ||
                (locale === "id"
                  ? "Ringkasan artikel untuk halaman /notes & meta SEO..."
                  : "Excerpt preview for /notes index and SEO meta description...")}
            </p>
            {note.tags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {note.tags.map((tag) => (
                  <TechTag key={tag} label={tag} size="sm" />
                ))}
              </div>
            ) : null}
          </div>

          {headings.length > 0 ? (
            <div className="border-border bg-surface-deep/80 border p-3">
              <p className="text-accent-orange mb-1.5 font-mono text-[10px] uppercase">
                {locale === "id" ? "DAFTAR ISI OTOMATIS" : "AUTO TABLE OF CONTENTS"} (
                {headings.length})
              </p>
              <ol className="space-y-1 font-mono text-[11px]">
                {headings.map((h, i) => (
                  <li key={h.id} className="text-text-secondary">
                    <span className="text-muted-foreground mr-1.5">
                      {String(i + 1).padStart(2, "0")}.
                    </span>
                    {h.text}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className="border-border border-t pt-4">
            {activeMd.trim() ? (
              <MarkdownArticle content={activeMd} />
            ) : (
              <p className="text-muted-foreground font-mono text-xs">
                {locale === "id"
                  ? "Mulai tulis Markdown (## Judul, ```kode```, ![alt](url)) untuk pratinjau langsung..."
                  : "Start writing Markdown (## Headings, ```code```, ![alt](url)) to preview live..."}
              </p>
            )}
          </div>
        </div>
      </RetroPanel>
    </div>
  );
}

export function NdaLivePreview({
  item,
  locale,
}: {
  item: ConfidentialProject;
  locale: "en" | "id";
}): React.JSX.Element {
  const seedSummaryId = NDA_ID_COPY[item.id]?.summaryId ?? NDA_ID_COPY[item.slug]?.summaryId;
  const customSummaryId = item.summaryId?.trim();
  const effectiveSummaryId = customSummaryId || seedSummaryId;
  const localeSource: "custom" | "seed" | "fallback-en" = customSummaryId
    ? "custom"
    : seedSummaryId
      ? "seed"
      : "fallback-en";
  const summary = pickLocaleText(locale, item.summary, effectiveSummaryId);

  return (
    <div className="space-y-3">
      <LocalePreviewNotice locale={locale} source={localeSource} />

      <RetroPanel
        chamfer="sm"
        headerLeft={
          <>
            <Lock className="text-accent-orange size-3" aria-hidden="true" />
            <span>{locale === "id" ? "TERBATAS // NDA" : "REDACTED // NDA"}</span>
          </>
        }
        headerRight={
          <span className="text-muted-foreground font-mono text-[10.5px] uppercase">
            {item.sector || (locale === "id" ? "SEKTOR" : "SECTOR")} · {item.year || "2026"}
          </span>
        }
        showVents={false}
      >
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-foreground text-lg font-semibold">
              {item.title ||
                (locale === "id" ? "Proyek Enterprise Rahasia" : "Confidential Engagement")}
            </h3>
            <span
              className={cn(
                "font-mono text-[10px] uppercase",
                item.status === "published" ? "text-status-positive" : "text-muted-foreground"
              )}
            >
              {locale === "id" ? (item.status === "published" ? "TERBIT" : "DRAF") : item.status}
            </span>
          </div>
          <p className="text-text-secondary text-xs leading-relaxed">
            {summary ||
              (locale === "id"
                ? "Ringkasan ruang lingkup arsitektur tampil di sini..."
                : "Sanitized architectural scope summary appears here...")}
          </p>
          {item.points.filter(Boolean).length > 0 ? (
            <ul className="space-y-1.5 text-xs">
              {item.points
                .map((p) => p.trim())
                .filter(Boolean)
                .map((point, idx) => (
                  <li key={idx} className="text-text-secondary flex items-start gap-2">
                    <span className="text-accent-orange font-mono">&gt;</span>
                    <span>{point}</span>
                  </li>
                ))}
            </ul>
          ) : null}
          {item.techStack.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {item.techStack.map((tech) => (
                <TechTag key={tech} label={tech} size="sm" />
              ))}
            </div>
          ) : null}
        </div>
      </RetroPanel>
    </div>
  );
}

export function CareerLivePreview({
  entry,
  locale,
}: {
  entry: CareerEntry;
  locale: "en" | "id";
}): React.JSX.Element {
  const seedSummaryId =
    CAREER_ID_COPY[entry.id]?.summaryId ?? CAREER_ID_COPY[entry.slug]?.summaryId;
  const customSummaryId = entry.summaryId?.trim();
  const effectiveSummaryId = customSummaryId || seedSummaryId;
  const localeSource: "custom" | "seed" | "fallback-en" = customSummaryId
    ? "custom"
    : seedSummaryId
      ? "seed"
      : "fallback-en";
  const summary = pickLocaleText(locale, entry.summary, effectiveSummaryId);

  return (
    <div className="space-y-3">
      <LocalePreviewNotice locale={locale} source={localeSource} />

      <RetroPanel
        chamfer="sm"
        headerLeft={
          <>
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 shrink-0",
                entry.isCurrent ? "bg-status-positive" : "bg-accent-orange"
              )}
            />
            <span>{entry.period || (locale === "id" ? "PERIODE" : "PERIOD")}</span>
          </>
        }
        headerRight={
          <span className="text-muted-foreground font-mono text-[10.5px] uppercase">
            {entry.employmentType} ·{" "}
            {locale === "id" ? (entry.status === "published" ? "TERBIT" : "DRAF") : entry.status}
          </span>
        }
        showVents={false}
      >
        <div className="space-y-3 p-4">
          <div>
            <h3 className="font-display text-foreground text-lg font-semibold">
              {entry.role || (locale === "id" ? "Nama Posisi" : "Role Title")}
            </h3>
            <p className="text-accent-orange font-mono text-xs">
              {entry.company || (locale === "id" ? "Perusahaan" : "Company")} ·{" "}
              <span className="text-muted-foreground">{entry.location}</span>
            </p>
          </div>

          {summary ? (
            <p className="text-text-secondary text-xs leading-relaxed">{summary}</p>
          ) : null}

          {entry.highlights.filter(Boolean).length > 0 ? (
            <ul className="space-y-1.5 text-xs">
              {entry.highlights
                .map((h) => h.trim())
                .filter(Boolean)
                .map((item, idx) => (
                  <li key={idx} className="text-text-secondary flex items-start gap-2">
                    <span className="text-accent-orange font-mono">&gt;</span>
                    <span>{item}</span>
                  </li>
                ))}
            </ul>
          ) : null}

          {entry.techStack.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {entry.techStack.map((tech) => (
                <TechTag key={tech} label={tech} size="sm" />
              ))}
            </div>
          ) : null}
        </div>
      </RetroPanel>
    </div>
  );
}

export function ProfileLivePreview({
  profile,
  locale,
}: {
  profile: SiteProfile;
  locale: "en" | "id";
}): React.JSX.Element {
  const hasCustomId = Boolean(
    profile.availabilityLabelId?.trim() ||
    profile.taglineId?.trim() ||
    profile.aboutLeadId?.trim() ||
    profile.availabilityDetailId?.trim() ||
    profile.availabilityNoteId?.trim()
  );
  const availLabel = pickLocaleText(
    locale,
    profile.availabilityLabel,
    profile.availabilityLabelId?.trim() || PROFILE_ID_COPY.availabilityLabelId
  );
  const tagline = pickLocaleText(
    locale,
    profile.tagline,
    profile.taglineId?.trim() || PROFILE_ID_COPY.taglineId
  );
  const aboutLead = pickLocaleText(
    locale,
    profile.aboutLead,
    profile.aboutLeadId?.trim() || PROFILE_ID_COPY.aboutLeadId
  );
  const availDetail = pickLocaleText(
    locale,
    profile.availabilityDetail,
    profile.availabilityDetailId?.trim() || PROFILE_ID_COPY.availabilityDetailId
  );
  const availNote = pickLocaleText(
    locale,
    profile.availabilityNote,
    profile.availabilityNoteId?.trim() || PROFILE_ID_COPY.availabilityNoteId
  );

  return (
    <div className="space-y-3">
      <LocalePreviewNotice locale={locale} source={hasCustomId ? "custom" : "seed"} />

      <RetroPanel
        chamfer="md"
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
            <span className="text-status-positive">
              {availLabel || (locale === "id" ? "TERSEDIA" : "AVAILABLE")}
            </span>
          </>
        }
        headerRight={<span className="text-muted-foreground">{profile.location}</span>}
        showVents={false}
      >
        <div className="space-y-3 p-4">
          <p className="text-accent-orange font-mono text-[11px] uppercase">
            {profile.brandName} {"//"} {profile.fullName}
          </p>
          <h3 className="font-display text-foreground text-xl leading-tight font-semibold">
            {profile.role}
          </h3>
          <p className="text-text-secondary text-xs leading-relaxed">{tagline}</p>
        </div>
      </RetroPanel>

      <RetroPanel
        chamfer="sm"
        headerLeft={
          <span>{locale === "id" ? "01 // PRATINJAU TENTANG" : "01 // ABOUT LEAD PREVIEW"}</span>
        }
        showVents={false}
      >
        <p className="text-foreground/95 p-4 text-sm leading-relaxed">{aboutLead}</p>
      </RetroPanel>

      <RetroPanel
        chamfer="sm"
        headerLeft={
          <span>
            {locale === "id" ? "04 // KARTU KETERSEDIAAN FOOTER" : "04 // FOOTER AVAILABILITY CARD"}
          </span>
        }
        headerRight={<span className="text-accent-orange">{profile.email}</span>}
        showVents={false}
      >
        <div className="space-y-1.5 p-4 text-xs">
          <p className="text-foreground font-medium">{availDetail}</p>
          <p className="text-muted-foreground font-mono text-[11px]">{availNote}</p>
        </div>
      </RetroPanel>
    </div>
  );
}
