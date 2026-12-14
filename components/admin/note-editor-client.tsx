"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { CalendarClock, ExternalLink, Link2, Mail, Trash2, X } from "lucide-react";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import {
  buildUniqueOptions,
  NOTE_CATEGORY_OPTIONS,
  PUBLISH_STATUS_OPTIONS,
  uploadAdminMedia,
} from "@/components/admin/admin-types";
import { LiveEditSplitLayout, NoteLivePreview } from "@/components/admin/live-preview-pane";
import { MarkdownEditorToolbar } from "@/components/admin/markdown-editor-toolbar";
import { RevisionHistoryPanel } from "@/components/admin/revision-history-panel";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import { RetroInput, RetroSelect, RetroTextarea } from "@/components/retro/retro-form-controls";
import { RetroMediaDropzone } from "@/components/retro/retro-media-dropzone";
import { useRouter } from "@/i18n/navigation";
import type { EngineeringNote } from "@/lib/content/notes-seed";

function insertAtCursor(
  textarea: HTMLTextAreaElement | null,
  currentValue: string,
  snippet: string
): string {
  if (!textarea) {
    return `${currentValue.trimEnd()}\n\n${snippet}\n`;
  }
  const start = textarea.selectionStart ?? currentValue.length;
  const end = textarea.selectionEnd ?? currentValue.length;
  const prefix = currentValue.slice(0, start);
  const suffix = currentValue.slice(end);
  const leading = prefix.endsWith("\n\n") || prefix.length === 0 ? "" : "\n\n";
  const trailing = suffix.startsWith("\n\n") || suffix.length === 0 ? "\n" : "\n\n";
  return `${prefix}${leading}${snippet}${trailing}${suffix}`;
}

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalDateTimeInput(localVal: string): string | null {
  if (!localVal.trim()) return null;
  const d = new Date(localVal);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function NoteEditorClient({
  mode,
  initialNote,
  existingTags,
}: {
  mode: "create" | "edit";
  initialNote?: EngineeringNote;
  existingTags: readonly (readonly string[])[];
}): React.JSX.Element {
  const router = useRouter();
  const { showToast, r2Configured, confirmedSubscribers, emailConfigured } = useAdminShell();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const textareaIdRef = useRef<HTMLTextAreaElement>(null);

  const [saving, setSaving] = useState(false);
  const [renderNowMs] = useState(() => Date.now());
  const [copyingPreview, setCopyingPreview] = useState(false);
  const [confirmNotifyOpen, setConfirmNotifyOpen] = useState(false);
  const [notifying, setNotifying] = useState(false);
  const [showImageUploader, setShowImageUploader] = useState(false);
  const [inlineImgUrl, setInlineImgUrl] = useState("");
  const [inlineImgAlt, setInlineImgAlt] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [revRefreshKey, setRevRefreshKey] = useState(0);

  const [newNote, setNewNote] = useState({
    title: "",
    titleId: "",
    slug: "",
    category: "Infrastructure" as EngineeringNote["category"],
    status: "published" as "published" | "draft",
    scheduledPublishAt: null as string | null,
    excerpt: "",
    excerptId: "",
    tags: [] as string[],
    contentMd: "",
    contentMdId: "",
  });

  const [note, setNote] = useState<EngineeringNote | null>(initialNote ?? null);
  const [savedSnapshot, setSavedSnapshot] = useState<EngineeringNote | null>(initialNote ?? null);

  const tagSuggestions = useMemo(
    () =>
      buildUniqueOptions(existingTags, [
        "Odoo 19",
        "PostgreSQL",
        "Docker",
        "Flutter",
        "Next.js",
        "Cloudflare R2",
        "Unity 6",
        "Security",
      ]),
    [existingTags]
  );

  const isEditDirty = Boolean(
    mode === "edit" &&
    note &&
    savedSnapshot &&
    JSON.stringify(note) !== JSON.stringify(savedSnapshot)
  );

  const handleCreate = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newNote),
      });
      const data = (await res.json()) as { ok?: boolean; note?: EngineeringNote; error?: string };
      if (!res.ok || !data.note) {
        showToast("err", data.error ?? "Failed to create engineering note.");
        return;
      }
      showToast("ok", `Published note "${data.note.title}" to /notes.`);
      router.push(`/admin/notes/${encodeURIComponent(data.note.id)}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!note) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/notes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...note,
          expectedUpdatedAt: note.updatedAt,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; note?: EngineeringNote; error?: string };
      if (!res.ok || !data.note) {
        showToast("err", data.error ?? "Failed to update note.");
        return;
      }
      setNote(data.note);
      setSavedSnapshot(data.note);
      setRevRefreshKey((k) => k + 1);
      showToast("ok", `Saved "${data.note.title}" & revalidated /notes.`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleCopyPreviewLink = async (locale: "en" | "id" = "en"): Promise<void> => {
    if (!note) return;
    setCopyingPreview(true);
    try {
      const res = await fetch("/api/admin/notes/preview-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: note.slug, ttlHours: 72 }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        enPath?: string;
        idPath?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast("err", data.error ?? "Failed to generate signed draft preview link.");
        return;
      }
      const path = locale === "id" ? (data.idPath ?? data.enPath) : data.enPath;
      if (!path) return;
      const fullUrl = `${window.location.origin}${path}`;
      await navigator.clipboard?.writeText(fullUrl);
      showToast("ok", `Copied 72h signed ${locale.toUpperCase()} preview link.`);
    } catch {
      showToast("err", "Failed to generate draft preview link.");
    } finally {
      setCopyingPreview(false);
    }
  };

  const handleNotifySubscribers = async (): Promise<void> => {
    if (!note) return;
    setNotifying(true);
    try {
      const res = await fetch("/api/admin/notes/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId: note.id }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        total?: number;
        sent?: number;
        failed?: number;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error ?? "Failed to broadcast note to subscribers.");
        return;
      }
      setConfirmNotifyOpen(false);
      showToast(
        "ok",
        `Broadcast complete: ${data.sent ?? 0}/${data.total ?? 0} delivered${data.failed ? ` (${data.failed} failed)` : ""}.`
      );
      router.refresh();
    } finally {
      setNotifying(false);
    }
  };

  const handleFormatFeedback = ({
    blockCount,
    changedCount,
  }: {
    blockCount: number;
    changedCount: number;
  }): void => {
    if (blockCount === 0) {
      showToast("err", "No fenced ```code``` blocks found to format.");
      return;
    }
    if (changedCount === 0) {
      showToast("ok", `All ${blockCount} code block(s) already formatted cleanly.`);
      return;
    }
    showToast("ok", `Formatted ${changedCount} of ${blockCount} code block(s).`);
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!note) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/notes?id=${encodeURIComponent(note.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Failed to delete note.");
        return;
      }
      showToast("ok", `Deleted note "${note.title}".`);
      setConfirmDeleteOpen(false);
      router.push("/admin/notes");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  if (mode === "create" || !note) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Notes", href: "/admin/notes" },
            { label: "New Note" },
          ]}
          title="Compose Engineering Note"
          subtitle="Live Markdown rendering, auto-TOC, and inline R2 image upload"
          backHref="/admin/notes"
          backLabel="All Notes"
        />

        <LiveEditSplitLayout
          title="NEW ENGINEERING NOTE"
          subtitle="Markdown renders live on the right pane — switch EN | ID to preview bilingual copy"
          isDirty={Boolean(newNote.title || newNote.contentMd)}
          showLocaleToggle
          editor={
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <RetroInput
                  required
                  placeholder="Article title"
                  value={newNote.title}
                  onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                />
                <RetroInput
                  required
                  placeholder="article-slug-lowercase"
                  value={newNote.slug}
                  onChange={(e) => setNewNote({ ...newNote, slug: e.target.value })}
                  className="font-mono"
                />
                <RetroSelect
                  label="Category"
                  menuTitle="NOTE // CATEGORY"
                  value={newNote.category}
                  onValueChange={(v) =>
                    setNewNote({ ...newNote, category: v as EngineeringNote["category"] })
                  }
                  options={NOTE_CATEGORY_OPTIONS}
                />
                <RetroSelect
                  label="Publish Status"
                  menuTitle="NOTE // STATUS"
                  value={newNote.status}
                  onValueChange={(v) =>
                    setNewNote({ ...newNote, status: v as "published" | "draft" })
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                />
              </div>

              <div className="border-border bg-surface-deep/50 space-y-2 border p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-muted-foreground inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase">
                    <CalendarClock className="text-accent-orange size-3.5" aria-hidden="true" />
                    <span>Scheduled Auto-Publish (Optional)</span>
                  </label>
                  {newNote.scheduledPublishAt ? (
                    <button
                      type="button"
                      onClick={() => setNewNote({ ...newNote, scheduledPublishAt: null })}
                      className="text-muted-foreground hover:text-accent-orange inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] uppercase"
                    >
                      <X className="size-3" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  ) : null}
                </div>
                <RetroInput
                  type="datetime-local"
                  value={toLocalDateTimeInput(newNote.scheduledPublishAt)}
                  onChange={(e) =>
                    setNewNote({
                      ...newNote,
                      scheduledPublishAt: fromLocalDateTimeInput(e.target.value),
                    })
                  }
                  className="font-mono text-xs"
                />
                <p className="text-muted-foreground font-mono text-[10px]">
                  Leave blank to publish immediately. Future timestamps stay hidden on /notes &amp;
                  RSS until due.
                </p>
              </div>

              <RetroMultiCombobox
                label="Topic Tags"
                menuTitle="NOTE // TAGS"
                values={newNote.tags}
                onValuesChange={(tags) => setNewNote({ ...newNote, tags })}
                suggestions={tagSuggestions}
                creatable
                maxItems={8}
              />

              <RetroTextarea
                required
                rows={2}
                placeholder="Short excerpt for /notes card & SEO description..."
                value={newNote.excerpt}
                onChange={(e) => setNewNote({ ...newNote, excerpt: e.target.value })}
              />

              <div className="space-y-2">
                <label className="text-muted-foreground block font-mono text-[10.5px] uppercase">
                  Markdown Body (EN)
                </label>

                <MarkdownEditorToolbar
                  textareaRef={textareaRef}
                  value={newNote.contentMd}
                  onChange={(next) => setNewNote((prev) => ({ ...prev, contentMd: next }))}
                  onFormatFeedback={handleFormatFeedback}
                  showImageToggle
                  imageUploaderOpen={showImageUploader}
                  onToggleImageUploader={() => setShowImageUploader((p) => !p)}
                  label="English Markdown"
                />

                {showImageUploader ? (
                  <RetroMediaDropzone
                    compact
                    label="Inline Markdown Image"
                    slotLabel="NOTES // INLINE"
                    value={inlineImgUrl}
                    onChange={setInlineImgUrl}
                    altValue={inlineImgAlt}
                    onAltChange={setInlineImgAlt}
                    r2Configured={r2Configured}
                    onUploadFile={async (file) => {
                      const res = await uploadAdminMedia(file, newNote.slug || "note", "inline");
                      showToast("ok", `Inline image uploaded (${res.storage.toUpperCase()}).`);
                      return res;
                    }}
                    onInsertMarkdown={(snippet) => {
                      setNewNote((prev) => ({
                        ...prev,
                        contentMd: insertAtCursor(textareaRef.current, prev.contentMd, snippet),
                      }));
                      setInlineImgUrl("");
                      setInlineImgAlt("");
                      setShowImageUploader(false);
                      showToast("ok", "Inserted Markdown image at cursor.");
                    }}
                  />
                ) : null}

                <RetroTextarea
                  ref={textareaRef}
                  required
                  rows={14}
                  placeholder="Write Markdown body (## Headings, ```code blocks```, > callouts, ![alt](url))..."
                  value={newNote.contentMd}
                  onChange={(e) => setNewNote({ ...newNote, contentMd: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>

              <div className="border-border bg-surface-deep/65 space-y-3 border p-4">
                <p className="text-accent-orange font-mono text-[10.5px] uppercase">
                  BAHASA INDONESIA OVERRIDE (OPTIONAL)
                </p>
                <RetroInput
                  placeholder="Judul Bahasa Indonesia (opsional)..."
                  value={newNote.titleId}
                  onChange={(e) => setNewNote({ ...newNote, titleId: e.target.value })}
                />
                <RetroTextarea
                  rows={2}
                  placeholder="Ringkasan Bahasa Indonesia (opsional)..."
                  value={newNote.excerptId}
                  onChange={(e) => setNewNote({ ...newNote, excerptId: e.target.value })}
                />
                <MarkdownEditorToolbar
                  textareaRef={textareaIdRef}
                  value={newNote.contentMdId}
                  onChange={(next) => setNewNote((prev) => ({ ...prev, contentMdId: next }))}
                  onFormatFeedback={handleFormatFeedback}
                  label="Indonesian Markdown"
                />
                <RetroTextarea
                  ref={textareaIdRef}
                  rows={8}
                  placeholder="Isi Markdown Bahasa Indonesia (opsional)..."
                  value={newNote.contentMdId}
                  onChange={(e) => setNewNote({ ...newNote, contentMdId: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>

              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Publishing..." : "Publish Note"}</span>
              </RetroButton>
            </form>
          }
          renderPreview={({ locale }) => <NoteLivePreview note={newNote} locale={locale} />}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Notes", href: "/admin/notes" },
          { label: note.title },
        ]}
        title={note.title}
        subtitle={`/notes/${note.slug} · ${note.readingMinutes} min read · Updated ${new Date(note.updatedAt).toLocaleString()}`}
        backHref="/admin/notes"
        backLabel="All Notes"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={copyingPreview}
              onClick={() => void handleCopyPreviewLink("en")}
              className="border-accent-orange/50 bg-accent-orange/10 text-accent-orange hover:border-accent-orange hover:bg-accent-orange/18 inline-flex h-10 cursor-pointer items-center gap-1.5 border px-3 font-mono text-[11px] uppercase transition-colors disabled:opacity-50"
            >
              <Link2 className="size-3.5" aria-hidden="true" />
              <span>{copyingPreview ? "Signing..." : "Copy Preview (EN)"}</span>
            </button>
            <button
              type="button"
              disabled={copyingPreview}
              onClick={() => void handleCopyPreviewLink("id")}
              className="border-border-strong bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-10 cursor-pointer items-center gap-1.5 border px-3 font-mono text-[11px] uppercase transition-colors disabled:opacity-50"
            >
              <Link2 className="size-3.5" aria-hidden="true" />
              <span>Preview (ID)</span>
            </button>
            {note.status === "published" &&
            (!note.scheduledPublishAt ||
              new Date(note.scheduledPublishAt).getTime() <= renderNowMs) ? (
              <button
                type="button"
                disabled={notifying || !emailConfigured || confirmedSubscribers === 0}
                title={
                  !emailConfigured
                    ? "Configure RESEND_API_KEY first"
                    : confirmedSubscribers === 0
                      ? "No confirmed subscribers yet"
                      : `Email ${confirmedSubscribers} confirmed subscribers`
                }
                onClick={() => setConfirmNotifyOpen(true)}
                className="border-status-positive/50 bg-status-positive/10 text-status-positive hover:border-status-positive hover:bg-status-positive/20 inline-flex h-10 cursor-pointer items-center gap-1.5 border px-3 font-mono text-[11px] uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Mail className="size-3.5" aria-hidden="true" />
                <span>Notify Subscribers ({confirmedSubscribers})</span>
              </button>
            ) : null}
            <RetroButton href={`/notes/${note.slug}`} target="_blank" variant="secondary" size="md">
              <ExternalLink className="size-3.5" />
              <span>Read Live Note</span>
            </RetroButton>
          </div>
        }
      />

      <LiveEditSplitLayout
        title={`MARKDOWN EDITOR // /notes/${note.slug}`}
        subtitle="Real-time Markdown & Table of Contents preview — toggle EN | ID to verify translations"
        isDirty={isEditDirty}
        showLocaleToggle
        editor={
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Title
                </label>
                <RetroInput
                  value={note.title}
                  onChange={(e) => setNote({ ...note, title: e.target.value })}
                />
              </div>
              <RetroSelect
                label="Publish Status"
                value={note.status}
                onValueChange={(v) => setNote({ ...note, status: v as "published" | "draft" })}
                options={PUBLISH_STATUS_OPTIONS}
                menuTitle="NOTE // STATUS"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RetroSelect
                label="Category"
                value={note.category}
                onValueChange={(v) =>
                  setNote({ ...note, category: v as EngineeringNote["category"] })
                }
                options={NOTE_CATEGORY_OPTIONS}
                menuTitle="NOTE // CATEGORY"
              />
              <RetroMultiCombobox
                label="Topic Tags"
                menuTitle="NOTE // TAGS"
                values={note.tags}
                onValuesChange={(tags) => setNote({ ...note, tags })}
                suggestions={tagSuggestions}
                creatable
                maxItems={8}
              />
            </div>

            <div className="border-border bg-surface-deep/50 space-y-2 border p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-muted-foreground inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase">
                  <CalendarClock className="text-accent-orange size-3.5" aria-hidden="true" />
                  <span>Scheduled Auto-Publish (Optional)</span>
                </label>
                {note.scheduledPublishAt ? (
                  <button
                    type="button"
                    onClick={() => setNote({ ...note, scheduledPublishAt: null })}
                    className="text-muted-foreground hover:text-accent-orange inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] uppercase"
                  >
                    <X className="size-3" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                ) : null}
              </div>
              <RetroInput
                type="datetime-local"
                value={toLocalDateTimeInput(note.scheduledPublishAt)}
                onChange={(e) =>
                  setNote({
                    ...note,
                    scheduledPublishAt: fromLocalDateTimeInput(e.target.value),
                  })
                }
                className="font-mono text-xs"
              />
              {note.scheduledPublishAt &&
              new Date(note.scheduledPublishAt).getTime() > renderNowMs ? (
                <p className="text-accent-orange font-mono text-[10.5px] uppercase">
                  SCHEDULED // HIDDEN PUBLICLY UNTIL{" "}
                  {new Date(note.scheduledPublishAt).toLocaleString()}
                </p>
              ) : (
                <p className="text-muted-foreground font-mono text-[10px]">
                  Leave blank to publish immediately when status is Published.
                </p>
              )}
            </div>

            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                Excerpt
              </label>
              <RetroTextarea
                rows={2}
                value={note.excerpt}
                onChange={(e) => setNote({ ...note, excerpt: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-muted-foreground block font-mono text-[10.5px] uppercase">
                Markdown Body (EN)
              </label>

              <MarkdownEditorToolbar
                textareaRef={textareaRef}
                value={note.contentMd}
                onChange={(next) => setNote((prev) => (prev ? { ...prev, contentMd: next } : prev))}
                onFormatFeedback={handleFormatFeedback}
                showImageToggle
                imageUploaderOpen={showImageUploader}
                onToggleImageUploader={() => setShowImageUploader((p) => !p)}
                label="English Markdown"
              />

              {showImageUploader ? (
                <RetroMediaDropzone
                  compact
                  label="Inline Markdown Image"
                  slotLabel="NOTES // INLINE"
                  value={inlineImgUrl}
                  onChange={setInlineImgUrl}
                  altValue={inlineImgAlt}
                  onAltChange={setInlineImgAlt}
                  r2Configured={r2Configured}
                  onUploadFile={async (file) => {
                    const res = await uploadAdminMedia(file, note.slug, "inline");
                    showToast("ok", `Inline image uploaded (${res.storage.toUpperCase()}).`);
                    return res;
                  }}
                  onInsertMarkdown={(snippet) => {
                    setNote((prev) =>
                      prev
                        ? {
                            ...prev,
                            contentMd: insertAtCursor(textareaRef.current, prev.contentMd, snippet),
                          }
                        : prev
                    );
                    setInlineImgUrl("");
                    setInlineImgAlt("");
                    setShowImageUploader(false);
                    showToast("ok", "Inserted Markdown image at cursor.");
                  }}
                />
              ) : null}

              <RetroTextarea
                ref={textareaRef}
                rows={16}
                value={note.contentMd}
                onChange={(e) => setNote({ ...note, contentMd: e.target.value })}
                className="font-mono text-xs"
              />
            </div>

            <div className="border-border bg-surface-deep/65 space-y-3 border p-4">
              <p className="text-accent-orange font-mono text-[10.5px] uppercase">
                BAHASA INDONESIA OVERRIDE (OPTIONAL — KOSONGKAN UNTUK TERJEMAHAN BAWAAN)
              </p>
              <div>
                <label className="text-muted-foreground mb-1 block font-mono text-[10px] uppercase">
                  Title (ID)
                </label>
                <RetroInput
                  placeholder="Kosongkan untuk judul bawaan..."
                  value={note.titleId ?? ""}
                  onChange={(e) => setNote({ ...note, titleId: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1 block font-mono text-[10px] uppercase">
                  Excerpt (ID)
                </label>
                <RetroTextarea
                  rows={2}
                  placeholder="Kosongkan untuk ringkasan bawaan..."
                  value={note.excerptId ?? ""}
                  onChange={(e) => setNote({ ...note, excerptId: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-muted-foreground block font-mono text-[10px] uppercase">
                  Markdown Body (ID)
                </label>
                <MarkdownEditorToolbar
                  textareaRef={textareaIdRef}
                  value={note.contentMdId ?? ""}
                  onChange={(next) =>
                    setNote((prev) => (prev ? { ...prev, contentMdId: next } : prev))
                  }
                  onFormatFeedback={handleFormatFeedback}
                  label="Indonesian Markdown"
                />
                <RetroTextarea
                  ref={textareaIdRef}
                  rows={10}
                  placeholder="Kosongkan untuk isi artikel bahasa Indonesia bawaan..."
                  value={note.contentMdId ?? ""}
                  onChange={(e) => setNote({ ...note, contentMdId: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Save Note & Revalidate"}</span>
              </RetroButton>

              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex h-10 cursor-pointer items-center gap-1.5 border px-3 font-mono text-xs uppercase transition-colors"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Delete Note...</span>
              </button>
            </div>
          </form>
        }
        renderPreview={({ locale }) => <NoteLivePreview note={note} locale={locale} />}
      />

      <RevisionHistoryPanel entityType="note" entityId={note.id} refreshKey={revRefreshKey} />

      <RetroConfirmDialog
        open={confirmNotifyOpen}
        onOpenChange={setConfirmNotifyOpen}
        title="Broadcast Engineering Note to Subscribers?"
        description={`This sends a localized email announcement via Resend to ${confirmedSubscribers} confirmed subscriber(s), each with a 1-click RFC 8058 unsubscribe link.`}
        itemLabel={note.title}
        itemSublabel={`/notes/${note.slug} · ${confirmedSubscribers} confirmed recipient(s)`}
        requirePhrase="SEND"
        confirmLabel="Dispatch Broadcast"
        busy={notifying}
        onConfirm={handleNotifySubscribers}
      />

      <RetroConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete Engineering Note?"
        description="This permanently removes the article from PostgreSQL and revalidates /notes and /rss.xml. This cannot be undone."
        itemLabel={note.title}
        itemSublabel={`/notes/${note.slug}`}
        requirePhrase="DELETE"
        confirmLabel="Delete Permanently"
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
