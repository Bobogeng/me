"use client";

import { useMemo, useState } from "react";
import { Archive, CheckCircle2, Copy, Download, Eye, Trash2 } from "lucide-react";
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

const STATUS_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All statuses" },
  { value: "new", label: "New", meta: "OPEN" },
  { value: "replied", label: "Replied", meta: "DONE" },
  { value: "archived", label: "Archived" },
];

export function InquiriesListClient({
  initialInquiries,
}: {
  initialInquiries: readonly AdminInquiryItem[];
}): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.inquiries");
  const { showToast } = useAdminShell();
  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>([...initialInquiries]);
  const [pendingDelete, setPendingDelete] = useState<AdminInquiryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const table = useUrlTableState(INQUIRY_TABLE_DEFAULTS);

  const typeOptions = useMemo<RetroSelectOption[]>(() => {
    const unique = Array.from(
      new Set(inquiries.map((i) => i.projectType.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
    return [
      { value: "", label: "All project types" },
      ...unique.map((t) => ({ value: t, label: t })),
    ];
  }, [inquiries]);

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
    showToast("ok", `Inquiry marked as ${status.toUpperCase()}.`);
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
      showToast("ok", `Deleted inquiry ${pendingDelete.ticketId}.`);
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
        label: "Open Full Brief",
        href: `/admin/inquiries/${inq.id}`,
        icon: <Eye className="size-3.5" />,
      },
      {
        id: "copy-email",
        label: "Copy Sender Email",
        icon: <Copy className="size-3.5" />,
        onSelect: () => {
          void navigator.clipboard?.writeText(inq.email);
          showToast("ok", `Copied ${inq.email} to clipboard.`);
        },
      },
    ];
    if (inq.status !== "replied") {
      items.push({
        id: "replied",
        label: "Mark as Replied",
        tone: "positive",
        icon: <CheckCircle2 className="size-3.5" />,
        onSelect: () => void updateStatus(inq.id, "replied"),
      });
    }
    if (inq.status !== "archived") {
      items.push({
        id: "archive",
        label: "Archive Inquiry",
        icon: <Archive className="size-3.5" />,
        onSelect: () => void updateStatus(inq.id, "archived"),
      });
    }
    items.push(
      { type: "separator", id: "sep-danger" },
      {
        id: "delete",
        label: "Delete Inquiry...",
        tone: "danger",
        icon: <Trash2 className="size-3.5" />,
        onSelect: () => setPendingDelete(inq),
      }
    );
    return items;
  };

  const columns: readonly RetroTableColumn<AdminInquiryItem>[] = [
    {
      id: "ticketId",
      header: "Ticket",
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
      header: "Sender",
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
      header: "Project Type",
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
      header: "Status",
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
          {inq.status}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: "Received",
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
      header: "Actions",
      align: "right",
      widthClass: "w-32",
      renderCell: (inq) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-[11px]">
          <Link
            href={`/admin/inquiries/${inq.id}`}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 inline-flex h-8 items-center border px-2.5 uppercase transition-colors"
          >
            OPEN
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

      <RetroDataTable
        ariaLabel="Admin inquiries table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(inq) => inq.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search ticket, sender, email, company, or brief..."
        filters={
          <>
            <RetroSelect
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={STATUS_FILTER_OPTIONS}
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
              menuTitle="FILTER // PROJECT TYPE"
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
              <span className="text-accent-orange uppercase">{inq.status}</span>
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
                OPEN BRIEF
              </Link>
              <RetroActionMenu
                label={`Actions for inquiry ${inq.ticketId}`}
                menuTitle="INQUIRY // ACTIONS"
                items={buildRowActions(inq)}
              />
            </div>
          </div>
        )}
        emptyTitle="No inquiries found"
        emptyDescription="Submissions from bobogeng.com/#contact appear here instantly."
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
