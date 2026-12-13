import type { ReactNode } from "react";
import { RetroLinkIcon } from "@/components/icons/retro-ui-icons";
import { RetroCodeBlock } from "@/components/retro/retro-code-block";
import { ZoomableFigure } from "@/components/retro/zoomable-figure";
import {
  extractMarkdownHeadings,
  parseMarkdownBlocks,
  type MarkdownBlock,
  type MarkdownHeading,
} from "@/lib/content/markdown-parser";

export { extractMarkdownHeadings, parseMarkdownBlocks };
export type { MarkdownBlock, MarkdownHeading };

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

export function MarkdownArticle({ content }: { content: string }): React.JSX.Element {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="space-y-6">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "h2":
            return (
              <h2
                key={idx}
                id={block.id}
                className="border-border text-foreground font-display group/h2 mt-10 flex scroll-mt-24 items-baseline justify-between gap-3 border-b pb-2.5 text-2xl font-semibold tracking-[-0.015em] first:mt-0"
              >
                <span className="min-w-0">
                  <span aria-hidden="true" className="text-accent-orange mr-2 font-mono text-base">
                    {"//"}
                  </span>
                  {block.content}
                </span>
                {block.id ? (
                  <a
                    href={`#${block.id}`}
                    data-testid="heading-link-handle"
                    aria-label={`Direct link to ${block.content ?? "section"}`}
                    title={`#${block.id}`}
                    className="border-border bg-surface-deep text-muted-foreground hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex size-7 shrink-0 items-center justify-center border opacity-75 transition-colors outline-none group-hover/h2:opacity-100 focus-visible:opacity-100 focus-visible:ring-2"
                  >
                    <RetroLinkIcon className="size-3.5" />
                  </a>
                ) : null}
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

          case "img":
            return (
              <ZoomableFigure
                key={idx}
                src={block.src ?? ""}
                alt={block.alt || "Embedded engineering diagram"}
              />
            );

          case "code":
            return <RetroCodeBlock key={idx} code={block.content ?? ""} lang={block.lang} />;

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
