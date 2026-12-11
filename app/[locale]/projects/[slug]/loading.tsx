import { RetroMediaLoader } from "@/components/retro/retro-media-loader";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";

/**
 * Route-level Next.js App Router Suspense boundary for `/projects/[slug]`:
 * Displays an instant Amber CRT hardware dossier skeleton while route data & media initialize.
 */
export default function ProjectDetailLoading(): React.JSX.Element {
  return (
    <main className="pt-16">
      <SectionFrame id="project-loading">
        <div className="space-y-8 px-6 py-10 sm:px-10 sm:py-12">
          {/* Header dossier skeleton */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tabular-nums">
              <span className="bg-accent-orange size-1.5 shrink-0" />
              <span className="text-muted-foreground">ARCHIVE // LOADING PROJECT DOSSIER</span>
            </div>
            <div className="bg-surface-raised/80 border-border h-10 w-2/3 max-w-md border" />
            <div className="bg-surface-raised/45 border-border h-4 w-full max-w-2xl border" />
          </div>

          {/* Primary CRT screen deck Suspense viewport */}
          <RetroPanel
            chamfer="lg"
            footerRule
            headerLeft={
              <>
                <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                <span>DECK // INITIALIZING MONITOR</span>
              </>
            }
            headerRight={
              <span className="text-muted-foreground font-mono text-[10px] uppercase">
                BUFFERING FEED
              </span>
            }
          >
            <div className="bg-surface-deep relative aspect-[16/10] w-full overflow-hidden">
              <RetroMediaLoader
                visible
                variant="stage"
                label="LOADING PROJECT SCREENS"
                sublabel="CRT DECK // SYNCHRONIZING ASSETS"
              />
            </div>
            <div className="border-border bg-surface-deep relative h-2.5 w-full overflow-hidden border-t">
              <span className="crt-suspense-bar bg-accent-orange/70 block h-full w-1/3" />
              <span className="retro-meter-mask pointer-events-none absolute inset-0" />
            </div>
          </RetroPanel>
        </div>
      </SectionFrame>
    </main>
  );
}
