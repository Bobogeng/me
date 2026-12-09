"use client";

import { useMemo, useState } from "react";
import { Archive, CheckCircle2, ChevronDown, ChevronUp, Copy, Trash2 } from "lucide-react";
import type { AdminInquiryItem, ShowToastFn } from "@/components/admin/admin-types";
import { RetroCheckIcon, RetroCopyIcon } from "@/components/icons/retro-ui-icons";
import { RetroActionMenu, type RetroActionMenuItem } from "@/components/retro/retro-action-menu";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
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

export function InquiriesTab({
  inquiries,
  onUpdateStatus,
  onDelete,
  showToast,
}: {
  inquiries: readonly AdminInquiryItem[];
  onUpdateStatus: (id: string, status: "new" | "replied" | "archived") => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  showToast: ShowToastFn;
}): React.JSX.Element {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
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

  const copyEmail = (inq: AdminInquiryItem) => {
    void navigator.clipboard?.writeText(inq.email);
    setCopiedId(inq.id);
    showToast("ok", `Copied ${inq.email} to clipboard.`);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDelete(pendingDelete.id);
      if (expandedId === pendingDelete.id) setExpandedId(null);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const buildRowActions = (inq: AdminInquiryItem): RetroActionMenuItem[] => {
    const items: RetroActionMenuItem[] = [
      {
        id: "copy-email",
        label: "Copy Sender Email",
        icon: <Copy className="size-3.5" />,
        onSelect: () => copyEmail(inq),
      },
    ];
    if (inq.status !== "replied") {
      items.push({
        id: "replied",
        label: "Mark as Replied",
        tone: "positive",
        icon: <CheckCircle2 className="size-3.5" />,
        onSelect: () => void onUpdateStatus(inq.id, "replied"),
      });
    }
    if (inq.status !== "archived") {
      items.push({
        id: "archive",
        label: "Archive Inquiry",
        icon: <Archive className="size-3.5" />,
        onSelect: () => void onUpdateStatus(inq.id, "archived"),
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
        <div className="flex items-center gap-2 font-mono text-xs whitespace-nowrap">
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
          <span className="text-foreground font-semibold">{inq.ticketId}</span>
        </div>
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
      renderCell: (inq) => {
        const isOpen = expandedId === inq.id;
        return (
          <div className="inline-flex items-center justify-end gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setExpandedId(isOpen ? null : inq.id)}
              aria-expanded={isOpen}
              className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 inline-flex h-8 cursor-pointer items-center gap-1 border px-2.5 uppercase transition-colors"
            >
              <span>{isOpen ? "HIDE" : "BRIEF"}</span>
              {isOpen ? (
                <ChevronUp className="size-3" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3" aria-hidden="true" />
              )}
            </button>
            <RetroActionMenu
              label={`More actions for inquiry ${inq.ticketId}`}
              menuTitle="INQUIRY // ACTIONS"
              items={buildRowActions(inq)}
            />
          </div>
        );
      },
    },
  ];

  const renderExpandedBrief = (inq: AdminInquiryItem) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
        <span className="text-accent-orange uppercase">
          INQUIRY BRIEF // {inq.ticketId} · {inq.projectType}
        </span>
        <span className="text-muted-foreground tabular-nums">
          {new Date(inq.createdAt).toLocaleString()}
        </span>
      </div>
      {inq.budgetRange ? (
        <p className="text-muted-foreground font-mono text-xs">
          SCOPE / BUDGET: <span className="text-foreground">{inq.budgetRange}</span>
        </p>
      ) : null}
      <p className="border-border bg-card text-text-secondary border p-3.5 text-sm leading-relaxed whitespace-pre-wrap">
        {inq.message}
      </p>
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        <button
          type="button"
          onClick={() => copyEmail(inq)}
          className="border-border bg-card text-foreground hover:border-accent-orange inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5"
        >
          {copiedId === inq.id ? (
            <RetroCheckIcon className="text-status-positive size-3.5" />
          ) : (
            <RetroCopyIcon className="size-3.5" />
          )}
          <span>{copiedId === inq.id ? "COPIED" : "COPY EMAIL"}</span>
        </button>

        {inq.status !== "replied" ? (
          <button
            type="button"
            onClick={() => void onUpdateStatus(inq.id, "replied")}
            className="border-status-positive/40 bg-status-positive/10 text-status-positive cursor-pointer border px-2.5 py-1.5"
          >
            MARK REPLIED
          </button>
        ) : null}

        {inq.status !== "archived" ? (
          <button
            type="button"
            onClick={() => void onUpdateStatus(inq.id, "archived")}
            className="border-border text-text-secondary hover:text-foreground cursor-pointer border px-2.5 py-1.5"
          >
            ARCHIVE
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => setPendingDelete(inq)}
          className="border-destructive/40 text-destructive hover:bg-destructive/10 ml-auto cursor-pointer border px-2.5 py-1.5"
        >
          DELETE...
        </button>
      </div>
    </div>
  );

  return (
    <>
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
        expandedRowId={expandedId}
        renderExpandedRow={renderExpandedBrief}
        renderMobileCard={(inq) => {
          const isOpen = expandedId === inq.id;
          return (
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
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : inq.id)}
                  className="border-accent-orange/50 text-accent-orange h-8 border px-2.5 uppercase"
                >
                  {isOpen ? "HIDE BRIEF" : "VIEW BRIEF"}
                </button>
                <RetroActionMenu
                  label={`Actions for inquiry ${inq.ticketId}`}
                  menuTitle="INQUIRY // ACTIONS"
                  items={buildRowActions(inq)}
                />
              </div>
            </div>
          );
        }}
        emptyTitle="No inquiries found"
        emptyDescription="Submissions from bobogeng.com/#contact appear here instantly."
      />

      <RetroConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete Project Inquiry?"
        description="This permanently removes this client inquiry from PostgreSQL. Archive it instead if you want to keep a record."
        itemLabel={pendingDelete ? `${pendingDelete.ticketId} — ${pendingDelete.name}` : undefined}
        itemSublabel={pendingDelete?.email}
        confirmLabel="Delete Inquiry"
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
