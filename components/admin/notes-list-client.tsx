"use client";

import { useMemo, useState } from "react";
import { Copy, ExternalLink, Link2, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import {
  buildUniqueOptions,
  NOTE_CATEGORY_OPTIONS,
  PUBLISH_STATUS_OPTIONS,
} from "@/components/admin/admin-types";
import { RetroActionMenu } from "@/components/retro/retro-action-menu";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { Link, useRouter } from "@/i18n/navigation";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";

const NOTES_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "publishedAt",
  defaultDir: "desc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["cat", "status", "tag"],
};

export function NotesListClient({
  initialNotes,
}: {
  initialNotes: readonly EngineeringNote[];
}): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.notes");
  const { showToast } = useAdminShell();
  const [notes, setNotes] = useState<EngineeringNote[]>([...initialNotes]);
  const [renderNowMs] = useState(() => Date.now());
  const [pendingDelete, setPendingDelete] = useState<EngineeringNote | null>(null);
  const [deleting, setDeleting] = useState(false);

  const table = useUrlTableState(NOTES_TABLE_DEFAULTS);

  const noteCatFilterOptions = useMemo<readonly RetroSelectOption[]>(
    () => [{ value: "", label: t("allTopics") }, ...NOTE_CATEGORY_OPTIONS],
    [t]
  );
  const noteStatusFilterOptions = useMemo<readonly RetroSelectOption[]>(
    () => [{ value: "", label: t("allStatuses") }, ...PUBLISH_STATUS_OPTIONS],
    [t]
  );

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

  const copyDraftPreviewLink = async (note: EngineeringNote): Promise<void> => {
    try {
      const res = await fetch("/api/admin/notes/preview-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: note.slug, ttlHours: 72 }),
      });
      const data = (await res.json()) as { ok?: boolean; enPath?: string; error?: string };
      if (!res.ok || !data.enPath) {
        showToast("err", data.error ?? "Failed to create draft preview link.");
        return;
      }
      await navigator.clipboard?.writeText(`${window.location.origin}${data.enPath}`);
      showToast("ok", `Copied 72h signed preview link for /notes/${note.slug}.`);
    } catch {
      showToast("err", "Failed to copy draft preview link.");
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
      setNotes((prev) => prev.filter((n) => n.id !== pendingDelete.id));
      showToast("ok", `Deleted note "${pendingDelete.title}".`);
      setPendingDelete(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const columns: readonly RetroTableColumn<EngineeringNote>[] = [
    {
      id: "title",
      header: t("colTitle"),
      sortable: true,
      renderCell: (note) => (
        <div className="max-w-[18rem] min-w-0 sm:max-w-[22rem] lg:max-w-[26rem]">
          <Link
            href={`/admin/notes/${encodeURIComponent(note.id)}`}
            className="text-foreground hover:text-accent-orange block truncate font-semibold transition-colors"
            title={note.title}
          >
            {note.title}
          </Link>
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
      header: t("colCategory"),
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
      header: t("colRead"),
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
      header: t("colStatus"),
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-28",
      renderCell: (note) => {
        const isScheduled =
          note.status === "published" &&
          Boolean(
            note.scheduledPublishAt && new Date(note.scheduledPublishAt).getTime() > renderNowMs
          );
        return (
          <span
            title={
              isScheduled && note.scheduledPublishAt
                ? `Scheduled: ${new Date(note.scheduledPublishAt).toLocaleString()}`
                : undefined
            }
            className={
              isScheduled
                ? "text-accent-orange font-mono text-[11px] whitespace-nowrap uppercase"
                : note.status === "published"
                  ? "text-status-positive font-mono text-[11px] whitespace-nowrap uppercase"
                  : "text-muted-foreground font-mono text-[11px] whitespace-nowrap uppercase"
            }
          >
            {isScheduled ? t("scheduledBadge") : note.status}
          </span>
        );
      },
    },
    {
      id: "publishedAt",
      header: t("colPublished"),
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
      header: t("colActions"),
      align: "right",
      widthClass: "w-28",
      renderCell: (note) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs">
          <Link
            href={`/admin/notes/${encodeURIComponent(note.id)}`}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 inline-flex h-8 items-center border px-2.5 text-[11px] uppercase transition-colors"
          >
            {t("btnEdit")}
          </Link>
          <RetroActionMenu
            label={`More actions for ${note.title}`}
            menuTitle="NOTE // ACTIONS"
            items={[
              {
                type: "link",
                id: "read",
                label: t("actionViewLive"),
                href: `/notes/${note.slug}`,
                external: true,
                icon: <ExternalLink className="size-3.5" />,
              },
              {
                type: "link",
                id: "edit",
                label: t("actionEdit"),
                href: `/admin/notes/${encodeURIComponent(note.id)}`,
                icon: <Pencil className="size-3.5" />,
              },
              {
                id: "copy-preview",
                label: t("copyPreviewLink"),
                icon: <Link2 className="size-3.5" />,
                onSelect: () => {
                  void copyDraftPreviewLink(note);
                },
              },
              {
                id: "copy-url",
                label: t("copyNoteUrl"),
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
                label: t("actionDelete"),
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
      <AdminPageHeader
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: t("title") }]}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <RetroButton href="/admin/notes/new" variant="primary" size="md">
            <span>+ {t("newButton")}</span>
          </RetroButton>
        }
      />

      <RetroDataTable
        ariaLabel="Admin engineering notes table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(n) => n.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder={t("searchPlaceholder")}
        filters={
          <>
            <RetroSelect
              value={table.state.filters.cat ?? ""}
              onValueChange={(v) => table.setFilter("cat", v)}
              options={noteCatFilterOptions}
              clearable
              menuTitle="FILTER // TOPIC"
              ariaLabel="Filter notes by topic"
              triggerClassName="w-40"
            />
            <RetroSelect
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={noteStatusFilterOptions}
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
                placeholder={t("tagFilterPlaceholder")}
                menuTitle="FILTER // TAGS"
                ariaLabel="Filter notes by tags"
              />
            </div>
          </>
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
              <Link
                href={`/admin/notes/${encodeURIComponent(note.id)}`}
                className="border-accent-orange/50 text-accent-orange inline-flex h-8 items-center border px-3 text-[11px] uppercase"
              >
                {t("btnEdit")}
              </Link>
              <RetroActionMenu
                label={`Actions for ${note.title}`}
                menuTitle="NOTE // ACTIONS"
                items={[
                  {
                    type: "link",
                    id: "read",
                    label: t("actionViewLive"),
                    href: `/notes/${note.slug}`,
                    external: true,
                    icon: <ExternalLink className="size-3.5" />,
                  },
                  {
                    id: "copy-url",
                    label: t("copyNoteUrl"),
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
                    label: t("actionDelete"),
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
        title={t("deleteTitle")}
        description={t("deleteDesc", { title: pendingDelete?.title ?? "" })}
        itemLabel={pendingDelete?.title}
        itemSublabel={pendingDelete ? `/notes/${pendingDelete.slug}` : undefined}
        requirePhrase="DELETE"
        confirmLabel={t("deleteConfirm")}
        busy={deleting}
        onConfirm={handleConfirmDeleteNote}
      />
    </div>
  );
}
