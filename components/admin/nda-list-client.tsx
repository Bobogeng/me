"use client";

import { useMemo, useState } from "react";
import { Copy, Link2, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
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
import { Link, useRouter } from "@/i18n/navigation";
import type { ConfidentialProject } from "@/lib/content/schema";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";

const NDA_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "sortOrder",
  defaultDir: "asc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["sector", "status"],
};

export function NdaListClient({
  ndaList: initialNdaList,
}: {
  ndaList: readonly ConfidentialProject[];
}): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.nda");
  const { showToast } = useAdminShell();
  const [ndaList, setNdaList] = useState<ConfidentialProject[]>([...initialNdaList]);
  const [pendingDelete, setPendingDelete] = useState<ConfidentialProject | null>(null);
  const [deleting, setDeleting] = useState(false);
  const table = useUrlTableState(NDA_TABLE_DEFAULTS);

  const statusFilterOptions = useMemo<readonly RetroSelectOption[]>(
    () => [{ value: "", label: t("allStatuses") }, ...PUBLISH_STATUS_OPTIONS],
    [t]
  );

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/confidential?id=${encodeURIComponent(pendingDelete.id)}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        showToast("err", "Failed to delete NDA dossier.");
        return;
      }
      setNdaList((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      showToast("ok", t("deletedToast"));
      setPendingDelete(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const sectorOptions = useMemo<RetroSelectOption[]>(() => {
    const uniq = Array.from(new Set(ndaList.map((i) => i.sector.trim()).filter(Boolean))).sort();
    return [{ value: "", label: t("allSectors") }, ...uniq.map((s) => ({ value: s, label: s }))];
  }, [ndaList, t]);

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
      header: t("colTitle"),
      sortable: true,
      renderCell: (item) => (
        <div className="max-w-[18rem] min-w-0 sm:max-w-[22rem] lg:max-w-[26rem]">
          <Link
            href={`/admin/nda/${encodeURIComponent(item.id)}`}
            className="text-foreground hover:text-accent-orange block truncate font-semibold transition-colors"
            title={item.title}
          >
            {item.title}
          </Link>
          <p className="text-muted-foreground truncate text-xs" title={item.summary}>
            {item.summary}
          </p>
        </div>
      ),
    },
    {
      id: "sector",
      header: t("colSector"),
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
      header: t("colYear"),
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-24",
      renderCell: (item) => (
        <span className="font-mono text-xs whitespace-nowrap tabular-nums">{item.year}</span>
      ),
    },
    {
      id: "status",
      header: t("colStatus"),
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-24",
      renderCell: (item) => (
        <span
          className={
            item.status === "published"
              ? "text-status-positive font-mono text-[11px] whitespace-nowrap uppercase"
              : "text-muted-foreground font-mono text-[11px] whitespace-nowrap uppercase"
          }
        >
          {item.status}
        </span>
      ),
    },
    {
      id: "actions",
      header: t("colActions"),
      align: "right",
      widthClass: "w-28",
      renderCell: (item) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs">
          <Link
            href={`/admin/nda/${encodeURIComponent(item.id)}`}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 inline-flex h-8 items-center border px-2.5 text-[11px] uppercase transition-colors"
          >
            {t("btnEdit")}
          </Link>
          <RetroActionMenu
            label={`More actions for ${item.title}`}
            menuTitle="NDA // ACTIONS"
            items={[
              {
                type: "link",
                id: "edit",
                label: t("actionEdit"),
                href: `/admin/nda/${encodeURIComponent(item.id)}`,
                icon: <Pencil className="size-3.5" />,
              },
              {
                id: "copy-link",
                label: t("copyEditorLink"),
                icon: <Link2 className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(
                    `${window.location.origin}/admin/nda/${encodeURIComponent(item.id)}`
                  );
                  showToast("ok", "Copied NDA editor URL.");
                },
              },
              {
                id: "copy-id",
                label: t("copyDossierId"),
                icon: <Copy className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(item.id);
                  showToast("ok", `Copied ID: ${item.id}`);
                },
              },
              { type: "separator", id: "sep-danger" },
              {
                id: "delete",
                label: t("actionDelete"),
                tone: "danger",
                icon: <Trash2 className="size-3.5" />,
                onSelect: () => setPendingDelete(item),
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
          <RetroButton href="/admin/nda/new" variant="primary" size="md">
            <span>+ {t("newButton")}</span>
          </RetroButton>
        }
      />

      <RetroDataTable
        ariaLabel="Admin NDA confidential projects table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(item) => item.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder={t("searchPlaceholder")}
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
              options={statusFilterOptions}
              searchable={false}
              menuTitle="FILTER // STATUS"
              ariaLabel="Filter NDA dossiers by status"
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
            <Link
              href={`/admin/nda/${encodeURIComponent(item.id)}`}
              className="border-accent-orange/50 text-accent-orange mt-1 inline-flex h-8 items-center border px-3 font-mono text-[11px] uppercase"
            >
              {t("btnEdit")}
            </Link>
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
        itemSublabel={pendingDelete ? `${pendingDelete.sector} · ${pendingDelete.year}` : undefined}
        requirePhrase="DELETE"
        confirmLabel={t("deleteConfirm")}
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
