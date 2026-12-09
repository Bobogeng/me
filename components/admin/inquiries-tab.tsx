"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { AdminInquiryItem, ShowToastFn } from "@/components/admin/admin-types";
import { RetroCheckIcon, RetroCopyIcon } from "@/components/icons/retro-ui-icons";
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

  const columns: readonly RetroTableColumn<AdminInquiryItem>[] = [
    {
      id: "ticketId",
      header: "Ticket",
      sortable: true,
      renderCell: (inq) => (
        <div className="flex items-center gap-2 font-mono text-xs">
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
        <div className="min-w-0">
          <p className="text-foreground truncate font-medium">
            {inq.name}
            {inq.company ? (
              <span className="text-text-secondary font-normal"> · {inq.company}</span>
            ) : null}
          </p>
          <p className="text-accent-orange truncate font-mono text-[11px]">{inq.email}</p>
        </div>
      ),
    },
    {
      id: "projectType",
      header: "Project Type",
      sortable: true,
      hideOnMobile: true,
      renderCell: (inq) => (
        <div className="font-mono text-xs">
          <p className="text-foreground">{inq.projectType}</p>
          {inq.budgetRange ? (
            <p className="text-muted-foreground text-[10.5px]">{inq.budgetRange}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortable: true,
      renderCell: (inq) => (
        <span
          className={cn(
            "inline-block border px-2 py-0.5 font-mono text-[10px] uppercase",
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
      renderCell: (inq) => (
        <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
          {new Date(inq.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      renderCell: (inq) => {
        const isOpen = expandedId === inq.id;
        return (
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setExpandedId(isOpen ? null : inq.id)}
              aria-expanded={isOpen}
              className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 inline-flex cursor-pointer items-center gap-1 border px-2.5 py-1 uppercase"
            >
              <span>{isOpen ? "HIDE" : "BRIEF"}</span>
              {isOpen ? (
                <ChevronUp className="size-3" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3" aria-hidden="true" />
              )}
            </button>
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
          onClick={() => void onDelete(inq.id)}
          className="border-destructive/40 text-destructive hover:bg-destructive/10 ml-auto cursor-pointer border px-2.5 py-1.5"
        >
          DELETE
        </button>
      </div>
    </div>
  );

  return (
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
            <p className="text-foreground text-sm font-medium">
              {inq.name} {inq.company ? `· ${inq.company}` : ""}
            </p>
            <p className="text-accent-orange font-mono text-[11px]">{inq.email}</p>
            <div className="flex items-center justify-between pt-1 font-mono text-[11px]">
              <span className="text-muted-foreground">{inq.projectType}</span>
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : inq.id)}
                className="border-accent-orange/50 text-accent-orange border px-2.5 py-1 uppercase"
              >
                {isOpen ? "HIDE BRIEF" : "VIEW BRIEF"}
              </button>
            </div>
          </div>
        );
      }}
      emptyTitle="No inquiries found"
      emptyDescription="Submissions from bobogeng.com/#contact appear here instantly."
    />
  );
}
