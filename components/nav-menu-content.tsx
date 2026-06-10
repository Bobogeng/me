"use client";

import { useState, useCallback, useId, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RollingText } from "@/components/ui/rolling-text";

const NAV_ITEMS = [
  { id: 1, label: "Home", href: "/" },
  { id: 2, label: "About", href: "/about" },
  { id: 3, label: "Projects", href: "/projects" },
  { id: 4, label: "Contact", href: "/contact" },
] as const;

const IMAGES_COL_1 = NAV_ITEMS.filter((_, i) => i % 2 === 0);
const IMAGES_COL_2 = NAV_ITEMS.filter((_, i) => i % 2 !== 0);

const SOCIAL_LINKS: ReadonlyArray<{
  label: string;
  href: string;
  iconSrc: string;
}> = [
  { label: "GitHub", href: "#", iconSrc: "/icons/github.svg" },
  { label: "LinkedIn", href: "#", iconSrc: "/icons/linkedin.svg" },
  { label: "YouTube", href: "#", iconSrc: "/icons/youtube.svg" },
] as const;

interface NavMenuContentProps {
  isOpen: boolean;
  onNavigate: () => void;
}

export function NavMenuContent({ isOpen, onNavigate }: NavMenuContentProps) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const [activeSocial, setActiveSocial] = useState<string | null>(null);
  const pathname = usePathname();

  const handleMouseEnter = useCallback((id: number) => setActiveId(id), []);
  const handleMouseLeave = useCallback(() => setActiveId(null), []);

  return (
    <div className="bg-primary text-primary-foreground flex h-full w-full flex-col">
      {/* Main two-column grid */}
      <div className="flex min-h-0 flex-1">
        {/* Left: Image panel (desktop only) */}
        <div className="nav-menu-images-w relative hidden overflow-hidden lg:block lg:w-1/2">
          <div className="nav-menu-images-track flex h-full items-center">
            {/* Column 1 — floats down */}
            <div className="nav-menu-images-col flex flex-1 flex-col gap-4 p-4">
              {IMAGES_COL_1.map((item, i) => (
                <RevealClip
                  key={item.id}
                  isOpen={isOpen}
                  openDelay={0.12 + i * 0.08}
                  closeDelay={0.04 * (IMAGES_COL_1.length - 1 - i)}
                >
                  <MenuImage label={item.label} isActive={activeId === item.id} />
                </RevealClip>
              ))}
            </div>
            {/* Column 2 — floats up */}
            <div className="nav-menu-images-col flex flex-1 flex-col gap-4 p-4">
              {IMAGES_COL_2.map((item, i) => (
                <RevealClip
                  key={item.id}
                  isOpen={isOpen}
                  openDelay={0.16 + i * 0.08}
                  closeDelay={0.04 * (IMAGES_COL_2.length - 1 - i)}
                >
                  <MenuImage label={item.label} isActive={activeId === item.id} />
                </RevealClip>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Links panel */}
        <div className="flex flex-1 flex-col items-center justify-between px-8 py-8 lg:w-1/2 lg:px-16">
          {/* Top spacer — balances social links so nav lands in center */}
          <div aria-hidden="true" />

          <nav className="w-full">
            <ul className="flex flex-col items-center gap-2">
              {NAV_ITEMS.map((item, i) => (
                <li key={item.id}>
                  <RevealClip
                    isOpen={isOpen}
                    openDelay={0.08 + i * 0.06}
                    closeDelay={0.04 * (NAV_ITEMS.length - 1 - i)}
                  >
                    <Link
                      href={item.href}
                      className="nav-menu-link group relative block py-2"
                      onMouseEnter={() => handleMouseEnter(item.id)}
                      onMouseLeave={handleMouseLeave}
                      onClick={onNavigate}
                    >
                      <WavySplitText
                        text={item.label}
                        className="block text-4xl font-semibold tracking-wide uppercase sm:text-5xl lg:text-7xl"
                        isActive={activeId === item.id || pathname === item.href}
                      />
                    </Link>
                  </RevealClip>
                </li>
              ))}
            </ul>
          </nav>

          {/* Social links */}
          <ul className="flex flex-wrap justify-center gap-6">
            {SOCIAL_LINKS.map((link, i) => (
              <li key={link.label}>
                <RevealClip
                  isOpen={isOpen}
                  openDelay={0.32 + i * 0.06}
                  closeDelay={0.04 * (SOCIAL_LINKS.length - 1 - i)}
                >
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => setActiveSocial(link.label)}
                    onMouseLeave={() => setActiveSocial(null)}
                    onFocus={() => setActiveSocial(link.label)}
                    onBlur={() => setActiveSocial(null)}
                    className="text-primary-foreground/50 hover:text-accent-orange inline-flex items-center gap-2 text-sm leading-none tracking-widest uppercase transition-colors duration-300"
                  >
                    <BrandIcon src={link.iconSrc} />
                    <RollingText
                      text={link.label}
                      hovered={activeSocial === link.label}
                      className="leading-none"
                      transition={{ duration: 0.35, delay: 0.025, ease: "easeInOut" }}
                    />
                  </a>
                </RevealClip>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function BrandIcon({ src }: { src: string }) {
  return (
    <span
      className="size-[1em] shrink-0 bg-current"
      aria-hidden="true"
      style={{
        WebkitMask: `url(${src}) center / contain no-repeat`,
        mask: `url(${src}) center / contain no-repeat`,
      }}
    />
  );
}

/* ── Image tile with hover reveal ── */
function MenuImage({ label, isActive }: { label: string; isActive: boolean }) {
  return (
    <div
      className="nav-menu-img-w relative overflow-hidden rounded-lg"
      style={{ clipPath: "ellipse(120% 100% at 50% 20%)" }}
    >
      {/* Hover tint */}
      <div
        className="bg-accent-orange/20 absolute inset-0 transition-opacity duration-500"
        style={{ opacity: isActive ? 0.5 : 0 }}
      />
      {/* Placeholder — replace with real images per nav item */}
      <div className="menu-img-blends-w bg-primary-foreground/5 relative aspect-[3/4]">
        <Image
          src="/images/me.JPG"
          alt={label}
          fill
          sizes="(max-width: 767px) 100vw, 50vw"
          className={`object-cover transition-opacity duration-500 ${
            isActive ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-500 ${
            isActive ? "opacity-0" : "opacity-100"
          }`}
        >
          <span className="text-primary-foreground/20 text-xs tracking-widest uppercase">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ── Ellipse reveal/conceal wrapper ──
 * Apply the keyframe on the same render as the open state change. Waiting for
 * an effect makes close render once at its final clipped state before animating.
 */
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
}) {
  const animValue = isOpen
    ? `reveal-clip-in 0.5s cubic-bezier(0.4, 0, 0.2, 1) ${openDelay}s both`
    : `reveal-clip-out 0.4s cubic-bezier(0.4, 0, 0.2, 1) ${closeDelay}s both`;

  return (
    <div
      className={className}
      style={{
        clipPath: isOpen ? "ellipse(75% 75% at 50% 50%)" : "ellipse(50% 0% at 50% 0%)",
        animation: animValue,
      }}
    >
      {children}
    </div>
  );
}

/* ── Wavy clip-path generator ──
 * Builds a wavy path in objectBoundingBox coords (0–1).
 * 7 identical sine-like cycles spanning x: −0.2 → 1.2 for seamless SMIL looping.
 * yBase  = wave baseline (resting y)
 * yPeak  = wave crest/trough y
 * yClose = closing boundary (0 for top clip, 1 for bottom clip)
 */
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

/* ── Wave band clip-path generator ──
 * Like waveClipPath but creates a closed thin band (traces wave forward,
 * then traces back shifted down by `thickness`). Produces a wave-shaped strip.
 */
function waveBandClipPath(yBase: number, yPeak: number, thickness: number): string {
  const f = (n: number) => n.toFixed(2);
  const yB = yBase + thickness;
  const yP = yPeak + thickness;

  const pts: string[] = [`M-0.2,${yBase}`];

  // Forward — top edge of the band
  for (let i = 0; i < 7; i++) {
    const x = i * 0.2 - 0.2;
    pts.push(
      `C${f(x + 0.03)},${yBase} ${f(x + 0.07)},${yPeak} ${f(x + 0.1)},${yPeak}`,
      `C${f(x + 0.13)},${yPeak} ${f(x + 0.17)},${yBase} ${f(x + 0.2)},${yBase}`
    );
  }

  // Bridge to bottom edge
  pts.push(`L1.2,${yB}`);

  // Reverse — bottom edge (same wave shifted down by thickness)
  for (let i = 6; i >= 0; i--) {
    const x = i * 0.2 - 0.2;
    pts.push(
      `C${f(x + 0.17)},${yB} ${f(x + 0.13)},${yP} ${f(x + 0.1)},${yP}`,
      `C${f(x + 0.07)},${yP} ${f(x + 0.03)},${yB} ${f(x)},${yB}`
    );
  }

  pts.push(`Z`);
  return pts.join(" ");
}

// How far the wave shifts down when inactive (keeps both layers in sync)
const WAVE_SHIFT = 0.35;

// Thickness of the foreground wave band (small height accent)
const FG_WAVE_THICKNESS = 0.05;
// Gap between top layer boundary and the foreground wave band
const FG_GAP = 0.04;
// Extra downward offset for the foreground band in its inactive (bottom) position
const FG_INACTIVE_EXTRA_SHIFT = 0.02;

/* ── Wavy split text: wave rests at bottom when idle, rises to center on hover ── */
function WavySplitText({
  text,
  className,
  isActive,
}: {
  text: string;
  className?: string;
  isActive: boolean;
}) {
  const id = useId();
  const topId = `${id}-top`;
  const btmId = `${id}-btm`;
  const fgId = `${id}-fg`;

  // Active: top clip fills full area (second gap absorbed), fg band rises into the main gap (clipped by it)
  // Inactive: top clip shortened to make room, fg band + second gap visible above main gap
  const topD = isActive
    ? waveClipPath(0.47, 0.44, 0)
    : waveClipPath(
        0.47 + WAVE_SHIFT - FG_GAP - FG_WAVE_THICKNESS,
        0.44 + WAVE_SHIFT - FG_GAP - FG_WAVE_THICKNESS,
        0
      );
  const btmD = isActive
    ? waveClipPath(0.56, 0.53, 1)
    : waveClipPath(0.56 + WAVE_SHIFT, 0.53 + WAVE_SHIFT, 1);
  // Active: fg band rises to center and lands inside the main gap (clipped by gap boundaries)
  // Inactive: fg band visible between shortened top clip and main gap boundary, shifted slightly further down
  const fgD = isActive
    ? waveBandClipPath(0.47 + FG_GAP, 0.44 + FG_GAP, FG_WAVE_THICKNESS)
    : waveBandClipPath(
        0.47 + WAVE_SHIFT - FG_WAVE_THICKNESS + FG_INACTIVE_EXTRA_SHIFT,
        0.44 + WAVE_SHIFT - FG_WAVE_THICKNESS + FG_INACTIVE_EXTRA_SHIFT,
        FG_WAVE_THICKNESS
      );

  return (
    <span className="relative inline-block" aria-hidden="true">
      {/* Hidden SVG clip-path definitions */}
      <svg className="absolute size-0" aria-hidden="true">
        <defs>
          {/* Top clip — wavy bottom edge, covers from top down to the wave */}
          <clipPath id={topId} clipPathUnits="objectBoundingBox">
            <path d={topD} style={{ transition: "d 0.5s ease-out" }}>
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
          {/* Bottom clip — wavy top edge, covers from the wave down to bottom */}
          <clipPath id={btmId} clipPathUnits="objectBoundingBox">
            <path d={btmD} style={{ transition: "d 0.5s ease-out" }}>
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
          {/* Foreground clip — thin wave band at the top of the gap */}
          <clipPath id={fgId} clipPathUnits="objectBoundingBox">
            <path d={fgD} style={{ transition: "d 0.5s ease-out" }}>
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

      {/* Bottom layer — orange with wavy top edge */}
      <span
        className={className}
        style={{
          color: "var(--accent-orange)",
          clipPath: `url(#${btmId})`,
        }}
      >
        {text}
      </span>

      {/* Top layer — white with wavy bottom edge, overlaps bottom layer */}
      <span
        className={`absolute top-0 left-0 ${className}`}
        style={{
          color: "var(--primary-foreground)",
          clipPath: `url(#${topId})`,
        }}
      >
        {text}
      </span>

      {/* Foreground wave — rises with the wave, fades out when reaching active position */}
      <span
        className={`absolute top-0 left-0 ${className}`}
        style={{
          color: "var(--primary-foreground)",
          opacity: isActive ? 0 : 0.5,
          transition: "opacity 0.5s ease-out",
          clipPath: `url(#${fgId})`,
        }}
      >
        {text}
      </span>

      <span className="sr-only">{text}</span>
    </span>
  );
}
