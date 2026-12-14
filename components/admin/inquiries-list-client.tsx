"use client";

import { useMemo, useState } from "react";
import { Archive, Check, CheckCircle2, Copy, Download, Eye, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import type { AdminInquiryItem } from "@/components/admin/admin-types";
import { RetroActionMenu, type RetroActionMenuItem } from "@/components/retro/retro-action-menu";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { Link, useRouter } from "@/i18n/navigation";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";
import { cn } from "@/lib/utils";

const INQUIRY_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "createdAt",
  defaultDir: "desc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["status", "type"],
};

export function InquiriesListClient({
  initialInquiries,
}: {
  initialInquiries: readonly AdminInquiryItem[];
}): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.inquiries");
  const { showToast } = useAdminShell();
  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>([...initialInquiries]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminInquiryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const table = useUrlTableState(INQUIRY_TABLE_DEFAULTS);

  const statusFilterOptions = useMemo<readonly RetroSelectOption[]>(
    () => [
      { value: "", label: t("allStatuses") },
      { value: "new", label: t("statusNew"), meta: "OPEN" },
      { value: "replied", label: t("statusReplied"), meta: "DONE" },
      { value: "archived", label: t("statusArchived") },
    ],
    [t]
  );

  const typeOptions = useMemo<RetroSelectOption[]>(() => {
    const unique = Array.from(
      new Set(inquiries.map((i) => i.projectType.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
    return [
      { value: "", label: t("allProjectTypes") },
      ...unique.map((val) => ({ value: val, label: val })),
    ];
  }, [inquiries, t]);

  const queryResult = useMemo(
    () =>
      applyTableQuery(inquiries, table.state, {
        searchAccessor: (inq) =>
          `${inq.ticketId} ${inq.name} ${inq.email} ${inq.company} ${inq.projectType} ${inq.budgetRange} ${inq.message}`,
        filterPredicates: {
          status: (inq, val) => inq.status === val,
          type: (inq, val) => inq.projectType === val,
        },
        sortAccessors: {
          ticketId: (inq) => inq.ticketId,
          name: (inq) => inq.name,
          projectType: (inq) => inq.projectType,
          status: (inq) => inq.status,
          createdAt: (inq) => new Date(inq.createdAt).getTime(),
        },
      }),
    [inquiries, table.state]
  );

  const activeFilters: ActiveFilterChip[] = [];
  if (table.state.filters.status) {
    activeFilters.push({
      key: "status",
      label: `STATUS: ${table.state.filters.status.toUpperCase()}`,
      onClear: () => table.clearFilter("status"),
    });
  }
  if (table.state.filters.type) {
    activeFilters.push({
      key: "type",
      label: `TYPE: ${table.state.filters.type}`,
      onClear: () => table.clearFilter("type"),
    });
  }

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const pageRowIds = useMemo(() => queryResult.pageRows.map((r) => r.id), [queryResult.pageRows]);
  const allPageSelected = pageRowIds.length > 0 && pageRowIds.every((id) => selectedIds.has(id));

  const toggleSelectPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        for (const id of pageRowIds) next.delete(id);
      } else {
        for (const id of pageRowIds) next.add(id);
      }
      return next;
    });
  };

  const handleBulkStatus = async (status: "replied" | "archived") => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, status }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        updatedIds?: string[];
        count?: number;
      };
      if (!res.ok) {
        showToast("err", "Could not update inquiry status.");
        return;
      }
      const updatedSet = new Set(data.updatedIds ?? ids);
      setInquiries((prev) =>
        prev.map((item) => (updatedSet.has(item.id) ? { ...item, status } : item))
      );
      setSelectedIds(new Set());
      showToast(
        "ok",
        t("bulkUpdatedToast", {
          count: data.count ?? updatedSet.size,
          status: status === "replied" ? t("statusReplied") : t("statusArchived"),
        })
      );
      router.refresh();
    } finally {
      setBulkBusy(false);
    }
  };

  const updateStatus = async (id: string, status: "new" | "replied" | "archived") => {
    const res = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      showToast("err", "Could not update inquiry status.");
      return;
    }
    setInquiries((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    showToast("ok", t("statusUpdated"));
    router.refresh();
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/inquiries?id=${encodeURIComponent(pendingDelete.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Could not delete inquiry.");
        return;
      }
      setInquiries((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(pendingDelete.id);
        return next;
      });
      showToast("ok", t("deletedToast"));
      setPendingDelete(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const buildRowActions = (inq: AdminInquiryItem): RetroActionMenuItem[] => {
    const items: RetroActionMenuItem[] = [
      {
        type: "link",
        id: "open-detail",
        label: t("openFullBrief"),
        href: `/admin/inquiries/${inq.id}`,
        icon: <Eye className="size-3.5" />,
      },
      {
        id: "copy-email",
        label: t("copyEmail"),
        icon: <Copy className="size-3.5" />,
        onSelect: () => {
          void navigator.clipboard?.writeText(inq.email);
          showToast("ok", `${t("copiedEmail")}: ${inq.email}`);
        },
      },
    ];
    if (inq.status !== "replied") {
      items.push({
        id: "replied",
        label: t("markReplied"),
        tone: "positive",
        icon: <CheckCircle2 className="size-3.5" />,
        onSelect: () => void updateStatus(inq.id, "replied"),
      });
    }
    if (inq.status !== "archived") {
      items.push({
        id: "archive",
        label: t("markArchived"),
        icon: <Archive className="size-3.5" />,
        onSelect: () => void updateStatus(inq.id, "archived"),
      });
    }
    items.push(
      { type: "separator", id: "sep-danger" },
      {
        id: "delete",
        label: t("deleteInquiry"),
        tone: "danger",
        icon: <Trash2 className="size-3.5" />,
        onSelect: () => setPendingDelete(inq),
      }
    );
    return items;
  };

  const statusLabel = (s: AdminInquiryItem["status"]): string =>
    s === "new" ? t("statusNew") : s === "replied" ? t("statusReplied") : t("statusArchived");

  const columns: readonly RetroTableColumn<AdminInquiryItem>[] = [
    {
      id: "select",
      header: (
        <button
          type="button"
          role="checkbox"
          aria-checked={allPageSelected}
          aria-label={t("selectAllAria")}
          onClick={toggleSelectPage}
          className={cn(
            "inline-flex size-4 cursor-pointer items-center justify-center border transition-colors",
            allPageSelected
              ? "border-accent-orange bg-accent-orange text-accent-orange-foreground"
              : "border-border-strong bg-surface-deep hover:border-accent-orange"
          )}
        >
          {allPageSelected ? <Check className="size-3" aria-hidden="true" /> : null}
        </button>
      ),
      widthClass: "w-10",
      renderCell: (inq) => {
        const checked = selectedIds.has(inq.id);
        return (
          <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={t("selectRowAria", { ticket: inq.ticketId })}
            onClick={() => toggleSelectRow(inq.id)}
            className={cn(
              "inline-flex size-4 cursor-pointer items-center justify-center border transition-colors",
              checked
                ? "border-accent-orange bg-accent-orange text-accent-orange-foreground"
                : "border-border-strong bg-surface-deep hover:border-accent-orange"
            )}
          >
            {checked ? <Check className="size-3" aria-hidden="true" /> : null}
          </button>
        );
      },
    },
    {
      id: "ticketId",
      header: t("colTicket"),
      sortable: true,
      widthClass: "w-32",
      renderCell: (inq) => (
        <Link
          href={`/admin/inquiries/${inq.id}`}
          className="hover:text-accent-orange inline-flex items-center gap-2 font-mono text-xs whitespace-nowrap transition-colors"
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0",
              inq.status === "new"
                ? "bg-accent-orange"
                : inq.status === "replied"
                  ? "bg-status-positive"
                  : "bg-muted-foreground"
            )}
          />
          <span className="font-semibold">{inq.ticketId}</span>
        </Link>
      ),
    },
    {
      id: "name",
      header: t("colSender"),
      sortable: true,
      renderCell: (inq) => (
        <div className="max-w-[15rem] min-w-0 sm:max-w-[19rem]">
          <p
            className="text-foreground truncate font-medium"
            title={inq.company ? `${inq.name} · ${inq.company}` : inq.name}
          >
            {inq.name}
            {inq.company ? (
              <span className="text-text-secondary font-normal"> · {inq.company}</span>
            ) : null}
          </p>
          <p className="text-accent-orange truncate font-mono text-[11px]" title={inq.email}>
            {inq.email}
          </p>
        </div>
      ),
    },
    {
      id: "projectType",
      header: t("colScope"),
      sortable: true,
      hideOnMobile: true,
      renderCell: (inq) => (
        <div className="max-w-[13rem] font-mono text-xs">
          <p className="text-foreground truncate" title={inq.projectType}>
            {inq.projectType}
          </p>
          {inq.budgetRange ? (
            <p className="text-muted-foreground truncate text-[10.5px]" title={inq.budgetRange}>
              {inq.budgetRange}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "status",
      header: t("colStatus"),
      sortable: true,
      widthClass: "w-24",
      renderCell: (inq) => (
        <span
          className={cn(
            "inline-block border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap uppercase",
            inq.status === "new"
              ? "border-accent-orange/50 bg-accent-orange/15 text-accent-orange"
              : inq.status === "replied"
                ? "border-status-positive/50 bg-status-positive/10 text-status-positive"
                : "border-border text-muted-foreground"
          )}
        >
          {statusLabel(inq.status)}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: t("colReceived"),
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-28",
      renderCell: (inq) => (
        <span className="text-muted-foreground font-mono text-[11px] whitespace-nowrap tabular-nums">
          {new Date(inq.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: "actions",
      header: t("colActions"),
      align: "right",
      widthClass: "w-32",
      renderCell: (inq) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-[11px]">
          <Link
            href={`/admin/inquiries/${inq.id}`}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 inline-flex h-8 items-center border px-2.5 uppercase transition-colors"
          >
            {t("btnOpen")}
          </Link>
          <RetroActionMenu
            label={`More actions for inquiry ${inq.ticketId}`}
            menuTitle="INQUIRY // ACTIONS"
            items={buildRowActions(inq)}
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
          <div className="flex items-center gap-2 font-mono text-xs uppercase">
            <a
              href="/api/admin/export?entity=inquiries&format=csv"
              download
              className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex h-10 items-center gap-1.5 border px-3 transition-colors"
            >
              <Download className="text-accent-orange size-3.5" aria-hidden="true" />
              <span>{t("exportCsv")}</span>
            </a>
            <a
              href="/api/admin/export?entity=inquiries&format=json"
              download
              className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-10 items-center gap-1.5 border px-3 transition-colors"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>{t("exportJson")}</span>
            </a>
          </div>
        }
      />

      {selectedIds.size > 0 ? (
        <div
          role="region"
          aria-label="Bulk inquiry actions"
          className="border-accent-orange/60 bg-accent-orange/10 flex flex-wrap items-center justify-between gap-3 border px-4 py-2.5 font-mono text-xs uppercase"
        >
          <span className="text-accent-orange font-semibold tabular-nums">
            {t("bulkSelected", { count: selectedIds.size })}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkStatus("replied")}
              className="border-status-positive/50 bg-status-positive/15 text-status-positive hover:bg-status-positive/25 inline-flex h-8 cursor-pointer items-center gap-1.5 border px-3 disabled:opacity-50"
            >
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              <span>{t("bulkMarkReplied")}</span>
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkStatus("archived")}
              className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex h-8 cursor-pointer items-center gap-1.5 border px-3 disabled:opacity-50"
            >
              <Archive className="size-3.5" aria-hidden="true" />
              <span>{t("bulkArchive")}</span>
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setSelectedIds(new Set())}
              className="border-border text-muted-foreground hover:text-foreground inline-flex h-8 cursor-pointer items-center gap-1 border px-2.5 disabled:opacity-50"
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>{t("bulkClear")}</span>
            </button>
          </div>
        </div>
      ) : null}

      <RetroDataTable
        ariaLabel="Admin inquiries table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(inq) => inq.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder={t("searchPlaceholder")}
        filters={
          <>
            <RetroSelect
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={statusFilterOptions}
              searchable={false}
              menuTitle="FILTER // STATUS"
              ariaLabel="Filter inquiries by status"
              triggerClassName="w-40"
            />
            <RetroSelect
              value={table.state.filters.type ?? ""}
              onValueChange={(v) => table.setFilter("type", v)}
              options={typeOptions}
              clearable
              menuTitle="FILTER // SCOPE"
              ariaLabel="Filter inquiries by project type"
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
        renderMobileCard={(inq) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 font-mono text-xs">
              <span className="text-foreground font-semibold">{inq.ticketId}</span>
              <span className="text-accent-orange uppercase">{statusLabel(inq.status)}</span>
            </div>
            <p className="text-foreground truncate text-sm font-medium" title={inq.name}>
              {inq.name} {inq.company ? `· ${inq.company}` : ""}
            </p>
            <p className="text-accent-orange truncate font-mono text-[11px]" title={inq.email}>
              {inq.email}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1 font-mono text-[11px]">
              <Link
                href={`/admin/inquiries/${inq.id}`}
                className="border-accent-orange/50 text-accent-orange inline-flex h-8 items-center border px-3 uppercase"
              >
                {t("openFullBrief")}
              </Link>
              <RetroActionMenu
                label={`Actions for inquiry ${inq.ticketId}`}
                menuTitle="INQUIRY // ACTIONS"
                items={buildRowActions(inq)}
              />
            </div>
          </div>
        )}
        emptyTitle={t("emptyTitle")}
        emptyDescription={t("emptyDesc")}
      />

      <RetroConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={t("deleteTitle")}
        description={t("deleteDesc", { ticket: pendingDelete?.ticketId ?? "" })}
        itemLabel={pendingDelete ? `${pendingDelete.ticketId} — ${pendingDelete.name}` : undefined}
        itemSublabel={pendingDelete?.email}
        confirmLabel={t("deleteConfirm")}
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
