"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { useLocale } from "@/components/i18n/locale-provider";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroTabList, type RetroTabItem } from "@/components/retro/retro-tabs";
import type { EngineeringNote } from "@/lib/content/notes-seed";

type NoteFilter = "All" | EngineeringNote["category"];

const CATEGORY_ORDER: readonly EngineeringNote["category"][] = [
  "ERP",
  "Mobile",
  "Infrastructure",
  "Web",
  "Game",
];

function formatDate(iso: string, locale: "en" | "id"): string {
  try {
    return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function NotesListClient({
  notes,
}: {
  notes: readonly EngineeringNote[];
}): React.JSX.Element {
  const { locale, t } = useLocale();
  const [category, setCategory] = useState<NoteFilter>("All");

  const tabs = useMemo<RetroTabItem<NoteFilter>[]>(() => {
    const present = new Set(notes.map((n) => n.category));
    const ordered: NoteFilter[] = ["All", ...CATEGORY_ORDER.filter((cat) => present.has(cat))];
    return ordered.map((tab) => ({
      id: tab,
      label: tab === "All" ? t("notes.allTopics") : tab,
      count: tab === "All" ? notes.length : notes.filter((n) => n.category === tab).length,
    }));
  }, [notes, t]);

  const filtered = useMemo(
    () => (category === "All" ? notes : notes.filter((n) => n.category === category)),
    [category, notes]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <RetroTabList
          items={tabs}
          value={category}
          onChange={setCategory}
          ariaLabel="Filter engineering notes by topic"
        />
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          [{String(filtered.length).padStart(2, "0")} LOGS]
        </span>
      </div>

      {filtered.length === 0 ? (
        <RetroPanel chamfer="sm">
          <div className="text-text-secondary p-8 font-mono text-xs">{t("notes.empty")}</div>
        </RetroPanel>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filtered.map((note, idx) => (
            <RetroPanel
              key={note.id}
              as="article"
              chamfer="md"
              interactive
              footerRule
              className="h-full"
              headerLeft={
                <>
                  <span className="text-accent-orange">LOG-{String(idx + 1).padStart(2, "0")}</span>
                  <span className="text-muted-foreground">{"//"}</span>
                  <span className="text-foreground/90">{note.category.toUpperCase()}</span>
                </>
              }
              headerRight={
                <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
                  {note.readingMinutes} {t("notes.minRead")}
                </span>
              }
            >
              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <p className="text-muted-foreground font-mono text-[11px] uppercase tabular-nums">
                    {formatDate(note.publishedAt, locale)}
                  </p>
                  <h2 className="text-foreground mt-2 text-lg leading-snug font-medium tracking-[-0.015em] sm:text-xl">
                    <Link
                      href={`/notes/${note.slug}`}
                      className="hover:text-accent-orange focus-visible:ring-accent-orange rounded-sm transition-colors outline-none focus-visible:ring-2"
                    >
                      {note.title}
                    </Link>
                  </h2>
                  <p className="text-text-secondary mt-3 text-sm leading-6">{note.excerpt}</p>
                </div>

                <div className="mt-6">
                  <ul className="flex flex-wrap gap-1.5" aria-label="Topics">
                    {note.tags.map((tag) => (
                      <li
                        key={tag}
                        className="border-border bg-surface-deep text-text-secondary border px-2 py-0.5 font-mono text-[10.5px]"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>

                  <div className="border-border mt-5 flex items-center justify-between gap-3 border-t border-dashed pt-4">
                    <Link
                      href={`/notes/${note.slug}`}
                      className="text-foreground hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-1.5 rounded-sm font-mono text-xs font-medium transition-colors outline-none focus-visible:ring-2"
                    >
                      <span>{t("notes.readArticle")}</span>
                      <RetroArrowUpRight className="text-accent-orange size-3.5" />
                    </Link>
                    <span className="text-muted-foreground truncate font-mono text-[10px]">
                      {note.slug}
                    </span>
                  </div>
                </div>
              </div>
            </RetroPanel>
          ))}
        </div>
      )}
    </div>
  );
}
