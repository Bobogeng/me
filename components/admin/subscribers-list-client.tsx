"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Copy, Download, Trash2, UserX } from "lucide-react";
import { useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import type { AdminSubscriberItem } from "@/components/admin/admin-types";
import { RetroActionMenu, type RetroActionMenuItem } from "@/components/retro/retro-action-menu";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { useRouter } from "@/i18n/navigation";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";
import { cn } from "@/lib/utils";

const SUBSCRIBER_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "updatedAt",
  defaultDir: "desc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["status", "locale"],
};

export function SubscribersListClient({
  initialSubscribers,
}: {
  initialSubscribers: readonly AdminSubscriberItem[];
}): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.subscribers");
  const { showToast } = useAdminShell();
  const [subscribers, setSubscribers] = useState<AdminSubscriberItem[]>([...initialSubscribers]);
  const [pendingDelete, setPendingDelete] = useState<AdminSubscriberItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const table = useUrlTableState(SUBSCRIBER_TABLE_DEFAULTS);

  const statusOptions: readonly RetroSelectOption[] = [
    { value: "", label: t("filterAllStatuses") },
    { value: "confirmed", label: t("statusConfirmed"), meta: "ACTIVE" },
    { value: "pending", label: t("statusPending"), meta: "WAIT" },
    { value: "unsubscribed", label: t("statusUnsubscribed"), meta: "OPT-OUT" },
  ];

  const localeOptions: readonly RetroSelectOption[] = [
    { value: "", label: t("filterAllLocales") },
    { value: "en", label: "English (EN)", meta: "EN" },
    { value: "id", label: "Bahasa Indonesia (ID)", meta: "ID" },
  ];

  const counts = useMemo(() => {
    let confirmed = 0;
    let pending = 0;
    let unsubscribed = 0;
    for (const s of subscribers) {
      if (s.status === "confirmed") confirmed += 1;
      else if (s.status === "pending") pending += 1;
      else unsubscribed += 1;
    }
    return { confirmed, pending, unsubscribed, total: subscribers.length };
  }, [subscribers]);

  const queryResult = useMemo(
    () =>
      applyTableQuery(subscribers, table.state, {
        searchAccessor: (sub) => `${sub.email} ${sub.locale} ${sub.status}`,
        filterPredicates: {
          status: (sub, val) => sub.status === val,
          locale: (sub, val) => sub.locale === val,
        },
        sortAccessors: {
          email: (sub) => sub.email,
          locale: (sub) => sub.locale,
          status: (sub) => sub.status,
          subscribedAt: (sub) => new Date(sub.subscribedAt).getTime(),
          updatedAt: (sub) => new Date(sub.updatedAt).getTime(),
        },
      }),
    [subscribers, table.state]
  );

  const activeFilters: ActiveFilterChip[] = [];
  if (table.state.filters.status) {
    activeFilters.push({
      key: "status",
      label: `STATUS: ${table.state.filters.status.toUpperCase()}`,
      onClear: () => table.clearFilter("status"),
    });
  }
  if (table.state.filters.locale) {
    activeFilters.push({
      key: "locale",
      label: `LOCALE: ${table.state.filters.locale.toUpperCase()}`,
      onClear: () => table.clearFilter("locale"),
    });
  }

  const updateStatus = async (id: string, status: "confirmed" | "unsubscribed") => {
    const res = await fetch("/api/admin/subscribers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      showToast("err", t("updateFailed"));
      return;
    }
    const nowIso = new Date().toISOString();
    setSubscribers((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              confirmedAt: status === "confirmed" ? (item.confirmedAt ?? nowIso) : item.confirmedAt,
              unsubscribedAt: status === "unsubscribed" ? nowIso : null,
              updatedAt: nowIso,
            }
          : item
      )
    );
    showToast("ok", t("statusUpdated"));
    router.refresh();
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/subscribers?id=${encodeURIComponent(pendingDelete.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", t("deleteFailed"));
        return;
      }
      setSubscribers((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      showToast("ok", t("deletedToast", { email: pendingDelete.email }));
      setPendingDelete(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const buildRowActions = (sub: AdminSubscriberItem): RetroActionMenuItem[] => {
    const items: RetroActionMenuItem[] = [
      {
        id: "copy-email",
        label: t("actionCopyEmail"),
        icon: <Copy className="size-3.5" />,
        onSelect: () => {
          void navigator.clipboard?.writeText(sub.email);
          showToast("ok", `Copied ${sub.email}`);
        },
      },
    ];

    if (sub.status !== "confirmed") {
      items.push({
        id: "mark-confirmed",
        label: t("actionConfirm"),
        tone: "positive",
        icon: <CheckCircle2 className="size-3.5" />,
        onSelect: () => void updateStatus(sub.id, "confirmed"),
      });
    }

    if (sub.status !== "unsubscribed") {
      items.push({
        id: "mark-unsubscribed",
        label: t("actionUnsubscribe"),
        icon: <UserX className="size-3.5" />,
        onSelect: () => void updateStatus(sub.id, "unsubscribed"),
      });
    }

    items.push(
      { type: "separator", id: "sep-danger" },
      {
        id: "delete",
        label: t("actionDelete"),
        tone: "danger",
        icon: <Trash2 className="size-3.5" />,
        onSelect: () => setPendingDelete(sub),
      }
    );

    return items;
  };

  const columns: readonly RetroTableColumn<AdminSubscriberItem>[] = [
    {
      id: "email",
      header: t("colEmail"),
      sortable: true,
      renderCell: (sub) => (
        <span
          className="text-foreground block max-w-[18rem] truncate font-mono text-xs"
          title={sub.email}
        >
          {sub.email}
        </span>
      ),
    },
    {
      id: "locale",
      header: t("colLocale"),
      sortable: true,
      widthClass: "w-24",
      renderCell: (sub) => (
        <span className="border-border bg-surface-deep text-text-secondary border px-2 py-0.5 font-mono text-[10.5px] uppercase">
          {sub.locale}
        </span>
      ),
    },
    {
      id: "status",
      header: t("colStatus"),
      sortable: true,
      widthClass: "w-36",
      renderCell: (sub) => (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] uppercase",
            sub.status === "confirmed"
              ? "border-status-positive/45 bg-status-positive/10 text-status-positive"
              : sub.status === "pending"
                ? "border-accent-orange/45 bg-accent-orange/10 text-accent-orange"
                : "border-border text-muted-foreground"
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0",
              sub.status === "confirmed"
                ? "bg-status-positive"
                : sub.status === "pending"
                  ? "bg-accent-orange"
                  : "bg-muted-foreground"
            )}
          />
          <span>
            {sub.status === "confirmed"
              ? t("statusConfirmed")
              : sub.status === "pending"
                ? t("statusPending")
                : t("statusUnsubscribed")}
          </span>
        </span>
      ),
    },
    {
      id: "subscribedAt",
      header: t("colSubscribed"),
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-44",
      renderCell: (sub) => (
        <span className="text-muted-foreground font-mono text-[11px] whitespace-nowrap tabular-nums">
          {new Date(sub.subscribedAt).toLocaleString()}
        </span>
      ),
    },
    {
      id: "updatedAt",
      header: t("colUpdated"),
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-44",
      renderCell: (sub) => (
        <span className="text-muted-foreground font-mono text-[11px] whitespace-nowrap tabular-nums">
          {new Date(sub.updatedAt).toLocaleString()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      align: "right",
      widthClass: "w-14",
      renderCell: (sub) => (
        <div className="flex justify-end">
          <RetroActionMenu
            menuTitle="SUBSCRIBER // ACTIONS"
            label={`Actions for ${sub.email}`}
            items={buildRowActions(sub)}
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
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase">
            <a
              href="/api/admin/export?entity=subscribers&format=csv"
              download
              className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex h-10 items-center gap-1.5 border px-3 transition-colors"
            >
              <Download className="text-accent-orange size-3.5" aria-hidden="true" />
              <span>{t("exportCsv")}</span>
            </a>
            <a
              href="/api/admin/export?entity=subscribers&format=json"
              download
              className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-10 items-center gap-1.5 border px-3 transition-colors"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>{t("exportJson")}</span>
            </a>
          </div>
        }
      />

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { code: "SUB-01", label: t("statConfirmed"), val: counts.confirmed, tone: "positive" },
          { code: "SUB-02", label: t("statPending"), val: counts.pending, tone: "accent" },
          { code: "SUB-03", label: t("statUnsubscribed"), val: counts.unsubscribed, tone: "muted" },
          { code: "SUB-04", label: t("statTotal"), val: counts.total, tone: "default" },
        ].map((kpi, idx) => (
          <div key={kpi.code} className="border-border bg-card border p-4">
            <p className="text-muted-foreground font-mono text-[10px] uppercase">{kpi.code}</p>
            <p
              className={cn(
                "font-display mt-2 text-3xl font-semibold tabular-nums",
                kpi.tone === "positive"
                  ? "text-status-positive"
                  : kpi.tone === "accent"
                    ? "text-accent-orange"
                    : "text-foreground"
              )}
            >
              <RetroRollingNumber
                value={kpi.val}
                delayMs={120 + idx * 75}
                durationMs={860}
                triggerOnView={false}
              />
            </p>
            <p className="text-text-secondary mt-1 font-mono text-xs">{kpi.label}</p>
          </div>
        ))}
      </div>

      <RetroDataTable
        ariaLabel="Admin notes subscribers table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(sub) => sub.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder={t("searchPlaceholder")}
        filters={
          <>
            <RetroSelect
              ariaLabel="Filter by subscription status"
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={statusOptions}
              searchable={false}
              menuTitle="FILTER // STATUS"
              triggerClassName="w-40"
            />
            <RetroSelect
              ariaLabel="Filter by locale"
              value={table.state.filters.locale ?? ""}
              onValueChange={(v) => table.setFilter("locale", v)}
              options={localeOptions}
              searchable={false}
              menuTitle="FILTER // LOCALE"
              triggerClassName="w-44"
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
        renderMobileCard={(sub) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 font-mono text-xs">
              <span className="text-foreground truncate font-medium">{sub.email}</span>
              <span className="text-accent-orange shrink-0 uppercase">{sub.locale}</span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1 font-mono text-[11px]">
              <span className="text-muted-foreground uppercase">{sub.status}</span>
              <RetroActionMenu
                label={`Actions for ${sub.email}`}
                menuTitle="SUBSCRIBER // ACTIONS"
                items={buildRowActions(sub)}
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
        description={t("deleteDesc")}
        itemLabel={pendingDelete?.email ?? ""}
        itemSublabel={
          pendingDelete
            ? `${pendingDelete.status.toUpperCase()} · ${pendingDelete.locale.toUpperCase()}`
            : ""
        }
        confirmLabel={t("deleteConfirm")}
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
