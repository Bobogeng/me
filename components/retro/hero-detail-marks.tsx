import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

interface ContentRatedBadgeProps {
  className?: string;
}

/**
 * Exact original transparent-knockout "PORTFOLIO / CONTENT RATED BY BOBOGENG" SVG.
 * Both the outer frame interior and the tilted Bobogeng ghost silhouette are transparent,
 * letting the live graphite Bayer shader shine straight through.
 */
export function ContentRatedBadge({ className }: ContentRatedBadgeProps): React.JSX.Element {
  return (
    <div
      data-slot="content-rated-badge"
      className={cn(
        "group/rated relative inline-block transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] select-none hover:-translate-y-0.5",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icons/content-rated-badge.svg"
        alt="Portfolio — Content Rated by Bobogeng"
        width={64}
        height={92}
        decoding="async"
        className="block h-auto w-full"
      />
    </div>
  );
}

/**
 * Vector SVG conversion of the retro wireframe meridian globe
 * (inspired by E:\Assets\...\Shapes\Shape 17 & Shape 59).
 */
export function MeridianGlobeSvg(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="4 4 40 40"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <circle cx="24" cy="24" r="19" stroke="currentColor" strokeWidth="1.25" />
      <ellipse cx="24" cy="24" rx="11.5" ry="19" stroke="currentColor" strokeWidth="1.15" />
      <ellipse cx="24" cy="24" rx="4.8" ry="19" stroke="currentColor" strokeWidth="1.05" />
      <line x1="5" y1="24" x2="43" y2="24" stroke="currentColor" strokeWidth="1.15" />
      <path
        d="M7.5 14.5C12.5 16.5 18 17.4 24 17.4C30 17.4 35.5 16.5 40.5 14.5"
        stroke="currentColor"
        strokeWidth="1.05"
      />
      <path
        d="M7.5 33.5C12.5 31.5 18 30.6 24 30.6C30 30.6 35.5 31.5 40.5 33.5"
        stroke="currentColor"
        strokeWidth="1.05"
      />
    </svg>
  );
}

/**
 * Vector SVG conversion of the orthogonal dual-axis orbital mark
 * (inspired by E:\Assets\...\Shapes\Shape 32).
 */
export function OrbitalAxisSvg(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="4 4 40 40"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <ellipse cx="24" cy="24" rx="19" ry="7.2" stroke="currentColor" strokeWidth="1.25" />
      <ellipse cx="24" cy="24" rx="7.2" ry="19" stroke="currentColor" strokeWidth="1.25" />
      <circle cx="24" cy="24" r="2.2" fill="#ff6600" />
    </svg>
  );
}

/**
 * Vector SVG conversion of the circled 4-point technical registration star
 * (inspired by E:\Assets\...\Shapes\Shape 84).
 */
export function RegistrationStarSvg(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <circle cx="18" cy="18" r="15.5" stroke="currentColor" strokeWidth="1.15" />
      <path
        d="M18 3.5C18.9 12.2 23.8 17.1 32.5 18C23.8 18.9 18.9 23.8 18 32.5C17.1 23.8 12.2 18.9 3.5 18C12.2 17.1 17.1 12.2 18 3.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Precision industrial serial barcode detail strip (pure vector SVG).
 */
export function SpecBarcodeSvg(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  const bars: ReadonlyArray<[number, number]> = [
    [0, 2],
    [4, 1],
    [7, 3],
    [12, 1],
    [15, 2],
    [19, 1],
    [22, 1],
    [26, 3],
    [31, 1],
    [34, 2],
    [38, 1],
    [41, 3],
    [46, 1],
    [49, 1],
    [52, 2],
    [56, 3],
    [61, 1],
    [64, 2],
    [68, 1],
    [71, 2],
    [75, 1],
    [78, 3],
    [83, 1],
    [86, 2],
    [90, 2],
  ];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 92 18"
      preserveAspectRatio="none"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      {bars.map(([x, w]) => (
        <rect key={x} x={x} y={0} width={w} height={18} />
      ))}
    </svg>
  );
}
