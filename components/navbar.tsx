"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import GhostIcon from "@/components/icons/ghost";
import { RetroMenuWarpIcon } from "@/components/icons/retro-menu-warp-icon";
import { RetroSearchIcon } from "@/components/icons/retro-ui-icons";
import { dispatchOpenCommandPalette } from "@/components/retro/command-palette";
import { LiquidButton } from "@/components/ui/liquid-button";
import { Sheet, SheetTrigger, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NavMenuContent } from "@/components/nav-menu-content";
import { cn } from "@/lib/utils";

const SECTION_LINKS = [
  { index: "01", label: "About", href: "/#about", id: "about" },
  { index: "02", label: "Projects", href: "/#projects", id: "projects" },
  { index: "03", label: "Careers", href: "/#careers", id: "careers" },
  { index: "04", label: "Contact", href: "/#contact", id: "contact" },
] as const;

export function Navbar(): React.JSX.Element {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openSession, setOpenSession] = useState(0);
  const [scrollSection, setScrollSection] = useState<string>("");

  const handleOpenChange = (next: boolean): void => {
    if (next) {
      setOpenSession((prev) => prev + 1);
    }
    setOpen(next);
  };

  useEffect(() => {
    if (pathname !== "/") return;

    const ids = SECTION_LINKS.map((item) => item.id);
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
          onClick={() => setOpen(false)}
          aria-label="Bobogeng home"
          className="focus-visible:ring-accent-orange group inline-flex w-fit items-center gap-2.5 justify-self-start rounded-md py-1 outline-none focus-visible:ring-2"
        >
          <GhostIcon className="text-accent-orange size-7 shrink-0" />
          <span className="font-display text-foreground text-base font-semibold tracking-tight">
            BOBOGENG
          </span>
        </Link>

        {/* Center: Truly centered anchor navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-1 justify-self-center md:flex">
          {SECTION_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "focus-visible:ring-accent-orange inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors duration-150 outline-none focus-visible:ring-2",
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
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Quick Command Palette (Ctrl+K) + Fullscreen LiquidButton drawer trigger */}
        <div className="flex items-center gap-2 justify-self-end">
          <button
            type="button"
            onClick={dispatchOpenCommandPalette}
            aria-label="Search commands and projects"
            title="Search commands and projects (Ctrl+K)"
            className="border-border-strong bg-card text-text-secondary hover:border-accent-orange/65 hover:text-foreground focus-visible:ring-accent-orange inline-flex h-9 cursor-pointer items-center gap-2 border px-2.5 font-mono text-[11px] transition-colors duration-150 outline-none focus-visible:ring-2"
          >
            <RetroSearchIcon className="size-3.5 shrink-0" />
            <span className="hidden sm:inline">SEARCH</span>
            <kbd
              aria-hidden="true"
              className="border-border bg-surface-deep text-muted-foreground border px-1 py-0.5 text-[10px] leading-none"
            >
              ⌘K
            </kbd>
          </button>

          <Sheet open={open} onOpenChange={handleOpenChange}>
            <SheetTrigger
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              render={
                <LiquidButton
                  icon
                  className="group/menu border-border-strong bg-card text-foreground size-9 border [&_svg:not([class*='size-'])]:size-4.5"
                  style={{ "--liquid-fill": "var(--accent-orange)" } as React.CSSProperties}
                />
              }
            >
              <span className="sr-only">
                {open ? "Close navigation menu" : "Open navigation menu"}
              </span>
              <RetroMenuWarpIcon open={open} className="size-4.5" />
            </SheetTrigger>

            <SheetContent side="right" showCloseButton={false} fullscreen initialFocus={false}>
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <NavMenuContent
                isOpen={open}
                openSession={openSession}
                activeSection={activeSection}
                onNavigate={() => setOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
