import { NextResponse } from "next/server";
import { getPortfolioContent, getPublishedNotes } from "@/lib/content/repository";
import { CV_EDUCATION, CV_PDF_PATH, CV_SKILL_GROUPS } from "@/lib/cv";
import { SITE_URL } from "@/lib/seo";

export async function GET(): Promise<NextResponse> {
  const [{ profile, projects, confidentialProjects, careers }, notes] = await Promise.all([
    getPortfolioContent(),
    getPublishedNotes(),
  ]);

  const lines: string[] = [
    `# ${profile.brandName} — ${profile.fullName}, ${profile.degreeSuffix}`,
    "",
    `> ${profile.role} · ${profile.location} (${profile.timezone})`,
    "",
    `${profile.aboutLead}`,
    "",
    profile.aboutParagraphs[0] ?? "",
    "",
    "## Primary Links",
    `- Portfolio: ${SITE_URL}`,
    `- Engineering Notes: ${SITE_URL}/notes`,
    `- Engineering Notes RSS: ${SITE_URL}/rss.xml`,
    `- Interactive / Printable Resume: ${SITE_URL}/resume`,
    `- Workstation & Toolchain (/uses): ${SITE_URL}/uses`,
    `- Live System Status (/status): ${SITE_URL}/status`,
    `- Direct Live ATS CV PDF: ${SITE_URL}${CV_PDF_PATH}`,
    `- Email: mailto:${profile.email}`,
    ...profile.socials
      .filter((s) => s.href.startsWith("http"))
      .map((s) => `- ${s.label}: ${s.href}`),
    "",
    "## Core Technical Stack",
    ...CV_SKILL_GROUPS.map((g) => `- **${g.label}**: ${g.value}`),
    "",
    `## Engineering Notes (${notes.length} Published Articles)`,
    ...notes.map(
      (n) =>
        `- [${n.title}](${SITE_URL}/notes/${n.slug}) (${n.category}, ${n.readingMinutes} min read): ${n.excerpt} [${n.tags.join(", ")}]`
    ),
    "",
    `## Professional Experience (${careers.length} Roles)`,
    ...careers.flatMap((c) => [
      `### ${c.role} — ${c.company} (${c.employmentType})`,
      `Period: ${c.period} | Location: ${c.location}`,
      ...c.highlights.map((h) => `- ${h}`),
      "",
    ]),
    `## Published Projects (${projects.length} Systems)`,
    ...projects.map(
      (p) =>
        `- [${p.title}](${SITE_URL}/projects/${p.slug}) (${p.category}, ${p.workStatus}, ${p.year}): ${p.summary} [${p.techStack.join(", ")}]`
    ),
    "",
    `## Confidential Enterprise Deliveries (${confidentialProjects.length} NDA Systems)`,
    ...confidentialProjects.map(
      (c) => `- **${c.title}** (${c.sector}, ${c.year}): ${c.summary} [${c.techStack.join(", ")}]`
    ),
    "",
    "## Education",
    ...CV_EDUCATION.map((e) => `- **${e.institution}** — ${e.program} (${e.location})`),
    "",
    `## Certifications & Honors (${profile.credentials.length} Records)`,
    ...profile.credentials.map((c) => `- ${c.year}: ${c.title} — ${c.issuer}`),
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
