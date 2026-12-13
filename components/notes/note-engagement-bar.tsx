"use client";

import { useEffect, useState } from "react";
import { Eye, ThumbsUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { cn } from "@/lib/utils";

interface EngagementPayload {
  ok?: boolean;
  views?: number;
  helpfulCount?: number;
  viewerReacted?: boolean;
}

export function NoteEngagementBar({ slug }: { slug: string }): React.JSX.Element {
  const t = useTranslations("notes");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [views, setViews] = useState(0);
  const [helpfulCount, setHelpfulCount] = useState(0);
  const [reacted, setReacted] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch(`/api/notes/${encodeURIComponent(slug)}/engagement`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<EngagementPayload>) : null))
      .then((data) => {
        if (!active || !data?.ok) return;
        setViews(Math.max(1, data.views ?? 0));
        setHelpfulCount(Math.max(0, data.helpfulCount ?? 0));
        setReacted(Boolean(data.viewerReacted));
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [slug]);

  const handleToggleHelpful = async (): Promise<void> => {
    if (busy) return;
    const prevReacted = reacted;
    const prevCount = helpfulCount;
    const nextReacted = !prevReacted;
    const nextCount = Math.max(0, prevCount + (nextReacted ? 1 : -1));

    setReacted(nextReacted);
    setHelpfulCount(nextCount);
    setBusy(true);

    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(slug)}/engagement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = (await res.json()) as EngagementPayload;
      if (!res.ok || !data.ok) {
        setReacted(prevReacted);
        setHelpfulCount(prevCount);
        return;
      }
      setViews(Math.max(1, data.views ?? views));
      setHelpfulCount(Math.max(0, data.helpfulCount ?? nextCount));
      setReacted(Boolean(data.viewerReacted));
    } catch {
      setReacted(prevReacted);
      setHelpfulCount(prevCount);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="note-engagement-bar"
      className="border-border-strong bg-surface-deep/90 mt-10 flex flex-wrap items-center justify-between gap-4 border px-4 py-3 font-mono text-xs sm:px-5"
    >
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-muted-foreground inline-flex items-center gap-2 text-[10.5px] uppercase">
          <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
          <span>{t("telemetryTag")}</span>
        </span>
        <span
          data-testid="note-views-count"
          className="text-text-secondary inline-flex items-center gap-1.5 text-[11px] uppercase tabular-nums"
        >
          <Eye className="text-accent-orange size-3.5 shrink-0" aria-hidden="true" />
          <span className="text-foreground font-medium">
            {loaded ? (
              <RetroRollingNumber value={views} durationMs={720} triggerOnView={false} />
            ) : (
              "—"
            )}
          </span>
          <span className="text-muted-foreground">{t("viewsLabel")}</span>
        </span>
      </div>

      <button
        type="button"
        disabled={busy}
        aria-pressed={reacted}
        aria-label={t("helpfulAria")}
        data-testid="note-helpful-button"
        onClick={() => void handleToggleHelpful()}
        className={cn(
          "focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-[11px] uppercase tabular-nums transition-colors outline-none focus-visible:ring-2 disabled:opacity-60",
          reacted
            ? "border-accent-orange bg-accent-orange/14 text-accent-orange"
            : "border-border-strong bg-card text-text-secondary hover:border-accent-orange hover:text-foreground"
        )}
      >
        <ThumbsUp
          className={cn(
            "size-3.5 shrink-0 transition-transform",
            reacted && "text-accent-orange scale-105"
          )}
          aria-hidden="true"
        />
        <span>{reacted ? t("helpfulActive") : t("helpfulLabel")}</span>
        <span
          aria-hidden="true"
          className={cn(
            "border-l pl-2 font-semibold",
            reacted ? "border-accent-orange/45 text-accent-orange" : "border-border text-foreground"
          )}
        >
          {loaded ? (
            <RetroRollingNumber value={helpfulCount} durationMs={420} triggerOnView={false} />
          ) : (
            "0"
          )}
        </span>
      </button>
    </div>
  );
}
