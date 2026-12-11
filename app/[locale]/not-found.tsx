import { useTranslations } from "next-intl";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { DitherBackdrop } from "@/components/retro/dither-backdrop";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";

export default function LocaleNotFound(): React.JSX.Element {
  const t = useTranslations("common.notFound");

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
                <span className="text-accent-orange">{t("code")}</span>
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
                {t("code")}
              </p>

              <h1 className="font-display text-foreground mt-3 text-4xl leading-none font-semibold tracking-[-0.02em] sm:text-5xl">
                {t("title")}
              </h1>

              <p className="text-text-secondary mt-4 text-sm leading-6 sm:text-[15px]">
                {t("description")}
              </p>

              <div className="border-border mt-7 flex flex-wrap items-center gap-3.5 border-t border-dashed pt-6">
                <RetroButton href="/" variant="primary" size="md">
                  <span>{t("backHome")}</span>
                  <RetroArrowUpRight className="size-4" />
                </RetroButton>

                <RetroButton href="/notes" variant="secondary" size="md">
                  <span>{t("browseNotes")}</span>
                </RetroButton>
              </div>
            </div>
          </RetroPanel>
        </div>
      </SectionFrame>
    </main>
  );
}
