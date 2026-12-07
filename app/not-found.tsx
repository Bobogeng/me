import type { Metadata } from "next";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { DitherBackdrop } from "@/components/retro/dither-backdrop";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";

export const metadata: Metadata = {
  title: "404 — Signal Lost",
  robots: { index: false, follow: false },
};

export default function NotFound(): React.JSX.Element {
  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <SectionFrame
        surfaceClassName="bg-background"
        marksBottom
        borderBottom
        outerClassName="pt-16 flex-1 flex"
        innerClassName="relative flex flex-1 items-center justify-center overflow-hidden px-6 py-24 sm:px-10"
      >
        <DitherBackdrop variant="graphite" surface="base" />

        {/* Viewfinder corner ticks */}
        <span
          aria-hidden="true"
          className="border-foreground/30 pointer-events-none absolute top-5 left-5 z-10 size-3 border-t border-l sm:left-8"
        />
        <span
          aria-hidden="true"
          className="border-foreground/30 pointer-events-none absolute top-5 right-5 z-10 size-3 border-t border-r sm:right-8"
        />

        <div className="relative z-10 w-full max-w-xl">
          <RetroPanel
            chamfer="lg"
            footerRule
            headerLeft={
              <>
                <span
                  aria-hidden="true"
                  className="bg-accent-orange size-1.5 shrink-0 animate-pulse"
                />
                <span className="text-accent-orange">ERR-404 {"// SIGNAL LOST"}</span>
              </>
            }
            headerRight={
              <span className="text-muted-foreground font-mono text-[10px] uppercase tabular-nums">
                CH-NULL · 6°S 107°E
              </span>
            }
          >
            <div className="p-6 sm:p-8">
              <p className="text-muted-foreground font-mono text-[11px] tracking-[0.08em] uppercase">
                WORKSTATION DIAGNOSTIC // ROUTE NOT INDEXED
              </p>

              <h1 className="font-display text-foreground mt-3 text-4xl leading-none font-semibold tracking-[-0.02em] sm:text-5xl">
                404 · No Carrier
              </h1>

              <p className="text-text-secondary mt-4 text-sm leading-6 sm:text-[15px]">
                The requested route does not exist on this workstation or has been moved from the
                public index. Return to the main viewport or jump straight into the 20-project
                engineering archive.
              </p>

              <dl className="border-border bg-surface-deep/80 divide-border mt-6 grid grid-cols-2 divide-x border font-mono text-[11px]">
                <div className="px-3.5 py-2.5">
                  <dt className="text-muted-foreground text-[10px] uppercase">STATUS</dt>
                  <dd className="text-accent-orange mt-0.5 font-medium">HTTP 404 · UNMAPPED</dd>
                </div>
                <div className="px-3.5 py-2.5">
                  <dt className="text-muted-foreground text-[10px] uppercase">RECOVERY</dt>
                  <dd className="text-foreground mt-0.5">HOME / PROJECTS ARCHIVE</dd>
                </div>
              </dl>

              <div className="border-border mt-7 flex flex-wrap items-center gap-3.5 border-t border-dashed pt-6">
                <RetroButton href="/" variant="primary" size="md">
                  <span>Return to Home</span>
                  <RetroArrowUpRight className="size-4" />
                </RetroButton>

                <RetroButton href="/#projects" variant="secondary" size="md">
                  <span>Browse Projects [20]</span>
                </RetroButton>
              </div>
            </div>
          </RetroPanel>
        </div>
      </SectionFrame>
    </main>
  );
}
