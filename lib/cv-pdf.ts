import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import type { PortfolioContent } from "./content/schema.ts";
import { CV_EDUCATION, CV_FLAGSHIP_SLUGS, CV_SKILL_GROUPS } from "./cv.ts";

interface CachedCvPdf {
  fingerprint: string;
  bytes: Uint8Array;
  createdAt: number;
}

const CV_CACHE_TTL_MS = 10 * 60 * 1000;
const globalCvCache = globalThis as typeof globalThis & {
  __bobogengCvPdfCache?: Map<"en" | "id", CachedCvPdf>;
};

function getCvPdfCache(): Map<"en" | "id", CachedCvPdf> {
  if (!globalCvCache.__bobogengCvPdfCache) {
    globalCvCache.__bobogengCvPdfCache = new Map();
  }
  return globalCvCache.__bobogengCvPdfCache;
}

export function invalidateCvPdfCache(): void {
  globalCvCache.__bobogengCvPdfCache?.clear();
}

function buildContentFingerprint(content: PortfolioContent): string {
  const latestProject = content.projects.reduce(
    (acc, item) => (item.updatedAt > acc ? item.updatedAt : acc),
    ""
  );
  const latestCareer = content.careers.reduce(
    (acc, item) => (item.updatedAt > acc ? item.updatedAt : acc),
    ""
  );
  return `${content.profile.updatedAt}|p:${content.projects.length}:${latestProject}|c:${content.careers.length}:${latestCareer}|n:${content.confidentialProjects.length}`;
}

function sanitizePdfText(raw: string): string {
  return raw
    .replaceAll("\u2014", "--")
    .replaceAll("\u2013", "-")
    .replaceAll("\u2011", "-")
    .replaceAll("\u00AD", "")
    .replaceAll("\u00B7", "|")
    .replaceAll("\u2018", "'")
    .replaceAll("\u2019", "'")
    .replaceAll("\u201C", '"')
    .replaceAll("\u201D", '"')
    .replaceAll("`", "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapLines(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = sanitizePdfText(text).split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates an ATS-clean, selectable-text A4 PDF Curriculum Vitae directly from
 * live PostgreSQL/repository portfolio content using pure-Node `pdf-lib`
 * (zero headless browser / Chromium dependency inside Docker).
 */
export async function getCachedLiveCvPdf(
  content: PortfolioContent,
  locale: "en" | "id" = "en"
): Promise<{ bytes: Uint8Array; cacheStatus: "HIT" | "MISS" }> {
  const cache = getCvPdfCache();
  const fingerprint = buildContentFingerprint(content);
  const existing = cache.get(locale);
  if (
    existing &&
    existing.fingerprint === fingerprint &&
    Date.now() - existing.createdAt < CV_CACHE_TTL_MS
  ) {
    return { bytes: existing.bytes, cacheStatus: "HIT" };
  }

  const bytes = await generateLiveCvPdfBuffer(content, locale);
  cache.set(locale, { fingerprint, bytes, createdAt: Date.now() });
  return { bytes, cacheStatus: "MISS" };
}

export async function generateLiveCvPdfBuffer(
  content: PortfolioContent,
  locale: "en" | "id" = "en"
): Promise<Uint8Array> {
  const { profile, projects, confidentialProjects, careers } = content;
  const isId = locale === "id";

  const labels = isId
    ? {
        subject: "Curriculum Vitae Ramah ATS — Dihasilkan Langsung dari Bobogeng CMS",
        tag: "BOBOGENG // CV ATS LIVE (ID)",
        summary: "Ringkasan Profesional",
        skills: "Keahlian Teknis Utama",
        experience: "Pengalaman Profesional",
        projects: "Sistem Produksi Terpilih",
        education: "Pendidikan",
        credentials: "Sertifikasi & Penghargaan",
        ndaPrefix: "Proyek Enterprise NDA Lainnya",
        ndaSystems: "Sistem",
        ndaArchive: "Arsip lengkap",
        ndaPublic: "publik",
        footerLeft: "CV ATS LIVE (BAHASA INDONESIA)",
      }
    : {
        subject: "ATS-Verified Curriculum Vitae — Generated Live from Bobogeng CMS",
        tag: "BOBOGENG // LIVE ATS CV",
        summary: "Professional Summary",
        skills: "Core Technical Skills",
        experience: "Professional Experience",
        projects: "Selected Production Systems",
        education: "Education",
        credentials: "Certifications & Honors",
        ndaPrefix: "Additional Enterprise NDA Deliveries",
        ndaSystems: "Systems",
        ndaArchive: "Full archive",
        ndaPublic: "public",
        footerLeft: "ATS-VERIFIED LIVE CV",
      };

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${profile.fullName}, ${profile.degreeSuffix} — Curriculum Vitae`);
  pdfDoc.setAuthor(`${profile.fullName}, ${profile.degreeSuffix}`);
  pdfDoc.setSubject(labels.subject);
  pdfDoc.setCreator("Bobogeng Portfolio Platform (bobogeng.com)");

  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);
  const fontMonoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  // A4 dimensions in PDF points (595.28 x 841.89)
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN_X = 36;
  const MARGIN_TOP = 30;
  const MARGIN_BOTTOM = 30;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const INK = rgb(0.08, 0.08, 0.07);
  const BODY = rgb(0.18, 0.17, 0.15);
  const MUTED = rgb(0.38, 0.36, 0.33);
  const RULE = rgb(0.84, 0.82, 0.78);
  const AMBER = rgb(0.85, 0.34, 0.0);
  const LIGHT_BG = rgb(0.97, 0.96, 0.94);

  let page: PDFPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN_TOP;

  const newPage = (): void => {
    page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - MARGIN_TOP;
  };

  const ensureSpace = (needed: number): void => {
    if (y - needed < MARGIN_BOTTOM) {
      newPage();
    }
  };

  const drawSectionHeading = (title: string): void => {
    ensureSpace(26);
    y -= 6;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 1,
      width: 5,
      height: 5,
      color: AMBER,
    });
    page.drawText(title.toUpperCase(), {
      x: MARGIN_X + 10,
      y: y - 2,
      size: 8.2,
      font: fontMonoBold,
      color: INK,
    });
    y -= 6;
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_W - MARGIN_X, y },
      thickness: 0.75,
      color: RULE,
    });
    y -= 10;
  };

  // Top Amber + Ink brand bar
  page.drawRectangle({ x: MARGIN_X, y: y + 2, width: CONTENT_W * 0.28, height: 3, color: AMBER });
  page.drawRectangle({
    x: MARGIN_X + CONTENT_W * 0.28,
    y: y + 2,
    width: CONTENT_W * 0.72,
    height: 3,
    color: INK,
  });
  y -= 16;

  // Name + Tag
  const fullNameText = sanitizePdfText(`${profile.fullName}, ${profile.degreeSuffix}`);
  page.drawText(fullNameText, {
    x: MARGIN_X,
    y,
    size: 16.5,
    font: fontBold,
    color: INK,
  });
  const tagText = labels.tag;
  const tagWidth = fontMonoBold.widthOfTextAtSize(tagText, 8);
  page.drawText(tagText, {
    x: PAGE_W - MARGIN_X - tagWidth,
    y: y + 3,
    size: 8,
    font: fontMonoBold,
    color: AMBER,
  });
  y -= 13;

  // Role subtitle
  page.drawText(sanitizePdfText(profile.role), {
    x: MARGIN_X,
    y,
    size: 9.5,
    font: fontBold,
    color: BODY,
  });
  y -= 12;

  // Single-line contact strip
  const contactLine = sanitizePdfText(
    `${profile.location} (${profile.timezone})  |  ${profile.email}  |  bobogeng.com  |  github.com/Bobogeng  |  linkedin.com/in/irsal-fathi-farhat`
  );
  page.drawText(contactLine, {
    x: MARGIN_X,
    y,
    size: 7.7,
    font: fontReg,
    color: MUTED,
  });
  y -= 7;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_W - MARGIN_X, y },
    thickness: 0.75,
    color: RULE,
  });
  y -= 6;

  // 01. Professional Summary
  drawSectionHeading(labels.summary);
  const summaryLead = isId && profile.aboutLeadId ? profile.aboutLeadId : profile.aboutLead;
  const summaryPara =
    isId && profile.aboutParagraphsId?.[0]
      ? profile.aboutParagraphsId[0]
      : (profile.aboutParagraphs[0] ?? "");
  const summaryLines = wrapLines(`${summaryLead} ${summaryPara}`, fontReg, 8.4, CONTENT_W);
  for (const line of summaryLines) {
    ensureSpace(12);
    page.drawText(line, { x: MARGIN_X, y, size: 8.4, font: fontReg, color: BODY });
    y -= 11.2;
  }

  // 02. Core Technical Skills
  drawSectionHeading(labels.skills);
  const SKILL_LABEL_W = 94;
  for (const group of CV_SKILL_GROUPS) {
    const valLines = wrapLines(group.value, fontReg, 8.2, CONTENT_W - SKILL_LABEL_W);
    ensureSpace(valLines.length * 10.8 + 4);
    const groupLabel = isId ? group.labelId : group.label;
    page.drawText(`${sanitizePdfText(groupLabel)}:`, {
      x: MARGIN_X,
      y,
      size: 8.2,
      font: fontBold,
      color: INK,
    });
    for (let i = 0; i < valLines.length; i++) {
      page.drawText(valLines[i], {
        x: MARGIN_X + SKILL_LABEL_W,
        y: y - i * 10.6,
        size: 8.2,
        font: fontReg,
        color: BODY,
      });
    }
    y -= valLines.length * 10.6 + 2.5;
  }

  // 03. Professional Experience
  drawSectionHeading(labels.experience);
  for (const entry of careers) {
    const bulletLimit = entry.sortOrder <= 3 ? 3 : entry.sortOrder <= 6 ? 2 : 1;
    const rawBullets =
      isId && entry.highlightsId && entry.highlightsId.length > 0
        ? entry.highlightsId
        : entry.highlights;
    const bullets = rawBullets.slice(0, bulletLimit);
    const estHeight = 16 + bullets.length * 18;
    ensureSpace(estHeight);

    const localizedRole = isId && entry.roleId ? entry.roleId : entry.role;
    const localizedType =
      isId && entry.employmentTypeId ? entry.employmentTypeId : entry.employmentType;
    const roleText = sanitizePdfText(localizedRole);
    const orgText = sanitizePdfText(`— ${entry.company} | ${entry.location} (${localizedType})`);
    const periodText = sanitizePdfText(entry.period);
    const periodW = fontMono.widthOfTextAtSize(periodText, 7.6);
    const roleW = fontBold.widthOfTextAtSize(roleText, 8.8);

    page.drawText(roleText, { x: MARGIN_X, y, size: 8.8, font: fontBold, color: INK });
    page.drawText(periodText, {
      x: PAGE_W - MARGIN_X - periodW,
      y,
      size: 7.6,
      font: fontMono,
      color: MUTED,
    });

    if (roleW + 6 + fontReg.widthOfTextAtSize(orgText, 8) + periodW + 10 <= CONTENT_W) {
      page.drawText(orgText, { x: MARGIN_X + roleW + 6, y, size: 8, font: fontReg, color: MUTED });
      y -= 11;
    } else {
      y -= 10.2;
      page.drawText(sanitizePdfText(`${entry.company} | ${entry.location} (${localizedType})`), {
        x: MARGIN_X,
        y,
        size: 7.9,
        font: fontReg,
        color: MUTED,
      });
      y -= 10.5;
    }

    for (const bullet of bullets) {
      const bLines = wrapLines(bullet, fontReg, 8.0, CONTENT_W - 12);
      for (let i = 0; i < bLines.length; i++) {
        ensureSpace(11);
        if (i === 0) {
          page.drawText("-", { x: MARGIN_X + 3, y, size: 8.0, font: fontBold, color: AMBER });
        }
        page.drawText(bLines[i], {
          x: MARGIN_X + 12,
          y,
          size: 8.0,
          font: fontReg,
          color: BODY,
        });
        y -= 10.3;
      }
    }
    y -= 3.5;
  }

  // 04. Selected Production Systems
  if (y < PAGE_H * 0.42) {
    newPage();
  }
  drawSectionHeading(labels.projects);

  const flagshipProjects = CV_FLAGSHIP_SLUGS.map((slug) =>
    projects.find((item) => item.slug === slug)
  ).filter((item): item is (typeof projects)[number] => Boolean(item));

  for (const proj of flagshipProjects) {
    const projSummary = isId && proj.summaryId ? proj.summaryId : proj.summary;
    const descLines = wrapLines(
      `${projSummary} [${proj.techStack.slice(0, 5).join(", ")}]`,
      fontReg,
      8.1,
      CONTENT_W
    );
    ensureSpace(14 + descLines.length * 10.6 + 6);

    page.drawText(sanitizePdfText(proj.title), {
      x: MARGIN_X,
      y,
      size: 8.8,
      font: fontBold,
      color: INK,
    });
    const metaText = sanitizePdfText(`${proj.category} | ${proj.workStatus} | ${proj.year}`);
    const metaW = fontMono.widthOfTextAtSize(metaText, 7.6);
    page.drawText(metaText, {
      x: PAGE_W - MARGIN_X - metaW,
      y,
      size: 7.6,
      font: fontMono,
      color: MUTED,
    });
    y -= 11;

    for (const line of descLines) {
      page.drawText(line, { x: MARGIN_X, y, size: 8.1, font: fontReg, color: BODY });
      y -= 10.6;
    }
    y -= 4.5;
  }

  // NDA Summary Box
  const ndaText = `${labels.ndaPrefix} (${confidentialProjects.length} ${labels.ndaSystems}): ${confidentialProjects
    .map((c) => `${c.title} (${c.sector}, ${c.year})`)
    .join(
      " | "
    )}. ${labels.ndaArchive} (${projects.length} ${labels.ndaPublic} + ${confidentialProjects.length} NDA) — bobogeng.com/#projects.`;
  const ndaLines = wrapLines(ndaText, fontReg, 7.9, CONTENT_W - 16);
  const ndaHeight = ndaLines.length * 10.5 + 10;
  ensureSpace(ndaHeight + 6);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - ndaHeight + 8,
    width: CONTENT_W,
    height: ndaHeight,
    color: LIGHT_BG,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - ndaHeight + 8,
    width: 2.5,
    height: ndaHeight,
    color: AMBER,
  });
  for (let i = 0; i < ndaLines.length; i++) {
    page.drawText(ndaLines[i], {
      x: MARGIN_X + 9,
      y: y - 1 - i * 10.5,
      size: 7.9,
      font: fontReg,
      color: BODY,
    });
  }
  y -= ndaHeight + 4;

  // 05. Education
  drawSectionHeading(labels.education);
  for (const edu of CV_EDUCATION) {
    ensureSpace(14);
    const inst = sanitizePdfText(edu.institution);
    const prog = sanitizePdfText(`-- ${isId ? edu.programId : edu.program}`);
    const loc = sanitizePdfText(edu.location);
    const instW = fontBold.widthOfTextAtSize(inst, 8.6);
    const locW = fontMono.widthOfTextAtSize(loc, 7.6);
    page.drawText(inst, { x: MARGIN_X, y, size: 8.6, font: fontBold, color: INK });
    page.drawText(prog, { x: MARGIN_X + instW + 5, y, size: 8.2, font: fontReg, color: MUTED });
    page.drawText(loc, { x: PAGE_W - MARGIN_X - locW, y, size: 7.6, font: fontMono, color: MUTED });
    y -= 12.5;
  }

  // 06. Certifications & Honors
  drawSectionHeading(labels.credentials);
  for (const cred of profile.credentials) {
    const lineText = sanitizePdfText(`${cred.title} -- ${cred.issuer}`);
    const wrapped = wrapLines(lineText, fontReg, 8.1, CONTENT_W - 56);
    ensureSpace(wrapped.length * 10.5 + 3);
    page.drawText(sanitizePdfText(cred.year), {
      x: MARGIN_X,
      y,
      size: 7.8,
      font: fontMonoBold,
      color: AMBER,
    });
    for (let i = 0; i < wrapped.length; i++) {
      page.drawText(wrapped[i], {
        x: MARGIN_X + 56,
        y: y - i * 10.5,
        size: 8.1,
        font: i === 0 ? fontReg : fontReg,
        color: BODY,
      });
    }
    y -= wrapped.length * 10.5 + 2.5;
  }

  // Footer
  y -= 8;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_W - MARGIN_X, y },
    thickness: 0.75,
    color: RULE,
  });
  y -= 10;
  const footerLeft = `${profile.fullName.toUpperCase()}, ${profile.degreeSuffix.toUpperCase()} | ${labels.footerLeft}`;
  const footerRight = isId
    ? "PORTOFOLIO INTERAKTIF: BOBOGENG.COM/ID/RESUME"
    : "INTERACTIVE PORTFOLIO: BOBOGENG.COM/RESUME";
  page.drawText(sanitizePdfText(footerLeft), {
    x: MARGIN_X,
    y,
    size: 7.2,
    font: fontMono,
    color: MUTED,
  });
  page.drawText(footerRight, {
    x: PAGE_W - MARGIN_X - fontMono.widthOfTextAtSize(footerRight, 7.2),
    y,
    size: 7.2,
    font: fontMono,
    color: MUTED,
  });

  return pdfDoc.save();
}
