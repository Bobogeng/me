"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { Eye, RotateCcw, X } from "lucide-react";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import type { ContentRevisionItem } from "@/lib/admin/revisions";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";
import { cn } from "@/lib/utils";

const REVISION_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "createdAt",
  defaultDir: "desc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["entity", "reason"],
};

const ENTITY_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All entity types" },
  { value: "project", label: "Projects" },
  { value: "note", label: "Eng. Notes" },
  { value: "nda", label: "NDA Dossiers" },
  { value: "career", label: "Careers" },
  { value: "profile", label: "Site Profile" },
];

const REASON_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All snapshots" },
  { value: "before_delete", label: "Deleted (Trash)", meta: "RECOVER" },
  { value: "before_update", label: "Pre-edit backups" },
  { value: "before_restore", label: "Pre-restore backups" },
];

export function RevisionsPageClient({
  initialRevisions,
}: {
  initialRevisions: readonly ContentRevisionItem[];
}): React.JSX.Element {
  const router = useRouter();
  const { showToast } = useAdminShell();
  const [revisions] = useState<ContentRevisionItem[]>([...initialRevisions]);
  const [inspectRev, setInspectRev] = useState<ContentRevisionItem | null>(null);
  const [pendingRestore, setPendingRestore] = useState<ContentRevisionItem | null>(null);
  const [restoring, setRestoring] = useState(false);

  const table = useUrlTableState(REVISION_TABLE_DEFAULTS);

  const deletedCount = useMemo(
    () => revisions.filter((r) => r.reason === "before_delete").length,
    [revisions]
  );

  const queryResult = useMemo(
    () =>
      applyTableQuery(revisions, table.state, {
        searchAccessor: (r) =>
          `REV-${r.id} ${r.entityType} ${r.entityId} ${r.entitySlug} ${r.entityTitle} ${r.actorEmail} ${r.reason}`,
        filterPredicates: {
          entity: (r, v) => r.entityType === v,
          reason: (r, v) => r.reason === v,
        },
        sortAccessors: {
          createdAt: (r) => new Date(r.createdAt).getTime(),
          entityType: (r) => r.entityType,
          entityTitle: (r) => r.entityTitle,
          reason: (r) => r.reason,
        },
      }),
    [revisions, table.state]
  );

  const activeFilters: ActiveFilterChip[] = [];
  if (table.state.filters.entity) {
    activeFilters.push({
      key: "entity",
      label: `TYPE: ${table.state.filters.entity.toUpperCase()}`,
      onClear: () => table.clearFilter("entity"),
    });
  }
  if (table.state.filters.reason) {
    activeFilters.push({
      key: "reason",
      label:
        table.state.filters.reason === "before_delete"
          ? "TRASH // DELETED"
          : `REASON: ${table.state.filters.reason}`,
      onClear: () => table.clearFilter("reason"),
    });
  }

  const handleConfirmRestore = async (): Promise<void> => {
    if (!pendingRestore) return;
    setRestoring(true);
    try {
      const res = await fetch("/api/admin/revisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", revisionId: pendingRestore.id }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; entityTitle?: string };
      if (!res.ok) {
        showToast("err", data.error ?? "Failed to restore revision.");
        return;
      }
      showToast(
        "ok",
        `Restored "${data.entityTitle ?? pendingRestore.entityTitle}" & revalidated live portfolio.`
      );
      setPendingRestore(null);
      router.refresh();
    } finally {
      setRestoring(false);
    }
  };

  const columns: readonly RetroTableColumn<ContentRevisionItem>[] = [
    {
      id: "createdAt",
      header: "Snapshot Time",
      sortable: true,
      widthClass: "w-44",
      renderCell: (rev) => (
        <div className="font-mono text-[11px] tabular-nums">
          <p className="text-accent-orange font-semibold">REV-{rev.id}</p>
          <p className="text-muted-foreground whitespace-nowrap">
            {new Date(rev.createdAt).toLocaleString()}
          </p>
        </div>
      ),
    },
    {
      id: "entityType",
      header: "Type",
      sortable: true,
      widthClass: "w-28",
      renderCell: (rev) => (
        <span className="border-border text-text-secondary inline-block border px-2 py-0.5 font-mono text-[10.5px] uppercase">
          {rev.entityType}
        </span>
      ),
    },
    {
      id: "entityTitle",
      header: "Record",
      sortable: true,
      renderCell: (rev) => (
        <div className="max-w-[18rem] min-w-0 sm:max-w-[22rem]">
          <p className="text-foreground truncate font-medium" title={rev.entityTitle}>
            {rev.entityTitle}
          </p>
          <p className="text-muted-foreground truncate font-mono text-[11px]" title={rev.entityId}>
            {rev.entityId}
            {rev.entitySlug ? ` · /${rev.entitySlug}` : ""}
          </p>
        </div>
      ),
    },
    {
      id: "reason",
      header: "Trigger",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-32",
      renderCell: (rev) => (
        <span
          className={cn(
            "inline-block border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap uppercase",
            rev.reason === "before_delete"
              ? "border-destructive/50 bg-destructive/10 text-destructive"
              : rev.reason === "before_restore"
                ? "border-accent-orange/45 bg-accent-orange/10 text-accent-orange"
                : "border-border text-muted-foreground"
          )}
        >
          {rev.reason === "before_delete"
            ? "DELETED (TRASH)"
            : rev.reason === "before_restore"
              ? "PRE-RESTORE"
              : "PRE-EDIT"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      widthClass: "w-44",
      renderCell: (rev) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setInspectRev(rev)}
            className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-8 cursor-pointer items-center gap-1 border px-2 uppercase"
          >
            <Eye className="size-3" aria-hidden="true" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setPendingRestore(rev)}
            className="border-accent-orange/50 bg-accent-orange/10 text-accent-orange hover:bg-accent-orange/20 inline-flex h-8 cursor-pointer items-center gap-1 border px-2.5 uppercase"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>RESTORE</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Revisions & Trash" }]}
        title="Revision History & Trash Recovery"
        subtitle="Automatic PostgreSQL snapshots captured before every CMS edit and delete"
      />

      {/* Quick Telemetry Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="border-border bg-card border p-4">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">REV-01</p>
          <p className="font-display text-foreground mt-1.5 text-3xl font-semibold tabular-nums">
            <RetroRollingNumber value={revisions.length} padZero={2} triggerOnView={false} />
          </p>
          <p className="text-text-secondary mt-1 font-mono text-xs">Stored Snapshots</p>
        </div>
        <button
          type="button"
          onClick={() =>
            table.setFilter(
              "reason",
              table.state.filters.reason === "before_delete" ? "" : "before_delete"
            )
          }
          className={cn(
            "border-border bg-card hover:border-accent-orange cursor-pointer border p-4 text-left transition-colors",
            table.state.filters.reason === "before_delete" && "border-accent-orange"
          )}
        >
          <p className="text-muted-foreground font-mono text-[10px] uppercase">REV-02 // TRASH</p>
          <p className="font-display text-accent-orange mt-1.5 text-3xl font-semibold tabular-nums">
            <RetroRollingNumber
              value={deletedCount}
              padZero={2}
              delayMs={90}
              triggerOnView={false}
            />
          </p>
          <p className="text-text-secondary mt-1 font-mono text-xs">
            Deleted Items (Click to Filter)
          </p>
        </button>
        <div className="border-border bg-card col-span-2 border p-4 sm:col-span-1">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">REV-03 // SAFETY</p>
          <p className="font-display text-status-positive mt-1.5 text-3xl font-semibold">AUTO</p>
          <p className="text-text-secondary mt-1 font-mono text-xs">40 Snapshots Retained / Item</p>
        </div>
      </div>

      <RetroDataTable
        ariaLabel="Admin content revisions and trash table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(r) => r.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search revision ID, title, slug, or operator..."
        filters={
          <>
            <RetroSelect
              value={table.state.filters.entity ?? ""}
              onValueChange={(v) => table.setFilter("entity", v)}
              options={ENTITY_FILTER_OPTIONS}
              searchable={false}
              menuTitle="FILTER // ENTITY"
              ariaLabel="Filter revisions by entity type"
              triggerClassName="w-40"
            />
            <RetroSelect
              value={table.state.filters.reason ?? ""}
              onValueChange={(v) => table.setFilter("reason", v)}
              options={REASON_FILTER_OPTIONS}
              searchable={false}
              menuTitle="FILTER // SNAPSHOT TYPE"
              ariaLabel="Filter revisions by snapshot trigger"
              triggerClassName="w-48"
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
        emptyTitle="No snapshots recorded yet"
        emptyDescription="Every time you update or delete a Project, Note, NDA Dossier, Career, or Profile, a restorable snapshot is stored here automatically."
      />

      <Dialog.Root
        open={Boolean(inspectRev)}
        onOpenChange={(open) => {
          if (!open) setInspectRev(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-[1px]" />
          <Dialog.Popup className="border-accent-orange/70 bg-surface-deep fixed top-1/2 left-1/2 z-[120] flex max-h-[85vh] w-[min(94vw,54rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden border shadow-[8px_8px_0px_#060504] outline-none">
            <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2.5 font-mono text-xs uppercase">
              <Dialog.Title className="text-foreground truncate">
                SNAPSHOT // REV-{inspectRev?.id} · {inspectRev?.entityTitle}
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close snapshot JSON"
                className="border-border text-muted-foreground hover:border-accent-orange hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center border"
              >
                <X className="size-4" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">
              JSON content of selected PostgreSQL snapshot
            </Dialog.Description>
            <pre className="bg-background text-text-secondary flex-1 overflow-auto p-4 font-mono text-[11px] leading-relaxed">
              {inspectRev ? JSON.stringify(inspectRev.snapshot, null, 2) : ""}
            </pre>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <RetroConfirmDialog
        open={Boolean(pendingRestore)}
        onOpenChange={(open) => {
          if (!open) setPendingRestore(null);
        }}
        tone="warning"
        title="Restore Snapshot to Live PostgreSQL?"
        description="If a live record with this ID already exists, it will be safely backed up as a PRE-RESTORE snapshot first. Deleted items will be resurrected immediately and revalidated."
        itemLabel={
          pendingRestore ? `REV-${pendingRestore.id} — ${pendingRestore.entityTitle}` : undefined
        }
        itemSublabel={
          pendingRestore
            ? `${pendingRestore.entityType.toUpperCase()} · ${new Date(pendingRestore.createdAt).toLocaleString()}`
            : undefined
        }
        confirmLabel="Restore to Live"
        busy={restoring}
        onConfirm={handleConfirmRestore}
      />
    </div>
  );
}
