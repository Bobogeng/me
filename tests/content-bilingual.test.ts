import assert from "node:assert/strict";
import test from "node:test";
import {
  CAREER_ID_COPY,
  NDA_ID_COPY,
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
  for (const project of PROJECTS_SEED) {
    const entry = PROJECT_ID_COPY[project.slug];
    assert.ok(entry, `Missing Indonesian translation for project slug "${project.slug}"`);
    assert.ok(entry.summaryId.trim().length >= 20);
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
  }
});

test("published engineering notes have valid slugs and H2 section headings for TOC", () => {
  const published = NOTES_SEED.filter((n) => n.status === "published");
  assert.ok(published.length >= 3, "Expected at least 3 published engineering notes");
  for (const note of published) {
    assert.match(note.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const h2Count = (note.contentMd.match(/^##\s+.+$/gm) ?? []).length;
    assert.ok(h2Count >= 3, `Expected >= 3 H2 headings in note "${note.slug}", found ${h2Count}`);
  }
});
