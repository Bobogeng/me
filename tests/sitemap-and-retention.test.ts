import assert from "node:assert/strict";
import test from "node:test";
import { parseRetentionDays } from "../lib/admin/revision-retention.ts";
import { NOTES_SEED } from "../lib/content/notes-seed.ts";
import { PROJECTS_SEED, SITE_PROFILE_SEED } from "../lib/content/seed.ts";
import {
  buildSitemapEntries,
  collectProjectSitemapImages,
  resolveAbsoluteImageUrl,
} from "../lib/seo-sitemap.ts";

test("resolveAbsoluteImageUrl resolves site-relative and HTTPS URLs while rejecting unsafe schemes", () => {
  assert.equal(
    resolveAbsoluteImageUrl("/images/projects/sihris-front.webp"),
    "https://bobogeng.com/images/projects/sihris-front.webp"
  );
  assert.equal(
    resolveAbsoluteImageUrl("https://media.bobogeng.com/projects/sihris/front.webp"),
    "https://media.bobogeng.com/projects/sihris/front.webp"
  );
  assert.equal(resolveAbsoluteImageUrl("data:image/png;base64,abc"), null);
  assert.equal(resolveAbsoluteImageUrl("javascript:alert(1)"), null);
  assert.equal(resolveAbsoluteImageUrl("//evil.example/a.png"), null);
  assert.equal(resolveAbsoluteImageUrl(""), null);
});

test("collectProjectSitemapImages & buildSitemapEntries attach deduplicated HTTPS images and hreflang alternates", () => {
  for (const project of PROJECTS_SEED) {
    const imgs = collectProjectSitemapImages(project);
    assert.ok(imgs.length >= 1, `Expected at least 1 sitemap image for ${project.slug}`);
    assert.equal(new Set(imgs).size, imgs.length, `Duplicate sitemap images in ${project.slug}`);
    for (const url of imgs) {
      assert.ok(url.startsWith("https://"), `Expected absolute HTTPS image URL, got ${url}`);
    }
  }

  const entries = buildSitemapEntries({
    profile: SITE_PROFILE_SEED,
    projects: PROJECTS_SEED,
    notes: NOTES_SEED,
  });
  const home = entries.find((e) => e.url === "https://bobogeng.com");
  assert.ok(home);
  assert.ok(home.images && home.images.length >= 1);
  assert.equal(home.alternates?.languages?.id, "https://bobogeng.com/id");

  const sihris = entries.find((e) => e.url === "https://bobogeng.com/projects/sihris-platform");
  assert.ok(sihris);
  assert.ok(sihris.images && sihris.images.length >= 2);
});

test("parseRetentionDays clamps bounds safely between 30 and 365 days", () => {
  assert.equal(parseRetentionDays(undefined), 90);
  assert.equal(parseRetentionDays("invalid"), 90);
  assert.equal(parseRetentionDays("7"), 30);
  assert.equal(parseRetentionDays("90"), 90);
  assert.equal(parseRetentionDays("180"), 180);
  assert.equal(parseRetentionDays("9999"), 365);
});
