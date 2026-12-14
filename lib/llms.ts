import { listArchitectureBlueprints } from "./content/architecture-blueprints.ts";
import type { EngineeringNote } from "./content/notes-seed.ts";
import type { PortfolioContent } from "./content/schema.ts";
import { CV_EDUCATION, CV_PDF_PATH, CV_SKILL_GROUPS } from "./cv.ts";
import { SITE_URL } from "./seo.ts";

export function buildLlmsSummaryText(
  content: PortfolioContent,
  notes: readonly EngineeringNote[]
): string {
  const { profile, projects, confidentialProjects, careers } = content;
  const blueprints = listArchitectureBlueprints();

  const lines: string[] = [
    `# ${profile.brandName} — ${profile.fullName}, ${profile.degreeSuffix}`,
    "",
    `> ${profile.role} · ${profile.location} (${profile.timezone})`,
    "",
    `${profile.aboutLead}`,
    "",
    profile.aboutParagraphs[0] ?? "",
    "",
    "## Primary Links (English & Bahasa Indonesia)",
    `- Portfolio (EN): ${SITE_URL}`,
    `- Portfolio (ID): ${SITE_URL}/id`,
    `- Full Technical Corpus for LLMs: ${SITE_URL}/llms-full.txt`,
    `- Engineering Notes (EN): ${SITE_URL}/notes`,
    `- Engineering Notes (ID): ${SITE_URL}/id/notes`,
    `- Engineering Notes RSS (EN): ${SITE_URL}/rss.xml`,
    `- Engineering Notes RSS (ID): ${SITE_URL}/id/rss.xml`,
    `- Interactive / Printable Resume (EN): ${SITE_URL}/resume`,
    `- Interactive / Printable Resume (ID): ${SITE_URL}/id/resume`,
    `- Workstation & Toolchain (/uses): ${SITE_URL}/uses`,
    `- Live System Status (/status): ${SITE_URL}/status`,
    `- Direct Live ATS CV PDF (EN): ${SITE_URL}${CV_PDF_PATH}`,
    `- Direct Live ATS CV PDF (ID): ${SITE_URL}${CV_PDF_PATH}?lang=id`,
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
    `## Interactive Architecture Blueprints (${blueprints.length} Systems)`,
    ...blueprints.map(
      ({ slug, blueprint }) =>
        `- **${blueprint.code} — ${blueprint.titleEn}** (${slug}): ${blueprint.subtitleEn} [${blueprint.nodes.map((node) => node.title).join(" -> ")}]`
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

  return lines.join("\n");
}

export function buildLlmsFullText(
  content: PortfolioContent,
  notes: readonly EngineeringNote[]
): string {
  const blueprints = listArchitectureBlueprints();
  const lines: string[] = [
    buildLlmsSummaryText(content, notes).trimEnd(),
    "",
    "---",
    "",
    "## Detailed Architecture Blueprint Specifications",
    "",
    ...blueprints.flatMap(({ slug, blueprint }) => [
      `### ${blueprint.code} — ${blueprint.titleEn} (\`${slug}\`)`,
      `> ${blueprint.subtitleEn}`,
      "",
      ...blueprint.nodes.map(
        (node) => `- **${node.code} ${node.title}** (${node.tier} · ${node.tech}): ${node.detailEn}`
      ),
      "",
    ]),
    "---",
    "",
    "## Full Engineering Notes Archive",
    "",
    ...notes.flatMap((note) => [
      `### ${note.title}`,
      `URL: ${SITE_URL}/notes/${note.slug} | ID: ${SITE_URL}/id/notes/${note.slug}`,
      `Category: ${note.category} | Published: ${note.publishedAt} | Read Time: ${note.readingMinutes} min | Tags: ${note.tags.join(", ")}`,
      "",
      note.contentMd.trim(),
      "",
      "---",
      "",
    ]),
  ];

  return lines.join("\n");
}
