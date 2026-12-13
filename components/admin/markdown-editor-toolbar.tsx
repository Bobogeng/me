"use client";

import { useState, type RefObject } from "react";
import {
  Bold,
  Code,
  FileCode2,
  Heading2,
  Heading3,
  ImagePlus,
  Link2,
  List,
  Quote,
  WandSparkles,
} from "lucide-react";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { formatAllMarkdownCodeBlocks } from "@/lib/content/markdown-format";

const CODE_LANG_OPTIONS: readonly RetroSelectOption[] = [
  { value: "typescript", label: "TypeScript", meta: "PRETTIER · 2SP" },
  { value: "python", label: "Python (Odoo)", meta: "PEP 8 · 4SP" },
  { value: "dart", label: "Dart / Flutter", meta: "DARTFMT · 2SP" },
  { value: "rust", label: "Rust / Tauri", meta: "RUSTFMT · 4SP" },
  { value: "csharp", label: "C# / Unity", meta: "DOTNET · 4SP" },
  { value: "sql", label: "PostgreSQL SQL", meta: "SQLFMT · 2SP" },
  { value: "bash", label: "Bash / Shell", meta: "SHFMT · 2SP" },
  { value: "yaml", label: "YAML / Docker", meta: "YAML · 2SP" },
  { value: "json", label: "JSON", meta: "JSON · 2SP" },
  { value: "dockerfile", label: "Dockerfile", meta: "DOCKER · 2SP" },
];

const CODE_STARTERS: Record<string, string> = {
  typescript: "export async function handler(): Promise<void> {\n  // Implementation\n}",
  python: "def check_branch_access(self):\n    return self.env.user.allowed_branch_ids",
  dart: "final class SyncState {\n  const SyncState(this.ready);\n  final bool ready;\n}",
  rust: "pub fn run() -> std::io::Result<()> {\n    Ok(())\n}",
  csharp: "public void OnTick(float deltaTime)\n{\n    // Frame update\n}",
  sql: "SELECT id, slug\nFROM notes\nWHERE status = 'published'\nORDER BY published_at DESC;",
  bash: '#!/usr/bin/env bash\nset -euo pipefail\necho "ready"',
  yaml: "services:\n  app:\n    image: node:22-slim",
  json: '{\n  "status": "ok"\n}',
  dockerfile: "FROM node:22-slim\nWORKDIR /app",
};

interface MarkdownEditorToolbarProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (nextValue: string) => void;
  onFormatFeedback?: (summary: { blockCount: number; changedCount: number }) => void;
  showImageToggle?: boolean;
  imageUploaderOpen?: boolean;
  onToggleImageUploader?: () => void;
  label?: string;
}

export function MarkdownEditorToolbar({
  textareaRef,
  value,
  onChange,
  onFormatFeedback,
  showImageToggle = false,
  imageUploaderOpen = false,
  onToggleImageUploader,
  label = "MARKDOWN",
}: MarkdownEditorToolbarProps): React.JSX.Element {
  const [codePickerOpen, setCodePickerOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState("typescript");

  const applySelectionTransform = (
    transform: (selected: string) => {
      text: string;
      selectStartOffset?: number;
      selectEndOffset?: number;
    }
  ): void => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const result = transform(selected);
    const next = `${value.slice(0, start)}${result.text}${value.slice(end)}`;
    onChange(next);

    if (el) {
      const nextStart = start + (result.selectStartOffset ?? result.text.length);
      const nextEnd = start + (result.selectEndOffset ?? result.text.length);
      window.requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(nextStart, nextEnd);
      });
    }
  };

  const insertBlockSnippet = (snippet: string): void => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const prefix = value.slice(0, start);
    const suffix = value.slice(end);
    const leading =
      prefix.length === 0 || prefix.endsWith("\n\n") ? "" : prefix.endsWith("\n") ? "\n" : "\n\n";
    const trailing =
      suffix.length === 0 || suffix.startsWith("\n\n")
        ? ""
        : suffix.startsWith("\n")
          ? "\n"
          : "\n\n";
    const next = `${prefix}${leading}${snippet}${trailing}${suffix}`;
    onChange(next);
    if (el) {
      const caret = (prefix + leading + snippet).length;
      window.requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(caret, caret);
      });
    }
  };

  const handleInsertCodeBlock = (): void => {
    const starter = CODE_STARTERS[selectedLang] ?? "// Code snippet";
    insertBlockSnippet(`\`\`\`${selectedLang}\n${starter}\n\`\`\``);
    setCodePickerOpen(false);
  };

  const handleAutoFormatCode = (): void => {
    const result = formatAllMarkdownCodeBlocks(value);
    if (result.markdown !== value) {
      onChange(result.markdown);
    }
    onFormatFeedback?.({
      blockCount: result.blockCount,
      changedCount: result.changedCount,
    });
  };

  const btnCls =
    "border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground focus-visible:ring-accent-orange inline-flex h-7 cursor-pointer items-center gap-1 border px-2 font-mono text-[10.5px] uppercase transition-colors outline-none focus-visible:ring-2";

  return (
    <div className="border-border bg-card/85 space-y-2 border p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-1"
          role="toolbar"
          aria-label={`${label} formatting toolbar`}
        >
          <button
            type="button"
            title="Section Heading (H2)"
            onClick={() =>
              applySelectionTransform((sel) => {
                const body = sel || "Section Heading";
                return {
                  text: `\n## ${body}\n`,
                  selectStartOffset: 4,
                  selectEndOffset: 4 + body.length,
                };
              })
            }
            className={btnCls}
          >
            <Heading2 className="size-3.5" aria-hidden="true" />
            <span>H2</span>
          </button>

          <button
            type="button"
            title="Subheading (H3)"
            onClick={() =>
              applySelectionTransform((sel) => {
                const body = sel || "Subheading";
                return {
                  text: `\n### ${body}\n`,
                  selectStartOffset: 5,
                  selectEndOffset: 5 + body.length,
                };
              })
            }
            className={btnCls}
          >
            <Heading3 className="size-3.5" aria-hidden="true" />
            <span>H3</span>
          </button>

          <button
            type="button"
            title="Bold"
            onClick={() =>
              applySelectionTransform((sel) => {
                const body = sel || "bold text";
                return {
                  text: `**${body}**`,
                  selectStartOffset: 2,
                  selectEndOffset: 2 + body.length,
                };
              })
            }
            className={btnCls}
          >
            <Bold className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Bold</span>
          </button>

          <button
            type="button"
            title="Inline Code"
            onClick={() =>
              applySelectionTransform((sel) => {
                const body = sel || "identifier";
                return {
                  text: `\`${body}\``,
                  selectStartOffset: 1,
                  selectEndOffset: 1 + body.length,
                };
              })
            }
            className={btnCls}
          >
            <Code className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Inline Code</span>
          </button>

          <button
            type="button"
            title="Callout Blockquote"
            onClick={() =>
              applySelectionTransform((sel) => {
                const body = sel || "**Takeaway:** Key production insight.";
                return {
                  text: `\n> ${body}\n`,
                  selectStartOffset: 3,
                  selectEndOffset: 3 + body.length,
                };
              })
            }
            className={btnCls}
          >
            <Quote className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Quote</span>
          </button>

          <button
            type="button"
            title="Bullet List"
            onClick={() =>
              applySelectionTransform((sel) => {
                const lines = (sel || "Item one\nItem two")
                  .split("\n")
                  .map((l) => (l.trimStart().startsWith("- ") ? l : `- ${l}`))
                  .join("\n");
                return { text: `\n${lines}\n` };
              })
            }
            className={btnCls}
          >
            <List className="size-3.5" aria-hidden="true" />
            <span className="sr-only">List</span>
          </button>

          <button
            type="button"
            title="Insert Link"
            onClick={() =>
              applySelectionTransform((sel) => {
                const text = sel || "reference label";
                return {
                  text: `[${text}](https://bobogeng.com)`,
                  selectStartOffset: text.length + 3,
                  selectEndOffset: text.length + 23,
                };
              })
            }
            className={btnCls}
          >
            <Link2 className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Link</span>
          </button>

          <button
            type="button"
            title="Insert Fenced Code Block"
            aria-expanded={codePickerOpen}
            onClick={() => setCodePickerOpen((prev) => !prev)}
            className={btnCls}
          >
            <FileCode2 className="text-accent-orange size-3.5" aria-hidden="true" />
            <span>Code</span>
          </button>

          <button
            type="button"
            title="Auto-format all fenced code blocks"
            onClick={handleAutoFormatCode}
            className="border-accent-orange/45 bg-accent-orange/10 text-accent-orange hover:border-accent-orange hover:bg-accent-orange/18 focus-visible:ring-accent-orange inline-flex h-7 cursor-pointer items-center gap-1 border px-2 font-mono text-[10.5px] uppercase transition-colors outline-none focus-visible:ring-2"
          >
            <WandSparkles className="size-3.5" aria-hidden="true" />
            <span>Format Code</span>
          </button>
        </div>

        {showImageToggle && onToggleImageUploader ? (
          <button
            type="button"
            onClick={onToggleImageUploader}
            className="border-border bg-surface-deep text-accent-orange hover:border-accent-orange inline-flex h-7 cursor-pointer items-center gap-1.5 border px-2.5 font-mono text-[10.5px] uppercase"
          >
            <ImagePlus className="size-3.5" aria-hidden="true" />
            <span>{imageUploaderOpen ? "Hide Image Tool" : "+ Insert Image"}</span>
          </button>
        ) : null}
      </div>

      {codePickerOpen ? (
        <div className="border-border bg-surface-deep flex flex-wrap items-end gap-2 border-t pt-2">
          <div className="min-w-[200px] flex-1">
            <RetroSelect
              label="Code Language"
              menuTitle="SNIPPET // LANGUAGE"
              value={selectedLang}
              onValueChange={setSelectedLang}
              options={CODE_LANG_OPTIONS}
            />
          </div>
          <button
            type="button"
            onClick={handleInsertCodeBlock}
            className="border-accent-orange bg-accent-orange text-background hover:bg-accent-orange/90 h-10 cursor-pointer border px-3 font-mono text-[11px] font-semibold uppercase"
          >
            Insert Block
          </button>
          <button
            type="button"
            onClick={() => setCodePickerOpen(false)}
            className="border-border text-muted-foreground hover:text-foreground h-10 cursor-pointer border px-3 font-mono text-[11px] uppercase"
          >
            Cancel
          </button>
        </div>
      ) : null}
    </div>
  );
}
