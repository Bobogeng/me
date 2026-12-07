import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";

export default function ProjectNotFound(): React.JSX.Element {
  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <SectionFrame
        surfaceClassName="bg-background"
        marksBottom
        borderBottom
        outerClassName="pt-16 flex-1 flex"
        innerClassName="flex flex-1 items-center justify-center px-6 py-24 sm:px-10"
      >
        <RetroPanel
          chamfer="md"
          footerRule
          className="w-full max-w-lg"
          headerLeft={
            <>
              <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
              <span>ERR-404 {"// MODULE NOT FOUND"}</span>
            </>
          }
          headerRight={<span className="text-muted-foreground font-mono text-[10px]">CH-02</span>}
        >
          <div className="p-6 sm:p-8">
            <p className="font-display text-foreground text-3xl font-semibold tracking-[-0.02em]">
              Project Not Indexed
            </p>
            <p className="text-text-secondary mt-3 text-sm leading-6">
              The project dossier you requested does not exist or has been archived from the public
              archive.
            </p>
            <div className="mt-6">
              <RetroButton href="/#projects" variant="primary" size="md">
                <span>Return to projects</span>
                <RetroArrowUpRight className="size-4" />
              </RetroButton>
            </div>
          </div>
        </RetroPanel>
      </SectionFrame>
    </main>
  );
}
