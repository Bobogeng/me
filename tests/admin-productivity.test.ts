import assert from "node:assert/strict";
import test from "node:test";
import { buildInquiryReplyTemplate, type ReplyTemplateId } from "../lib/admin/inquiry-templates.ts";
import { classifyMediaUsage, selectOrphanMediaObjects } from "../lib/storage/media-audit.ts";
import type { StoredMediaObject } from "../lib/storage/r2.ts";

test("classifyMediaUsage & selectOrphanMediaObjects isolate unreferenced assets accurately", () => {
  const objects: StoredMediaObject[] = [
    {
      key: "projects/sihris/front-1.webp",
      url: "https://media.bobogeng.com/projects/sihris/front-1.webp",
      bytes: 42000,
      lastModified: "2026-12-10T00:00:00Z",
      storage: "r2",
      folder: "projects",
    },
    {
      key: "notes/odoo/inline-2.webp",
      url: "https://media.bobogeng.com/notes/odoo/inline-2.webp",
      bytes: 18500,
      lastModified: "2026-12-11T00:00:00Z",
      storage: "r2",
      folder: "notes",
    },
    {
      key: "library/old-draft-3.webp",
      url: "https://media.bobogeng.com/library/old-draft-3.webp",
      bytes: 91200,
      lastModified: "2026-12-12T00:00:00Z",
      storage: "r2",
      folder: "library",
    },
  ];

  const refs = [
    {
      label: "project:sihris-platform",
      haystack: '{"front":"https://media.bobogeng.com/projects/sihris/front-1.webp"}',
    },
    {
      label: "note:odoo-19-multi-branch-automotive-erp",
      haystack: "![diagram](notes/odoo/inline-2.webp)",
    },
  ];

  const audited = classifyMediaUsage(objects, refs);
  assert.equal(audited[0].inUse, true);
  assert.deepEqual(audited[0].usedBy, ["project:sihris-platform"]);
  assert.equal(audited[1].inUse, true);
  assert.deepEqual(audited[1].usedBy, ["note:odoo-19-multi-branch-automotive-erp"]);
  assert.equal(audited[2].inUse, false);
  assert.deepEqual(audited[2].usedBy, []);

  const { orphans, totalBytes } = selectOrphanMediaObjects(audited);
  assert.equal(orphans.length, 1);
  assert.equal(orphans[0].key, "library/old-draft-3.webp");
  assert.equal(totalBytes, 91200);
});

test("buildInquiryReplyTemplate generates personalized EN & ID templates across all presets", () => {
  const ctx = {
    ticketId: "INQ-2026-042",
    name: "Budi Santoso",
    projectType: "Odoo 19 Multi-Branch ERP",
  };

  assert.equal(buildInquiryReplyTemplate("custom", "en", ctx), null);
  assert.equal(buildInquiryReplyTemplate("custom", "id", ctx), null);

  const presets: Exclude<ReplyTemplateId, "custom">[] = [
    "discovery",
    "scope",
    "estimate",
    "availability",
    "politeDecline",
  ];

  for (const preset of presets) {
    for (const locale of ["en", "id"] as const) {
      const built = buildInquiryReplyTemplate(preset, locale, ctx);
      assert.ok(built, `Expected template output for ${preset} (${locale})`);
      assert.ok(built.subject.includes(ctx.ticketId), `Missing ticketId in ${preset} (${locale})`);
      assert.ok(built.body.includes(ctx.name), `Missing client name in ${preset} (${locale})`);
      assert.ok(
        built.body.includes(ctx.projectType),
        `Missing project type in ${preset} (${locale})`
      );
      assert.ok(built.body.length > 120);
    }
  }
});
