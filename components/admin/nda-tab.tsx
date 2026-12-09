"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Copy, Link2, Pencil } from "lucide-react";
import {
  buildUniqueOptions,
  CORE_TECH_VOCABULARY,
  PUBLISH_STATUS_OPTIONS,
  type ShowToastFn,
} from "@/components/admin/admin-types";
import { LiveEditSplitLayout, NdaLivePreview } from "@/components/admin/live-preview-pane";
import { RetroActionMenu } from "@/components/retro/retro-action-menu";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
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
import type { ConfidentialProject } from "@/lib/content/schema";
import {
  updateUrlSearchParams,
  useUrlSearchString,
  useUrlTableState,
} from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";

const NDA_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "sortOrder",
  defaultDir: "asc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["sector", "status"],
};

const STATUS_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All statuses" },
  ...PUBLISH_STATUS_OPTIONS,
];

export function NdaTab({
  ndaList,
  onNdaListChange,
  showToast,
}: {
  ndaList: readonly ConfidentialProject[];
  onNdaListChange: (updater: (prev: ConfidentialProject[]) => ConfidentialProject[]) => void;
  showToast: ShowToastFn;
}): React.JSX.Element {
  const urlSearch = useUrlSearchString();
  const table = useUrlTableState(NDA_TABLE_DEFAULTS);

  const editParam = useMemo(() => new URLSearchParams(urlSearch).get("edit") ?? "", [urlSearch]);
  const sourceItem = useMemo(
    () =>
      editParam ? (ndaList.find((x) => x.id === editParam || x.slug === editParam) ?? null) : null,
    [editParam, ndaList]
  );

  const [draftItem, setDraftItem] = useState<ConfidentialProject | null>(null);
  const editingNda =
    draftItem && sourceItem && draftItem.id === sourceItem.id ? draftItem : sourceItem;
  const isEditDirty = Boolean(
    draftItem &&
    sourceItem &&
    draftItem.id === sourceItem.id &&
    JSON.stringify(draftItem) !== JSON.stringify(sourceItem)
  );

  const [creatingNda, setCreatingNda] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newNda, setNewNda] = useState({
    title: "",
    sector: "",
    year: "2026",
    summary: "",
    techStack: [] as string[],
  });

  const sectorOptions = useMemo<RetroSelectOption[]>(() => {
    const uniq = Array.from(new Set(ndaList.map((i) => i.sector.trim()).filter(Boolean))).sort();
    return [{ value: "", label: "All sectors" }, ...uniq.map((s) => ({ value: s, label: s }))];
  }, [ndaList]);

  const techSuggestions = useMemo(
    () =>
      buildUniqueOptions(
        ndaList.map((x) => x.techStack),
        CORE_TECH_VOCABULARY
      ),
    [ndaList]
  );

  const queryResult = useMemo(
    () =>
      applyTableQuery(ndaList, table.state, {
        searchAccessor: (i) =>
          `${i.title} ${i.sector} ${i.year} ${i.summary} ${i.techStack.join(" ")}`,
        filterPredicates: {
          sector: (i, v) => i.sector === v,
          status: (i, v) => i.status === v,
        },
        sortAccessors: {
          sortOrder: (i) => i.sortOrder,
          title: (i) => i.title,
          sector: (i) => i.sector,
          year: (i) => i.year,
          status: (i) => i.status,
        },
      }),
    [ndaList, table.state]
  );

  const activeFilters: ActiveFilterChip[] = [];
  if (table.state.filters.sector) {
    activeFilters.push({
      key: "sector",
      label: `SECTOR: ${table.state.filters.sector}`,
      onClear: () => table.clearFilter("sector"),
    });
  }
  if (table.state.filters.status) {
    activeFilters.push({
      key: "status",
      label: `STATUS: ${table.state.filters.status.toUpperCase()}`,
      onClear: () => table.clearFilter("status"),
    });
  }

  const openEditor = (item: ConfidentialProject) => {
    setCreatingNda(false);
    setDraftItem(item);
    updateUrlSearchParams((params) => params.set("edit", item.id));
  };

  const closeEditor = () => {
    setDraftItem(null);
    updateUrlSearchParams((params) => params.delete("edit"));
  };

  const patchEditing = (updater: (cur: ConfidentialProject) => ConfidentialProject) => {
    if (!editingNda) return;
    setDraftItem(updater(editingNda));
  };

  const handleCreateNda = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/confidential", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newNda),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: ConfidentialProject;
        error?: string;
      };
      if (!res.ok || !data.item) {
        showToast("err", data.error ?? "Failed to add NDA dossier.");
        return;
      }
      onNdaListChange((prev) => [...prev, data.item!]);
      setCreatingNda(false);
      setNewNda({ title: "", sector: "", year: "2026", summary: "", techStack: [] });
      showToast("ok", `Added NDA dossier "${data.item.title}".`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNda = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!editingNda) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/confidential", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingNda),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: ConfidentialProject;
        error?: string;
      };
      if (!res.ok || !data.item) {
        showToast("err", data.error ?? "Failed to update NDA entry.");
        return;
      }
      onNdaListChange((prev) => prev.map((x) => (x.id === data.item!.id ? data.item! : x)));
      closeEditor();
      showToast("ok", `Updated NDA dossier "${data.item.title}".`);
    } finally {
      setSaving(false);
    }
  };

  const newNdaPreviewModel: ConfidentialProject = useMemo(
    () => ({
      id: "draft-nda",
      slug: "draft-nda",
      title: newNda.title || "Confidential System",
      sector: newNda.sector || "Enterprise",
      year: newNda.year || "2026",
      summary: newNda.summary,
      points: [],
      techStack: newNda.techStack,
      status: "published",
      sortOrder: ndaList.length + 1,
    }),
    [ndaList.length, newNda]
  );

  const columns: readonly RetroTableColumn<ConfidentialProject>[] = [
    {
      id: "sortOrder",
      header: "#",
      sortable: true,
      widthClass: "w-14",
      renderCell: (item) => (
        <span className="text-accent-orange font-mono text-xs tabular-nums">
          #{String(item.sortOrder).padStart(2, "0")}
        </span>
      ),
    },
    {
      id: "title",
      header: "NDA Dossier",
      sortable: true,
      renderCell: (item) => (
        <div className="max-w-[18rem] min-w-0 sm:max-w-[22rem] lg:max-w-[26rem]">
          <p className="text-foreground truncate font-semibold" title={item.title}>
            {item.title}
          </p>
          <p className="text-muted-foreground truncate text-xs" title={item.summary}>
            {item.summary}
          </p>
        </div>
      ),
    },
    {
      id: "sector",
      header: "Sector",
      sortable: true,
      widthClass: "w-36",
      renderCell: (item) => (
        <span
          className="border-border text-text-secondary inline-block max-w-[9rem] truncate border px-2 py-0.5 font-mono text-[10.5px] uppercase"
          title={item.sector}
        >
          {item.sector}
        </span>
      ),
    },
    {
      id: "year",
      header: "Year",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-24",
      renderCell: (item) => (
        <span className="font-mono text-xs whitespace-nowrap tabular-nums">{item.year}</span>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-24",
      renderCell: (item) => (
        <span className="text-status-positive font-mono text-[11px] whitespace-nowrap uppercase">
          {item.status}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      widthClass: "w-28",
      renderCell: (item) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => openEditor(item)}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 h-8 cursor-pointer border px-2.5 text-[11px] uppercase transition-colors"
          >
            EDIT
          </button>
          <RetroActionMenu
            label={`More actions for ${item.title}`}
            menuTitle="NDA // ACTIONS"
            items={[
              {
                id: "edit",
                label: "Edit Dossier",
                icon: <Pencil className="size-3.5" />,
                onSelect: () => openEditor(item),
              },
              {
                id: "copy-link",
                label: "Copy Editor Link",
                icon: <Link2 className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(
                    `${window.location.origin}/admin?tab=nda&edit=${encodeURIComponent(item.id)}`
                  );
                  showToast("ok", "Copied NDA editor deep-link.");
                },
              },
              {
                id: "copy-id",
                label: "Copy Dossier ID",
                icon: <Copy className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(item.id);
                  showToast("ok", `Copied ID: ${item.id}`);
                },
              },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {creatingNda ? (
        <LiveEditSplitLayout
          title="ADD NDA CONFIDENTIAL DOSSIER"
          isDirty={Boolean(newNda.title || newNda.summary)}
          onCancel={() => setCreatingNda(false)}
          editor={
            <form onSubmit={handleCreateNda} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroInput
                  required
                  placeholder="NDA System Title"
                  value={newNda.title}
                  onChange={(e) => setNewNda({ ...newNda, title: e.target.value })}
                  className="sm:col-span-2"
                />
                <RetroInput
                  required
                  placeholder="Sector (e.g. FinTech)"
                  value={newNda.sector}
                  onChange={(e) => setNewNda({ ...newNda, sector: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroInput
                  placeholder="Year (e.g. 2025–2026)"
                  value={newNda.year}
                  onChange={(e) => setNewNda({ ...newNda, year: e.target.value })}
                  className="font-mono text-xs"
                />
                <div className="sm:col-span-2">
                  <RetroMultiCombobox
                    values={newNda.techStack}
                    onValuesChange={(techStack) => setNewNda({ ...newNda, techStack })}
                    suggestions={techSuggestions}
                    creatable
                    placeholder="Tech stack tags..."
                    menuTitle="NDA // TECH STACK"
                  />
                </div>
              </div>
              <RetroTextarea
                required
                rows={3}
                placeholder="Sanitized architecture scope summary..."
                value={newNda.summary}
                onChange={(e) => setNewNda({ ...newNda, summary: e.target.value })}
              />
              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Save NDA Dossier"}</span>
              </RetroButton>
            </form>
          }
          renderPreview={({ locale }) => (
            <NdaLivePreview item={newNdaPreviewModel} locale={locale} />
          )}
        />
      ) : null}

      {editingNda ? (
        <LiveEditSplitLayout
          title={`EDITING NDA // ${editingNda.title}`}
          subtitle={`Deep-link: /admin?tab=nda&edit=${editingNda.id}`}
          isDirty={isEditDirty}
          onCancel={closeEditor}
          editor={
            <form onSubmit={handleSaveNda} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Title
                  </label>
                  <RetroInput
                    value={editingNda.title}
                    onChange={(e) => patchEditing((x) => ({ ...x, title: e.target.value }))}
                  />
                </div>
                <RetroSelect
                  label="Status"
                  value={editingNda.status}
                  onValueChange={(v) =>
                    patchEditing((x) => ({ ...x, status: v as "published" | "draft" }))
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                  menuTitle="NDA // STATUS"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Sector
                  </label>
                  <RetroInput
                    value={editingNda.sector}
                    onChange={(e) => patchEditing((x) => ({ ...x, sector: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Year
                  </label>
                  <RetroInput
                    value={editingNda.year}
                    onChange={(e) => patchEditing((x) => ({ ...x, year: e.target.value }))}
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (EN)
                  </label>
                  <RetroTextarea
                    rows={3}
                    value={editingNda.summary}
                    onChange={(e) => patchEditing((x) => ({ ...x, summary: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (ID — Optional)
                  </label>
                  <RetroTextarea
                    rows={3}
                    value={editingNda.summaryId ?? ""}
                    onChange={(e) => patchEditing((x) => ({ ...x, summaryId: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Key Scope Points (1 per line)
                </label>
                <RetroTextarea
                  rows={4}
                  value={editingNda.points.join("\n")}
                  onChange={(e) =>
                    patchEditing((x) => ({ ...x, points: e.target.value.split("\n") }))
                  }
                />
              </div>

              <RetroMultiCombobox
                label="Tech Stack"
                menuTitle="NDA // TECH STACK"
                values={editingNda.techStack}
                onValuesChange={(techStack) => patchEditing((x) => ({ ...x, techStack }))}
                suggestions={techSuggestions}
                creatable
              />

              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Update NDA & Revalidate"}</span>
              </RetroButton>
            </form>
          }
          renderPreview={({ locale }) => <NdaLivePreview item={editingNda} locale={locale} />}
        />
      ) : null}

      <RetroDataTable
        ariaLabel="Admin NDA confidential projects table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(item) => item.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search NDA title, sector, or stack..."
        filters={
          <>
            <RetroSelect
              value={table.state.filters.sector ?? ""}
              onValueChange={(v) => table.setFilter("sector", v)}
              options={sectorOptions}
              clearable
              menuTitle="FILTER // SECTOR"
              ariaLabel="Filter NDA dossiers by sector"
              triggerClassName="w-44"
            />
            <RetroSelect
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={STATUS_FILTER_OPTIONS}
              searchable={false}
              menuTitle="FILTER // STATUS"
              ariaLabel="Filter NDA dossiers by status"
              triggerClassName="w-36"
            />
          </>
        }
        toolbarActions={
          <RetroButton
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              closeEditor();
              setCreatingNda((p) => !p);
            }}
          >
            <span>{creatingNda ? "Close Form" : "+ Add NDA Dossier"}</span>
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
        renderMobileCard={(item) => (
          <div className="space-y-1.5">
            <p className="text-foreground truncate text-sm font-semibold" title={item.title}>
              {item.title}
            </p>
            <p
              className="text-muted-foreground truncate font-mono text-[11px]"
              title={`${item.sector} · ${item.year} · ${item.status.toUpperCase()}`}
            >
              {item.sector} · {item.year} · {item.status.toUpperCase()}
            </p>
            <button
              type="button"
              onClick={() => openEditor(item)}
              className="border-accent-orange/50 text-accent-orange mt-1 h-8 border px-3 font-mono text-[11px] uppercase"
            >
              EDIT
            </button>
          </div>
        )}
      />
    </div>
  );
}
