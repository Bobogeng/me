import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const BASE_STROKE_PROPS: SVGProps<SVGSVGElement> = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "square",
  strokeLinejoin: "miter",
  "aria-hidden": true,
};

export function RetroArrowUpRight(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M4 12L12 4" />
      <path d="M6.5 4H12V9.5" />
    </svg>
  );
}

export function RetroArrowDownRight(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M4 4L12 12" />
      <path d="M12 6.5V12H6.5" />
    </svg>
  );
}

export function RetroCopyIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M5.5 5.5H11L13 7.5V13.5H5.5V5.5Z" />
      <path d="M3 10.5V2.5H10" stroke="var(--accent-orange)" />
    </svg>
  );
}

export function RetroCheckIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M3 8.5L6.5 12L13.5 4.5" />
    </svg>
  );
}

export function RetroCodeIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M5 5L2 8L5 11" />
      <path d="M11 5L14 8L11 11" />
      <path d="M9.25 3.5L6.75 12.5" stroke="var(--accent-orange)" />
    </svg>
  );
}

export function RetroMailIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M2 3.5H11.5L14 6V12.5H2V3.5Z" />
      <path d="M2.5 5L8 9L13 5.5" stroke="var(--accent-orange)" />
    </svg>
  );
}

export function RetroMenuIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M2.5 4.25H13.5" />
      <path d="M2.5 8H10.5" />
      <path d="M2.5 11.75H13.5" />
      <rect x="12.25" y="7.25" width="1.5" height="1.5" fill="var(--accent-orange)" stroke="none" />
    </svg>
  );
}

export function RetroCloseIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M3.5 3.5L12.5 12.5" />
      <path d="M12.5 3.5L3.5 12.5" />
    </svg>
  );
}

export function RetroDownloadIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M8 2.5V10.5" stroke="var(--accent-orange)" />
      <path d="M5 7.75L8 10.75L11 7.75" stroke="var(--accent-orange)" />
      <path d="M2.5 11.25V13.5H13.5V11.25" />
    </svg>
  );
}

export function RetroPrinterIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M4.5 6V2.5H11.5V6" />
      <path d="M2.5 6H13.5V11H11.5M4.5 11H2.5V6" />
      <path d="M4.5 9.25H11.5V13.5H4.5V9.25Z" />
      <path d="M6.25 11.25H9.75" stroke="var(--accent-orange)" />
    </svg>
  );
}

export function RetroDocumentIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M3.5 2H9.75L12.5 4.75V14H3.5V2Z" />
      <path d="M9.5 2.25V5H12.25" />
      <path d="M5.75 8H10.25" stroke="var(--accent-orange)" />
      <path d="M5.75 10.75H8.75" />
    </svg>
  );
}

export function RetroSearchIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <rect x="2.75" y="2.75" width="7.75" height="7.75" />
      <path d="M10.75 10.75L13.75 13.75" stroke="var(--accent-orange)" />
    </svg>
  );
}

export function RetroSendIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M2 7.5L13.5 2.5L9.5 13.5L7.25 8.75L2 7.5Z" />
      <path d="M7.25 8.75L13 3" stroke="var(--accent-orange)" />
    </svg>
  );
}

export function RetroShieldIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M8 2L13 4V8.25C13 11.1 10.9 13 8 14C5.1 13 3 11.1 3 8.25V4L8 2Z" />
      <path d="M5.75 8L7.25 9.5L10.5 6.25" stroke="var(--accent-orange)" />
    </svg>
  );
}

export function RetroLinkIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M6.75 10.25L4.75 12.25C3.65 13.35 1.9 12.1 3 11L5.25 8.75" />
      <path d="M9.25 5.75L11.25 3.75C12.35 2.65 14.1 3.9 13 5L10.75 7.25" />
      <path d="M6 10L10 6" stroke="var(--accent-orange)" />
    </svg>
  );
}

export function RetroRssIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M3 3.5C8.25 3.5 12.5 7.75 12.5 13" />
      <path d="M3 7.75C5.9 7.75 8.25 10.1 8.25 13" />
      <rect
        x="2.75"
        y="11.25"
        width="2.25"
        height="2.25"
        fill="var(--accent-orange)"
        stroke="none"
      />
    </svg>
  );
}

export function RetroListTocIcon(props: IconProps): React.JSX.Element {
  return (
    <svg {...BASE_STROKE_PROPS} {...props}>
      <path d="M6 4H13.5" />
      <path d="M6 8H13.5" />
      <path d="M6 12H11.5" />
      <rect
        x="2.25"
        y="3.25"
        width="1.75"
        height="1.75"
        fill="var(--accent-orange)"
        stroke="none"
      />
      <rect x="2.25" y="7.25" width="1.75" height="1.75" fill="currentColor" stroke="none" />
      <rect x="2.25" y="11.25" width="1.75" height="1.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Official GitHub Invertocat mark (canonical 24x24 silhouette, themed via currentColor) */
export function RetroGitHubIcon(props: IconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

/** Official LinkedIn 'in' mark (exact glyph from public/icons/linkedin.svg, optically centered) */
export function RetroLinkedInIcon(props: IconProps): React.JSX.Element {
  return (
    <svg viewBox="64 32 512 512" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M196.3 512L103.4 512L103.4 212.9L196.3 212.9L196.3 512zM149.8 172.1C120.1 172.1 96 147.5 96 117.8C96 103.5 101.7 89.9 111.8 79.8C121.9 69.7 135.6 64 149.8 64C164 64 177.7 69.7 187.8 79.8C197.9 89.9 203.6 103.6 203.6 117.8C203.6 147.5 179.5 172.1 149.8 172.1zM543.9 512L451.2 512L451.2 366.4C451.2 331.7 450.5 287.2 402.9 287.2C354.6 287.2 347.2 324.9 347.2 363.9L347.2 512L254.4 512L254.4 212.9L343.5 212.9L343.5 253.7L344.8 253.7C357.2 230.2 387.5 205.4 432.7 205.4C526.7 205.4 544 267.3 544 347.7L544 512L543.9 512z" />
    </svg>
  );
}

/** Official YouTube emblem (canonical 24x24 silhouette, themed via currentColor) */
export function RetroYouTubeIcon(props: IconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}
