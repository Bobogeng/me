#!/usr/bin/env node
/**
 * Generates an ATS-clean, selectable-text A4 PDF resume at
 * `public/cv/Irsal-Fathi-Farhat-CV-2026.pdf` directly from `lib/content/seed.ts`
 * using local headless Chrome/Edge (`--print-to-pdf`).
 *
 * Usage:
 *   node scripts/generate-cv-pdf.mjs
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CAREERS_SEED,
  CONFIDENTIAL_PROJECTS_SEED,
  PROJECTS_SEED,
  SITE_PROFILE_SEED,
} from "../lib/content/seed.ts";
import { CV_EDUCATION, CV_FLAGSHIP_SLUGS, CV_PDF_FILENAME, CV_SKILL_GROUPS } from "../lib/cv.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_PDF = path.join(ROOT, "public/cv", CV_PDF_FILENAME);

function esc(str) {
  return String(str ?? "")
    .replaceAll("\u2011", "-")
    .replaceAll("\u00AD", "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function cleanInlineCode(str) {
  return esc(str).replace(/`([^`]+)`/g, "<code>$1</code>");
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const bin of candidates) {
    if (existsSync(bin)) return bin;
  }
  throw new Error("Could not locate Chrome/Edge binary for PDF generation.");
}

function buildHtml() {
  const p = SITE_PROFILE_SEED;
  const careers = CAREERS_SEED.filter((c) => c.status === "published").sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
  const flagshipProjects = CV_FLAGSHIP_SLUGS.map((slug) =>
    PROJECTS_SEED.find((item) => item.slug === slug)
  ).filter(Boolean);

  const skillRows = CV_SKILL_GROUPS;

  const experienceHtml = careers
    .map((c) => {
      const limit = c.sortOrder <= 3 ? 3 : c.sortOrder <= 6 ? 2 : 1;
      const bullets = c.highlights
        .slice(0, limit)
        .map((h) => `<li>${cleanInlineCode(h)}</li>`)
        .join("");
      return `
      <article class="entry">
        <div class="entry-head">
          <div class="entry-title-group">
            <h3>${esc(c.role)}</h3>
            <span class="org">${esc(c.company)} · ${esc(c.location)} (${esc(c.employmentType)})</span>
          </div>
          <span class="period">${esc(c.period)}</span>
        </div>
        <ul>${bullets}</ul>
      </article>`;
    })
    .join("");

  const projectsHtml = flagshipProjects
    .map(
      (proj) => `
      <article class="proj-row">
        <div class="proj-head">
          <strong><a href="https://bobogeng.com/projects/${esc(proj.slug)}">${esc(proj.title)}</a></strong>
          <span class="meta">${esc(proj.category)} · ${esc(proj.workStatus)} · ${proj.year}</span>
        </div>
        <p>${esc(proj.summary)} <span class="stack-inline">[${esc(proj.techStack.slice(0, 5).join(", "))}]</span></p>
      </article>`
    )
    .join("");

  const ndaSummary = CONFIDENTIAL_PROJECTS_SEED.map(
    (item) => `${item.title} (${item.sector}, ${item.year})`
  ).join(" · ");

  const credentialsHtml = p.credentials
    .map(
      (cred) => `
      <li>
        <span class="cred-year">${esc(cred.year)}</span>
        <span><strong>${esc(cred.title)}</strong> — <span class="muted">${esc(cred.issuer)}</span></span>
      </li>`
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(p.fullName)}, ${esc(p.degreeSuffix)} — Curriculum Vitae</title>
<style>
  @page {
    size: A4;
    margin: 9.5mm 12.5mm 9.5mm 12.5mm;
  }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", Helvetica, Arial, sans-serif;
    color: #161513;
    background: #ffffff;
    font-size: 8.55pt;
    line-height: 1.33;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  a {
    color: #161513;
    text-decoration: none;
    border-bottom: 0.75pt solid #d8d2c9;
  }
  code {
    font-family: ui-monospace, SFMono-Regular, "Cascadia Mono", Consolas, monospace;
    font-size: 7.7pt;
    background: #f5f2ed;
    padding: 0.4pt 2.4pt;
    border-radius: 1.5pt;
  }
  .top-rule {
    height: 2.5pt;
    background: linear-gradient(90deg, #ff6600 0%, #ff6600 28%, #161513 28%, #161513 100%);
    margin-bottom: 7pt;
  }
  header {
    padding-bottom: 5.5pt;
    border-bottom: 0.75pt solid #d8d2c9;
    margin-bottom: 7pt;
  }
  .header-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12pt;
  }
  h1 {
    font-size: 16pt;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #11100e;
  }
  .handle {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 7.9pt;
    color: #d95200;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .subtitle {
    margin-top: 1.5pt;
    font-size: 9.2pt;
    font-weight: 600;
    color: #3a3630;
  }
  .contact-line {
    margin-top: 3.5pt;
    font-size: 7.8pt;
    color: #4a4640;
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 6pt;
    white-space: nowrap;
  }
  .contact-line span.sep {
    color: #c2bab0;
  }
  section {
    margin-bottom: 7pt;
  }
  h2 {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #11100e;
    border-bottom: 0.75pt solid #e2ddd5;
    padding-bottom: 2pt;
    margin-bottom: 4.5pt;
    display: flex;
    align-items: center;
    gap: 5.5pt;
    break-after: avoid;
    page-break-after: avoid;
  }
  h2::before {
    content: "";
    display: inline-block;
    width: 4.5pt;
    height: 4.5pt;
    background: #ff6600;
  }
  .summary {
    color: #2b2824;
    font-size: 8.45pt;
    line-height: 1.37;
  }
  .skills-list {
    display: flex;
    flex-direction: column;
    gap: 2pt;
  }
  .skill-row {
    display: grid;
    grid-template-columns: 90pt 1fr;
    gap: 6pt;
    font-size: 8.25pt;
    line-height: 1.33;
  }
  .skill-row strong {
    color: #11100e;
    font-weight: 600;
  }
  .entry {
    margin-bottom: 4.5pt;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .entry:last-child {
    margin-bottom: 0;
  }
  .entry-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8pt;
  }
  .entry-title-group {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 1.5pt 6pt;
  }
  .entry h3 {
    font-size: 8.8pt;
    font-weight: 700;
    color: #11100e;
  }
  .org {
    font-size: 8.1pt;
    color: #4a4640;
    font-weight: 500;
  }
  .period {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 7.7pt;
    color: #57524b;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .entry ul {
    margin-top: 1.5pt;
    padding-left: 11.5pt;
  }
  .entry li {
    margin-bottom: 1pt;
    color: #2b2824;
    font-size: 8.1pt;
    line-height: 1.31;
  }
  .page-break-section {
    break-before: page;
    page-break-before: always;
  }
  .proj-row {
    margin-bottom: 6.5pt;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .proj-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8pt;
  }
  .proj-head strong {
    font-size: 8.9pt;
    font-weight: 700;
  }
  .proj-row .meta {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 7.7pt;
    color: #57524b;
    white-space: nowrap;
  }
  .proj-row p {
    margin-top: 1.5pt;
    font-size: 8.3pt;
    color: #2b2824;
    line-height: 1.38;
  }
  .stack-inline {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 7.6pt;
    color: #57524b;
  }
  .nda-note {
    margin-top: 6pt;
    padding: 5.5pt 7.5pt;
    background: #faf8f5;
    border-left: 2pt solid #ff6600;
    font-size: 8.05pt;
    line-height: 1.4;
    color: #3a3630;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .edu-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 4pt;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .edu-row strong {
    font-size: 8.85pt;
    color: #11100e;
  }
  .edu-sub {
    font-size: 8.35pt;
    color: #4a4640;
  }
  .cred-list {
    list-style: none;
    padding-left: 0;
    margin-top: 4pt;
  }
  .cred-list li {
    display: grid;
    grid-template-columns: 50pt 1fr;
    gap: 6pt;
    font-size: 8.3pt;
    line-height: 1.38;
    margin-bottom: 3pt;
    color: #2b2824;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .cred-year {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 7.8pt;
    color: #d95200;
    font-weight: 600;
  }
  .muted {
    color: #57524b;
  }
  footer {
    margin-top: 10pt;
    padding-top: 5.5pt;
    border-top: 0.75pt solid #e2ddd5;
    display: flex;
    justify-content: space-between;
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 7.5pt;
    color: #6b655d;
  }
</style>
</head>
<body>
  <div class="top-rule"></div>
  <header>
    <div class="header-row">
      <h1>${esc(p.fullName)}, ${esc(p.degreeSuffix)}</h1>
      <span class="handle">BOBOGENG // PORTFOLIO CV 2026</span>
    </div>
    <p class="subtitle">${esc(p.role)}</p>
    <div class="contact-line">
      <span>Depok, West Java, Indonesia (UTC+7)</span>
      <span class="sep">|</span>
      <a href="mailto:${esc(p.email)}">${esc(p.email)}</a>
      <span class="sep">|</span>
      <a href="https://bobogeng.com">bobogeng.com</a>
      <span class="sep">|</span>
      <a href="https://github.com/Bobogeng">github.com/Bobogeng</a>
      <span class="sep">|</span>
      <a href="https://www.linkedin.com/in/irsal-fathi-farhat">linkedin.com/in/irsal-fathi-farhat</a>
    </div>
  </header>

  <section>
    <h2>Professional Summary</h2>
    <p class="summary">${esc(p.aboutLead)} ${esc(p.aboutParagraphs[0])}</p>
  </section>

  <section>
    <h2>Core Technical Skills</h2>
    <div class="skills-list">
      ${skillRows
        .map(
          (r) =>
            `<div class="skill-row"><strong>${esc(r.label)}:</strong><span>${esc(r.value)}</span></div>`
        )
        .join("")}
    </div>
  </section>

  <section>
    <h2>Professional Experience</h2>
    ${experienceHtml}
  </section>

  <section class="page-break-section">
    <h2>Selected Production Systems</h2>
    ${projectsHtml}
    <div class="nda-note">
      <strong>Additional Enterprise NDA Deliveries (4 Systems):</strong> ${esc(ndaSummary)}. Full portfolio archive (20 showcase + 4 NDA) available at <a href="https://bobogeng.com/#projects">bobogeng.com/#projects</a>.
    </div>
  </section>

  <section>
    <h2>Education</h2>
    ${CV_EDUCATION.map(
      (edu) => `
    <div class="edu-row">
      <div>
        <strong>${esc(edu.institution)}</strong> — <span class="edu-sub">${esc(edu.program)}</span>
      </div>
      <span class="period">${esc(edu.location)}</span>
    </div>`
    ).join("")}
  </section>

  <section>
    <h2>Certifications &amp; Honors</h2>
    <ul class="cred-list">
      ${credentialsHtml}
    </ul>
  </section>

  <footer>
    <span>IRSAL FATHI FARHAT, S. KOM. · ATS-VERIFIED CV</span>
    <span>INTERACTIVE PORTFOLIO: BOBOGENG.COM/RESUME</span>
  </footer>
</body>
</html>`;
}

const browser = findBrowser();
mkdirSync(path.dirname(OUT_PDF), { recursive: true });
const tmpHtml = path.join(os.tmpdir(), `bobogeng-cv-${Date.now()}.html`);
writeFileSync(tmpHtml, buildHtml(), "utf8");

try {
  const fileUrl = `file:///${tmpHtml.replaceAll("\\", "/")}`;
  execFileSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-pdf-header-footer",
      `--print-to-pdf=${OUT_PDF}`,
      fileUrl,
    ],
    { stdio: "pipe" }
  );
} finally {
  if (existsSync(tmpHtml)) unlinkSync(tmpHtml);
}

const sizeKb = (statSync(OUT_PDF).size / 1024).toFixed(1);
console.log(`Generated ATS CV PDF: ${OUT_PDF} (${sizeKb} KB)`);
