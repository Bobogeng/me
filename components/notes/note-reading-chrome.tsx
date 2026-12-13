"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  RetroCheckIcon,
  RetroCloseIcon,
  RetroLinkIcon,
  RetroListTocIcon,
  RetroRssIcon,
} from "@/components/icons/retro-ui-icons";
import type { MarkdownHeading } from "@/components/retro/markdown-article";
import { scrollToHashTarget } from "@/lib/scroll-anchor";
import { cn } from "@/lib/utils";

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "absolute";
    el.style.left = "-9999px";
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
    return true;
  } catch {
    return false;
  }
}

function buildSectionShareUrl(canonicalUrl: string | undefined, headingId: string): string {
  if (typeof window !== "undefined") {
    const base = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    return `${base}#${headingId}`;
  }
  const cleanBase = (canonicalUrl ?? "").split("#")[0];
  return `${cleanBase}#${headingId}`;
}

function useActiveHeading(headings: MarkdownHeading[]): [string, (id: string) => void] {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");

  useEffect(() => {
    if (headings.length === 0) return;
    let rafId = 0;

    const update = (): void => {
      rafId = 0;
      const threshold = 132;
      let current = headings[0]?.id ?? "";

      for (const heading of headings) {
        const el = document.getElementById(heading.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= threshold) {
          current = heading.id;
        } else {
          break;
        }
      }

      const nearBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 36;
      if (nearBottom && headings.length > 0) {
        current = headings[headings.length - 1].id;
      }

      setActiveId((prev) => (prev === current ? prev : current));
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
  }, [headings]);

  return [activeId, setActiveId];
}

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
 * Shared TOC list with per-item anchor navigation and direct link-copy handle.
 */
function TocHeadingList({
  headings,
  activeId,
  copiedId,
  compact = false,
  onSelect,
  onCopyHandle,
}: {
  headings: MarkdownHeading[];
  activeId: string;
  copiedId: string | null;
  compact?: boolean;
  onSelect: (id: string) => void;
  onCopyHandle: (id: string) => void;
}): React.JSX.Element {
  const t = useTranslations("notes");

  return (
    <ol className="divide-border/60 divide-y">
      {headings.map((heading, idx) => {
        const isActive = activeId === heading.id;
        const isCopied = copiedId === heading.id;
        return (
          <li
            key={heading.id}
            className={cn(
              "group/toc flex items-stretch transition-colors",
              isActive && "bg-accent-orange/[0.06]"
            )}
          >
            <a
              href={`#${heading.id}`}
              onClick={(e) => {
                e.preventDefault();
                onSelect(heading.id);
              }}
              aria-current={isActive ? "location" : undefined}
              className={cn(
                "focus-visible:ring-accent-orange flex min-w-0 flex-1 items-baseline gap-2.5 border-l-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
                compact ? "py-2 pr-2 pl-3 text-[13px]" : "py-2.5 pr-2 pl-3.5 text-sm",
                isActive
                  ? "border-accent-orange text-accent-orange font-medium"
                  : "text-text-secondary hover:border-border-strong hover:text-foreground border-transparent"
              )}
            >
              <span
                className={cn(
                  "shrink-0 font-mono text-[10.5px] tabular-nums",
                  isActive ? "text-accent-orange" : "text-accent-orange/70"
                )}
              >
                {String(idx + 1).padStart(2, "0")}.
              </span>
              <span className="leading-snug">{heading.text}</span>
            </a>

            <button
              type="button"
              data-testid="toc-link-handle"
              onClick={() => onCopyHandle(heading.id)}
              aria-label={
                isCopied ? t("sectionLinkCopied") : t("copySectionLink", { section: heading.text })
              }
              title={
                isCopied ? t("sectionLinkCopied") : t("copySectionLink", { section: heading.text })
              }
              className={cn(
                "border-border/50 focus-visible:ring-accent-orange inline-flex w-8 shrink-0 cursor-pointer items-center justify-center border-l transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
                isCopied
                  ? "bg-accent-green/12 text-accent-green"
                  : isActive
                    ? "text-accent-orange/80 hover:bg-accent-orange/12 hover:text-accent-orange"
                    : "text-muted-foreground/70 hover:bg-surface-raised hover:text-accent-orange"
              )}
            >
              {isCopied ? (
                <RetroCheckIcon className="size-3.5" />
              ) : (
                <RetroLinkIcon className="size-3.5" />
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Compact Amber CRT Table of Contents panel generated from article ## headings.
 * Supports inline (top of article on mobile/tablet) and sticky (persistent desktop rail) layouts.
 */
export function NoteTableOfContents({
  headings,
  canonicalUrl,
  variant = "inline",
}: {
  headings: MarkdownHeading[];
  canonicalUrl?: string;
  variant?: "inline" | "sticky";
}): React.JSX.Element | null {
  const t = useTranslations("notes");
  const [activeId, setActiveId] = useActiveHeading(headings);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleSelect = useCallback(
    (id: string) => {
      setActiveId(id);
      scrollToHashTarget(id);
    },
    [setActiveId]
  );

  const handleCopyHandle = useCallback(
    (id: string) => {
      const shareUrl = buildSectionShareUrl(canonicalUrl, id);
      if (typeof window !== "undefined") {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}#${id}`
        );
      }
      void copyTextToClipboard(shareUrl).then((ok) => {
        if (!ok) return;
        setCopiedId(id);
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
      });
    },
    [canonicalUrl]
  );

  if (headings.length === 0) return null;

  const activeIdx = Math.max(
    0,
    headings.findIndex((h) => h.id === activeId)
  );
  const isSticky = variant === "sticky";

  return (
    <nav
      aria-label={t("toc")}
      data-testid={isSticky ? "note-toc-sticky" : "note-toc"}
      className={cn(
        "border-border-strong bg-surface-deep border",
        isSticky ? "shadow-[4px_4px_0px_#060504]" : "mb-10"
      )}
    >
      <div className="border-border retro-hatch-header flex items-center justify-between gap-2 border-b px-3.5 py-2 font-mono text-[10.5px] uppercase">
        <span className="text-foreground inline-flex items-center gap-2">
          <RetroListTocIcon className="size-3.5 shrink-0" />
          <span>
            INDEX {"//"} {t("toc")}
          </span>
        </span>
        <span className="text-muted-foreground tabular-nums">
          [{String(activeIdx + 1).padStart(2, "0")}/{String(headings.length).padStart(2, "0")}]
        </span>
      </div>

      <div className={cn(isSticky && "max-h-[calc(100vh-13rem)] overflow-y-auto")}>
        <TocHeadingList
          headings={headings}
          activeId={activeId}
          copiedId={copiedId}
          compact={isSticky}
          onSelect={handleSelect}
          onCopyHandle={handleCopyHandle}
        />
      </div>

      {isSticky ? (
        <div className="border-border bg-background/70 flex items-center justify-between border-t px-3.5 py-2 font-mono text-[10px] uppercase">
          <span className="text-muted-foreground inline-flex items-center gap-1.5">
            <RetroLinkIcon className="size-3 shrink-0" />
            <span>{copiedId ? t("sectionLinkCopied") : "ANCHOR HANDLES"}</span>
          </span>
          <button
            type="button"
            onClick={() => scrollToHashTarget("top")}
            className="text-text-secondary hover:text-accent-orange focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1 transition-colors outline-none focus-visible:ring-2"
          >
            <span aria-hidden="true">↑</span>
            <span>{t("backToTop")}</span>
          </button>
        </div>
      ) : null}
    </nav>
  );
}

/**
 * Floating quick-access TOC dock for mobile/tablet (< lg) once scrolled past the top inline TOC.
 */
export function NoteFloatingQuickToc({
  headings,
  canonicalUrl,
}: {
  headings: MarkdownHeading[];
  canonicalUrl?: string;
}): React.JSX.Element | null {
  const t = useTranslations("notes");
  const [activeId, setActiveId] = useActiveHeading(headings);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let rafId = 0;
    const update = (): void => {
      rafId = 0;
      const shouldShow = window.scrollY > 360;
      setVisible((prev) => (prev === shouldShow ? prev : shouldShow));
      if (!shouldShow) setOpen(false);
    };
    const onScroll = (): void => {
      if (rafId === 0) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleSelect = useCallback(
    (id: string) => {
      setActiveId(id);
      setOpen(false);
      scrollToHashTarget(id);
    },
    [setActiveId]
  );

  const handleCopyHandle = useCallback(
    (id: string) => {
      const shareUrl = buildSectionShareUrl(canonicalUrl, id);
      if (typeof window !== "undefined") {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}#${id}`
        );
      }
      void copyTextToClipboard(shareUrl).then((ok) => {
        if (!ok) return;
        setCopiedId(id);
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
      });
    },
    [canonicalUrl]
  );

  if (headings.length === 0 || !visible) return null;

  const activeIdx = Math.max(
    0,
    headings.findIndex((h) => h.id === activeId)
  );
  const activeHeading = headings[activeIdx] ?? headings[0];

  return (
    <div
      ref={containerRef}
      data-testid="note-floating-toc"
      className="fixed right-4 bottom-5 z-40 flex flex-col items-end gap-2 lg:hidden print:hidden"
    >
      {open ? (
        <div
          role="dialog"
          aria-label={t("toc")}
          className="border-accent-orange/70 bg-surface-deep w-[min(calc(100vw-2rem),340px)] border shadow-[6px_6px_0px_#060504]"
        >
          <div className="border-border retro-hatch-header flex items-center justify-between gap-2 border-b px-3.5 py-2 font-mono text-[10.5px] uppercase">
            <span className="text-foreground inline-flex items-center gap-2">
              <RetroListTocIcon className="size-3.5 shrink-0" />
              <span>{t("toc")}</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close table of contents"
              className="text-muted-foreground hover:text-accent-orange inline-flex size-6 cursor-pointer items-center justify-center"
            >
              <RetroCloseIcon className="size-3.5" />
            </button>
          </div>

          <div className="max-h-[55vh] overflow-y-auto">
            <TocHeadingList
              headings={headings}
              activeId={activeId}
              copiedId={copiedId}
              compact
              onSelect={handleSelect}
              onCopyHandle={handleCopyHandle}
            />
          </div>

          <div className="border-border bg-background/80 flex items-center justify-between border-t px-3.5 py-2 font-mono text-[10px] uppercase">
            <span className="text-muted-foreground tabular-nums">
              [{String(activeIdx + 1).padStart(2, "0")}/{String(headings.length).padStart(2, "0")}]
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                scrollToHashTarget("top");
              }}
              className="text-text-secondary hover:text-accent-orange inline-flex cursor-pointer items-center gap-1"
            >
              <span aria-hidden="true">↑</span>
              <span>{t("backToTop")}</span>
            </button>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={t("toc")}
        className={cn(
          "focus-visible:ring-accent-orange inline-flex h-10 max-w-[min(calc(100vw-2rem),280px)] cursor-pointer items-center gap-2 border px-3 font-mono text-[11px] shadow-[4px_4px_0px_#060504] transition-colors outline-none focus-visible:ring-2",
          open
            ? "border-accent-orange bg-surface-deep text-accent-orange"
            : "border-border-strong bg-surface-deep/95 text-foreground hover:border-accent-orange"
        )}
      >
        <RetroListTocIcon className="size-3.5 shrink-0" />
        <span className="text-accent-orange shrink-0 tabular-nums">
          {String(activeIdx + 1).padStart(2, "0")}/{String(headings.length).padStart(2, "0")}
        </span>
        <span className="text-text-secondary truncate">
          {activeHeading?.text ?? t("quickJump")}
        </span>
      </button>
    </div>
  );
}

/**
 * Share & RSS action row rendered in the article header.
 */
export function NoteShareBar({ canonicalUrl }: { canonicalUrl: string }): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("notes");
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async (): Promise<void> => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : canonicalUrl;
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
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
        {copied ? (
          <RetroCheckIcon className="text-accent-green size-3.5 shrink-0" />
        ) : (
          <RetroLinkIcon className="size-3.5 shrink-0" />
        )}
        <span>{copied ? t("linkCopied") : t("copyLink")}</span>
      </button>

      <a
        href={locale === "id" ? "/id/rss.xml" : "/rss.xml"}
        data-testid="note-rss-link"
        className="border-border-strong bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex h-8 items-center gap-2 border px-3 transition-colors outline-none focus-visible:ring-2"
      >
        <RetroRssIcon className="size-3.5 shrink-0" />
        <span>{t("rssFeed")}</span>
      </a>
    </div>
  );
}
