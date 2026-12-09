export interface MarkdownHeading {
  id: string;
  text: string;
}

export interface MarkdownBlock {
  type: "h2" | "h3" | "p" | "code" | "ul" | "ol" | "quote" | "img";
  id?: string;
  lang?: string;
  content?: string;
  items?: string[];
  src?: string;
  alt?: string;
}

const SAFE_IMAGE_LINE_RE = /^!\[([^\]]*)\]\(((?:https?:\/\/|\/)[^)\s]+)\)$/;

function slugifyHeading(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "section";
}

export function parseMarkdownBlocks(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  const usedIds = new Map<string, number>();
  let i = 0;

  const allocHeadingId = (text: string): string => {
    const base = slugifyHeading(text);
    const seen = usedIds.get(base) ?? 0;
    usedIds.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim() || "text";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", lang, content: codeLines.join("\n") });
      continue;
    }

    const imageMatch = SAFE_IMAGE_LINE_RE.exec(trimmed);
    if (imageMatch) {
      const [, alt, src] = imageMatch;
      blocks.push({ type: "img", alt: alt.trim(), src });
      i++;
      continue;
    }

    if (trimmed.startsWith("### ")) {
      blocks.push({ type: "h3", content: trimmed.slice(4).trim() });
      i++;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      const text = trimmed.slice(3).trim();
      blocks.push({ type: "h2", id: allocHeadingId(text), content: text });
      i++;
      continue;
    }

    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push({ type: "quote", content: quoteLines.join(" ") });
      continue;
    }

    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("* "))
      ) {
        items.push(lines[i].trim().slice(2).trim());
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(
          lines[i]
            .trim()
            .replace(/^\d+\.\s+/, "")
            .trim()
        );
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !SAFE_IMAGE_LINE_RE.test(lines[i].trim()) &&
      !lines[i].trim().startsWith("## ") &&
      !lines[i].trim().startsWith("### ") &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith("> ") &&
      !lines[i].trim().startsWith("- ") &&
      !lines[i].trim().startsWith("* ") &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "p", content: paraLines.join(" ") });
    }
  }

  return blocks;
}

export function extractMarkdownHeadings(source: string): MarkdownHeading[] {
  return parseMarkdownBlocks(source)
    .filter((b): b is MarkdownBlock & { id: string; content: string } =>
      Boolean(b.type === "h2" && b.id && b.content)
    )
    .map((b) => ({ id: b.id, text: b.content }));
}
