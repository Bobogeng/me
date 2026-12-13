"use client";

import {
  useState,
  useCallback,
  useEffect,
  useId,
  useMemo,
  type MouseEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
  RetroArrowUpRight,
  RetroGitHubIcon,
  RetroLinkedInIcon,
  RetroYouTubeIcon,
} from "@/components/icons/retro-ui-icons";
import { RetroMediaLoader } from "@/components/retro/retro-media-loader";
import { TopographyCanvas } from "@/components/retro/topography-canvas";
import { RollingText } from "@/components/ui/rolling-text";
import { extractHomeHash, scrollToHashTarget, setPendingHomeHash } from "@/lib/scroll-anchor";
import { cn } from "@/lib/utils";

interface TacticalSector {
  readonly id: number;
  readonly index: string;
  readonly code: string;
  readonly channel: string;
  readonly grid: string;
  readonly label: string;
  readonly codename: string;
  readonly meta: string;
  readonly href: string;
  readonly sectionKey: string;
  readonly image: string;
  readonly x: number;
  readonly y: number;
  readonly elevation: string;
  readonly elevationWeight: number;
  readonly brief: string;
  readonly specs: readonly [string, string];
  readonly labelSide: "top" | "bottom";
}

/**
 * All 5 navigation channels mapped 1:1 onto abstract War Room topographic waypoints
 * (including previously missing 03 // CAREERS) using lightweight optimized WebP feeds.
 */
const TACTICAL_SECTORS: readonly TacticalSector[] = [
  {
    id: 1,
    index: "00",
    code: "WP-00",
    channel: "CH-00",
    grid: "A-01",
    label: "Home",
    codename: "COMMAND DECK",
    meta: "CRT Viewport",
    href: "/#top",
    sectionKey: "",
    image: "/images/menu/home.webp",
    x: 16,
    y: 28,
    elevation: "ELV 120M",
    elevationWeight: 0.16,
    brief:
      "Amber CRT workstation launchpad, verified engineering telemetry, and kinetic title rig.",
    specs: ["UNIT BG-01", "6°S 107°E"],
    labelSide: "bottom",
  },
  {
    id: 2,
    index: "01",
    code: "WP-01",
    channel: "CH-01",
    grid: "B-01",
    label: "About",
    codename: "OPERATOR DOSSIER",
    meta: "Profile Spec",
    href: "/#about",
    sectionKey: "about",
    image: "/images/menu/about.webp",
    x: 46,
    y: 22,
    elevation: "ELV 340M",
    elevationWeight: 0.22,
    brief:
      "Full-stack, mobile & Unity 6 game engineer profile, core tech stack, and 7 verified credentials.",
    specs: ["S. KOM · 3.95", "07 CERTS"],
    labelSide: "bottom",
  },
  {
    id: 3,
    index: "02",
    code: "WP-02",
    channel: "CH-02",
    grid: "D-02",
    label: "Projects",
    codename: "ARMORY ARCHIVE",
    meta: "20 Systems",
    href: "/#projects",
    sectionKey: "projects",
    image: "/images/menu/projects.webp",
    x: 82,
    y: 35,
    elevation: "ELV 680M",
    elevationWeight: 0.36,
    brief:
      "20 shipped production systems across Enterprise ERP, AI SaaS, Mobile apps, and 3D games.",
    specs: ["20 PUBLIC", "04 NDA"],
    labelSide: "bottom",
  },
  {
    id: 4,
    index: "03",
    code: "WP-03",
    channel: "CH-03",
    grid: "B-03",
    label: "Careers",
    codename: "SERVICE RECORD",
    meta: "09 Roles",
    href: "/#careers",
    sectionKey: "careers",
    image: "/images/menu/careers.webp",
    x: 29,
    y: 73,
    elevation: "ELV 510M",
    elevationWeight: 0.29,
    brief:
      "Chronological deployment log spanning 9 engineering roles, tech lead posts, and game studios.",
    specs: ["09 ROLES", "2021—2026"],
    labelSide: "top",
  },
  {
    id: 5,
    index: "04",
    code: "WP-04",
    channel: "CH-04",
    grid: "C-04",
    label: "Contact",
    codename: "COMMS UPLINK",
    meta: "Direct Comms",
    href: "/#contact",
    sectionKey: "contact",
    image: "/images/menu/contact.webp",
    x: 70,
    y: 75,
    elevation: "ELV 260M",
    elevationWeight: 0.19,
    brief:
      "Direct encrypted channel for architecture consulting, full-stack systems, and game engineering.",
    specs: ["UTC+7", "OPEN COMMS"],
    labelSide: "top",
  },
] as const;

const ROUTE_LINKS: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 3],
  [3, 5],
  [4, 5],
  [1, 4],
  [2, 4],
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
  { label: "YouTube", href: "https://www.youtube.com/@b0bogeng", platform: "youtube" },
] as const;

interface NavMenuContentProps {
  isOpen: boolean;
  openSession: number;
  activeSection: string;
  onNavigate: () => void;
}

export function NavMenuContent({
  isOpen,
  openSession,
  activeSection,
  onNavigate,
}: NavMenuContentProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("common.nav");
  const [selection, setSelection] = useState<{ session: number; id: number } | null>(null);
  const [activeSocial, setActiveSocial] = useState<string | null>(null);
  const [loadedFeeds, setLoadedFeeds] = useState<Record<string, boolean>>({});

  const sectors = useMemo<readonly TacticalSector[]>(
    () => [
      {
        ...TACTICAL_SECTORS[0],
        label: t("home"),
        codename: t("sectorHomeCodename"),
        meta: t("menuDescHome"),
        brief: t("sectorHomeBrief"),
      },
      {
        ...TACTICAL_SECTORS[1],
        label: t("about"),
        codename: t("sectorAboutCodename"),
        meta: t("menuDescAbout"),
        brief: t("sectorAboutBrief"),
      },
      {
        ...TACTICAL_SECTORS[2],
        label: t("projects"),
        codename: t("sectorProjectsCodename"),
        meta: t("menuDescProjects"),
        brief: t("sectorProjectsBrief"),
      },
      {
        ...TACTICAL_SECTORS[3],
        label: t("careers"),
        codename: t("sectorCareersCodename"),
        meta: t("menuDescCareers"),
        brief: t("sectorCareersBrief"),
      },
      {
        ...TACTICAL_SECTORS[4],
        label: t("contact"),
        codename: t("sectorContactCodename"),
        meta: t("menuDescContact"),
        brief: t("sectorContactBrief"),
      },
    ],
    [t]
  );

  const navigateToSectorHref = useCallback(
    (href: string, event?: MouseEvent<HTMLAnchorElement>) => {
      onNavigate();
      const hashId = extractHomeHash(href);
      const isPlainClick =
        !event ||
        (!event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey &&
          event.button === 0);
      if (!hashId || !isPlainClick) return false;

      if (pathname === "/") {
        if (scrollToHashTarget(hashId, { waitForUnlock: true })) {
          event?.preventDefault();
          return true;
        }
        return false;
      }

      event?.preventDefault();
      setPendingHomeHash(hashId);
      router.push("/", { scroll: false });
      return true;
    },
    [onNavigate, pathname, router]
  );

  const markFeedLoaded = useCallback((src: string) => {
    setLoadedFeeds((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  const currentSectionSector =
    sectors.find((sector) => sector.sectionKey === activeSection) ?? sectors[0];
  const lockedId =
    selection && selection.session === openSession ? selection.id : currentSectionSector.id;
  const lockedSector = sectors.find((sector) => sector.id === lockedId) ?? sectors[0];

  const lockTarget = useCallback(
    (id: number) => {
      setSelection({ session: openSession, id });
    },
    [openSession]
  );

  /* Tactical keyboard navigation inside Sheet: ArrowUp/Down cycles waypoints, 0-4 direct lock, Enter deploys */
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        const curIdx = TACTICAL_SECTORS.findIndex((s) => s.id === lockedId);
        const next = TACTICAL_SECTORS[(curIdx + 1) % TACTICAL_SECTORS.length];
        lockTarget(next.id);
        return;
      }

      if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        const curIdx = TACTICAL_SECTORS.findIndex((s) => s.id === lockedId);
        const prev =
          TACTICAL_SECTORS[(curIdx - 1 + TACTICAL_SECTORS.length) % TACTICAL_SECTORS.length];
        lockTarget(prev.id);
        return;
      }

      if (e.key >= "0" && e.key <= "4") {
        const idx = Number(e.key);
        const target = TACTICAL_SECTORS[idx];
        if (target) {
          e.preventDefault();
          lockTarget(target.id);
        }
        return;
      }

      if (e.key === "Enter") {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "A" || activeTag === "BUTTON") return;
        e.preventDefault();
        if (!navigateToSectorHref(lockedSector.href)) {
          router.push(lockedSector.href);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen, lockTarget, lockedId, lockedSector.href, navigateToSectorHref, router]);

  return (
    <div className="bg-surface-deep text-foreground relative flex h-full w-full flex-col pt-16">
      {/* Subtle architectural diagonal gutters matching SectionFrame rails */}
      <div
        aria-hidden="true"
        className="hatch-gutter-dark pointer-events-none absolute inset-0 opacity-75"
      />

      <div className="border-border bg-surface-deep relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col min-[1200px]:border-x">
        {/* Row 1: Unified full-width recessed header bar */}
        <div className="border-border bg-surface-deep retro-hatch-header grid shrink-0 grid-cols-1 border-b font-mono text-[11px] tabular-nums lg:grid-cols-2">
          <div className="border-border hidden items-center justify-between gap-3 px-6 py-2.5 lg:flex lg:border-r">
            <span className="text-text-secondary inline-flex items-center gap-2">
              <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
              <span>{t("sectorMap")}</span>
            </span>
            <span className="text-muted-foreground">{t("waypointsCount")}</span>
          </div>

          <div className="flex items-center justify-between gap-3 px-6 py-2.5 sm:px-10 lg:px-12">
            <span className="text-text-secondary inline-flex items-center gap-2">
              <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
              <span>{t("directory")}</span>
            </span>
            <span className="text-muted-foreground">{t("channelsCount")}</span>
          </div>
        </div>

        {/* Row 2: Split body — COD Tactical Satcom Map + Recon Card | Structured Nav Directory */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:grid lg:grid-cols-2 lg:overflow-hidden">
          {/* Left (Desktop): War Room Topographic Satcom Map + CRT Recon Intel Dossier */}
          <div className="border-border bg-surface-deep relative hidden min-h-0 flex-col overflow-hidden lg:flex lg:border-r">
            <TacticalSatcomMap
              isOpen={isOpen}
              sectors={sectors}
              lockedSector={lockedSector}
              currentSectionId={currentSectionSector.id}
              onLock={lockTarget}
              onNavigateHref={navigateToSectorHref}
            />

            <TacticalReconCard
              sector={lockedSector}
              isCurrentSection={lockedSector.id === currentSectionSector.id}
              feedLoaded={Boolean(loadedFeeds[lockedSector.image])}
              onFeedLoad={() => markFeedLoaded(lockedSector.image)}
              onNavigateHref={navigateToSectorHref}
              activeLocLabel={t("activeLoc")}
              reconLiveLabel={t("reconLive")}
              deployLabel={t("deploy")}
            />
          </div>

          {/* Right: Compact Mobile Recon Preview + Structured Swiss Hardware Navigation Directory */}
          <div className="bg-surface-deep flex flex-1 flex-col justify-between">
            {/* Compact Mobile/Tablet Tactical Recon Briefing Strip (< lg) */}
            <div className="border-border bg-card/65 flex flex-col gap-3 border-b px-6 py-3.5 sm:px-10 lg:hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tabular-nums">
                  {sectors.map((sector) => {
                    const isLocked = lockedSector.id === sector.id;
                    return (
                      <button
                        key={sector.id}
                        type="button"
                        onClick={() => lockTarget(sector.id)}
                        className={cn(
                          "cursor-pointer border px-1.5 py-0.5 transition-colors duration-150",
                          isLocked
                            ? "border-accent-orange bg-accent-orange/15 text-accent-orange"
                            : "border-border bg-surface-deep text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {sector.index}
                      </button>
                    );
                  })}
                </div>
                <span className="text-muted-foreground font-mono text-[9.5px] uppercase tabular-nums">
                  GRID {lockedSector.grid}
                </span>
              </div>

              <div className="flex items-center gap-3.5">
                <Link
                  href={lockedSector.href}
                  onClick={(e) => {
                    navigateToSectorHref(lockedSector.href, e);
                  }}
                  className="border-border-strong bg-surface-deep relative aspect-[4/3] w-20 shrink-0 overflow-hidden border"
                >
                  <RetroMediaLoader visible={!loadedFeeds[lockedSector.image]} variant="compact" />
                  <Image
                    key={`mob-${lockedSector.id}`}
                    src={lockedSector.image}
                    alt={lockedSector.label}
                    fill
                    loading="eager"
                    sizes="96px"
                    onLoad={() => markFeedLoaded(lockedSector.image)}
                    onError={() => markFeedLoaded(lockedSector.image)}
                    className={cn(
                      "crt-tv-lock-in object-cover transition-opacity duration-250",
                      loadedFeeds[lockedSector.image] ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <div
                    aria-hidden="true"
                    className="crt-scanlines-subtle pointer-events-none absolute inset-0 opacity-55"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.06em] uppercase tabular-nums">
                    <span className="text-accent-orange">{lockedSector.code}</span>
                    <span className="text-foreground truncate">
                      {"// "}
                      {lockedSector.codename}
                    </span>
                  </div>
                  <p className="text-text-secondary mt-1 line-clamp-2 text-xs leading-snug">
                    {lockedSector.brief}
                  </p>
                </div>
              </div>
            </div>

            <nav
              aria-label="Fullscreen menu"
              className="flex flex-1 flex-col justify-center px-6 py-5 sm:px-10 lg:px-12 lg:py-6"
            >
              <ul className="border-border divide-border divide-y border-y">
                {sectors.map((sector, i) => {
                  const isLocked = lockedSector.id === sector.id;
                  const isCurrent = currentSectionSector.id === sector.id;
                  return (
                    <li key={sector.id}>
                      <RevealClip
                        isOpen={isOpen}
                        openDelay={0.05 + i * 0.045}
                        closeDelay={0.015 * (sectors.length - 1 - i)}
                      >
                        <Link
                          href={sector.href}
                          data-nav-channel={sector.index}
                          data-nav-locked={isLocked ? "true" : "false"}
                          aria-current={isCurrent ? "location" : undefined}
                          className="focus-visible:ring-accent-orange group relative flex w-full items-center justify-between gap-4 py-3 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-inset sm:py-3.5"
                          onMouseEnter={() => lockTarget(sector.id)}
                          onFocus={() => lockTarget(sector.id)}
                          onClick={(e) => {
                            navigateToSectorHref(sector.href, e);
                          }}
                        >
                          {/* Subtle left active amber signal rail */}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "bg-accent-orange absolute inset-y-2 left-0 w-0.5 transition-opacity duration-200",
                              isLocked ? "opacity-100" : "opacity-0"
                            )}
                          />

                          <span className="inline-flex min-w-0 items-center gap-4 pl-3">
                            <span
                              className={cn(
                                "font-mono text-xs tabular-nums transition-colors duration-150",
                                isLocked ? "text-accent-orange" : "text-muted-foreground"
                              )}
                            >
                              {sector.index}
                            </span>
                            <WavySplitText
                              text={sector.label}
                              className="font-display block text-3xl leading-[1.18] font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem]"
                              isActive={isLocked}
                            />
                          </span>

                          <span className="flex shrink-0 items-center gap-3 pr-1">
                            {isCurrent && (
                              <span className="border-status-positive/35 bg-status-positive/10 text-status-positive hidden items-center gap-1.5 border px-1.5 py-0.5 font-mono text-[9px] tracking-[0.06em] uppercase sm:inline-flex">
                                <span
                                  aria-hidden="true"
                                  className="bg-status-positive size-1.5 shrink-0"
                                />
                                <span>{t("here")}</span>
                              </span>
                            )}
                            <span
                              className={cn(
                                "hidden font-mono text-[11px] uppercase transition-colors duration-150 sm:inline",
                                isLocked ? "text-foreground" : "text-muted-foreground"
                              )}
                            >
                              {sector.meta}
                            </span>
                            <RetroArrowUpRight
                              className={cn(
                                "size-4 transition-[color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                                isLocked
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
        </div>

        {/* Row 3: Unified full-width recessed ruler + level bottom telemetry/comms bar */}
        <div
          data-drawer-bottom-bar="true"
          className="border-border bg-surface-deep shrink-0 border-t"
        >
          <div aria-hidden="true" className="retro-tick-rule h-1.5 w-full" />

          <div className="border-border grid grid-cols-1 border-t lg:grid-cols-2">
            <div className="border-border hidden h-11 items-center justify-between gap-4 px-6 font-mono text-[10px] leading-none tracking-[0.06em] uppercase lg:flex lg:border-r">
              <span className="text-muted-foreground leading-none">{t("controlsHint")}</span>
              <span className="text-text-secondary inline-flex items-center gap-1.5 leading-none tabular-nums">
                <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                <span>
                  {t("lockPrefix")} {lockedSector.code}
                </span>
              </span>
            </div>

            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-6 py-2.5 leading-none sm:px-10 lg:h-11 lg:flex-nowrap lg:px-8 lg:py-0 xl:px-10">
              <ul className="flex flex-wrap items-center gap-4 lg:flex-nowrap xl:gap-5">
                {SOCIAL_LINKS.map((link, i) => (
                  <li key={link.label} className="flex shrink-0 items-center">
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
                        className="group/social text-text-secondary hover:text-foreground focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm font-mono text-xs leading-none whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2"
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

              <div className="flex shrink-0 items-center gap-2.5 font-mono text-[11px] leading-none whitespace-nowrap">
                <Link
                  href="/notes"
                  onClick={onNavigate}
                  className="text-text-secondary hover:text-accent-orange transition-colors"
                >
                  /notes
                </Link>
                <span aria-hidden="true" className="text-border-strong">
                  ·
                </span>
                <Link
                  href="/resume"
                  onClick={onNavigate}
                  className="text-text-secondary hover:text-accent-orange transition-colors"
                >
                  /resume
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Call of Duty War Room / Satcom Topographic Tactical Map:
 * - Abstract multi-elevation SVG terrain contours + 4x4 military grid (A-D / 01-04)
 * - Vector sector route network lighting up in Amber around the active waypoint
 * - Gliding corner-bracket Target Lock-On Reticle + horizontal/vertical crosshair axes
 * - 5 interactive waypoints (00 Home -> 04 Contact) synced 2-way with right directory
 */
function TacticalSatcomMap({
  isOpen,
  sectors,
  lockedSector,
  currentSectionId,
  onLock,
  onNavigateHref,
}: {
  isOpen: boolean;
  sectors: readonly TacticalSector[];
  lockedSector: TacticalSector;
  currentSectionId: number;
  onLock: (id: number) => void;
  onNavigateHref: (href: string, event?: MouseEvent<HTMLAnchorElement>) => boolean;
}): React.JSX.Element {
  const sectorById = (id: number): TacticalSector | undefined =>
    sectors.find((sector) => sector.id === id);

  return (
    <div
      data-tactical-map=""
      data-locked-waypoint={lockedSector.code}
      className="relative flex min-h-[260px] flex-1 flex-col overflow-hidden bg-[#070605]"
    >
      {/* Living GPU WebGL2 procedural topographic isolines with pinned static waypoint elevation summits */}
      <TopographyCanvas
        active={isOpen}
        waypoints={sectors}
        targetX={lockedSector.x}
        targetY={lockedSector.y}
        pulseTrigger={lockedSector.id}
        levels={18}
        speed={1}
      />

      {/* Subtle War Room edge vignette framing the glowing contour field */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 84% 80% at 50% 48%, transparent 42%, rgba(6, 5, 4, 0.72) 100%)",
        }}
      />

      {/* Military Coordinate Grid, Radar Range Rings & Tactical Route Vectors */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      >
        {/* 4x4 Tactical Grid Lines */}
        <g stroke="rgba(245, 240, 230, 0.05)" strokeWidth="0.2">
          <line x1="25" y1="0" x2="25" y2="100" />
          <line x1="50" y1="0" x2="50" y2="100" />
          <line x1="75" y1="0" x2="75" y2="100" />
          <line x1="0" y1="25" x2="100" y2="25" />
          <line x1="0" y1="50" x2="100" y2="50" />
          <line x1="0" y1="75" x2="100" y2="75" />
        </g>

        {/* Concentric Satcom Radar Range Rings */}
        <g fill="none" stroke="rgba(245, 240, 230, 0.065)" strokeWidth="0.2">
          <ellipse cx="50" cy="50" rx="22" ry="30" strokeDasharray="1.2 1.2" />
          <ellipse cx="50" cy="50" rx="39" ry="46" strokeDasharray="0.8 1.6" />
        </g>

        {/* Tactical Route Vector Network connecting the 5 Waypoints */}
        {ROUTE_LINKS.map(([fromId, toId]) => {
          const from = sectorById(fromId);
          const to = sectorById(toId);
          if (!from || !to) return null;
          const touchesLocked = from.id === lockedSector.id || to.id === lockedSector.id;
          return (
            <line
              key={`${fromId}-${toId}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={touchesLocked ? "rgba(255, 102, 0, 0.62)" : "rgba(245, 240, 230, 0.14)"}
              strokeWidth={touchesLocked ? "0.38" : "0.24"}
              strokeDasharray={touchesLocked ? "none" : "1.4 1.4"}
              className="transition-[stroke,stroke-width] duration-300"
            />
          );
        })}
      </svg>

      {/* Dynamic Gliding Target Lock-On Crosshair Axis Lines */}
      <span
        aria-hidden="true"
        className="border-accent-orange/30 pointer-events-none absolute inset-x-0 border-t border-dashed transition-[top] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ top: `${lockedSector.y}%` }}
      />
      <span
        aria-hidden="true"
        className="border-accent-orange/30 pointer-events-none absolute inset-y-0 border-l border-dashed transition-[left] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ left: `${lockedSector.x}%` }}
      />

      {/* Top Tactical Map HUD Strip (Grid Coordinates & Active Lock Status) */}
      <div className="pointer-events-none relative z-10 flex items-center justify-between px-4 pt-3 font-mono text-[9.5px] tracking-[0.08em] uppercase tabular-nums">
        <span className="border-border bg-surface-deep/85 text-text-secondary inline-flex items-center gap-1.5 border px-2 py-0.5">
          <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
          <span>GRID {lockedSector.grid}</span>
          <span className="text-muted-foreground">· {lockedSector.elevation}</span>
        </span>
        <span className="border-border bg-surface-deep/85 text-muted-foreground inline-flex items-center gap-1.5 border px-2 py-0.5">
          <span>N ↑</span>
          <span className="text-accent-orange">TGT {lockedSector.code}</span>
        </span>
      </div>

      {/* Edge Coordinate Sector Labels (A-D & 01-04) */}
      <div
        aria-hidden="true"
        className="text-foreground/28 pointer-events-none absolute inset-x-0 bottom-1.5 z-10 grid grid-cols-4 px-2 font-mono text-[8.5px] tracking-[0.12em] tabular-nums"
      >
        <span className="text-center">SEC-A</span>
        <span className="text-center">SEC-B</span>
        <span className="text-center">SEC-C</span>
        <span className="text-center">SEC-D</span>
      </div>

      {/* Gliding COD Target Lock-On Reticle (Corner Brackets + Snap Acquisition) */}
      <div
        aria-hidden="true"
        data-target-reticle=""
        className="pointer-events-none absolute z-20 size-11 -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ left: `${lockedSector.x}%`, top: `${lockedSector.y}%` }}
      >
        <div key={lockedSector.id} className="cod-reticle-acquire relative size-full">
          <span className="border-accent-orange absolute top-0 left-0 size-2.5 border-t-2 border-l-2" />
          <span className="border-accent-orange absolute top-0 right-0 size-2.5 border-t-2 border-r-2" />
          <span className="border-accent-orange absolute bottom-0 left-0 size-2.5 border-b-2 border-l-2" />
          <span className="border-accent-orange absolute right-0 bottom-0 size-2.5 border-r-2 border-b-2" />
        </div>
      </div>

      {/* 5 Interactive Tactical Waypoints (WP-00 .. WP-04) */}
      {sectors.map((sector, idx) => {
        const isLocked = lockedSector.id === sector.id;
        const isCurrent = currentSectionId === sector.id;
        return (
          <div
            key={sector.id}
            style={{
              left: `${sector.x}%`,
              top: `${sector.y}%`,
              transitionDelay: isOpen ? `${80 + idx * 45}ms` : "0ms",
            }}
            className={cn(
              "absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-250",
              isOpen ? "opacity-100" : "opacity-0"
            )}
          >
            <Link
              href={sector.href}
              data-map-waypoint={sector.code}
              data-waypoint-locked={isLocked ? "true" : "false"}
              aria-label={`Deploy to ${sector.index} ${sector.label} — ${sector.codename}`}
              onMouseEnter={() => onLock(sector.id)}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) {
                  onLock(sector.id);
                }
              }}
              onClick={(e) => {
                if (!isLocked) {
                  e.preventDefault();
                  onLock(sector.id);
                  return;
                }
                onNavigateHref(sector.href, e);
              }}
              className="group/wp focus-visible:ring-accent-orange relative flex size-7 cursor-pointer items-center justify-center outline-none focus-visible:ring-2"
            >
              {/* Expanding tactical radar ping on locked waypoint */}
              {isLocked && (
                <span
                  aria-hidden="true"
                  className="cod-waypoint-pulse border-accent-orange pointer-events-none absolute size-4 rotate-45 border"
                />
              )}

              {/* Tactical Diamond Waypoint Core */}
              <span
                aria-hidden="true"
                className={cn(
                  "relative size-2.5 rotate-45 border transition-all duration-200",
                  isLocked
                    ? "border-accent-orange bg-accent-orange shadow-[0_0_12px_rgba(255,102,0,0.85)]"
                    : isCurrent
                      ? "border-status-positive bg-status-positive/35 group-hover/wp:border-accent-orange"
                      : "border-foreground/60 bg-surface-deep group-hover/wp:border-accent-orange group-hover/wp:bg-accent-orange/35"
                )}
              />

              {/* Compact Tactical Callsign Tag — clears the outer lock-on reticle brackets cleanly */}
              <span
                className={cn(
                  "pointer-events-none absolute left-1/2 -translate-x-1/2 border px-1.5 py-0.5 font-mono text-[9px] leading-none whitespace-nowrap uppercase tabular-nums transition-all duration-200",
                  sector.labelSide === "top" ? "bottom-full mb-3.5" : "top-full mt-3.5",
                  isLocked
                    ? "border-accent-orange bg-surface-deep text-foreground shadow-[2px_2px_0px_#060504]"
                    : "border-border bg-surface-deep/90 text-text-secondary group-hover/wp:border-border-strong group-hover/wp:text-foreground"
                )}
              >
                <span className={isLocked ? "text-accent-orange" : "text-muted-foreground"}>
                  {sector.index}
                </span>{" "}
                {sector.label}
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="bg-status-positive ml-1 inline-block size-1.5 align-middle"
                  />
                )}
              </span>
            </Link>
          </div>
        );
      })}

      {/* Subtle CRT scanlines across map glass */}
      <div
        aria-hidden="true"
        className="crt-scanlines-subtle pointer-events-none absolute inset-0 z-10 opacity-35"
      />
    </div>
  );
}

/**
 * Tactical Recon Intel Dossier Card anchored below the Satcom Map:
 * Displays the locked waypoint's CRT workspace recon feed (with signal lock-in animation),
 * tactical briefing copy, telemetry chips, and direct DEPLOY action.
 */
function TacticalReconCard({
  sector,
  isCurrentSection,
  feedLoaded,
  onFeedLoad,
  onNavigateHref,
  activeLocLabel,
  reconLiveLabel,
  deployLabel,
}: {
  sector: TacticalSector;
  isCurrentSection: boolean;
  feedLoaded: boolean;
  onFeedLoad: () => void;
  onNavigateHref: (href: string, event?: MouseEvent<HTMLAnchorElement>) => boolean;
  activeLocLabel: string;
  reconLiveLabel: string;
  deployLabel: string;
}): React.JSX.Element {
  return (
    <div
      data-recon-card={sector.code}
      className="border-border bg-surface-deep relative z-20 shrink-0 border-t p-4 xl:p-5"
    >
      <div className="retro-chassis-shadow">
        <div data-chamfer="sm" className="retro-chamfer-outer !bg-[rgba(255,102,0,0.45)]">
          <div className="retro-chamfer-inner bg-card grid grid-cols-[156px_minmax(0,1fr)] gap-4 p-3 xl:grid-cols-[176px_minmax(0,1fr)] xl:p-3.5">
            {/* Left: 4:3 CRT Recon Image Feed with Signal Lock-In & Scan Sweep */}
            <Link
              href={sector.href}
              onClick={(e) => {
                onNavigateHref(sector.href, e);
              }}
              aria-label={`Open ${sector.label} sector`}
              className="border-border-strong bg-surface-deep group/feed relative aspect-[4/3] w-full overflow-hidden border"
            >
              <RetroMediaLoader visible={!feedLoaded} variant="window" label="RECON SYNC" />
              <div key={sector.id} className="crt-tv-lock-in relative size-full">
                <Image
                  src={sector.image}
                  alt={`${sector.label} — ${sector.codename}`}
                  fill
                  loading="eager"
                  sizes="192px"
                  onLoad={onFeedLoad}
                  onError={onFeedLoad}
                  className={cn(
                    "object-cover transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/feed:scale-[1.04]",
                    feedLoaded ? "opacity-100" : "opacity-0"
                  )}
                />
              </div>

              {/* Brief amber phosphor sweep on channel switch */}
              <div
                key={`scan-${sector.id}`}
                aria-hidden="true"
                className="cod-recon-scan pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-transparent via-[#ff6600]/45 to-transparent"
              />

              {/* CRT Scanlines + Corner Viewfinder Ticks */}
              <div
                aria-hidden="true"
                className="crt-scanlines-subtle pointer-events-none absolute inset-0 opacity-50"
              />
              <span
                aria-hidden="true"
                className="border-foreground/45 pointer-events-none absolute top-1.5 left-1.5 size-2 border-t border-l"
              />
              <span
                aria-hidden="true"
                className="border-foreground/45 pointer-events-none absolute right-1.5 bottom-1.5 size-2 border-r border-b"
              />
              <span
                aria-hidden="true"
                className="bg-surface-deep/90 text-accent-orange border-border pointer-events-none absolute top-1.5 right-1.5 border px-1 py-0.5 font-mono text-[8.5px] leading-none tabular-nums"
              >
                {sector.channel}
              </span>
            </Link>

            {/* Right: Tactical Briefing & Direct Deploy CTA */}
            <div className="flex min-w-0 flex-col justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9.5px] tracking-[0.07em] uppercase tabular-nums">
                  <span className="text-accent-orange inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                    <span>
                      {sector.code} {"// SEC-"}
                      {sector.index}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1",
                      isCurrentSection ? "text-status-positive" : "text-muted-foreground"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 shrink-0",
                        isCurrentSection ? "bg-status-positive" : "bg-foreground/35"
                      )}
                    />
                    <span>{isCurrentSection ? activeLocLabel : reconLiveLabel}</span>
                  </span>
                </div>

                <h3 className="font-display text-foreground mt-1 truncate text-lg leading-tight font-semibold tracking-tight">
                  {sector.codename}
                </h3>

                <p className="text-text-secondary mt-1 line-clamp-2 text-[11.5px] leading-relaxed">
                  {sector.brief}
                </p>
              </div>

              <div className="border-border flex items-center justify-between gap-2 border-t pt-2">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9px] uppercase tabular-nums">
                  {sector.specs.map((spec) => (
                    <span
                      key={spec}
                      className="border-border bg-surface-deep text-text-secondary border px-1.5 py-0.5 leading-none"
                    >
                      {spec}
                    </span>
                  ))}
                </div>

                <Link
                  href={sector.href}
                  onClick={(e) => {
                    onNavigateHref(sector.href, e);
                  }}
                  data-recon-deploy=""
                  className="border-accent-orange/70 bg-accent-orange/12 text-accent-orange hover:bg-accent-orange hover:text-accent-orange-foreground focus-visible:ring-accent-orange inline-flex shrink-0 items-center gap-1 border px-2 py-1 font-mono text-[9.5px] font-medium tracking-[0.07em] uppercase transition-colors duration-150 outline-none focus-visible:ring-2"
                >
                  <span>{deployLabel}</span>
                  <RetroArrowUpRight className="size-3" />
                </Link>
              </div>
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
 * until hovered/locked.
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
