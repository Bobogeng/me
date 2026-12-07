import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PanelElement = "article" | "div" | "li" | "figure" | "section";
type ChamferSize = "sm" | "md" | "lg";

interface RetroPanelProps {
  as?: PanelElement;
  chamfer?: ChamferSize;
  /** Marks card as a cursor corner-bracket snap target with amber chamfer highlight on hover */
  interactive?: boolean;
  /** Recessed bezel header left slot (e.g. unit index / module code) */
  headerLeft?: ReactNode;
  /** Recessed bezel header right slot (e.g. status diode / year / record count) */
  headerRight?: ReactNode;
  /** Adds decorative 3-slot hardware cooling vents in the top bezel bar */
  showVents?: boolean;
  /** Adds a subtle recessed hardware micro-ruler seam along the bottom edge */
  footerRule?: boolean;
  /** Illuminates the existing bottom micro-ruler cells with an amber CRT loading sweep */
  footerLoading?: boolean;
  /** Surface fill inside the chamfered frame */
  surfaceClassName?: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}

/**
 * Chamfered 45-degree Amber CRT hardware chassis card (Teenage Engineering x Braun).
 * Shares the exact top-right chamfer geometry of RetroButton with a continuous 1px
 * border across all five edges, hard-edge offset shadow, and recessed bezel title bar.
 */
export function RetroPanel({
  as = "div",
  chamfer = "md",
  interactive = false,
  headerLeft,
  headerRight,
  showVents = true,
  footerRule = false,
  footerLoading = false,
  surfaceClassName = "bg-card",
  className,
  innerClassName,
  children,
}: RetroPanelProps): React.JSX.Element {
  const Component = as;
  const hasHeader = Boolean(headerLeft || headerRight);

  return (
    <Component
      data-retro-card={interactive ? "true" : undefined}
      className={cn("retro-chassis-shadow group/panel relative", className)}
    >
      <div
        data-chamfer={chamfer}
        data-interactive={interactive ? "true" : undefined}
        className="retro-chamfer-outer h-full w-full"
      >
        <div
          className={cn(
            "retro-chamfer-inner flex h-full w-full flex-col overflow-hidden",
            surfaceClassName,
            innerClassName
          )}
        >
          {hasHeader && (
            <div
              className={cn(
                "border-border bg-surface-deep retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2 font-mono text-[11px] tabular-nums",
                chamfer === "lg" ? "pr-7" : chamfer === "sm" ? "pr-5" : "pr-6"
              )}
            >
              <div className="text-text-secondary flex min-w-0 items-center gap-2">
                {headerLeft}
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                {headerRight}
                {showVents && (
                  <span
                    aria-hidden="true"
                    className="hidden items-center gap-[3px] opacity-40 sm:inline-flex"
                  >
                    <span className="bg-foreground h-2.5 w-px" />
                    <span className="bg-foreground h-2.5 w-px" />
                    <span className="bg-foreground h-2.5 w-px" />
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-1 flex-col">{children}</div>

          {footerRule && (
            <div
              aria-hidden="true"
              data-footer-loading={footerLoading ? "true" : undefined}
              className={cn(
                "bg-surface-deep retro-tick-rule relative h-1.5 w-full shrink-0 overflow-hidden border-t transition-colors duration-200",
                footerLoading ? "border-accent-orange/45" : "border-border"
              )}
            >
              {footerLoading && (
                <>
                  <span className="crt-suspense-bar bg-accent-orange block h-full w-2/5 shadow-[0_0_10px_rgba(255,102,0,0.8)]" />
                  <span className="retro-tick-mask pointer-events-none absolute inset-0" />
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </Component>
  );
}
