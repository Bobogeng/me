import assert from "node:assert/strict";
import test from "node:test";
import {
  CAREERS_SEED,
  CONFIDENTIAL_PROJECTS_SEED,
  PROJECTS_SEED,
  SITE_PROFILE_SEED,
} from "../lib/content/seed.ts";
import type { PortfolioContent } from "../lib/content/schema.ts";
import {
  generateLiveCvPdfBuffer,
  getCachedLiveCvPdf,
  invalidateCvPdfCache,
} from "../lib/cv-pdf.ts";

const SAMPLE_CONTENT: PortfolioContent = {
  profile: SITE_PROFILE_SEED,
  projects: PROJECTS_SEED.filter((p) => p.status === "published"),
  confidentialProjects: CONFIDENTIAL_PROJECTS_SEED.filter((c) => c.status === "published"),
  careers: CAREERS_SEED.filter((c) => c.status === "published"),
};

test("generateLiveCvPdfBuffer produces valid PDF bytes for both EN and ID locales", async () => {
  const enBytes = await generateLiveCvPdfBuffer(SAMPLE_CONTENT, "en");
  const idBytes = await generateLiveCvPdfBuffer(SAMPLE_CONTENT, "id");

  assert.equal(Buffer.from(enBytes.slice(0, 5)).toString("ascii"), "%PDF-");
  assert.equal(Buffer.from(idBytes.slice(0, 5)).toString("ascii"), "%PDF-");
  assert.ok(enBytes.length > 5000, `EN PDF unexpectedly small: ${enBytes.length}`);
  assert.ok(idBytes.length > 5000, `ID PDF unexpectedly small: ${idBytes.length}`);
});

test("getCachedLiveCvPdf returns MISS -> HIT and busts cleanly on invalidateCvPdfCache", async () => {
  invalidateCvPdfCache();

  const first = await getCachedLiveCvPdf(SAMPLE_CONTENT, "en");
  assert.equal(first.cacheStatus, "MISS");

  const second = await getCachedLiveCvPdf(SAMPLE_CONTENT, "en");
  assert.equal(second.cacheStatus, "HIT");
  assert.equal(second.bytes.length, first.bytes.length);

  // Different locale is cached independently
  const idFirst = await getCachedLiveCvPdf(SAMPLE_CONTENT, "id");
  assert.equal(idFirst.cacheStatus, "MISS");

  // CMS invalidation clears cache immediately
  invalidateCvPdfCache();
  const afterInvalidate = await getCachedLiveCvPdf(SAMPLE_CONTENT, "en");
  assert.equal(afterInvalidate.cacheStatus, "MISS");
});
