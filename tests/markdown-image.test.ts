import assert from "node:assert/strict";
import test from "node:test";
import { parseMarkdownBlocks } from "../lib/content/markdown-parser.ts";

test("parseMarkdownBlocks parses standalone HTTPS and root-relative images safely", () => {
  const md = [
    "Intro paragraph line.",
    "",
    "![ERP Topology](https://media.bobogeng.com/notes/erp/inline-1.webp)",
    "",
    "![Local Diagram](/projects/erp-front.webp)",
    "",
    "Closing paragraph.",
  ].join("\n");

  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks.length, 4);
  assert.deepEqual(blocks[0], { type: "p", content: "Intro paragraph line." });
  assert.deepEqual(blocks[1], {
    type: "img",
    alt: "ERP Topology",
    src: "https://media.bobogeng.com/notes/erp/inline-1.webp",
  });
  assert.deepEqual(blocks[2], {
    type: "img",
    alt: "Local Diagram",
    src: "/projects/erp-front.webp",
  });
  assert.deepEqual(blocks[3], { type: "p", content: "Closing paragraph." });
});

test("parseMarkdownBlocks rejects unsafe javascript: and data: image schemes", () => {
  const md = [
    "![xss](javascript:alert(1))",
    "",
    "![svg](data:image/svg+xml,<svg onload=alert(1)/>)",
  ].join("\n");

  const blocks = parseMarkdownBlocks(md);
  assert.equal(
    blocks.some((b) => b.type === "img"),
    false
  );
});
