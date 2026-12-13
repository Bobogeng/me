import assert from "node:assert/strict";
import test from "node:test";
import { createDraftPreviewToken, verifyDraftPreviewToken } from "../lib/auth/preview-token.ts";
import { formatAllMarkdownCodeBlocks } from "../lib/content/markdown-format.ts";

test("draft preview tokens sign, verify, reject wrong slug, tampering, and expiry", () => {
  const secret = "unit-test-preview-secret-123";
  const nowMs = Date.UTC(2026, 11, 13, 12, 0, 0);

  const { token, expiresAt } = createDraftPreviewToken("odoo-19-multi-branch-automotive-erp", {
    ttlSeconds: 3600,
    nowMs,
    secret,
  });

  assert.equal(expiresAt, new Date(nowMs + 3600 * 1000).toISOString());

  const valid = verifyDraftPreviewToken(token, "odoo-19-multi-branch-automotive-erp", {
    nowMs: nowMs + 1800 * 1000,
    secret,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.expiresAt, expiresAt);

  // Wrong slug must fail
  assert.equal(
    verifyDraftPreviewToken(token, "other-note-slug", { nowMs: nowMs + 1000, secret }).valid,
    false
  );

  // Tampered signature must fail
  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(
    verifyDraftPreviewToken(tampered, "odoo-19-multi-branch-automotive-erp", {
      nowMs: nowMs + 1000,
      secret,
    }).valid,
    false
  );

  // Expired token must fail
  assert.equal(
    verifyDraftPreviewToken(token, "odoo-19-multi-branch-automotive-erp", {
      nowMs: nowMs + 3601 * 1000,
      secret,
    }).valid,
    false
  );
});

test("formatAllMarkdownCodeBlocks formats multiple fenced blocks while preserving prose", () => {
  const raw = [
    "## Intro",
    "",
    "Some explanation with `inline code`.",
    "",
    "```json",
    '{"ok":true,"count":2}',
    "```",
    "",
    "```sql",
    "select id, slug from notes where status = 'published';",
    "```",
    "",
    "> Takeaway line.",
  ].join("\n");

  const res = formatAllMarkdownCodeBlocks(raw);
  assert.equal(res.blockCount, 2);
  assert.equal(res.changedCount, 2);
  assert.match(res.markdown, /## Intro/);
  assert.match(res.markdown, /"ok": true/);
  assert.match(res.markdown, /SELECT id, slug FROM notes WHERE status = 'published';/);
  assert.match(res.markdown, /> Takeaway line\./);

  // Idempotent on second run
  const second = formatAllMarkdownCodeBlocks(res.markdown);
  assert.equal(second.blockCount, 2);
  assert.equal(second.changedCount, 0);
});
