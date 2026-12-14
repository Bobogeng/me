import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { ResumeActions } from "@/components/retro/resume-actions";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPortfolioContent } from "@/lib/content/repository";
import { CV_EDUCATION, CV_FLAGSHIP_SLUGS, CV_SKILL_GROUPS } from "@/lib/cv";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import {
  buildBreadcrumbJsonLd,
  buildLocaleAlternates,
  localizePath,
  serializeJsonLd,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

export function generateStaticParams(): Array<{ locale: string }> {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "portfolio.resume" });
  const title = t("metaTitle");
  const description = t("metaDescription");

  return {
    title,
    description,
    alternates: buildLocaleAlternates(locale, "/resume"),
    openGraph: {
      title: `${title} — ${SITE_NAME}`,
      description,
      url: localizePath(locale, "/resume"),
      siteName: SITE_NAME,
      locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: locale === "id" ? ["en_US"] : ["id_ID"],
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — ${SITE_NAME}`,
      description,
    },
  };
}

function renderHighlightText(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="resume-inline-code border-border bg-surface-raised text-foreground rounded-[2px] border px-1 py-0.5 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function ResumeSectionHeading({
  index,
  title,
  meta,
}: {
  index: string;
  title: React.ReactNode;
  meta?: string;
}): React.JSX.Element {
  return (
    <div className="resume-section-head border-border mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b pb-2.5">
      <h2 className="text-foreground inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.08em] uppercase">
        <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
        <span className="text-accent-orange print:hidden">{index} /</span>
        <span>{title}</span>
      </h2>
      {meta ? (
        <span className="text-muted-foreground font-mono text-[11px] uppercase tabular-nums print:hidden">
          {meta}
        </span>
      ) : null}
    </div>
  );
}

export default async function ResumePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [{ profile, projects, confidentialProjects, careers }, t] = await Promise.all([
    getPortfolioContent(),
    getTranslations({ locale, namespace: "portfolio.resume" }),
  ]);

  const flagshipProjects = CV_FLAGSHIP_SLUGS.map((slug) =>
    projects.find((item) => item.slug === slug)
  ).filter((item): item is (typeof projects)[number] => Boolean(item));

  const breadcrumbLd = buildBreadcrumbJsonLd(
    [
      { name: locale === "id" ? "Beranda" : "Home", path: "/" },
      { name: t("metaTitle"), path: "/resume" },
    ],
    locale
  );

  return (
    <main
      id="main-content"
      data-resume-page=""
      className="resume-print-root bg-background text-foreground flex flex-1 flex-col"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbLd) }}
      />
      {/* Top Dossier Header */}
      <SectionFrame
        surfaceClassName="bg-background"
        marksBottom
        borderBottom
        outerClassName="pt-16 print:pt-0"
        innerClassName="relative flex flex-col"
      >
        <div className="border-border bg-surface-deep/95 flex flex-wrap items-center justify-between gap-3 border-b px-6 py-2.5 font-mono text-xs sm:px-10 print:hidden">
          <Link
            href="/"
            className="text-text-secondary hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm transition-colors duration-150 outline-none focus-visible:ring-2"
          >
            <span aria-hidden="true" className="text-accent-orange">
              ←
            </span>
            <span>{t("backPortfolio")}</span>
          </Link>

          <span className="text-muted-foreground text-[11px] tracking-[0.06em] uppercase tabular-nums">
            DOSSIER {"// CURRICULUM VITAE · ATS REV 2026"}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="resume-print-bar hidden print:mb-3 print:block print:h-[3px]"
        />

        <header className="px-6 py-8 sm:px-10 sm:py-10 print:px-0 print:py-0 print:pb-3">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2.5 font-mono text-[11px] tracking-[0.06em] uppercase print:hidden">
                <span className="border-status-positive/35 bg-status-positive/10 text-status-positive inline-flex items-center gap-1.5 border px-2 py-0.5">
                  <span
                    aria-hidden="true"
                    className="bg-status-positive size-1.5 shrink-0 rounded-full"
                  />
                  <span>
                    {pickLocaleText(locale, profile.availabilityLabel, profile.availabilityLabelId)}
                  </span>
                </span>
                <span className="text-muted-foreground tabular-nums">
                  ATS-CLEAN A4 · {String(careers.length).padStart(2, "0")}{" "}
                  {locale === "id" ? "PERAN" : "ROLES"}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h1 className="font-display text-foreground text-3xl leading-tight font-semibold tracking-[-0.02em] sm:text-4xl lg:text-[2.6rem] print:font-sans print:text-[18pt]">
                  {profile.fullName}, {profile.degreeSuffix}
                </h1>
                <span className="text-accent-orange hidden font-mono text-[8pt] font-semibold tracking-[0.08em] uppercase print:inline">
                  BOBOGENG {"// PORTFOLIO CV 2026"}
                </span>
              </div>

              <p className="text-text-secondary mt-2 text-base font-medium sm:text-lg print:mt-1 print:text-[10pt]">
                {profile.role}
              </p>

              <ul
                aria-label="Contact channels"
                className="text-text-secondary mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs print:mt-2 print:gap-x-3 print:text-[8.2pt]"
              >
                <li>
                  {profile.location} ({profile.timezone})
                </li>
                <li aria-hidden="true" className="text-border-strong hidden sm:inline">
                  |
                </li>
                <li>
                  <a
                    href={`mailto:${profile.email}`}
                    className="hover:text-accent-orange underline decoration-white/20 underline-offset-4 transition-colors"
                  >
                    {profile.email}
                  </a>
                </li>
                <li aria-hidden="true" className="text-border-strong hidden sm:inline">
                  |
                </li>
                <li>
                  <a
                    href={SITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-accent-orange underline decoration-white/20 underline-offset-4 transition-colors"
                  >
                    bobogeng.com
                  </a>
                </li>
                <li aria-hidden="true" className="text-border-strong hidden sm:inline">
                  |
                </li>
                <li>
                  <a
                    href="https://github.com/Bobogeng"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-accent-orange underline decoration-white/20 underline-offset-4 transition-colors"
                  >
                    github.com/Bobogeng
                  </a>
                </li>
                <li aria-hidden="true" className="text-border-strong hidden sm:inline">
                  |
                </li>
                <li>
                  <a
                    href="https://www.linkedin.com/in/irsal-fathi-farhat"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-accent-orange underline decoration-white/20 underline-offset-4 transition-colors"
                  >
                    linkedin.com/in/irsal-fathi-farhat
                  </a>
                </li>
              </ul>
            </div>

            <div className="shrink-0">
              <ResumeActions />
            </div>
          </div>
        </header>
      </SectionFrame>

      {/* Main Dossier Body */}
      <SectionFrame
        surfaceClassName="bg-background"
        borderBottom
        innerClassName="px-6 py-10 sm:px-10 sm:py-12 print:px-0 print:py-4"
      >
        <div className="space-y-12 print:space-y-5">
          <section aria-labelledby="resume-summary">
            <div id="resume-summary">
              <ResumeSectionHeading index="01" title={t("summaryTitle")} meta="OVERVIEW" />
            </div>
            <p className="text-foreground text-base leading-relaxed font-medium sm:text-[17px] print:text-[9pt] print:leading-snug print:font-normal">
              {pickLocaleText(locale, profile.aboutLead, profile.aboutLeadId)}
            </p>
            <p className="text-text-secondary mt-3 text-[15px] leading-7 print:mt-1.5 print:text-[8.8pt] print:leading-snug">
              {pickLocaleText(
                locale,
                profile.aboutParagraphs[0] ?? "",
                profile.aboutParagraphsId?.[0]
              )}
            </p>
          </section>

          <section aria-labelledby="resume-skills">
            <div id="resume-skills">
              <ResumeSectionHeading index="02" title={t("skillsTitle")} meta="04 DISCIPLINES" />
            </div>

            <RetroPanel
              chamfer="sm"
              className="resume-print-panel"
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span className="text-foreground/90">SPEC-CV {"// TECHNICAL MATRIX"}</span>
                </>
              }
              headerRight={<span className="text-muted-foreground">[PRODUCTION STACK]</span>}
              showVents={false}
            >
              <dl className="divide-border divide-y">
                {CV_SKILL_GROUPS.map((group, idx) => (
                  <div
                    key={group.label}
                    className={cn(
                      "grid grid-cols-1 gap-1.5 px-4 py-3 sm:grid-cols-[11.5rem_1fr] sm:gap-5 sm:px-5 print:grid-cols-[96pt_1fr] print:gap-3 print:px-0 print:py-1",
                      idx % 2 === 1 ? "bg-surface-deep/45 print:bg-transparent" : ""
                    )}
                  >
                    <dt className="text-foreground font-mono text-xs font-semibold uppercase print:text-[8.4pt] print:normal-case">
                      {group.label}
                    </dt>
                    <dd className="text-text-secondary text-sm leading-6 print:text-[8.4pt] print:leading-snug">
                      {group.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </RetroPanel>
          </section>

          <section aria-labelledby="resume-experience">
            <div id="resume-experience">
              <ResumeSectionHeading
                index="03"
                title={t("experienceTitle")}
                meta={`${String(careers.length).padStart(2, "0")} ROLES · 2021—2026`}
              />
            </div>

            <ol className="divide-border divide-y print:space-y-3 print:divide-y-0">
              {careers.map((entry) => (
                <li key={entry.id} className="resume-entry py-6 first:pt-0 last:pb-0 print:py-0">
                  <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-baseline sm:gap-4">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h3 className="text-foreground text-base font-semibold tracking-[-0.01em] print:text-[9.4pt]">
                        {pickLocaleText(locale, entry.role, entry.roleId)}
                      </h3>
                      <span className="text-text-secondary text-sm print:text-[8.5pt]">
                        {entry.company} · {entry.location}
                      </span>
                      <span className="border-border bg-surface-deep text-muted-foreground border px-1.5 py-0.5 font-mono text-[10px] uppercase print:border-0 print:bg-transparent print:p-0 print:text-[8pt] print:normal-case">
                        ({pickLocaleText(locale, entry.employmentType, entry.employmentTypeId)})
                      </span>
                    </div>

                    <span className="text-accent-orange shrink-0 font-mono text-xs tabular-nums print:text-[8pt]">
                      {entry.period}
                    </span>
                  </div>

                  <ul className="text-text-secondary marker:text-accent-orange mt-3 list-disc space-y-1.5 pl-4 text-sm leading-6 print:mt-1 print:space-y-0.5 print:text-[8.4pt] print:leading-snug">
                    {(locale === "id" && entry.highlightsId && entry.highlightsId.length > 0
                      ? entry.highlightsId
                      : entry.highlights
                    ).map((item, idx) => (
                      <li key={idx}>{renderHighlightText(item)}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="resume-projects" className="resume-page-break">
            <div id="resume-projects">
              <ResumeSectionHeading
                index="04"
                title={t("projectsTitle")}
                meta="05 FLAGSHIP + 04 NDA"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 print:gap-2.5">
              {flagshipProjects.map((project) => {
                const isLive =
                  project.workStatus === "Production" || project.workStatus === "Shipped";
                return (
                  <article
                    key={project.id}
                    className="resume-entry border-border bg-surface-deep/55 hover:border-border-strong border p-4 transition-colors duration-150 sm:p-5 print:border-0 print:border-b print:bg-transparent print:px-0 print:py-1.5"
                  >
                    <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-baseline">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="group text-foreground hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-1.5 rounded-sm font-semibold tracking-[-0.01em] transition-colors outline-none focus-visible:ring-2 print:text-[9.2pt]"
                      >
                        <span>{project.title}</span>
                        <RetroArrowUpRight className="text-muted-foreground group-hover:text-accent-orange size-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 print:hidden" />
                      </Link>

                      <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-[11px] uppercase tabular-nums print:text-[7.8pt]">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-1.5 shrink-0 print:hidden",
                            isLive ? "bg-status-positive" : "bg-accent-orange"
                          )}
                        />
                        <span>
                          {project.category} · {project.workStatus} · {project.year}
                        </span>
                      </span>
                    </div>

                    <p className="text-text-secondary mt-2 text-sm leading-6 print:mt-1 print:text-[8.4pt] print:leading-snug">
                      {pickLocaleText(locale, project.summary, project.summaryId)}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 print:mt-1">
                      {project.techStack.slice(0, 6).map((tech) => (
                        <span
                          key={tech}
                          className="border-border bg-background text-muted-foreground border px-2 py-0.5 font-mono text-[11px] print:border-0 print:bg-transparent print:p-0 print:text-[7.8pt] print:after:ml-1.5 print:after:content-['·'] print:last:after:content-none"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}

              <div className="resume-entry resume-nda-callout border-accent-orange bg-surface-deep/75 border-l-2 px-4 py-3.5 text-sm leading-6 print:py-2 print:text-[8.2pt] print:leading-snug">
                <p className="text-text-secondary">
                  <strong className="text-foreground font-semibold">
                    {t("ndaPrefix")} ({confidentialProjects.length}):
                  </strong>{" "}
                  {confidentialProjects
                    .map((item) => `${item.title} (${item.sector}, ${item.year})`)
                    .join(" · ")}
                  . {t("archiveNote")}{" "}
                  <Link
                    href="/#projects"
                    className="text-accent-orange underline-offset-4 hover:underline"
                  >
                    bobogeng.com/#projects
                  </Link>
                  .
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="resume-education">
            <div id="resume-education">
              <ResumeSectionHeading index="05" title={t("educationTitle")} meta="ACADEMIC RECORD" />
            </div>

            <div className="divide-border divide-y print:space-y-1.5 print:divide-y-0">
              {CV_EDUCATION.map((edu) => (
                <div
                  key={edu.institution}
                  className="resume-entry flex flex-col justify-between gap-1 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline print:py-0"
                >
                  <div>
                    <span className="text-foreground font-semibold print:text-[9pt]">
                      {edu.institution}
                    </span>
                    <span className="text-text-secondary text-sm print:text-[8.5pt]">
                      {" "}
                      — {edu.program}
                    </span>
                  </div>
                  <span className="text-muted-foreground shrink-0 font-mono text-xs print:text-[8pt]">
                    {edu.location}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="resume-credentials">
            <div id="resume-credentials">
              <ResumeSectionHeading
                index="06"
                title={t("credentialsTitle")}
                meta={`${String(profile.credentials.length).padStart(2, "0")} VERIFIED`}
              />
            </div>

            <ul className="divide-border divide-y print:space-y-1 print:divide-y-0">
              {profile.credentials.map((cred) => (
                <li
                  key={cred.id}
                  className="resume-entry grid grid-cols-1 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[6.5rem_1fr] sm:gap-4 print:grid-cols-[54pt_1fr] print:gap-2 print:py-0"
                >
                  <span className="text-accent-orange font-mono text-xs font-medium tabular-nums print:text-[8pt]">
                    {cred.year}
                  </span>
                  <div className="text-sm leading-6 print:text-[8.4pt] print:leading-snug">
                    <span className="text-foreground font-medium">{cred.title}</span>
                    <span className="text-muted-foreground"> — {cred.issuer}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </SectionFrame>

      <SectionFrame
        as="footer"
        surfaceClassName="bg-surface-deep"
        marksTop
        outerClassName="print:hidden"
        innerClassName="px-6 py-8 sm:px-10"
      >
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="text-text-secondary hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm font-mono text-xs uppercase transition-colors outline-none focus-visible:ring-2"
            >
              <span aria-hidden="true" className="text-accent-orange">
                ←
              </span>
              <span>{t("returnPortfolio")}</span>
            </Link>
            <p className="text-muted-foreground mt-1.5 font-mono text-[11px] uppercase tabular-nums">
              IRSAL FATHI FARHAT, S. KOM. · ATS-VERIFIED DOSSIER · 2026
            </p>
          </div>

          <ResumeActions />
        </div>
      </SectionFrame>
    </main>
  );
}
