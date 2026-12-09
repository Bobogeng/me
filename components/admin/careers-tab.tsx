"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Copy, Link2, Pencil } from "lucide-react";
import {
  buildUniqueOptions,
  CORE_TECH_VOCABULARY,
  PUBLISH_STATUS_OPTIONS,
  type ShowToastFn,
} from "@/components/admin/admin-types";
import { CareerLivePreview, LiveEditSplitLayout } from "@/components/admin/live-preview-pane";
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
import type { CareerEntry } from "@/lib/content/schema";
import {
  updateUrlSearchParams,
  useUrlSearchString,
  useUrlTableState,
} from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";

const CAREERS_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "sortOrder",
  defaultDir: "asc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["type", "status"],
};

const STATUS_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All statuses" },
  ...PUBLISH_STATUS_OPTIONS,
];

export function CareersTab({
  careers,
  onCareersChange,
  showToast,
}: {
  careers: readonly CareerEntry[];
  onCareersChange: (updater: (prev: CareerEntry[]) => CareerEntry[]) => void;
  showToast: ShowToastFn;
}): React.JSX.Element {
  const urlSearch = useUrlSearchString();
  const table = useUrlTableState(CAREERS_TABLE_DEFAULTS);

  const editParam = useMemo(() => new URLSearchParams(urlSearch).get("edit") ?? "", [urlSearch]);
  const sourceEntry = useMemo(
    () =>
      editParam ? (careers.find((c) => c.id === editParam || c.slug === editParam) ?? null) : null,
    [careers, editParam]
  );

  const [draftEntry, setDraftEntry] = useState<CareerEntry | null>(null);
  const editingCareer =
    draftEntry && sourceEntry && draftEntry.id === sourceEntry.id ? draftEntry : sourceEntry;
  const isEditDirty = Boolean(
    draftEntry &&
    sourceEntry &&
    draftEntry.id === sourceEntry.id &&
    JSON.stringify(draftEntry) !== JSON.stringify(sourceEntry)
  );
  const [saving, setSaving] = useState(false);

  const employmentTypeOptions = useMemo<RetroSelectOption[]>(() => {
    const uniq = Array.from(
      new Set(careers.map((c) => c.employmentType.trim()).filter(Boolean))
    ).sort();
    return [
      { value: "", label: "All contract types" },
      ...uniq.map((t) => ({ value: t, label: t })),
    ];
  }, [careers]);

  const techSuggestions = useMemo(
    () =>
      buildUniqueOptions(
        careers.map((c) => c.techStack),
        CORE_TECH_VOCABULARY
      ),
    [careers]
  );

  const queryResult = useMemo(
    () =>
      applyTableQuery(careers, table.state, {
        searchAccessor: (c) =>
          `${c.role} ${c.company} ${c.location} ${c.employmentType} ${c.period} ${c.techStack.join(" ")}`,
        filterPredicates: {
          type: (c, v) => c.employmentType === v,
          status: (c, v) => c.status === v,
        },
        sortAccessors: {
          sortOrder: (c) => c.sortOrder,
          role: (c) => c.role,
          company: (c) => c.company,
          durationMonths: (c) => c.durationMonths,
          status: (c) => c.status,
        },
      }),
    [careers, table.state]
  );

  const activeFilters: ActiveFilterChip[] = [];
  if (table.state.filters.type) {
    activeFilters.push({
      key: "type",
      label: `TYPE: ${table.state.filters.type}`,
      onClear: () => table.clearFilter("type"),
    });
  }
  if (table.state.filters.status) {
    activeFilters.push({
      key: "status",
      label: `STATUS: ${table.state.filters.status.toUpperCase()}`,
      onClear: () => table.clearFilter("status"),
    });
  }

  const openEditor = (entry: CareerEntry) => {
    setDraftEntry(entry);
    updateUrlSearchParams((params) => params.set("edit", entry.id));
  };

  const closeEditor = () => {
    setDraftEntry(null);
    updateUrlSearchParams((params) => params.delete("edit"));
  };

  const patchEditing = (updater: (cur: CareerEntry) => CareerEntry) => {
    if (!editingCareer) return;
    setDraftEntry(updater(editingCareer));
  };

  const handleSaveCareer = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!editingCareer) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/careers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editingCareer,
          expectedUpdatedAt: editingCareer.updatedAt,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; career?: CareerEntry; error?: string };
      if (!res.ok || !data.career) {
        showToast("err", data.error ?? "Failed to update career entry.");
        return;
      }
      onCareersChange((prev) => prev.map((c) => (c.id === data.career!.id ? data.career! : c)));
      closeEditor();
      showToast("ok", `Updated "${data.career.role}" & revalidated live CV / resume.`);
    } finally {
      setSaving(false);
    }
  };

  const columns: readonly RetroTableColumn<CareerEntry>[] = [
    {
      id: "sortOrder",
      header: "#",
      sortable: true,
      widthClass: "w-14",
      renderCell: (entry) => (
        <span className="text-accent-orange font-mono text-xs tabular-nums">
          #{String(entry.sortOrder).padStart(2, "0")}
        </span>
      ),
    },
    {
      id: "role",
      header: "Role & Company",
      sortable: true,
      renderCell: (entry) => (
        <div className="max-w-[18rem] min-w-0 sm:max-w-[22rem] lg:max-w-[26rem]">
          <p className="text-foreground truncate font-semibold" title={entry.role}>
            {entry.role}
          </p>
          <p
            className="text-text-secondary truncate text-xs"
            title={`${entry.company} · ${entry.location}`}
          >
            {entry.company} · {entry.location}
          </p>
        </div>
      ),
    },
    {
      id: "company",
      header: "Period",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-44",
      renderCell: (entry) => (
        <div className="max-w-[11rem] font-mono text-[11px]">
          <p className="text-accent-orange truncate" title={entry.period}>
            {entry.period}
          </p>
          <p className="text-muted-foreground truncate" title={entry.employmentType}>
            {entry.employmentType}
          </p>
        </div>
      ),
    },
    {
      id: "durationMonths",
      header: "Duration",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-24",
      renderCell: (entry) => (
        <span className="text-muted-foreground font-mono text-xs whitespace-nowrap tabular-nums">
          {entry.durationMonths} mo
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-24",
      renderCell: (entry) => (
        <span className="text-status-positive font-mono text-[11px] whitespace-nowrap uppercase">
          {entry.status}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      widthClass: "w-28",
      renderCell: (entry) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => openEditor(entry)}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 h-8 cursor-pointer border px-2.5 text-[11px] uppercase transition-colors"
          >
            EDIT
          </button>
          <RetroActionMenu
            label={`More actions for ${entry.role}`}
            menuTitle="CAREER // ACTIONS"
            items={[
              {
                id: "edit",
                label: "Edit Career Entry",
                icon: <Pencil className="size-3.5" />,
                onSelect: () => openEditor(entry),
              },
              {
                id: "copy-link",
                label: "Copy Editor Link",
                icon: <Link2 className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(
                    `${window.location.origin}/admin?tab=careers&edit=${encodeURIComponent(entry.id)}`
                  );
                  showToast("ok", "Copied career editor deep-link.");
                },
              },
              {
                id: "copy-id",
                label: "Copy Entry ID",
                icon: <Copy className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(entry.id);
                  showToast("ok", `Copied ID: ${entry.id}`);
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
      {editingCareer ? (
        <LiveEditSplitLayout
          title={`EDITING CAREER // ${editingCareer.company}`}
          subtitle={`Deep-link: /admin?tab=careers&edit=${editingCareer.id}`}
          isDirty={isEditDirty}
          onCancel={closeEditor}
          editor={
            <form onSubmit={handleSaveCareer} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Role
                  </label>
                  <RetroInput
                    value={editingCareer.role}
                    onChange={(e) => patchEditing((c) => ({ ...c, role: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Company
                  </label>
                  <RetroInput
                    value={editingCareer.company}
                    onChange={(e) => patchEditing((c) => ({ ...c, company: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Period
                  </label>
                  <RetroInput
                    value={editingCareer.period}
                    onChange={(e) => patchEditing((c) => ({ ...c, period: e.target.value }))}
                    className="font-mono text-xs"
                  />
                </div>
                <RetroSelect
                  label="Visibility"
                  value={editingCareer.status}
                  onValueChange={(v) =>
                    patchEditing((c) => ({ ...c, status: v as "published" | "draft" }))
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                  menuTitle="CAREER // VISIBILITY"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (EN)
                  </label>
                  <RetroTextarea
                    rows={3}
                    value={editingCareer.summary}
                    onChange={(e) => patchEditing((c) => ({ ...c, summary: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (ID — Optional)
                  </label>
                  <RetroTextarea
                    rows={3}
                    value={editingCareer.summaryId ?? ""}
                    onChange={(e) => patchEditing((c) => ({ ...c, summaryId: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Highlights (1 per line)
                </label>
                <RetroTextarea
                  rows={4}
                  value={editingCareer.highlights.join("\n")}
                  onChange={(e) =>
                    patchEditing((c) => ({ ...c, highlights: e.target.value.split("\n") }))
                  }
                />
              </div>

              <RetroMultiCombobox
                label="Tech Stack"
                menuTitle="CAREER // TECH STACK"
                values={editingCareer.techStack}
                onValuesChange={(techStack) => patchEditing((c) => ({ ...c, techStack }))}
                suggestions={techSuggestions}
                creatable
              />

              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Save Career & Revalidate"}</span>
              </RetroButton>
            </form>
          }
          renderPreview={({ locale }) => (
            <CareerLivePreview entry={editingCareer} locale={locale} />
          )}
        />
      ) : null}

      <RetroDataTable
        ariaLabel="Admin career timeline table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(entry) => entry.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search role, company, location, or tech stack..."
        filters={
          <>
            <RetroSelect
              value={table.state.filters.type ?? ""}
              onValueChange={(v) => table.setFilter("type", v)}
              options={employmentTypeOptions}
              clearable
              menuTitle="FILTER // CONTRACT"
              ariaLabel="Filter careers by employment type"
              triggerClassName="w-44"
            />
            <RetroSelect
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={STATUS_FILTER_OPTIONS}
              searchable={false}
              menuTitle="FILTER // STATUS"
              ariaLabel="Filter careers by status"
              triggerClassName="w-36"
            />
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
        renderMobileCard={(entry) => (
          <div className="space-y-1.5">
            <p className="text-foreground truncate text-sm font-semibold" title={entry.role}>
              {entry.role}
            </p>
            <p
              className="text-text-secondary truncate text-xs"
              title={`${entry.company} · ${entry.location} (${entry.employmentType})`}
            >
              {entry.company} · {entry.location} ({entry.employmentType})
            </p>
            <p className="text-accent-orange truncate font-mono text-[11px]" title={entry.period}>
              {entry.period}
            </p>
            <button
              type="button"
              onClick={() => openEditor(entry)}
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
