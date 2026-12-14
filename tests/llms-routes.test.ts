import assert from "node:assert/strict";
import test from "node:test";
import { NOTES_SEED } from "../lib/content/notes-seed.ts";
import {
  CAREERS_SEED,
  CONFIDENTIAL_PROJECTS_SEED,
  PROJECTS_SEED,
  SITE_PROFILE_SEED,
} from "../lib/content/seed.ts";
import { buildLlmsFullText, buildLlmsSummaryText } from "../lib/llms.ts";

const SEED_CONTENT = {
  profile: SITE_PROFILE_SEED,
  projects: PROJECTS_SEED,
  confidentialProjects: CONFIDENTIAL_PROJECTS_SEED,
  careers: CAREERS_SEED,
};

test("buildLlmsSummaryText includes bilingual links, 8 architecture blueprints, and /llms-full.txt", () => {
  const txt = buildLlmsSummaryText(SEED_CONTENT, NOTES_SEED);
  assert.ok(txt.includes("https://bobogeng.com/id"));
  assert.ok(txt.includes("https://bobogeng.com/id/rss.xml"));
  assert.ok(txt.includes("https://bobogeng.com/llms-full.txt"));
  assert.ok(txt.includes("?lang=id"));
  assert.ok(txt.includes("## Interactive Architecture Blueprints (8 Systems)"));
  assert.ok(txt.includes("ARCH-ERP // MFLASH-19"));
  assert.ok(txt.includes("ARCH-AI // RAKIT-OS"));
  assert.ok(txt.includes("ARCH-APP // SAKINAHPLAN"));
});

test("buildLlmsFullText appends detailed blueprint nodes and full engineering note markdown", () => {
  const full = buildLlmsFullText(SEED_CONTENT, NOTES_SEED);
  assert.ok(full.length > buildLlmsSummaryText(SEED_CONTENT, NOTES_SEED).length + 5000);
  assert.ok(full.includes("## Detailed Architecture Blueprint Specifications"));
  assert.ok(full.includes("## Full Engineering Notes Archive"));
  for (const note of NOTES_SEED) {
    assert.ok(
      full.includes(`https://bobogeng.com/notes/${note.slug}`),
      `Missing note ${note.slug}`
    );
  }
});
