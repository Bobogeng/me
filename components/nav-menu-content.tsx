"use client";

import { useState, useCallback, useId, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  RetroArrowUpRight,
  RetroGitHubIcon,
  RetroLinkedInIcon,
  RetroYouTubeIcon,
} from "@/components/icons/retro-ui-icons";
import { DitherBackdrop } from "@/components/retro/dither-backdrop";
import { RollingText } from "@/components/ui/rolling-text";
import { cn } from "@/lib/utils";

const GALLERY_ITEMS = [
  { id: 1, index: "00", label: "Home", channel: "CH-00", href: "/#top", image: "/images/home.png" },
  {
    id: 2,
    index: "01",
    label: "About",
    channel: "CH-01",
    href: "/#about",
    image: "/images/about.png",
  },
  {
    id: 3,
    index: "02",
    label: "Projects",
    channel: "CH-02",
    href: "/#projects",
    image: "/images/projects.png",
  },
  {
    id: 5,
    index: "04",
    label: "Contact",
    channel: "CH-04",
    href: "/#contact",
    image: "/images/contact.png",
  },
] as const;

const NAV_ITEMS = [
  { id: 1, index: "00", label: "Home", meta: "CRT Viewport", href: "/#top", imageId: 1 },
  { id: 2, index: "01", label: "About", meta: "Profile Spec", href: "/#about", imageId: 2 },
  { id: 3, index: "02", label: "Projects", meta: "20 Systems", href: "/#projects", imageId: 3 },
  { id: 4, index: "03", label: "Careers", meta: "09 Roles", href: "/#careers", imageId: 3 },
  { id: 5, index: "04", label: "Contact", meta: "Direct Comms", href: "/#contact", imageId: 5 },
] as const;

const SOCIAL_LINKS: ReadonlyArray<{
  label: string;
  href: string;
  platform: "github" | "linkedin" | "youtube";
}> = [
  { label: "GitHub", href: "https://github.com/Bobogeng", platform: "github" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/irsal-fathi-farhat",
    platform: "linkedin",
  },
  { label: "YouTube", href: "https://youtube.com/@Bobogeng", platform: "youtube" },
] as const;

interface NavMenuContentProps {
  isOpen: boolean;
  onNavigate: () => void;
}

export function NavMenuContent({ isOpen, onNavigate }: NavMenuContentProps): React.JSX.Element {
  const [activeNavId, setActiveNavId] = useState<number | null>(null);
  const [activeSocial, setActiveSocial] = useState<string | null>(null);

  const activeImageId = NAV_ITEMS.find((item) => item.id === activeNavId)?.imageId ?? null;

  const handleMouseEnter = useCallback((id: number) => setActiveNavId(id), []);
  const handleMouseLeave = useCallback(() => setActiveNavId(null), []);

  return (
    <div className="bg-surface-deep text-foreground relative flex h-full w-full flex-col pt-16">
      {/* Subtle architectural diagonal gutters matching SectionFrame rails */}
      <div
        aria-hidden="true"
        className="hatch-gutter-dark pointer-events-none absolute inset-0 opacity-75"
      />

      <div className="border-border bg-surface-deep relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col min-[1200px]:border-x">
        {/* Row 1: Unified full-width recessed header bar (guaranteed level across left & right) */}
        <div className="border-border bg-surface-deep retro-hatch-header grid shrink-0 grid-cols-1 border-b font-mono text-[11px] tabular-nums lg:grid-cols-2">
          <div className="border-border hidden items-center justify-between gap-3 px-6 py-2.5 lg:flex lg:border-r">
            <span className="text-text-secondary inline-flex items-center gap-2">
              <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
              <span>CH-PREVIEW {"// WORKSPACE MONITORS"}</span>
            </span>
            <span className="text-muted-foreground">[04 FEEDS]</span>
          </div>

          <div className="flex items-center justify-between gap-3 px-6 py-2.5 sm:px-10 lg:px-12">
            <span className="text-text-secondary inline-flex items-center gap-2">
              <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
              <span>DIRECTORY {"// BOBOGENG.COM"}</span>
            </span>
            <span className="text-muted-foreground">
              [{String(NAV_ITEMS.length).padStart(2, "0")} CHANNELS]
            </span>
          </div>
        </div>

        {/* Row 2: Split body — graphite Bayer shader + 2x2 monitor bay | structured nav directory */}
        <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-2">
          {/* Left: Dark-grey monochrome Bayer dither shader + 2x2 chamfered CRT preview monitors */}
          <div className="border-border relative hidden items-center justify-center overflow-hidden p-6 lg:flex lg:border-r xl:p-8">
            <DitherBackdrop variant="graphite" />

            <div className="relative z-10 grid w-full max-w-[500px] grid-cols-2 gap-4">
              {GALLERY_ITEMS.map((item, i) => (
                <RevealClip
                  key={item.id}
                  isOpen={isOpen}
                  openDelay={0.07 + i * 0.05}
                  closeDelay={0.02 * (GALLERY_ITEMS.length - 1 - i)}
                >
                  <MenuMonitorCard
                    item={item}
                    isActive={activeImageId === item.id}
                    onActivate={handleMouseEnter}
                    onDeactivate={handleMouseLeave}
                    onNavigate={onNavigate}
                  />
                </RevealClip>
              ))}
            </div>
          </div>

          {/* Right: Structured Swiss hardware navigation directory */}
          <nav
            aria-label="Fullscreen menu"
            className="bg-surface-deep flex flex-1 flex-col justify-center px-6 py-6 sm:px-10 lg:px-12"
          >
            <ul className="border-border divide-border divide-y border-y">
              {NAV_ITEMS.map((item, i) => {
                const isActive = activeNavId === item.id;
                return (
                  <li key={item.id}>
                    <RevealClip
                      isOpen={isOpen}
                      openDelay={0.05 + i * 0.045}
                      closeDelay={0.015 * (NAV_ITEMS.length - 1 - i)}
                    >
                      <Link
                        href={item.href}
                        className="focus-visible:ring-accent-orange group relative flex w-full items-center justify-between gap-4 py-3 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-inset sm:py-3.5"
                        onMouseEnter={() => handleMouseEnter(item.id)}
                        onMouseLeave={handleMouseLeave}
                        onFocus={() => handleMouseEnter(item.id)}
                        onBlur={handleMouseLeave}
                        onClick={onNavigate}
                      >
                        {/* Subtle left active amber signal rail */}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "bg-accent-orange absolute inset-y-2 left-0 w-0.5 transition-opacity duration-200",
                            isActive ? "opacity-100" : "opacity-0"
                          )}
                        />

                        <span className="inline-flex min-w-0 items-center gap-4 pl-3">
                          <span
                            className={cn(
                              "font-mono text-xs tabular-nums transition-colors duration-150",
                              isActive ? "text-accent-orange" : "text-muted-foreground"
                            )}
                          >
                            {item.index}
                          </span>
                          <WavySplitText
                            text={item.label}
                            className="font-display block text-3xl leading-[1.18] font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem]"
                            isActive={isActive}
                          />
                        </span>

                        <span className="flex shrink-0 items-center gap-3 pr-1">
                          <span
                            className={cn(
                              "hidden font-mono text-[11px] uppercase transition-colors duration-150 sm:inline",
                              isActive ? "text-foreground" : "text-muted-foreground"
                            )}
                          >
                            {item.meta}
                          </span>
                          <RetroArrowUpRight
                            className={cn(
                              "size-4 transition-[color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                              isActive
                                ? "text-accent-orange translate-x-0.5 -translate-y-0.5"
                                : "text-muted-foreground"
                            )}
                          />
                        </span>
                      </Link>
                    </RevealClip>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Row 3: Unified full-width recessed ruler + level bottom telemetry/comms bar */}
        <div
          data-drawer-bottom-bar="true"
          className="border-border bg-surface-deep shrink-0 border-t"
        >
          <div aria-hidden="true" className="retro-tick-rule h-1.5 w-full" />

          <div className="border-border grid grid-cols-1 border-t lg:grid-cols-2">
            <div className="border-border hidden h-11 items-center justify-between gap-4 px-6 font-mono text-[10px] leading-none tracking-[0.06em] uppercase lg:flex lg:border-r">
              <span className="text-muted-foreground leading-none">
                SHADER {"// BAYER 4×4 GRAPHITE"}
              </span>
              <span className="text-text-secondary inline-flex items-center gap-1.5 leading-none">
                <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                <span>SIGNAL LOCKED</span>
              </span>
            </div>

            <div className="flex min-h-11 flex-wrap items-center justify-between gap-4 px-6 py-2 leading-none sm:px-10 lg:h-11 lg:px-12 lg:py-0">
              <ul className="flex flex-wrap items-center gap-5">
                {SOCIAL_LINKS.map((link, i) => (
                  <li key={link.label} className="flex items-center">
                    <RevealClip
                      isOpen={isOpen}
                      openDelay={0.2 + i * 0.04}
                      closeDelay={0.015 * (SOCIAL_LINKS.length - 1 - i)}
                      className="flex items-center"
                    >
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onMouseEnter={() => setActiveSocial(link.label)}
                        onMouseLeave={() => setActiveSocial(null)}
                        onFocus={() => setActiveSocial(link.label)}
                        onBlur={() => setActiveSocial(null)}
                        className="group/social text-text-secondary hover:text-foreground focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm font-mono text-xs leading-none transition-colors duration-150 outline-none focus-visible:ring-2"
                      >
                        <SocialGlyph platform={link.platform} />
                        <RollingText
                          text={link.label}
                          hovered={activeSocial === link.label}
                          className="leading-none"
                          transition={{ duration: 0.28, delay: 0.02, ease: "easeInOut" }}
                        />
                      </a>
                    </RevealClip>
                  </li>
                ))}
              </ul>

              <span className="text-muted-foreground hidden font-mono text-[11px] leading-none tabular-nums sm:inline">
                DEPOK · UTC+7
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SocialGlyph({
  platform,
}: {
  platform: "github" | "linkedin" | "youtube";
}): React.JSX.Element {
  const cls =
    "size-3.5 shrink-0 text-text-secondary transition-colors duration-150 group-hover/social:text-accent-orange";
  switch (platform) {
    case "github":
      return <RetroGitHubIcon className={cls} />;
    case "linkedin":
      return <RetroLinkedInIcon className={cls} />;
    case "youtube":
      return <RetroYouTubeIcon className={cls} />;
  }
}

function MenuMonitorCard({
  item,
  isActive,
  onActivate,
  onDeactivate,
  onNavigate,
}: {
  item: (typeof GALLERY_ITEMS)[number];
  isActive: boolean;
  onActivate: (id: number) => void;
  onDeactivate: () => void;
  onNavigate: () => void;
}): React.JSX.Element {
  return (
    <Link
      href={item.href}
      aria-label={`Jump to ${item.label}`}
      onMouseEnter={() => onActivate(item.id)}
      onMouseLeave={onDeactivate}
      onFocus={() => onActivate(item.id)}
      onBlur={onDeactivate}
      onClick={onNavigate}
      className="retro-chassis-shadow focus-visible:ring-accent-orange block outline-none focus-visible:ring-2"
    >
      <div
        data-chamfer="sm"
        className={cn("retro-chamfer-outer w-full", isActive && "!bg-[rgba(255,102,0,0.72)]")}
      >
        <div className="retro-chamfer-inner bg-card flex flex-col overflow-hidden">
          {/* Compact CRT monitor header strip */}
          <div className="border-border bg-surface-deep retro-hatch-header flex items-center justify-between gap-2 border-b px-2.5 py-1.5 pr-4 font-mono text-[10px] tabular-nums">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 shrink-0 transition-colors duration-200",
                  isActive ? "bg-accent-orange" : "bg-foreground/35"
                )}
              />
              <span
                className={cn("truncate", isActive ? "text-foreground" : "text-text-secondary")}
              >
                {item.index} {"//"} {item.label.toUpperCase()}
              </span>
            </span>
            <span className="text-muted-foreground shrink-0">{item.channel}</span>
          </div>

          {/* 4:3 CRT preview viewport */}
          <div className="bg-surface-deep relative aspect-[4/3] w-full overflow-hidden">
            <Image
              src={item.image}
              alt={item.label}
              fill
              sizes="(max-width: 1024px) 50vw, 240px"
              className={cn(
                "object-cover transition-[transform,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
                isActive ? "scale-100 opacity-100" : "scale-[1.04] opacity-55"
              )}
            />
            <div
              aria-hidden="true"
              className="crt-scanlines-subtle pointer-events-none absolute inset-0 opacity-55"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, rgba(245, 240, 230, 0.06) 0%, transparent 40%)",
                opacity: isActive ? 1 : 0.4,
              }}
            />
            <div
              aria-hidden="true"
              className="bg-accent-orange/15 pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{ opacity: isActive ? 0.5 : 0 }}
            />
            {/* Corner viewfinder ticks */}
            <span
              aria-hidden="true"
              className="border-foreground/35 pointer-events-none absolute top-2 left-2 size-2 border-t border-l"
            />
            <span
              aria-hidden="true"
              className="border-foreground/35 pointer-events-none absolute right-2 bottom-2 size-2 border-r border-b"
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

function RevealClip({
  isOpen,
  openDelay,
  closeDelay,
  children,
  className,
}: {
  isOpen: boolean;
  openDelay: number;
  closeDelay: number;
  children: ReactNode;
  className?: string;
}): React.JSX.Element {
  return (
    <div
      className={cn(
        "transition-[opacity,translate] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
        isOpen ? "menu-item-enter translate-y-0 opacity-100" : "-translate-y-2 opacity-0",
        className
      )}
      style={isOpen ? { animationDelay: `${openDelay}s` } : { transitionDelay: `${closeDelay}s` }}
    >
      {children}
    </div>
  );
}

function waveClipPath(yBase: number, yPeak: number, yClose: number): string {
  const pts: string[] = [`M-0.2,${yBase}`];
  for (let i = 0; i < 7; i++) {
    const x = i * 0.2 - 0.2;
    pts.push(
      `C${(x + 0.03).toFixed(2)},${yBase} ${(x + 0.07).toFixed(2)},${yPeak} ${(x + 0.1).toFixed(2)},${yPeak}`,
      `C${(x + 0.13).toFixed(2)},${yPeak} ${(x + 0.17).toFixed(2)},${yBase} ${(x + 0.2).toFixed(2)},${yBase}`
    );
  }
  pts.push(`L1.2,${yClose} L-0.2,${yClose} Z`);
  return pts.join(" ");
}

function waveBandClipPath(yBase: number, yPeak: number, thickness: number): string {
  const f = (n: number): string => n.toFixed(2);
  const yB = yBase + thickness;
  const yP = yPeak + thickness;

  const pts: string[] = [`M-0.2,${yBase}`];

  for (let i = 0; i < 7; i++) {
    const x = i * 0.2 - 0.2;
    pts.push(
      `C${f(x + 0.03)},${yBase} ${f(x + 0.07)},${yPeak} ${f(x + 0.1)},${yPeak}`,
      `C${f(x + 0.13)},${yPeak} ${f(x + 0.17)},${yBase} ${f(x + 0.2)},${yBase}`
    );
  }

  pts.push(`L1.2,${yB}`);

  for (let i = 6; i >= 0; i--) {
    const x = i * 0.2 - 0.2;
    pts.push(
      `C${f(x + 0.17)},${yB} ${f(x + 0.13)},${yP} ${f(x + 0.1)},${yP}`,
      `C${f(x + 0.07)},${yP} ${f(x + 0.03)},${yB} ${f(x)},${yB}`
    );
  }

  pts.push("Z");
  return pts.join(" ");
}

const FG_WAVE_THICKNESS = 0.05;

/**
 * Descender-safe animated wave split text:
 * When inactive, the orange bottom clip sits completely below y = 1.15 (> 1.0),
 * so descenders like the tail of "j" in "Projects" stay 100% pure phosphor white
 * until hovered.
 */
function WavySplitText({
  text,
  className,
  isActive,
}: {
  text: string;
  className?: string;
  isActive: boolean;
}): React.JSX.Element {
  const id = useId();
  const topId = `${id}-top`;
  const btmId = `${id}-btm`;
  const fgId = `${id}-fg`;

  const topD = isActive ? waveClipPath(0.47, 0.44, 0) : waveClipPath(1.12, 1.09, 0);
  const btmD = isActive ? waveClipPath(0.55, 0.52, 1.2) : waveClipPath(1.18, 1.15, 1.3);
  const fgD = isActive
    ? waveBandClipPath(0.49, 0.46, FG_WAVE_THICKNESS)
    : waveBandClipPath(1.13, 1.1, FG_WAVE_THICKNESS);

  return (
    <span className="relative inline-block pb-[0.04em]" aria-hidden="true">
      <svg className="absolute size-0" aria-hidden="true">
        <defs>
          <clipPath id={topId} clipPathUnits="objectBoundingBox">
            <path d={topD} style={{ transition: "d 0.42s cubic-bezier(0.22, 1, 0.36, 1)" }}>
              <animateTransform
                attributeName="transform"
                type="translate"
                from="0 0"
                to="-0.2 0"
                dur="4s"
                repeatCount="indefinite"
              />
            </path>
          </clipPath>
          <clipPath id={btmId} clipPathUnits="objectBoundingBox">
            <path d={btmD} style={{ transition: "d 0.42s cubic-bezier(0.22, 1, 0.36, 1)" }}>
              <animateTransform
                attributeName="transform"
                type="translate"
                from="0 0"
                to="-0.2 0"
                dur="4s"
                repeatCount="indefinite"
              />
            </path>
          </clipPath>
          <clipPath id={fgId} clipPathUnits="objectBoundingBox">
            <path d={fgD} style={{ transition: "d 0.42s cubic-bezier(0.22, 1, 0.36, 1)" }}>
              <animateTransform
                attributeName="transform"
                type="translate"
                from="0 0"
                to="-0.2 0"
                dur="4s"
                repeatCount="indefinite"
              />
            </path>
          </clipPath>
        </defs>
      </svg>

      {/* Orange bottom layer — completely below y=1.15 when inactive so zero descender bleed */}
      <span
        className={className}
        style={{
          color: "var(--accent-orange)",
          clipPath: `url(#${btmId})`,
        }}
      >
        {text}
      </span>

      {/* Phosphor primary layer — covers 100% of box including descenders when inactive */}
      <span
        className={`absolute top-0 left-0 ${className ?? ""}`}
        style={{
          color: "var(--foreground)",
          clipPath: `url(#${topId})`,
        }}
      >
        {text}
      </span>

      {/* Translucent wave crest highlight */}
      <span
        className={`absolute top-0 left-0 ${className ?? ""}`}
        style={{
          color: "var(--foreground)",
          opacity: isActive ? 0.38 : 0,
          transition: "opacity 0.35s ease-out",
          clipPath: `url(#${fgId})`,
        }}
      >
        {text}
      </span>

      <span className="sr-only">{text}</span>
    </span>
  );
}
