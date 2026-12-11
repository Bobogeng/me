"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Link2, Pencil, Trash2 } from "lucide-react";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import { PUBLISH_STATUS_OPTIONS } from "@/components/admin/admin-types";
import { RetroActionMenu } from "@/components/retro/retro-action-menu";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import type { CareerEntry } from "@/lib/content/schema";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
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

export function CareersListClient({
  careers: initialCareers,
}: {
  careers: readonly CareerEntry[];
}): React.JSX.Element {
  const router = useRouter();
  const { showToast } = useAdminShell();
  const [careers, setCareers] = useState<CareerEntry[]>([...initialCareers]);
  const [pendingDelete, setPendingDelete] = useState<CareerEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const table = useUrlTableState(CAREERS_TABLE_DEFAULTS);

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/careers?id=${encodeURIComponent(pendingDelete.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Failed to delete career role.");
        return;
      }
      setCareers((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      showToast("ok", `Deleted "${pendingDelete.role}" (recoverable via Revisions & Trash).`);
      setPendingDelete(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const employmentTypeOptions = useMemo<RetroSelectOption[]>(() => {
    const uniq = Array.from(
      new Set(careers.map((c) => c.employmentType.trim()).filter(Boolean))
    ).sort();
    return [
      { value: "", label: "All contract types" },
      ...uniq.map((t) => ({ value: t, label: t })),
    ];
  }, [careers]);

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
          <Link
            href={`/admin/careers/${encodeURIComponent(entry.id)}`}
            className="text-foreground hover:text-accent-orange block truncate font-semibold transition-colors"
            title={entry.role}
          >
            {entry.role}
          </Link>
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
        <span
          className={
            entry.status === "published"
              ? "text-status-positive font-mono text-[11px] whitespace-nowrap uppercase"
              : "text-muted-foreground font-mono text-[11px] whitespace-nowrap uppercase"
          }
        >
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
          <Link
            href={`/admin/careers/${encodeURIComponent(entry.id)}`}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 inline-flex h-8 items-center border px-2.5 text-[11px] uppercase transition-colors"
          >
            EDIT
          </Link>
          <RetroActionMenu
            label={`More actions for ${entry.role}`}
            menuTitle="CAREER // ACTIONS"
            items={[
              {
                type: "link",
                id: "edit",
                label: "Edit Career Entry",
                href: `/admin/careers/${encodeURIComponent(entry.id)}`,
                icon: <Pencil className="size-3.5" />,
              },
              {
                id: "copy-link",
                label: "Copy Editor Link",
                icon: <Link2 className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(
                    `${window.location.origin}/admin/careers/${encodeURIComponent(entry.id)}`
                  );
                  showToast("ok", "Copied career editor URL.");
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
              { type: "separator", id: "sep-danger" },
              {
                id: "delete",
                label: "Delete Role...",
                tone: "danger",
                icon: <Trash2 className="size-3.5" />,
                onSelect: () => setPendingDelete(entry),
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
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Careers" }]}
        title="Career Timeline"
        subtitle={`${careers.length} roles synced with /#careers, /resume, and Live ATS CV PDF`}
        actions={
          <RetroButton href="/admin/careers/new" variant="primary" size="md">
            <span>+ New Career Role</span>
          </RetroButton>
        }
      />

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
            <Link
              href={`/admin/careers/${encodeURIComponent(entry.id)}`}
              className="border-accent-orange/50 text-accent-orange mt-1 inline-flex h-8 items-center border px-3 font-mono text-[11px] uppercase"
            >
              EDIT
            </Link>
          </div>
        )}
      />

      <RetroConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete Career Entry?"
        description="A recovery snapshot will be stored automatically in Revisions & Trash before removing this career entry."
        itemLabel={pendingDelete ? `${pendingDelete.role} — ${pendingDelete.company}` : undefined}
        itemSublabel={pendingDelete?.period}
        requirePhrase="DELETE"
        confirmLabel="Delete Role"
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
