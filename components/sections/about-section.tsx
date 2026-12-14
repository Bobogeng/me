import { getLocale, getTranslations } from "next-intl/server";
import { RetroArrowUpRight, RetroDocumentIcon } from "@/components/icons/retro-ui-icons";
import { CvDownloadButton } from "@/components/retro/cv-download-button";
import { DitheredPortrait } from "@/components/retro/dithered-portrait";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { RetroSpecTable } from "@/components/retro/retro-table";
import { ScrollReveal } from "@/components/retro/scroll-reveal";
import { SectionFrame } from "@/components/retro/section-frame";
import type { SiteProfile } from "@/lib/content/schema";
import { pickLocaleText } from "@/lib/i18n/locale-text";

interface AboutSectionProps {
  profile: SiteProfile;
}

export async function AboutSection({ profile }: AboutSectionProps): Promise<React.JSX.Element> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("portfolio.about")]);
  return (
    <SectionFrame
      id="about"
      surfaceClassName="bg-background"
      marksBottom
      borderBottom
      revealCurtain
      curtainSpeed="medium"
      innerClassName="px-6 py-20 sm:px-10 lg:py-24"
    >
      <ScrollReveal as="header" variant="drop-mask" delay={140} innerClassName="relative pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-text-secondary font-mono text-xs tabular-nums">
              <span className="text-accent-orange">01</span> / {t("eyebrow")}
            </p>
            <h2 className="font-display text-foreground mt-2 text-3xl font-semibold tracking-[-0.015em] sm:text-4xl">
              {t("heading")}
            </h2>
          </div>
          <span className="text-muted-foreground font-mono text-xs tabular-nums">
            {t("channelTag")}
          </span>
        </div>
        <span
          aria-hidden="true"
          className="section-header-rule bg-border absolute inset-x-0 bottom-0 h-px"
        />
      </ScrollReveal>

      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
        {/* Left: Swiss editorial lead statement + body + hardware spec matrix table */}
        <div className="flex flex-col gap-8 lg:col-span-7">
          <ScrollReveal variant="blueprint-unfold" delay={240}>
            <p className="text-foreground text-xl leading-snug font-medium tracking-[-0.015em] sm:text-2xl sm:leading-8">
              {pickLocaleText(locale, profile.aboutLead, profile.aboutLeadId)}
            </p>
          </ScrollReveal>

          <div className="space-y-4">
            {profile.aboutParagraphs.map((paragraph, index) => (
              <ScrollReveal key={index} variant="blueprint-unfold" delay={310 + index * 75}>
                <p className="text-text-secondary text-[15px] leading-7">
                  {pickLocaleText(locale, paragraph, profile.aboutParagraphsId?.[index])}
                </p>
              </ScrollReveal>
            ))}
          </div>

          <ScrollReveal variant="ledger-cascade" delay={380}>
            <RetroSpecTable
              title={t("specTitle")}
              caption={t("specCaption")}
              keyHeader={t("specField")}
              valueHeader={t("specValue")}
              rowsSuffix={t("specRowsSuffix")}
              rows={profile.specs.map((row) => ({
                label: pickLocaleText(locale, row.label, row.labelId),
                value: pickLocaleText(locale, row.value, row.valueId),
              }))}
            />
          </ScrollReveal>

          <ScrollReveal variant="signal-drop" delay={440}>
            <div className="border-border bg-surface-deep/75 flex flex-col gap-4 border p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-foreground inline-flex items-center gap-2 font-mono text-xs uppercase">
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span>{t("dossierLabel")}</span>
                </p>
                <p className="text-muted-foreground font-mono text-[11px] tabular-nums">
                  {t("dossierMeta")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <CvDownloadButton labelKey="about.downloadCv" variant="primary" size="md" />

                <RetroButton href="/resume" variant="secondary" size="md">
                  <RetroDocumentIcon className="size-4" />
                  <span>{t("viewResume")}</span>
                  <RetroArrowUpRight className="size-3.5" />
                </RetroButton>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* Right: Static 4x4 Bayer ordered-dither portrait monitor (CRT vertical aperture roll) */}
        <ScrollReveal
          variant="shutter-down"
          delay={290}
          className="w-full max-w-[360px] lg:col-span-5 lg:justify-self-end"
        >
          <DitheredPortrait
            src={profile.portraitSrc}
            alt={`Portrait of ${profile.fullName}`}
            caption={profile.portraitCaption}
          />
        </ScrollReveal>
      </div>

      {/* Verified awards & certifications hardware plaques */}
      {profile.credentials.length > 0 && (
        <div className="border-border mt-16 border-t pt-10">
          <ScrollReveal variant="drop-mask" delay={60}>
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-foreground inline-flex items-center gap-2 font-mono text-xs">
                <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                <span>{t("achievements")}</span>
              </h3>
              <span className="text-muted-foreground font-mono text-xs tabular-nums">
                [<RetroRollingNumber value={profile.credentials.length} padZero={2} delayMs={120} />{" "}
                {t("recordsSuffix")}]
              </span>
            </div>
          </ScrollReveal>

          <ul className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {profile.credentials.map((cred, idx) => (
              <ScrollReveal
                key={cred.id}
                as="li"
                variant="chassis-drop"
                delay={(idx % 2) * 90 + Math.floor(idx / 2) * 70}
                driftX={idx % 2 === 0 ? -8 : 8}
              >
                <RetroPanel
                  chamfer="sm"
                  interactive
                  className="h-full"
                  headerLeft={
                    <>
                      <span className="text-accent-orange">
                        CERT-{String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="text-muted-foreground">{t("verifiedTag")}</span>
                    </>
                  }
                  headerRight={
                    <span className="text-foreground font-mono text-[11px] tabular-nums">
                      {cred.year}
                    </span>
                  }
                  showVents={false}
                >
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                    <p className="text-foreground text-sm leading-6 font-medium">{cred.title}</p>
                    <div className="border-border flex items-center justify-between gap-3 border-t border-dashed pt-2.5">
                      <p className="text-text-secondary truncate font-mono text-[11px]">
                        {cred.issuer}
                      </p>
                      <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                    </div>
                  </div>
                </RetroPanel>
              </ScrollReveal>
            ))}
          </ul>
        </div>
      )}
    </SectionFrame>
  );
}
