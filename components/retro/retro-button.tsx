"use client";

import {
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type RetroButtonVariant = "primary" | "secondary";
type RetroButtonSize = "md" | "lg";

interface RetroButtonBaseProps {
  children: ReactNode;
  variant?: RetroButtonVariant;
  size?: RetroButtonSize;
  className?: string;
}

type RetroButtonAsButton = RetroButtonBaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className"> & {
    href?: undefined;
  };

type RetroButtonAsAnchor = RetroButtonBaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "className"> & {
    href: string;
  };

export type RetroButtonProps = RetroButtonAsButton | RetroButtonAsAnchor;

const CHAMFER = 10;
const DEPTH = 5;
const STROKE = 1.5;

const OUTER_CLIP = `polygon(0 0, calc(100% - ${CHAMFER}px) 0, 100% ${CHAMFER}px, 100% 100%, 0 100%)`;
const INNER_CLIP = `polygon(0 0, calc(100% - ${CHAMFER - 1}px) 0, 100% ${CHAMFER - 1}px, 100% 100%, 0 100%)`;

const VARIANT_STYLES: Record<
  RetroButtonVariant,
  {
    frontFill: string;
    frontFillHover: string;
    sideFill: string;
    stroke: string;
    strokeHover: string;
  }
> = {
  primary: {
    frontFill: "#692700",
    frontFillHover: "#803000",
    sideFill: "#331200",
    stroke: "#ff6600",
    strokeHover: "#ff7a22",
  },
  secondary: {
    frontFill: "#181614",
    frontFillHover: "#221f1c",
    sideFill: "#0b0a09",
    stroke: "rgba(255, 102, 0, 0.52)",
    strokeHover: "#ff6600",
  },
};

/**
 * Pure-CSS + fixed-corner-SVG 3D chamfered frame rendered immediately during
 * SSR / Suspense before ResizeObserver measures exact pixel dimensions.
 * Visually matches the resting hydrated SVG chrome so there is zero flash.
 */
function SsrRetroChrome({ variant }: { variant: RetroButtonVariant }): React.JSX.Element {
  const palette = VARIANT_STYLES[variant];

  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {/* 3D extruded back shell anchored at (+5px, +5px) */}
      <span
        className="absolute right-0 bottom-0"
        style={{
          top: `${DEPTH}px`,
          left: `${DEPTH}px`,
          backgroundColor: palette.stroke,
          clipPath: OUTER_CLIP,
        }}
      >
        <span
          className="absolute inset-[1.5px]"
          style={{
            backgroundColor: palette.sideFill,
            clipPath: INNER_CLIP,
          }}
        />
      </span>

      {/* Fixed-size 45-degree corner connectors bridging front to back shell */}
      <svg
        width="6"
        height="6"
        viewBox="0 0 6 6"
        fill="none"
        className="absolute bottom-0 left-0 overflow-visible"
      >
        <polygon points="0.75,0 5.75,0 5.75,5.25" fill={palette.sideFill} />
        <line x1="0.75" y1="0" x2="5.75" y2="5.25" stroke={palette.stroke} strokeWidth={STROKE} />
      </svg>

      <svg
        width="6"
        height="6"
        viewBox="0 0 6 6"
        fill="none"
        className="absolute right-0 overflow-visible"
        style={{ top: `${CHAMFER}px` }}
      >
        <polygon points="0,0 5.25,5.25 0,5.25" fill={palette.sideFill} />
        <line x1="0" y1="0" x2="5.25" y2="5.25" stroke={palette.stroke} strokeWidth={STROKE} />
      </svg>

      <svg
        width="6"
        height="6"
        viewBox="0 0 6 6"
        fill="none"
        className="absolute right-0 bottom-0 overflow-visible"
      >
        <line x1="0.5" y1="0.5" x2="5.25" y2="5.25" stroke={palette.stroke} strokeWidth={STROKE} />
      </svg>

      {/* Front chamfered face + crisp 1.5px outline */}
      <span
        className="absolute top-0 left-0"
        style={{
          right: `${DEPTH}px`,
          bottom: `${DEPTH}px`,
          backgroundColor: palette.stroke,
          clipPath: OUTER_CLIP,
        }}
      >
        <span
          className="absolute inset-[1.5px]"
          style={{
            backgroundColor: palette.frontFill,
            clipPath: INNER_CLIP,
          }}
        />
      </span>
    </span>
  );
}

function RetroButtonChrome({
  width,
  height,
  variant,
  hovered,
  pressed,
}: {
  width: number;
  height: number;
  variant: RetroButtonVariant;
  hovered: boolean;
  pressed: boolean;
}): React.JSX.Element {
  const palette = VARIANT_STYLES[variant];
  const strokeColor = hovered ? palette.strokeHover : palette.stroke;
  const frontFill = hovered ? palette.frontFillHover : palette.frontFill;

  const o = STROKE / 2;
  const w = Math.max(width, CHAMFER * 2 + 4);
  const h = Math.max(height, CHAMFER * 2 + 4);
  const d = DEPTH;
  const c = CHAMFER;
  const shift = pressed ? d - 1 : hovered ? 1.5 : 0;

  /* Front face coordinates (offset by active press depth toward the fixed back socket) */
  const fx0 = o + shift;
  const fy0 = o + shift;
  const fx1 = w - o + shift;
  const fy1 = h - o + shift;

  /* Fixed back socket coordinates (anchored at +d, +d) */
  const bx0 = o + d;
  const bx1 = w - o + d;
  const by1 = h - o + d;

  const frontPoints = `${fx0},${fy0} ${fx1 - c},${fy0} ${fx1},${fy0 + c} ${fx1},${fy1} ${fx0},${fy1}`;
  const bottomWallPoints = `${fx0},${fy1} ${fx1},${fy1} ${bx1},${by1} ${bx0},${by1}`;
  const rightWallPoints = `${fx1},${fy0 + c} ${bx1},${o + d + c} ${bx1},${by1} ${fx1},${fy1}`;

  return (
    <svg
      aria-hidden="true"
      width={w + d}
      height={h + d}
      viewBox={`0 0 ${w + d} ${h + d}`}
      fill="none"
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
    >
      {/* 3D extruded bottom & right side walls */}
      <polygon
        points={bottomWallPoints}
        fill={palette.sideFill}
        stroke={strokeColor}
        strokeWidth={STROKE}
        strokeLinejoin="bevel"
      />
      <polygon
        points={rightWallPoints}
        fill={palette.sideFill}
        stroke={strokeColor}
        strokeWidth={STROKE}
        strokeLinejoin="bevel"
      />

      {/* Front chamfered face */}
      <polygon
        points={frontPoints}
        fill={frontFill}
        stroke={strokeColor}
        strokeWidth={STROKE}
        strokeLinejoin="miter"
        strokeMiterlimit={3}
      />
    </svg>
  );
}

/**
 * Tactile 3D chamfered retro hardware keycap button with full SSR 3D chrome
 * on frame 0 and dynamic vector wireframe extrusion for physical press travel.
 */
export function RetroButton(props: RetroButtonProps): React.JSX.Element {
  const { children, variant = "primary", size = "md", className } = props;
  const faceRef = useRef<HTMLSpanElement | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const el = faceRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const update = (): void => {
      const rect = el.getBoundingClientRect();
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);
      setDims((prev) =>
        prev && prev.width === width && prev.height === height ? prev : { width, height }
      );
    };

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const sizeClass = size === "lg" ? "h-11 px-6 text-sm" : "h-10 px-5 text-sm";
  const translateStyle = pressed
    ? { transform: `translate(${DEPTH - 1}px, ${DEPTH - 1}px)` }
    : hovered
      ? { transform: "translate(1.5px, 1.5px)" }
      : { transform: "translate(0px, 0px)" };

  const sharedClassName = cn(
    "group focus-visible:ring-accent-orange relative inline-flex shrink-0 cursor-pointer pb-[5px] pr-[5px] align-middle outline-none select-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
    className
  );

  const innerContent = (
    <>
      {dims ? (
        <RetroButtonChrome
          width={dims.width}
          height={dims.height}
          variant={variant}
          hovered={hovered}
          pressed={pressed}
        />
      ) : (
        <SsrRetroChrome variant={variant} />
      )}
      <span
        ref={faceRef}
        style={translateStyle}
        className={cn(
          "text-foreground relative z-10 inline-flex w-full items-center justify-center gap-2.5 font-mono font-normal tracking-[0.01em] whitespace-nowrap transition-transform duration-100 ease-[cubic-bezier(0.22,1,0.36,1)]",
          sizeClass
        )}
      >
        {children}
      </span>
    </>
  );

  const pointerHandlers = {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => {
      setHovered(false);
      setPressed(false);
    },
    onMouseDown: () => setPressed(true),
    onMouseUp: () => setPressed(false),
    onBlur: () => {
      setHovered(false);
      setPressed(false);
    },
  };

  if ("href" in props && props.href !== undefined) {
    const {
      href,
      variant: _v,
      size: _s,
      className: _c,
      children: _ch,
      onMouseEnter,
      onMouseLeave,
      onMouseDown,
      onMouseUp,
      onBlur,
      ...anchorRest
    } = props;
    void _v;
    void _s;
    void _c;
    void _ch;

    const composedAnchorHandlers = {
      onMouseEnter: (e: React.MouseEvent<HTMLAnchorElement>) => {
        pointerHandlers.onMouseEnter();
        onMouseEnter?.(e);
      },
      onMouseLeave: (e: React.MouseEvent<HTMLAnchorElement>) => {
        pointerHandlers.onMouseLeave();
        onMouseLeave?.(e);
      },
      onMouseDown: (e: React.MouseEvent<HTMLAnchorElement>) => {
        pointerHandlers.onMouseDown();
        onMouseDown?.(e);
      },
      onMouseUp: (e: React.MouseEvent<HTMLAnchorElement>) => {
        pointerHandlers.onMouseUp();
        onMouseUp?.(e);
      },
      onBlur: (e: React.FocusEvent<HTMLAnchorElement>) => {
        pointerHandlers.onBlur();
        onBlur?.(e);
      },
    };

    const isInternalRoute =
      href.startsWith("/") &&
      !href.startsWith("/api/") &&
      !href.endsWith(".pdf") &&
      !href.endsWith(".xml") &&
      !href.endsWith(".txt") &&
      anchorRest.download === undefined;

    if (isInternalRoute) {
      return (
        <Link href={href} className={sharedClassName} {...anchorRest} {...composedAnchorHandlers}>
          {innerContent}
        </Link>
      );
    }

    return (
      <a href={href} className={sharedClassName} {...anchorRest} {...composedAnchorHandlers}>
        {innerContent}
      </a>
    );
  }

  const {
    type = "button",
    variant: _v,
    size: _s,
    className: _c,
    children: _ch,
    onMouseEnter,
    onMouseLeave,
    onMouseDown,
    onMouseUp,
    onBlur,
    ...buttonRest
  } = props;
  void _v;
  void _s;
  void _c;
  void _ch;

  const composedButtonHandlers = {
    onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
      pointerHandlers.onMouseEnter();
      onMouseEnter?.(e);
    },
    onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
      pointerHandlers.onMouseLeave();
      onMouseLeave?.(e);
    },
    onMouseDown: (e: React.MouseEvent<HTMLButtonElement>) => {
      pointerHandlers.onMouseDown();
      onMouseDown?.(e);
    },
    onMouseUp: (e: React.MouseEvent<HTMLButtonElement>) => {
      pointerHandlers.onMouseUp();
      onMouseUp?.(e);
    },
    onBlur: (e: React.FocusEvent<HTMLButtonElement>) => {
      pointerHandlers.onBlur();
      onBlur?.(e);
    },
  };

  return (
    <button type={type} className={sharedClassName} {...buttonRest} {...composedButtonHandlers}>
      {innerContent}
    </button>
  );
}
