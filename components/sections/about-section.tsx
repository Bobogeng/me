import { DitheredPortrait } from "@/components/retro/dithered-portrait";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroSpecTable } from "@/components/retro/retro-table";
import { SectionFrame } from "@/components/retro/section-frame";
import type { SiteProfile } from "@/lib/content/schema";

interface AboutSectionProps {
  profile: SiteProfile;
}

export function AboutSection({ profile }: AboutSectionProps): React.JSX.Element {
  return (
    <SectionFrame
      id="about"
      surfaceClassName="bg-background"
      marksBottom
      borderBottom
      innerClassName="px-6 py-20 sm:px-10 lg:py-24"
    >
      <header className="border-border flex flex-wrap items-end justify-between gap-4 border-b pb-6">
        <div>
          <p className="text-text-secondary font-mono text-xs tabular-nums">
            <span className="text-accent-orange">01</span> / About
          </p>
          <h2 className="font-display text-foreground mt-2 text-3xl font-semibold tracking-[-0.015em] sm:text-4xl">
            About
          </h2>
        </div>
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          CH-01 · PROFILE SPEC
        </span>
      </header>

      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
        {/* Left: Swiss editorial lead statement + body + hardware spec matrix table */}
        <div className="flex flex-col gap-8 lg:col-span-7">
          <p className="text-foreground text-xl leading-snug font-medium tracking-[-0.015em] sm:text-2xl sm:leading-8">
            {profile.aboutLead}
          </p>

          <div className="space-y-4">
            {profile.aboutParagraphs.map((paragraph, index) => (
              <p key={index} className="text-text-secondary text-[15px] leading-7">
                {paragraph}
              </p>
            ))}
          </div>

          <RetroSpecTable
            title="SPEC-01 // SYSTEM PROFILE"
            caption="Engineering profile specifications"
            keyHeader="FIELD"
            valueHeader="SPECIFICATION"
            rows={profile.specs}
          />
        </div>

        {/* Right: Static 4x4 Bayer ordered-dither portrait monitor */}
        <div className="w-full max-w-[360px] lg:col-span-5 lg:justify-self-end">
          <DitheredPortrait
            src={profile.portraitSrc}
            alt={`Portrait of ${profile.fullName}`}
            caption={profile.portraitCaption}
          />
        </div>
      </div>

      {/* Verified awards & certifications hardware plaques */}
      {profile.credentials.length > 0 && (
        <div className="border-border mt-16 border-t pt-10">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-foreground inline-flex items-center gap-2 font-mono text-xs">
              <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
              <span>ACHIEVEMENTS &amp; CERTIFICATIONS</span>
            </h3>
            <span className="text-muted-foreground font-mono text-xs tabular-nums">
              [{String(profile.credentials.length).padStart(2, "0")} RECORDS]
            </span>
          </div>

          <ul className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {profile.credentials.map((cred, idx) => (
              <RetroPanel
                key={cred.id}
                as="li"
                chamfer="sm"
                interactive
                headerLeft={
                  <>
                    <span className="text-accent-orange">
                      CERT-{String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-muted-foreground">{"// VERIFIED"}</span>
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
            ))}
          </ul>
        </div>
      )}
    </SectionFrame>
  );
}
