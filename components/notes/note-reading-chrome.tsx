"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/i18n/locale-provider";
import type { MarkdownHeading } from "@/components/retro/markdown-article";
import { cn } from "@/lib/utils";

/**
 * 2px Amber CRT reading progress indicator anchored directly beneath the 64px navbar.
 * Uses direct DOM transform scaling via rAF for 60fps scrolling with zero React re-renders.
 */
export function NoteReadingProgress(): React.JSX.Element {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const update = (): void => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      el.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = (): void => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="note-reading-progress"
      className="bg-border/30 pointer-events-none fixed top-16 right-0 left-0 z-[55] h-[2px] overflow-hidden"
    >
      <div
        ref={barRef}
        className="bg-accent-orange h-full w-full origin-left shadow-[0_0_8px_rgba(255,105,0,0.65)] transition-transform duration-75"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

/**
 * Compact Amber CRT Table of Contents panel generated from article ## headings.
 */
export function NoteTableOfContents({
  headings,
}: {
  headings: MarkdownHeading[];
}): React.JSX.Element | null {
  const { t } = useLocale();
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");

  useEffect(() => {
    if (headings.length === 0) return;

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-84px 0px -65% 0px", threshold: 0 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <nav
      aria-label={t("notes.toc")}
      data-testid="note-toc"
      className="border-border-strong bg-surface-deep mb-10 border"
    >
      <div className="border-border retro-hatch-header flex items-center justify-between border-b px-3.5 py-2 font-mono text-[10.5px] uppercase">
        <span className="text-foreground inline-flex items-center gap-2">
          <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
          <span>
            INDEX {"//"} {t("notes.toc")}
          </span>
        </span>
        <span className="text-muted-foreground tabular-nums">
          [{String(headings.length).padStart(2, "0")}]
        </span>
      </div>
      <ol className="divide-border/70 divide-y px-3.5 py-1.5">
        {headings.map((heading, idx) => {
          const isActive = activeId === heading.id;
          return (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                onClick={() => setActiveId(heading.id)}
                className={cn(
                  "focus-visible:ring-accent-orange group flex items-baseline gap-2.5 py-2 text-sm transition-colors outline-none focus-visible:ring-2",
                  isActive
                    ? "text-accent-orange font-medium"
                    : "text-text-secondary hover:text-foreground"
                )}
              >
                <span className="text-accent-orange/80 shrink-0 font-mono text-[11px] tabular-nums">
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <span className="leading-snug">{heading.text}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Share & RSS action row rendered in the article header.
 */
export function NoteShareBar({ canonicalUrl }: { canonicalUrl: string }): React.JSX.Element {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async (): Promise<void> => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : canonicalUrl;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const el = document.createElement("textarea");
        el.value = shareUrl;
        el.setAttribute("readonly", "");
        el.style.position = "absolute";
        el.style.left = "-9999px";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2.5 font-mono text-[11px] uppercase">
      <button
        type="button"
        onClick={() => {
          void handleCopyLink();
        }}
        data-testid="note-copy-link"
        className={cn(
          "focus-visible:ring-accent-orange inline-flex h-8 cursor-pointer items-center gap-2 border px-3 transition-colors outline-none focus-visible:ring-2",
          copied
            ? "border-accent-green/60 bg-accent-green/12 text-accent-green"
            : "border-border-strong bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-accent-orange"
        )}
      >
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0", copied ? "bg-accent-green" : "bg-accent-orange")}
        />
        <span>{copied ? t("notes.linkCopied") : t("notes.copyLink")}</span>
      </button>

      <a
        href="/rss.xml"
        className="border-border-strong bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex h-8 items-center gap-2 border px-3 transition-colors outline-none focus-visible:ring-2"
      >
        <span aria-hidden="true" className="text-accent-orange">
          ◈
        </span>
        <span>{t("notes.rssFeed")}</span>
      </a>
    </div>
  );
}
