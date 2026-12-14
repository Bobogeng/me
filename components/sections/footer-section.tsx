"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import GhostIcon from "@/components/icons/ghost";
import {
  RetroArrowUpRight,
  RetroCheckIcon,
  RetroCopyIcon,
  RetroDownloadIcon,
  RetroGitHubIcon,
  RetroLinkedInIcon,
  RetroMailIcon,
  RetroSendIcon,
  RetroYouTubeIcon,
} from "@/components/icons/retro-ui-icons";
import { PwaInstallButton } from "@/components/retro/pwa-install-button";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroPanel } from "@/components/retro/retro-panel";
import { ScrollReveal } from "@/components/retro/scroll-reveal";
import { SectionFrame } from "@/components/retro/section-frame";
import { RollingText } from "@/components/ui/rolling-text";
import { Link } from "@/i18n/navigation";
import type { SiteProfile, SocialPlatform } from "@/lib/content/schema";
import { getCvDownloadProps } from "@/lib/cv";
import { dispatchOpenInquiry, dispatchOpenShortcuts } from "@/lib/events";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { cn } from "@/lib/utils";

interface FooterSectionProps {
  profile: SiteProfile;
}

function ContactIcon({ platform }: { platform: SocialPlatform }): React.JSX.Element {
  const iconClass =
    "text-text-secondary group-hover:text-accent-orange size-4 shrink-0 transition-colors duration-150";
  switch (platform) {
    case "github":
      return <RetroGitHubIcon className={iconClass} />;
    case "linkedin":
      return <RetroLinkedInIcon className={iconClass} />;
    case "youtube":
      return <RetroYouTubeIcon className={iconClass} />;
    default:
      return <RetroMailIcon className={iconClass} />;
  }
}

export function FooterSection({ profile }: FooterSectionProps): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("common");
  const cvDownload = getCvDownloadProps(locale);
  const [copied, setCopied] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyEmail = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2400);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <SectionFrame
      as="footer"
      id="contact"
      surfaceClassName="bg-surface-deep"
      marksTop
      revealCurtain
      curtainSpeed="compact"
      innerClassName="px-6 py-16 sm:px-10 lg:py-20"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Column 1: Brand mark & quick copy action */}
        <ScrollReveal
          variant="signal-drop"
          delay={150}
          className="lg:col-span-4"
          innerClassName="flex flex-col justify-between gap-8"
        >
          <div>
            <a
              href="#top"
              className="focus-visible:ring-accent-orange inline-flex items-center gap-3 rounded-md outline-none focus-visible:ring-2"
            >
              <GhostIcon className="text-accent-orange size-7 shrink-0" />
              <span className="font-display text-foreground text-xl font-semibold tracking-tight">
                {profile.brandName}
              </span>
            </a>

            <p className="text-text-secondary mt-4 font-mono text-xs tabular-nums">
              {profile.fullName} · © 2026
            </p>
            <p className="text-muted-foreground mt-1 font-mono text-xs">
              {profile.location} · {profile.timezone}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <RetroButton type="button" variant="secondary" size="md" onClick={handleCopyEmail}>
                {copied ? (
                  <RetroCheckIcon className="text-status-positive size-4" />
                ) : (
                  <RetroCopyIcon className="text-foreground size-4" />
                )}
                <span>{copied ? t("footer.emailCopied") : t("footer.copyEmail")}</span>
              </RetroButton>

              <RetroButton
                href={cvDownload.href}
                download={cvDownload.download}
                variant="secondary"
                size="md"
              >
                <RetroDownloadIcon className="text-foreground size-4" />
                <span>{t("footer.downloadCv")}</span>
              </RetroButton>

              {copied ? (
                <span className="border-status-positive/40 bg-background text-status-positive inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] uppercase">
                  <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                  <span>{t("footer.clipboardReady")}</span>
                </span>
              ) : null}
              <span className="sr-only" aria-live="polite">
                {copied ? "Email address copied to clipboard" : ""}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href="/resume"
                className="text-muted-foreground hover:text-accent-orange focus-visible:ring-accent-orange inline-flex w-fit items-center gap-1.5 rounded-sm font-mono text-xs transition-colors duration-150 outline-none focus-visible:ring-2"
              >
                <span>{t("footer.openResume")}</span>
                <RetroArrowUpRight className="size-3.5" />
              </Link>

              <Link
                href="/notes"
                className="text-muted-foreground hover:text-accent-orange focus-visible:ring-accent-orange inline-flex w-fit items-center gap-1.5 rounded-sm font-mono text-xs transition-colors duration-150 outline-none focus-visible:ring-2"
              >
                <span>{t("footer.openNotes")}</span>
                <RetroArrowUpRight className="size-3.5" />
              </Link>

              <Link
                href="/uses"
                className="text-muted-foreground hover:text-accent-orange focus-visible:ring-accent-orange inline-flex w-fit items-center gap-1.5 rounded-sm font-mono text-xs transition-colors duration-150 outline-none focus-visible:ring-2"
              >
                <span>{t("footer.openUses")}</span>
                <RetroArrowUpRight className="size-3.5" />
              </Link>

              <Link
                href="/status"
                className="text-muted-foreground hover:text-accent-orange focus-visible:ring-accent-orange inline-flex w-fit items-center gap-1.5 rounded-sm font-mono text-xs transition-colors duration-150 outline-none focus-visible:ring-2"
              >
                <span>{t("footer.openStatus")}</span>
                <RetroArrowUpRight className="size-3.5" />
              </Link>

              <button
                type="button"
                data-testid="footer-shortcuts-trigger"
                onClick={() => dispatchOpenShortcuts()}
                className="text-muted-foreground hover:text-accent-orange focus-visible:ring-accent-orange inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-sm font-mono text-xs transition-colors duration-150 outline-none focus-visible:ring-2"
              >
                <span>{t("footer.openShortcuts")}</span>
              </button>

              <PwaInstallButton />
            </div>
          </div>
        </ScrollReveal>

        {/* Column 2: Availability & consulting scope */}
        <ScrollReveal
          variant="blueprint-unfold"
          delay={240}
          className="lg:col-span-3"
          innerClassName="flex flex-col gap-4"
        >
          <p className="text-text-secondary font-mono text-xs tabular-nums">
            <span className="text-accent-orange">04</span> / {t("footer.contactEyebrow")}
          </p>
          <p className="text-foreground text-sm leading-6 font-medium">
            {pickLocaleText(locale, profile.availabilityDetail, profile.availabilityDetailId)}
          </p>
          <p className="text-text-secondary text-sm leading-6">
            {pickLocaleText(locale, profile.availabilityNote, profile.availabilityNoteId)}
          </p>
          <div className="pt-2">
            <RetroButton
              type="button"
              variant="primary"
              size="md"
              onClick={() => dispatchOpenInquiry()}
            >
              <RetroSendIcon className="size-4" />
              <span>{t("footer.sendBrief")}</span>
            </RetroButton>
          </div>
        </ScrollReveal>

        {/* Column 3: Retro hardware comms directory table */}
        <ScrollReveal variant="ledger-cascade" delay={320} className="lg:col-span-5">
          <RetroPanel
            chamfer="sm"
            footerRule
            headerLeft={
              <>
                <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                <span className="text-foreground/90">
                  COMMS {"//"} {t("footer.directChannels")}
                </span>
              </>
            }
            headerRight={
              <span className="text-muted-foreground">
                [{String(profile.socials.length).padStart(2, "0")} LINKS]
              </span>
            }
          >
            <div
              aria-hidden="true"
              className="border-border bg-surface-deep/75 text-muted-foreground grid grid-cols-[2.5rem_1fr] border-b font-mono text-[10px] tracking-[0.08em] uppercase"
            >
              <span className="border-border border-r px-2 py-1.5 text-center">NO.</span>
              <span className="px-3.5 py-1.5">ENDPOINT</span>
            </div>

            <ul className="divide-border divide-y">
              {profile.socials.map((item, idx) => {
                const isExternal = item.href.startsWith("http");
                return (
                  <li
                    key={item.id}
                    style={{ "--row-idx": idx } as CSSProperties}
                    className={cn(
                      "ledger-row",
                      idx % 2 === 1 ? "bg-surface-deep/40" : "bg-transparent"
                    )}
                  >
                    <a
                      href={item.href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      onMouseEnter={() => setHoveredId(item.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setHoveredId(item.id)}
                      onBlur={() => setHoveredId(null)}
                      className="text-text-secondary hover:bg-surface-raised/65 hover:text-foreground focus-visible:ring-accent-orange group grid grid-cols-[2.5rem_1fr] items-stretch text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-inset"
                    >
                      <span
                        aria-hidden="true"
                        className="border-border text-muted-foreground group-hover:text-accent-orange relative flex items-center justify-center border-r font-mono text-[11px] tabular-nums transition-colors duration-150"
                      >
                        <span className="bg-accent-orange absolute inset-y-0 left-0 w-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
                        {String(idx + 1).padStart(2, "0")}
                      </span>

                      <span className="flex min-w-0 items-center justify-between gap-3 px-3.5 py-3">
                        <span className="inline-flex min-w-0 items-center gap-2.5">
                          <ContactIcon platform={item.platform} />
                          <span className="sr-only">{item.label}: </span>
                          <RollingText
                            text={item.handle}
                            hovered={hoveredId === item.id}
                            className="truncate font-mono text-xs sm:text-[13px]"
                            transition={{ duration: 0.28, delay: 0.015, ease: "easeInOut" }}
                          />
                        </span>

                        <RetroArrowUpRight className="text-muted-foreground group-hover:text-accent-orange size-3.5 shrink-0 transition-[color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </RetroPanel>
        </ScrollReveal>
      </div>
    </SectionFrame>
  );
}
