import type { ReactNode } from "react";
import { CodeCopyButton } from "@/components/notes/code-copy-button";

export interface MarkdownHeading {
  id: string;
  text: string;
}

interface MarkdownBlock {
  type: "h2" | "h3" | "p" | "code" | "ul" | "ol" | "quote";
  id?: string;
  lang?: string;
  content?: string;
  items?: string[];
}

function slugifyHeading(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "section";
}

function parseInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex =
    /(`[^`]+`|\*\*(?:`[^`]+`|[^*]|\*(?!\*))+\*\*|\[[^\]]+\]\((?:https?:\/\/[^)\s]+|\/[^)\s]*)\)|\*[^*\s](?:[^*]*[^*\s])?\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className="border-border bg-surface-raised text-accent-orange-hover border px-1.5 py-0.5 font-mono text-[13px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key++} className="text-foreground font-semibold">
          {parseInline(token.slice(2, -2))}
        </strong>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const external = href.startsWith("http");
        nodes.push(
          <a
            key={key++}
            href={href}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
            className="text-accent-orange decoration-accent-orange/45 hover:decoration-accent-orange underline underline-offset-4 transition-colors"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key++} className="text-foreground/95 italic">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function parseMarkdown(source: string): MarkdownBlock[] {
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
  return parseMarkdown(source)
    .filter((b): b is MarkdownBlock & { id: string; content: string } =>
      Boolean(b.type === "h2" && b.id && b.content)
    )
    .map((b) => ({ id: b.id, text: b.content }));
}

export function MarkdownArticle({ content }: { content: string }): React.JSX.Element {
  const blocks = parseMarkdown(content);

  return (
    <div className="space-y-6">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "h2":
            return (
              <h2
                key={idx}
                id={block.id}
                className="border-border text-foreground font-display mt-10 scroll-mt-24 border-b pb-2.5 text-2xl font-semibold tracking-[-0.015em] first:mt-0"
              >
                <span aria-hidden="true" className="text-accent-orange mr-2 font-mono text-base">
                  {"//"}
                </span>
                {block.content}
              </h2>
            );

          case "h3":
            return (
              <h3
                key={idx}
                className="text-foreground mt-7 font-mono text-sm font-semibold tracking-[0.04em] uppercase"
              >
                <span aria-hidden="true" className="text-accent-orange mr-2">
                  &gt;
                </span>
                {block.content}
              </h3>
            );

          case "code":
            return (
              <div
                key={idx}
                className="border-border-strong bg-surface-deep overflow-hidden border"
              >
                <div className="border-border retro-hatch-header flex items-center justify-between border-b px-3.5 py-1.5 font-mono text-[10.5px] uppercase">
                  <span className="text-foreground inline-flex items-center gap-2">
                    <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                    <span>
                      CODE {"//"} {block.lang}
                    </span>
                  </span>
                  <CodeCopyButton code={block.content ?? ""} />
                </div>
                <pre className="text-foreground overflow-x-auto p-4 font-mono text-[13px] leading-6">
                  <code>{block.content}</code>
                </pre>
              </div>
            );

          case "quote":
            return (
              <blockquote
                key={idx}
                className="border-accent-orange bg-surface-deep/80 text-foreground/95 border-l-2 px-4 py-3.5 text-[15px] leading-7"
              >
                {parseInline(block.content ?? "")}
              </blockquote>
            );

          case "ul":
            return (
              <ul key={idx} className="space-y-2.5 pl-1">
                {(block.items ?? []).map((item, j) => (
                  <li
                    key={j}
                    className="text-text-secondary flex items-start gap-2.5 text-[15px] leading-7"
                  >
                    <span
                      aria-hidden="true"
                      className="text-accent-orange mt-1 shrink-0 font-mono text-xs"
                    >
                      &gt;
                    </span>
                    <span>{parseInline(item)}</span>
                  </li>
                ))}
              </ul>
            );

          case "ol":
            return (
              <ol key={idx} className="space-y-2.5 pl-1">
                {(block.items ?? []).map((item, j) => (
                  <li
                    key={j}
                    className="text-text-secondary flex items-start gap-2.5 text-[15px] leading-7"
                  >
                    <span className="text-accent-orange mt-0.5 shrink-0 font-mono text-xs tabular-nums">
                      {String(j + 1).padStart(2, "0")}.
                    </span>
                    <span>{parseInline(item)}</span>
                  </li>
                ))}
              </ol>
            );

          default:
            return (
              <p key={idx} className="text-text-secondary text-[15.5px] leading-7.5">
                {parseInline(block.content ?? "")}
              </p>
            );
        }
      })}
    </div>
  );
}
