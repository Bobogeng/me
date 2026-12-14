import assert from "node:assert/strict";
import test from "node:test";
import {
  getArchitectureBlueprint,
  hasArchitectureBlueprint,
} from "../lib/content/architecture-blueprints.ts";
import { buildBreadcrumbJsonLd, serializeJsonLd } from "../lib/seo.ts";

test("buildBreadcrumbJsonLd emits valid localized Schema.org BreadcrumbList for EN & ID", () => {
  const en = buildBreadcrumbJsonLd(
    [
      { name: "Home", path: "/" },
      { name: "Engineering Notes", path: "/notes" },
      { name: "Odoo 19 Guide", path: "/notes/odoo-19" },
    ],
    "en"
  );
  assert.equal(en["@type"], "BreadcrumbList");
  const enItems = en.itemListElement as Array<{ position: number; name: string; item: string }>;
  assert.equal(enItems.length, 3);
  assert.equal(enItems[0]?.position, 1);
  assert.match(enItems[0]?.item ?? "", /https:\/\/bobogeng\.com\/$/);
  assert.match(enItems[2]?.item ?? "", /\/notes\/odoo-19$/);

  const id = buildBreadcrumbJsonLd(
    [
      { name: "Beranda", path: "/" },
      { name: "Status <Live>", path: "/status" },
    ],
    "id"
  );
  const idItems = id.itemListElement as Array<{ position: number; name: string; item: string }>;
  assert.match(idItems[0]?.item ?? "", /\/id$/);
  assert.match(idItems[1]?.item ?? "", /\/id\/status$/);

  // serializeJsonLd must escape `<` to prevent script tag breakout
  const serialized = serializeJsonLd(id);
  assert.ok(!serialized.includes("<Live>"));
  assert.ok(serialized.includes("\\u003cLive>"));
});

test("interactive architecture blueprints cover all 8 flagship systems with bilingual nodes", () => {
  const expectedSlugs = [
    "mflash-odoo-19-erp",
    "sihris-platform",
    "claude-switcher",
    "craftboard-heroes",
    "bobogeng-platform",
    "kasaba-kspps-saas",
    "rakit-ai-platform",
    "sakinahplan",
  ];

  for (const slug of expectedSlugs) {
    assert.equal(hasArchitectureBlueprint(slug), true, `Missing blueprint for ${slug}`);
    const bp = getArchitectureBlueprint(slug);
    assert.ok(bp && bp.nodes.length >= 4, `Blueprint ${slug} should have >= 4 topology nodes`);
    assert.ok(
      bp.titleEn.length > 0 && bp.titleId.length > 0,
      `Blueprint ${slug} must be bilingual`
    );
    for (const node of bp.nodes) {
      assert.ok(node.detailEn.length > 10 && node.detailId.length > 10);
    }
  }
});
