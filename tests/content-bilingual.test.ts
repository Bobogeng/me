import assert from "node:assert/strict";
import test from "node:test";
import { isAutomatedUserAgent, normalizeAnalyticsPath } from "../lib/analytics/paths.ts";
import { getCvDownloadProps } from "../lib/cv.ts";
import {
  CAREER_ID_COPY,
  NDA_ID_COPY,
  NOTES_ID_COPY,
  PROFILE_ID_COPY,
  PROJECT_ID_COPY,
} from "../lib/content/bilingual-seed.ts";
import { NOTES_SEED } from "../lib/content/notes-seed.ts";
import {
  CAREERS_SEED,
  CONFIDENTIAL_PROJECTS_SEED,
  PROJECTS_SEED,
  SITE_PROFILE_SEED,
} from "../lib/content/seed.ts";

test("bilingual seed covers site profile and all hero statistics", () => {
  assert.ok(PROFILE_ID_COPY.taglineId.length > 20);
  assert.ok(PROFILE_ID_COPY.availabilityLabelId.length > 5);
  assert.ok(PROFILE_ID_COPY.aboutLeadId.length > 20);
  assert.equal(PROFILE_ID_COPY.aboutParagraphsId.length, SITE_PROFILE_SEED.aboutParagraphs.length);
  for (const stat of SITE_PROFILE_SEED.statistics) {
    const idCopy = PROFILE_ID_COPY.statisticsId[stat.id];
    assert.ok(idCopy, `Missing Indonesian translation for stat id "${stat.id}"`);
    assert.ok(idCopy.labelId.trim().length > 0);
    assert.ok(idCopy.detailId.trim().length > 0);
  }
});

test("bilingual seed covers every public project, NDA dossier, and career entry", () => {
  for (const spec of SITE_PROFILE_SEED.specs) {
    const idSpec = PROFILE_ID_COPY.specsId[spec.label];
    assert.ok(idSpec, `Missing Indonesian translation for spec "${spec.label}"`);
    assert.ok(idSpec.labelId.trim().length > 0);
    assert.ok(idSpec.valueId.trim().length > 0);
  }

  for (const project of PROJECTS_SEED) {
    const entry = PROJECT_ID_COPY[project.slug];
    assert.ok(entry, `Missing Indonesian translation for project slug "${project.slug}"`);
    assert.ok(entry.summaryId.trim().length >= 20);
    assert.ok(
      entry.roleId && entry.roleId.trim().length >= 4,
      `Missing roleId for ${project.slug}`
    );
    assert.ok(
      entry.scopeId && entry.scopeId.trim().length >= 6,
      `Missing scopeId for ${project.slug}`
    );
    assert.ok(
      entry.architectureNoteId && entry.architectureNoteId.trim().length >= 6,
      `Missing architectureNoteId for ${project.slug}`
    );
  }

  for (const flagship of PROJECTS_SEED.slice(0, 9)) {
    const entry = PROJECT_ID_COPY[flagship.slug];
    assert.equal(
      entry.overviewId?.length,
      flagship.overview?.length,
      `Overview paragraph count mismatch for flagship "${flagship.slug}"`
    );
    assert.equal(
      entry.highlightsId?.length,
      flagship.highlights?.length,
      `Highlights count mismatch for flagship "${flagship.slug}"`
    );
    assert.equal(
      entry.outcomesId?.length,
      flagship.outcomes?.length,
      `Outcomes count mismatch for flagship "${flagship.slug}"`
    );
  }

  for (const nda of CONFIDENTIAL_PROJECTS_SEED) {
    const entry = NDA_ID_COPY[nda.id];
    assert.ok(entry, `Missing Indonesian translation for NDA id "${nda.id}"`);
    assert.ok(entry.summaryId.trim().length >= 20);
  }

  for (const career of CAREERS_SEED) {
    const entry = CAREER_ID_COPY[career.id];
    assert.ok(entry, `Missing Indonesian translation for career id "${career.id}"`);
    assert.ok(entry.summaryId.trim().length >= 20);
    assert.ok(entry.roleId && entry.roleId.trim().length >= 4, `Missing roleId for ${career.id}`);
    assert.ok(
      entry.employmentTypeId && entry.employmentTypeId.trim().length >= 3,
      `Missing employmentTypeId for ${career.id}`
    );
    assert.equal(
      entry.highlightsId?.length,
      career.highlights.length,
      `Highlight count mismatch for career id "${career.id}"`
    );
  }
});

test("published engineering notes have valid slugs and H2 section headings for TOC", () => {
  const published = NOTES_SEED.filter((n) => n.status === "published");
  assert.ok(
    published.length >= 5,
    `Expected at least 5 published engineering notes, got ${published.length}`
  );
  for (const note of published) {
    assert.match(note.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const h2Count = (note.contentMd.match(/^##\s+.+$/gm) ?? []).length;
    assert.ok(h2Count >= 3, `Expected >= 3 H2 headings in note "${note.slug}", found ${h2Count}`);
    const idCopy = NOTES_ID_COPY[note.slug];
    assert.ok(idCopy, `Missing Indonesian translation for note slug "${note.slug}"`);
    assert.ok(idCopy.titleId.trim().length > 10);
    assert.ok(idCopy.excerptId.trim().length > 20);
    assert.ok(
      (idCopy.contentMdId.match(/^##\s+.+$/gm) ?? []).length >= 3,
      `Expected >= 3 H2 headings in Indonesian translation for "${note.slug}"`
    );
  }
});

test("first-party analytics path normalizer strictly allowlists public routes and rejects admin/junk", () => {
  assert.equal(normalizeAnalyticsPath("/"), "/");
  assert.equal(
    normalizeAnalyticsPath("/projects/sihris-platform?ref=gh#dossier"),
    "/projects/sihris-platform"
  );
  assert.equal(
    normalizeAnalyticsPath("/notes/tauri-2-rust-multi-account-desktop-switcher/"),
    "/notes/tauri-2-rust-multi-account-desktop-switcher"
  );
  assert.equal(normalizeAnalyticsPath("/uses"), "/uses");
  assert.equal(normalizeAnalyticsPath("/status"), "/status");
  assert.equal(normalizeAnalyticsPath("/admin"), null);
  assert.equal(normalizeAnalyticsPath("/admin/login"), null);
  assert.equal(normalizeAnalyticsPath("/wp-login.php"), null);
  assert.equal(normalizeAnalyticsPath("https://evil.test/"), null);

  assert.equal(isAutomatedUserAgent("Mozilla/5.0 Chrome-Lighthouse"), true);
  assert.equal(isAutomatedUserAgent("curl/8.7.1"), true);
  assert.equal(
    isAutomatedUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0"),
    false
  );
});

test("bilingual CV download helper resolves EN and ID endpoints cleanly", () => {
  assert.deepEqual(getCvDownloadProps("en"), {
    href: "/api/cv",
    download: "Irsal-Fathi-Farhat-CV-2026.pdf",
  });
  assert.deepEqual(getCvDownloadProps("id"), {
    href: "/api/cv?lang=id",
    download: "Irsal-Fathi-Farhat-CV-2026-ID.pdf",
  });
});
