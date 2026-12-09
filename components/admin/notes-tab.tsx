"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { Copy, ExternalLink, ImagePlus, Pencil, Trash2 } from "lucide-react";
import {
  buildUniqueOptions,
  NOTE_CATEGORY_OPTIONS,
  PUBLISH_STATUS_OPTIONS,
  uploadAdminMedia,
  type ShowToastFn,
} from "@/components/admin/admin-types";
import { LiveEditSplitLayout, NoteLivePreview } from "@/components/admin/live-preview-pane";
import { RetroActionMenu } from "@/components/retro/retro-action-menu";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import {
  RetroInput,
  RetroSelect,
  RetroTextarea,
  type RetroSelectOption,
} from "@/components/retro/retro-form-controls";
import { RetroMediaDropzone } from "@/components/retro/retro-media-dropzone";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import {
  updateUrlSearchParams,
  useUrlSearchString,
  useUrlTableState,
} from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";

const NOTES_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "publishedAt",
  defaultDir: "desc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["cat", "status", "tag"],
};

const NOTE_CAT_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All topics" },
  ...NOTE_CATEGORY_OPTIONS,
];

const NOTE_STATUS_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All statuses" },
  ...PUBLISH_STATUS_OPTIONS,
];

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

export function NotesTab({
  notes,
  onNotesChange,
  r2Configured,
  showToast,
}: {
  notes: readonly EngineeringNote[];
  onNotesChange: (updater: (prev: EngineeringNote[]) => EngineeringNote[]) => void;
  r2Configured: boolean;
  showToast: ShowToastFn;
}): React.JSX.Element {
  const urlSearch = useUrlSearchString();
  const table = useUrlTableState(NOTES_TABLE_DEFAULTS);

  const editParam = useMemo(() => new URLSearchParams(urlSearch).get("edit") ?? "", [urlSearch]);
  const sourceNote = useMemo(
    () =>
      editParam ? (notes.find((n) => n.id === editParam || n.slug === editParam) ?? null) : null,
    [editParam, notes]
  );

  const [draftNote, setDraftNote] = useState<EngineeringNote | null>(null);
  const editingNote =
    draftNote && sourceNote && draftNote.id === sourceNote.id ? draftNote : sourceNote;
  const isEditDirty = Boolean(
    draftNote &&
    sourceNote &&
    draftNote.id === sourceNote.id &&
    JSON.stringify(draftNote) !== JSON.stringify(sourceNote)
  );

  const [creatingNote, setCreatingNote] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<EngineeringNote | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [newNote, setNewNote] = useState({
    title: "",
    slug: "",
    category: "Infrastructure" as EngineeringNote["category"],
    status: "published" as "published" | "draft",
    excerpt: "",
    tags: [] as string[],
    contentMd: "",
  });

  // Inline Markdown Image Uploader state
  const [showCreateImageUploader, setShowCreateImageUploader] = useState(false);
  const [showEditImageUploader, setShowEditImageUploader] = useState(false);
  const [inlineImgUrl, setInlineImgUrl] = useState("");
  const [inlineImgAlt, setInlineImgAlt] = useState("");
  const createTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);

  const tagSuggestions = useMemo(
    () =>
      buildUniqueOptions(
        notes.map((n) => n.tags),
        [
          "Odoo 19",
          "PostgreSQL",
          "Docker",
          "Flutter",
          "Next.js",
          "Cloudflare R2",
          "Unity 6",
          "Security",
        ]
      ),
    [notes]
  );

  const selectedTagFilters = useMemo(
    () => (table.state.filters.tag ? table.state.filters.tag.split(",").filter(Boolean) : []),
    [table.state.filters.tag]
  );

  const queryResult = useMemo(
    () =>
      applyTableQuery(notes, table.state, {
        searchAccessor: (n) =>
          `${n.title} ${n.slug} ${n.category} ${n.excerpt} ${n.tags.join(" ")}`,
        filterPredicates: {
          cat: (n, v) => n.category === v,
          status: (n, v) => n.status === v,
          tag: (n, v) =>
            v
              .split(",")
              .filter(Boolean)
              .every((t) => n.tags.some((nt) => nt.toLowerCase() === t.toLowerCase())),
        },
        sortAccessors: {
          title: (n) => n.title,
          category: (n) => n.category,
          readingMinutes: (n) => n.readingMinutes,
          status: (n) => n.status,
          publishedAt: (n) => new Date(n.publishedAt).getTime(),
        },
      }),
    [notes, table.state]
  );

  const activeFilters: ActiveFilterChip[] = [];
  if (table.state.filters.cat) {
    activeFilters.push({
      key: "cat",
      label: `TOPIC: ${table.state.filters.cat}`,
      onClear: () => table.clearFilter("cat"),
    });
  }
  if (table.state.filters.status) {
    activeFilters.push({
      key: "status",
      label: `STATUS: ${table.state.filters.status.toUpperCase()}`,
      onClear: () => table.clearFilter("status"),
    });
  }
  if (selectedTagFilters.length > 0) {
    activeFilters.push({
      key: "tag",
      label: `TAGS: ${selectedTagFilters.join(" + ")}`,
      onClear: () => table.clearFilter("tag"),
    });
  }

  const openEditor = (note: EngineeringNote) => {
    setCreatingNote(false);
    setDraftNote(note);
    setShowEditImageUploader(false);
    updateUrlSearchParams((params) => params.set("edit", note.id));
  };

  const closeEditor = () => {
    setDraftNote(null);
    setShowEditImageUploader(false);
    updateUrlSearchParams((params) => params.delete("edit"));
  };

  const patchEditing = (updater: (cur: EngineeringNote) => EngineeringNote) => {
    if (!editingNote) return;
    setDraftNote(updater(editingNote));
  };

  const handleCreateNote = async (e: FormEvent): Promise<void> => {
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
      onNotesChange((prev) => [data.note!, ...prev]);
      setCreatingNote(false);
      setShowCreateImageUploader(false);
      setNewNote({
        title: "",
        slug: "",
        category: "Infrastructure",
        status: "published",
        excerpt: "",
        tags: [],
        contentMd: "",
      });
      showToast("ok", `Published note "${data.note.title}" to /notes.`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNote = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!editingNote) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/notes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editingNote,
          expectedUpdatedAt: editingNote.updatedAt,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; note?: EngineeringNote; error?: string };
      if (!res.ok || !data.note) {
        showToast("err", data.error ?? "Failed to update note.");
        return;
      }
      onNotesChange((prev) => prev.map((n) => (n.id === data.note!.id ? data.note! : n)));
      closeEditor();
      showToast("ok", `Saved "${data.note.title}" & revalidated /notes.`);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteNote = async (): Promise<void> => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/notes?id=${encodeURIComponent(pendingDelete.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Failed to delete note.");
        return;
      }
      if (editingNote?.id === pendingDelete.id) closeEditor();
      onNotesChange((prev) => prev.filter((n) => n.id !== pendingDelete.id));
      showToast("ok", `Deleted note "${pendingDelete.title}".`);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns: readonly RetroTableColumn<EngineeringNote>[] = [
    {
      id: "title",
      header: "Engineering Note",
      sortable: true,
      renderCell: (note) => (
        <div className="max-w-[18rem] min-w-0 sm:max-w-[22rem] lg:max-w-[26rem]">
          <p className="text-foreground truncate font-semibold" title={note.title}>
            {note.title}
          </p>
          <p
            className="text-muted-foreground truncate font-mono text-[11px]"
            title={`/notes/${note.slug}`}
          >
            /notes/{note.slug}
          </p>
        </div>
      ),
    },
    {
      id: "category",
      header: "Topic",
      sortable: true,
      widthClass: "w-32",
      renderCell: (note) => (
        <span className="border-border text-accent-orange inline-block border px-2 py-0.5 font-mono text-[10.5px] whitespace-nowrap uppercase">
          {note.category}
        </span>
      ),
    },
    {
      id: "readingMinutes",
      header: "Read",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-20",
      renderCell: (note) => (
        <span className="text-muted-foreground font-mono text-xs whitespace-nowrap tabular-nums">
          {note.readingMinutes} min
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-24",
      renderCell: (note) => (
        <span
          className={
            note.status === "published"
              ? "text-status-positive font-mono text-[11px] whitespace-nowrap uppercase"
              : "text-muted-foreground font-mono text-[11px] whitespace-nowrap uppercase"
          }
        >
          {note.status}
        </span>
      ),
    },
    {
      id: "publishedAt",
      header: "Published",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-28",
      renderCell: (note) => (
        <span className="text-muted-foreground font-mono text-[11px] whitespace-nowrap tabular-nums">
          {new Date(note.publishedAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      widthClass: "w-28",
      renderCell: (note) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => openEditor(note)}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 h-8 cursor-pointer border px-2.5 text-[11px] uppercase transition-colors"
          >
            EDIT
          </button>
          <RetroActionMenu
            label={`More actions for ${note.title}`}
            menuTitle="NOTE // ACTIONS"
            items={[
              {
                type: "link",
                id: "read",
                label: "Read Live Note",
                href: `/notes/${note.slug}`,
                external: true,
                icon: <ExternalLink className="size-3.5" />,
              },
              {
                id: "edit",
                label: "Edit Markdown",
                icon: <Pencil className="size-3.5" />,
                onSelect: () => openEditor(note),
              },
              {
                id: "copy-url",
                label: "Copy Note URL",
                icon: <Copy className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(
                    `${window.location.origin}/notes/${note.slug}`
                  );
                  showToast("ok", `Copied /notes/${note.slug} URL.`);
                },
              },
              { type: "separator", id: "sep-danger" },
              {
                id: "delete",
                label: "Delete Note...",
                tone: "danger",
                icon: <Trash2 className="size-3.5" />,
                onSelect: () => setPendingDelete(note),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Create Note Split-Pane Editor */}
      {creatingNote ? (
        <LiveEditSplitLayout
          title="NEW ENGINEERING NOTE"
          subtitle="Live Markdown & auto-TOC preview on the right"
          isDirty={Boolean(newNote.title || newNote.contentMd)}
          showLocaleToggle={false}
          onCancel={() => setCreatingNote(false)}
          editor={
            <form onSubmit={handleCreateNote} className="space-y-4">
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
                <div className="flex items-center justify-between gap-2">
                  <label className="text-muted-foreground font-mono text-[10.5px] uppercase">
                    Markdown Body
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCreateImageUploader((p) => !p)}
                    className="border-border bg-surface-deep text-accent-orange hover:border-accent-orange inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 font-mono text-[10.5px] uppercase"
                  >
                    <ImagePlus className="size-3.5" aria-hidden="true" />
                    <span>{showCreateImageUploader ? "Hide Image Tool" : "+ Insert Image"}</span>
                  </button>
                </div>

                {showCreateImageUploader ? (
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
                        contentMd: insertAtCursor(
                          createTextareaRef.current,
                          prev.contentMd,
                          snippet
                        ),
                      }));
                      setInlineImgUrl("");
                      setInlineImgAlt("");
                      setShowCreateImageUploader(false);
                      showToast("ok", "Inserted Markdown image at cursor.");
                    }}
                  />
                ) : null}

                <RetroTextarea
                  ref={createTextareaRef}
                  required
                  rows={12}
                  placeholder="Write Markdown body (## Headings, ```code blocks```, > callouts, ![alt](url))..."
                  value={newNote.contentMd}
                  onChange={(e) => setNewNote({ ...newNote, contentMd: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>

              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Publishing..." : "Publish Note"}</span>
              </RetroButton>
            </form>
          }
          renderPreview={() => <NoteLivePreview note={newNote} />}
        />
      ) : null}

      {/* Edit Existing Note Split-Pane Editor */}
      {editingNote ? (
        <LiveEditSplitLayout
          title={`EDITING NOTE // /notes/${editingNote.slug}`}
          subtitle={`Deep-link: /admin?tab=notes&edit=${editingNote.id}`}
          isDirty={isEditDirty}
          showLocaleToggle={false}
          onCancel={closeEditor}
          editor={
            <form onSubmit={handleSaveNote} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Title
                  </label>
                  <RetroInput
                    value={editingNote.title}
                    onChange={(e) => patchEditing((n) => ({ ...n, title: e.target.value }))}
                  />
                </div>
                <RetroSelect
                  label="Publish Status"
                  value={editingNote.status}
                  onValueChange={(v) =>
                    patchEditing((n) => ({ ...n, status: v as "published" | "draft" }))
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                  menuTitle="NOTE // STATUS"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <RetroSelect
                  label="Category"
                  value={editingNote.category}
                  onValueChange={(v) =>
                    patchEditing((n) => ({
                      ...n,
                      category: v as EngineeringNote["category"],
                    }))
                  }
                  options={NOTE_CATEGORY_OPTIONS}
                  menuTitle="NOTE // CATEGORY"
                />
                <RetroMultiCombobox
                  label="Topic Tags"
                  menuTitle="NOTE // TAGS"
                  values={editingNote.tags}
                  onValuesChange={(tags) => patchEditing((n) => ({ ...n, tags }))}
                  suggestions={tagSuggestions}
                  creatable
                  maxItems={8}
                />
              </div>

              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Excerpt
                </label>
                <RetroTextarea
                  rows={2}
                  value={editingNote.excerpt}
                  onChange={(e) => patchEditing((n) => ({ ...n, excerpt: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-muted-foreground font-mono text-[10.5px] uppercase">
                    Markdown Body
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowEditImageUploader((p) => !p)}
                    className="border-border bg-surface-deep text-accent-orange hover:border-accent-orange inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 font-mono text-[10.5px] uppercase"
                  >
                    <ImagePlus className="size-3.5" aria-hidden="true" />
                    <span>{showEditImageUploader ? "Hide Image Tool" : "+ Insert Image"}</span>
                  </button>
                </div>

                {showEditImageUploader ? (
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
                      const res = await uploadAdminMedia(file, editingNote.slug, "inline");
                      showToast("ok", `Inline image uploaded (${res.storage.toUpperCase()}).`);
                      return res;
                    }}
                    onInsertMarkdown={(snippet) => {
                      patchEditing((n) => ({
                        ...n,
                        contentMd: insertAtCursor(editTextareaRef.current, n.contentMd, snippet),
                      }));
                      setInlineImgUrl("");
                      setInlineImgAlt("");
                      setShowEditImageUploader(false);
                      showToast("ok", "Inserted Markdown image at cursor.");
                    }}
                  />
                ) : null}

                <RetroTextarea
                  ref={editTextareaRef}
                  rows={14}
                  value={editingNote.contentMd}
                  onChange={(e) => patchEditing((n) => ({ ...n, contentMd: e.target.value }))}
                  className="font-mono text-xs"
                />
              </div>

              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Save Note & Revalidate"}</span>
              </RetroButton>
            </form>
          }
          renderPreview={() => <NoteLivePreview note={editingNote} />}
        />
      ) : null}

      {/* Engineering Notes Data Table */}
      <RetroDataTable
        ariaLabel="Admin engineering notes table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(n) => n.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search note title, slug, excerpt, or tags..."
        filters={
          <>
            <RetroSelect
              value={table.state.filters.cat ?? ""}
              onValueChange={(v) => table.setFilter("cat", v)}
              options={NOTE_CAT_FILTER_OPTIONS}
              clearable
              menuTitle="FILTER // TOPIC"
              ariaLabel="Filter notes by topic"
              triggerClassName="w-40"
            />
            <RetroSelect
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={NOTE_STATUS_FILTER_OPTIONS}
              searchable={false}
              menuTitle="FILTER // STATUS"
              ariaLabel="Filter notes by status"
              triggerClassName="w-36"
            />
            <div className="min-w-[14rem]">
              <RetroMultiCombobox
                values={selectedTagFilters}
                onValuesChange={(vals) => table.setFilter("tag", vals.join(","))}
                suggestions={tagSuggestions}
                creatable={false}
                maxItems={4}
                placeholder="Filter tags..."
                menuTitle="FILTER // TAGS"
                ariaLabel="Filter notes by tags"
              />
            </div>
          </>
        }
        toolbarActions={
          <RetroButton
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              closeEditor();
              setCreatingNote((p) => !p);
            }}
          >
            <span>{creatingNote ? "Close Editor" : "+ New Engineering Note"}</span>
          </RetroButton>
        }
        activeFilters={activeFilters}
        onResetAll={table.resetAll}
        sortBy={table.state.sort}
        sortDir={table.state.dir}
        onSortChange={table.toggleSortColumn}
        page={queryResult.safePage}
        pageSize={table.state.size}
        totalFiltered={queryResult.totalFiltered}
        totalAll={queryResult.totalAll}
        onPageChange={table.setPage}
        onPageSizeChange={table.setSize}
        renderMobileCard={(note) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-accent-orange uppercase">{note.category}</span>
              <span className="text-status-positive uppercase">
                {note.status} · {note.readingMinutes}m
              </span>
            </div>
            <p className="text-foreground truncate text-sm font-semibold" title={note.title}>
              {note.title}
            </p>
            <p
              className="text-muted-foreground truncate font-mono text-[11px]"
              title={`/notes/${note.slug}`}
            >
              /notes/{note.slug}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1 font-mono text-xs">
              <button
                type="button"
                onClick={() => openEditor(note)}
                className="border-accent-orange/50 text-accent-orange h-8 border px-3 text-[11px] uppercase"
              >
                EDIT
              </button>
              <RetroActionMenu
                label={`Actions for ${note.title}`}
                menuTitle="NOTE // ACTIONS"
                items={[
                  {
                    type: "link",
                    id: "read",
                    label: "Read Live Note",
                    href: `/notes/${note.slug}`,
                    external: true,
                    icon: <ExternalLink className="size-3.5" />,
                  },
                  {
                    id: "copy-url",
                    label: "Copy Note URL",
                    icon: <Copy className="size-3.5" />,
                    onSelect: () => {
                      void navigator.clipboard?.writeText(
                        `${window.location.origin}/notes/${note.slug}`
                      );
                      showToast("ok", `Copied /notes/${note.slug} URL.`);
                    },
                  },
                  { type: "separator", id: "sep-danger" },
                  {
                    id: "delete",
                    label: "Delete Note...",
                    tone: "danger",
                    icon: <Trash2 className="size-3.5" />,
                    onSelect: () => setPendingDelete(note),
                  },
                ]}
              />
            </div>
          </div>
        )}
      />

      <RetroConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete Engineering Note?"
        description="This permanently removes the article from PostgreSQL and revalidates /notes and /rss.xml. This cannot be undone."
        itemLabel={pendingDelete?.title}
        itemSublabel={pendingDelete ? `/notes/${pendingDelete.slug}` : undefined}
        requirePhrase="DELETE"
        confirmLabel="Delete Permanently"
        busy={deleting}
        onConfirm={handleConfirmDeleteNote}
      />
    </div>
  );
}
