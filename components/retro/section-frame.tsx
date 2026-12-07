import type { ReactNode } from "react";
import { SectionCurtain, type CurtainSpeed } from "@/components/retro/scroll-reveal";
import { cn } from "@/lib/utils";

interface SectionFrameProps {
  id?: string;
  "aria-label"?: string;
  children: ReactNode;
  /** Solid surface class applied to the inner architectural canvas. */
  surfaceClassName?: string;
  /** Extra classes on the outer full-bleed hatched band. */
  outerClassName?: string;
  /** Extra classes on the inner max-w-6xl framed canvas. */
  innerClassName?: string;
  /** Render pixel-centered crosshair registration marks (+) on top rail intersections. */
  marksTop?: boolean;
  /** Render pixel-centered crosshair registration marks (+) on bottom rail intersections. */
  marksBottom?: boolean;
  /** Render a top horizontal hairline divider across the full viewport width. */
  borderTop?: boolean;
  /** Render a bottom horizontal hairline divider across the full viewport width. */
  borderBottom?: boolean;
  /** Enable mechanical CRT curtain pull-down animation on scroll-enter. */
  revealCurtain?: boolean;
  /** Tuning preset for curtain sweep duration based on section height. */
  curtainSpeed?: CurtainSpeed;
  as?: "section" | "footer" | "div";
}

function CornerCrosshair({ position }: { position: string }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 11 11"
      fill="none"
      className={cn(
        "pointer-events-none absolute z-20 hidden size-[11px] select-none min-[1200px]:block",
        position
      )}
    >
      <path d="M5.5 0V11M0 5.5H11" stroke="rgba(245, 240, 230, 0.36)" strokeWidth="1" />
      <rect x="4.75" y="4.75" width="1.5" height="1.5" fill="#ff6600" />
    </svg>
  );
}

/**
 * Architectural 3-zone section container:
 * - Outer gutters show a subtle diagonal hatch marking non-interactive margins.
 * - Inner max-w-6xl canvas sits on a solid warm-obsidian surface bounded by 1px rails.
 * - Precision crosshair registration marks (+) with an amber center pin align on rail seams.
 * - Optionally pulls open like a vertical mechanical CRT curtain on scroll (0 CLS).
 */
export function SectionFrame({
  id,
  "aria-label": ariaLabel,
  children,
  surfaceClassName = "bg-background",
  outerClassName,
  innerClassName,
  marksTop = false,
  marksBottom = false,
  borderTop = false,
  borderBottom = false,
  revealCurtain = false,
  curtainSpeed = "medium",
  as: Tag = "section",
}: SectionFrameProps): React.JSX.Element {
  if (revealCurtain) {
    const topMarksNode = marksTop ? (
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20">
        <div className="relative mx-auto w-full max-w-6xl">
          <CornerCrosshair position="-top-[0.5px] -left-[0.5px] -translate-x-1/2 -translate-y-1/2" />
          <CornerCrosshair position="-top-[0.5px] -right-[0.5px] translate-x-1/2 -translate-y-1/2" />
        </div>
      </div>
    ) : null;

    const bottomMarksNode = marksBottom ? (
      <>
        <CornerCrosshair position="section-curtain-pin-settled -bottom-[0.5px] -left-[0.5px] -translate-x-1/2 translate-y-1/2" />
        <CornerCrosshair position="section-curtain-pin-settled -bottom-[0.5px] -right-[0.5px] translate-x-1/2 translate-y-1/2" />
      </>
    ) : null;

    return (
      <Tag
        id={id}
        aria-label={ariaLabel}
        data-curtain-frame=""
        className={cn(
          "section-curtain-frame relative w-full",
          surfaceClassName,
          borderTop && "border-border border-t",
          outerClassName
        )}
      >
        <SectionCurtain
          speed={curtainSpeed}
          surfaceClassName={surfaceClassName}
          borderBottom={borderBottom}
          marksBottom={marksBottom}
          topMarks={topMarksNode}
          bottomMarks={bottomMarksNode}
          innerClassName={innerClassName}
        >
          {children}
        </SectionCurtain>
      </Tag>
    );
  }

  return (
    <Tag
      id={id}
      aria-label={ariaLabel}
      className={cn(
        "hatch-gutter-dark relative w-full",
        surfaceClassName,
        borderTop && "border-border border-t",
        borderBottom && "border-border border-b",
        outerClassName
      )}
    >
      <div
        className={cn(
          "border-border relative mx-auto w-full max-w-6xl min-[1200px]:border-x",
          surfaceClassName,
          innerClassName
        )}
      >
        {marksTop && (
          <>
            <CornerCrosshair position="-top-[0.5px] -left-[0.5px] -translate-x-1/2 -translate-y-1/2" />
            <CornerCrosshair position="-top-[0.5px] -right-[0.5px] translate-x-1/2 -translate-y-1/2" />
          </>
        )}
        {marksBottom && (
          <>
            <CornerCrosshair position="-bottom-[0.5px] -left-[0.5px] -translate-x-1/2 translate-y-1/2" />
            <CornerCrosshair position="-bottom-[0.5px] -right-[0.5px] translate-x-1/2 translate-y-1/2" />
          </>
        )}
        {children}
      </div>
    </Tag>
  );
}
