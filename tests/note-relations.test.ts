import assert from "node:assert/strict";
import test from "node:test";
import { NOTES_SEED, type EngineeringNote } from "../lib/content/notes-seed.ts";
import { PROJECTS_SEED } from "../lib/content/seed.ts";
import {
  resolveAdjacentNotes,
  resolveRelatedNotesForProject,
  resolveRelatedProjectsForNote,
} from "../lib/notes/relations.ts";

test("resolveAdjacentNotes wraps cleanly at boundaries and reports 1-based index", () => {
  const first = resolveAdjacentNotes(NOTES_SEED, NOTES_SEED[0].slug);
  assert.ok(first);
  assert.equal(first.index, 1);
  assert.equal(first.total, NOTES_SEED.length);
  assert.equal(first.previous.slug, NOTES_SEED[NOTES_SEED.length - 1].slug);
  assert.equal(first.next.slug, NOTES_SEED[1].slug);

  const last = resolveAdjacentNotes(NOTES_SEED, NOTES_SEED[NOTES_SEED.length - 1].slug);
  assert.ok(last);
  assert.equal(last.index, NOTES_SEED.length);
  assert.equal(last.next.slug, NOTES_SEED[0].slug);

  assert.equal(resolveAdjacentNotes([NOTES_SEED[0]], NOTES_SEED[0].slug), null);
});

test("resolveRelatedProjectsForNote maps every seeded note and supports dynamic CMS fallback", () => {
  for (const note of NOTES_SEED) {
    const related = resolveRelatedProjectsForNote(note, PROJECTS_SEED, 2);
    assert.ok(related.length >= 1, `Expected related project for note ${note.slug}`);
  }

  const odooNote = NOTES_SEED.find((n) => n.slug === "odoo-19-multi-branch-automotive-erp")!;
  const odooRelated = resolveRelatedProjectsForNote(odooNote, PROJECTS_SEED, 2);
  assert.equal(odooRelated[0].slug, "mflash-odoo-19-erp");

  const syntheticCmsNote: EngineeringNote = {
    ...odooNote,
    id: "note-synthetic",
    slug: "custom-pwa-canvas-optimization-guide",
    category: "Web",
    tags: ["Next.js", "PostgreSQL", "Cloudflare R2"],
  };
  const fallbackProjects = resolveRelatedProjectsForNote(syntheticCmsNote, PROJECTS_SEED, 2);
  assert.ok(fallbackProjects.length >= 1, "Expected tag-overlap fallback project for CMS note");
});

test("resolveRelatedNotesForProject links flagship projects back to their engineering notes", () => {
  const mflash = PROJECTS_SEED.find((p) => p.slug === "mflash-odoo-19-erp")!;
  const mflashNotes = resolveRelatedNotesForProject(mflash, NOTES_SEED, 2);
  assert.equal(mflashNotes[0]?.slug, "odoo-19-multi-branch-automotive-erp");

  const sihris = PROJECTS_SEED.find((p) => p.slug === "sihris-platform")!;
  const sihrisNotes = resolveRelatedNotesForProject(sihris, NOTES_SEED, 2);
  assert.equal(sihrisNotes[0]?.slug, "flutter-clean-architecture-bloc-offline-hris");

  const claude = PROJECTS_SEED.find((p) => p.slug === "claude-switcher")!;
  const claudeNotes = resolveRelatedNotesForProject(claude, NOTES_SEED, 2);
  assert.equal(claudeNotes[0]?.slug, "tauri-2-rust-multi-account-desktop-switcher");
});
