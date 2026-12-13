import { formatCodeBlock } from "./code-highlight.ts";

/**
 * Formats every fenced Markdown code block (` ```lang ... ``` `) in-place
 * using the built-in per-language formatter in `lib/content/code-highlight.ts`.
 * Preserves surrounding prose, headings, and fence info strings untouched.
 */
export function formatAllMarkdownCodeBlocks(markdown: string): {
  markdown: string;
  blockCount: number;
  changedCount: number;
} {
  const normalized = markdown.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const out: string[] = [];

  let i = 0;
  let blockCount = 0;
  let changedCount = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const openMatch = line.match(/^(\s*```)([^\n`]*)$/);
    if (!openMatch) {
      out.push(line);
      i++;
      continue;
    }

    const fencePrefix = openMatch[1];
    const infoString = openMatch[2].trim();
    const langToken = infoString.split(/\s+/)[0] || "text";
    const bodyLines: string[] = [];
    let j = i + 1;
    let closed = false;

    while (j < lines.length) {
      const candidate = lines[j] ?? "";
      if (/^\s*```\s*$/.test(candidate)) {
        closed = true;
        break;
      }
      bodyLines.push(candidate);
      j++;
    }

    if (!closed) {
      // Unterminated fence — leave untouched so we never corrupt half-typed Markdown
      out.push(line);
      i++;
      continue;
    }

    blockCount++;
    const rawBody = bodyLines.join("\n");
    const formatted = formatCodeBlock(rawBody, langToken);
    if (formatted !== rawBody) {
      changedCount++;
    }

    out.push(`${fencePrefix}${infoString}`);
    if (formatted.length > 0) {
      out.push(formatted);
    }
    out.push(lines[j] ?? "```");
    i = j + 1;
  }

  return {
    markdown: out.join("\n"),
    blockCount,
    changedCount,
  };
}
