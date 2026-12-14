import type { EngineeringNote } from "@/lib/content/notes-seed";
import type { PortfolioProject } from "@/lib/content/schema";

/**
 * Curated factual relationships between published Engineering Notes and
 * production Portfolio Projects. Unmapped CMS notes automatically fall back
 * to tag & category overlap scoring so new articles cross-link cleanly.
 */
export const NOTE_PROJECT_LINKS: Readonly<Record<string, readonly string[]>> = {
  "odoo-19-multi-branch-automotive-erp": ["mflash-odoo-19-erp", "kasaba-kspps-saas"],
  "flutter-clean-architecture-bloc-offline-hris": ["sihris-platform", "sakinahplan"],
  "self-hosted-nextjs-16-docker-postgres-vps": [
    "rakit-ai-platform",
    "coding-folks-platform",
    "teskra-studio",
  ],
  "tauri-2-rust-multi-account-desktop-switcher": ["claude-switcher"],
  "unity-6-urp-webgl-action-roguelike-optimization": ["craftboard-heroes", "ketik-mancing"],
};

export interface AdjacentNotesResult {
  previous: EngineeringNote;
  next: EngineeringNote;
  index: number;
  total: number;
}

export function resolveAdjacentNotes(
  allNotes: readonly EngineeringNote[],
  currentSlug: string
): AdjacentNotesResult | null {
  if (allNotes.length < 2) return null;
  const idx = allNotes.findIndex((item) => item.slug === currentSlug);
  if (idx === -1) return null;

  const total = allNotes.length;
  const previous = allNotes[(idx - 1 + total) % total];
  const next = allNotes[(idx + 1) % total];
  return {
    previous,
    next,
    index: idx + 1,
    total,
  };
}

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function computeOverlapScore(note: EngineeringNote, project: PortfolioProject): number {
  let score = 0;
  if (normalizeToken(note.category) === normalizeToken(project.category)) {
    score += 3;
  }

  const projectTokens = new Set(project.techStack.map(normalizeToken).filter(Boolean));
  for (const tag of note.tags) {
    const norm = normalizeToken(tag);
    if (!norm) continue;
    if (projectTokens.has(norm)) {
      score += 2;
      continue;
    }
    for (const pTok of projectTokens) {
      if (pTok.includes(norm) || norm.includes(pTok)) {
        score += 1;
        break;
      }
    }
  }
  return score;
}

export function resolveRelatedProjectsForNote(
  note: EngineeringNote,
  projects: readonly PortfolioProject[],
  limit = 2
): PortfolioProject[] {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const picked: PortfolioProject[] = [];
  const seen = new Set<string>();

  const curated = NOTE_PROJECT_LINKS[note.slug] ?? [];
  for (const slug of curated) {
    const match = bySlug.get(slug);
    if (match && !seen.has(match.slug)) {
      picked.push(match);
      seen.add(match.slug);
      if (picked.length >= limit) return picked;
    }
  }

  const scored = projects
    .filter((p) => !seen.has(p.slug))
    .map((project) => ({ project, score: computeOverlapScore(note, project) }))
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score || a.project.sortOrder - b.project.sortOrder);

  for (const item of scored) {
    picked.push(item.project);
    if (picked.length >= limit) break;
  }

  return picked;
}

export function resolveRelatedNotesForProject(
  project: PortfolioProject,
  notes: readonly EngineeringNote[],
  limit = 2
): EngineeringNote[] {
  const picked: EngineeringNote[] = [];
  const seen = new Set<string>();

  for (const note of notes) {
    const linkedProjects = NOTE_PROJECT_LINKS[note.slug] ?? [];
    if (linkedProjects.includes(project.slug) && !seen.has(note.slug)) {
      picked.push(note);
      seen.add(note.slug);
      if (picked.length >= limit) return picked;
    }
  }

  const scored = notes
    .filter((n) => !seen.has(n.slug))
    .map((note) => ({ note, score: computeOverlapScore(note, project) }))
    .filter((item) => item.score >= 4)
    .sort((a, b) => b.score - a.score);

  for (const item of scored) {
    picked.push(item.note);
    if (picked.length >= limit) break;
  }

  return picked;
}
