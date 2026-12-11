"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import GhostIcon from "@/components/icons/ghost";
import { RetroMenuWarpIcon } from "@/components/icons/retro-menu-warp-icon";
import { RetroSearchIcon } from "@/components/icons/retro-ui-icons";
import { LocaleToggle } from "@/components/i18n/locale-toggle";
import { LiquidButton } from "@/components/ui/liquid-button";
import { Sheet, SheetTrigger, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { dispatchOpenCommandPalette } from "@/lib/events";
import {
  consumePendingHomeHash,
  extractHomeHash,
  sanitizeDuplicateHash,
  scrollToHashTarget,
  setPendingHomeHash,
} from "@/lib/scroll-anchor";
import { cn } from "@/lib/utils";

const LazyNavMenuContent = dynamic(
  () => import("@/components/nav-menu-content").then((mod) => mod.NavMenuContent),
  { ssr: false }
);

type NavSectionKey = "about" | "projects" | "careers" | "contact" | "notes";

const SECTION_LINKS: ReadonlyArray<{
  index: string;
  labelKey: NavSectionKey;
  href: string;
  id: string;
  scrollSpy?: boolean;
}> = [
  { index: "01", labelKey: "about", href: "/#about", id: "about", scrollSpy: true },
  { index: "02", labelKey: "projects", href: "/#projects", id: "projects", scrollSpy: true },
  { index: "03", labelKey: "careers", href: "/#careers", id: "careers", scrollSpy: true },
  { index: "04", labelKey: "contact", href: "/#contact", id: "contact", scrollSpy: true },
  { index: "05", labelKey: "notes", href: "/notes", id: "notes" },
];

export function Navbar(): React.JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("common.nav");
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [openSession, setOpenSession] = useState(0);
  const [scrollSection, setScrollSection] = useState<string>("");

  const handleOpenChange = (next: boolean): void => {
    if (next) {
      setHasOpened(true);
      setOpenSession((prev) => prev + 1);
    }
    setOpen(next);
  };

  useEffect(() => {
    const sanitized = sanitizeDuplicateHash();
    if (sanitized) {
      scrollToHashTarget(sanitized, { waitForTarget: true });
    }
    if (pathname === "/") {
      const pending = consumePendingHomeHash();
      if (pending) {
        scrollToHashTarget(pending, { waitForUnlock: true, waitForTarget: true });
      }
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/") return;

    const ids = SECTION_LINKS.filter((item) => item.scrollSpy).map((item) => item.id);
    let rafId = 0;

    const updateActiveSection = () => {
      rafId = 0;

      if (window.scrollY < 240) {
        setScrollSection((prev) => (prev === "" ? prev : ""));
        return;
      }

      const nearBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 48;
      if (nearBottom) {
        setScrollSection((prev) => (prev === "contact" ? prev : "contact"));
        return;
      }

      const threshold = window.innerHeight * 0.36;
      let current = "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= threshold) {
          current = id;
        }
      }

      setScrollSection((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  const activeSection = pathname.startsWith("/projects")
    ? "projects"
    : pathname.startsWith("/notes")
      ? "notes"
      : pathname === "/"
        ? scrollSection
        : "";

  return (
    /* z-[60] sits above the fullscreen sheet overlay (z-50) */
    <header
      data-site-navbar=""
      className="border-border bg-surface-deep/98 fixed top-0 right-0 left-0 z-[60] h-16 border-b backdrop-blur-md print:hidden"
    >
      {/* 3-track grid (1fr auto 1fr) keeps the center nav locked mathematically at 50% */}
      <div className="border-border mx-auto flex h-full w-full max-w-6xl items-center justify-between px-4 min-[1200px]:border-x sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
        {/* Left: Brand mark */}
        <Link
          href={pathname === "/" ? "#top" : "/"}
          onClick={(e) => {
            const wasOpen = open;
            setOpen(false);
            if (
              pathname === "/" &&
              !e.metaKey &&
              !e.ctrlKey &&
              !e.shiftKey &&
              !e.altKey &&
              e.button === 0
            ) {
              e.preventDefault();
              scrollToHashTarget("top", { waitForUnlock: wasOpen });
            }
          }}
          aria-label="Bobogeng home"
          className="focus-visible:ring-accent-orange group inline-flex w-fit items-center gap-2.5 justify-self-start rounded-md py-1 outline-none focus-visible:ring-2"
        >
          <GhostIcon className="text-accent-orange size-7 shrink-0" />
          <span className="font-display text-foreground text-base font-semibold tracking-tight">
            BOBOGENG
          </span>
        </Link>

        {/* Center: Truly centered anchor navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 justify-self-center md:flex lg:gap-1"
        >
          {SECTION_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  const wasOpen = open;
                  setOpen(false);
                  const hashId = extractHomeHash(item.href);
                  const isPlainClick =
                    !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;
                  if (!hashId || !isPlainClick) return;

                  if (pathname === "/") {
                    if (scrollToHashTarget(hashId, { waitForUnlock: wasOpen })) {
                      e.preventDefault();
                    }
                  } else {
                    e.preventDefault();
                    setPendingHomeHash(hashId);
                    router.push("/", { scroll: false });
                  }
                }}
                className={cn(
                  "focus-visible:ring-accent-orange inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 lg:px-3",
                  isActive
                    ? "border-border-strong bg-surface-raised text-foreground border"
                    : "text-text-secondary hover:bg-surface-raised/60 hover:text-foreground border border-transparent"
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[11px] tabular-nums",
                    isActive ? "text-accent-orange" : "text-muted-foreground"
                  )}
                >
                  {item.index}
                </span>
                <span>{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: EN|ID Switch + Quick Command Palette (Ctrl+K) + Fullscreen Drawer */}
        <div className="flex items-center gap-2 justify-self-end">
          <LocaleToggle />

          <button
            type="button"
            onClick={dispatchOpenCommandPalette}
            aria-label="Search commands and projects"
            title="Search commands and projects (Ctrl+K)"
            className="border-border-strong bg-card text-text-secondary hover:border-accent-orange/65 hover:text-foreground focus-visible:ring-accent-orange inline-flex h-9 cursor-pointer items-center gap-2 border px-2.5 font-mono text-[11px] transition-colors duration-150 outline-none focus-visible:ring-2"
          >
            <RetroSearchIcon className="size-3.5 shrink-0" />
            <span className="hidden xl:inline">{t("search")}</span>
            <kbd
              aria-hidden="true"
              data-testid="navbar-kbd-shortcut"
              className="border-border bg-surface-deep text-muted-foreground hidden items-center gap-1 border px-1.5 py-0.5 text-[10px] leading-none sm:inline-flex"
            >
              <span>⌘</span>
              <span>K</span>
            </kbd>
          </button>

          <Sheet open={open} onOpenChange={handleOpenChange}>
            <SheetTrigger
              aria-label={open ? t("closeMenu") : t("openMenu")}
              render={
                <LiquidButton
                  icon
                  className="group/menu border-border-strong bg-card text-foreground size-9 border [&_svg:not([class*='size-'])]:size-4.5"
                  style={{ "--liquid-fill": "var(--accent-orange)" } as React.CSSProperties}
                />
              }
            >
              <span className="sr-only">{open ? t("closeMenu") : t("openMenu")}</span>
              <RetroMenuWarpIcon open={open} className="size-4.5" />
            </SheetTrigger>

            <SheetContent side="right" showCloseButton={false} fullscreen initialFocus={false}>
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              {hasOpened ? (
                <LazyNavMenuContent
                  isOpen={open}
                  openSession={openSession}
                  activeSection={activeSection}
                  onNavigate={() => setOpen(false)}
                />
              ) : null}
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
