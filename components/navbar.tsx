"use client";

import { useState } from "react";
import Link from "next/link";
import { MenuIcon, XIcon } from "lucide-react";
import GhostIcon from "@/components/icons/ghost";
import { LiquidButton } from "@/components/ui/liquid-button";
import { Sheet, SheetTrigger, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NavMenuContent } from "@/components/nav-menu-content";

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    /* z-[60] sits above the sheet overlay (z-50) */
    <header className="fixed top-0 right-0 left-0 z-[60] flex items-center justify-between px-6 py-4">
      <Link href="/" aria-label="Home" className="text-accent-orange">
        <GhostIcon className="h-8 w-8" />
      </Link>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <LiquidButton
              icon
              className="border-primary-foreground/30 text-primary-foreground size-8 border [&_svg:not([class*='size-'])]:size-4"
              style={{ "--liquid-fill": "var(--accent-orange)" } as React.CSSProperties}
              aria-label={open ? "Close menu" : "Open menu"}
            />
          }
        >
          {/* Morph: menu ↔ X */}
          <span className="relative flex size-4 items-center justify-center">
            <MenuIcon
              className={`absolute size-4 transition-all duration-300 ${
                open ? "rotate-90 opacity-0" : "rotate-0 opacity-100"
              }`}
            />
            <XIcon
              className={`absolute size-4 transition-all duration-300 ${
                open ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"
              }`}
            />
          </span>
        </SheetTrigger>

        <SheetContent side="right" showCloseButton={false} fullscreen>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <NavMenuContent isOpen={open} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  );
}
