"use client";

import { useMemo, useState } from "react";
import { Copy, ExternalLink, Link2, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import {
  buildUniqueOptions,
  CATEGORY_OPTIONS,
  CORE_TECH_VOCABULARY,
  PUBLISH_STATUS_OPTIONS,
  WORK_STATUS_OPTIONS,
} from "@/components/admin/admin-types";
import { RetroActionMenu } from "@/components/retro/retro-action-menu";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { Link, useRouter } from "@/i18n/navigation";
import type { PortfolioProject } from "@/lib/content/schema";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";
import { cn } from "@/lib/utils";

const PROJECT_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "sortOrder",
  defaultDir: "asc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["cat", "work", "status", "tech"],
};

export function ProjectsListClient({
  projects: initialProjects,
}: {
  projects: readonly PortfolioProject[];
}): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.projects");
  const { showToast } = useAdminShell();
  const [projects, setProjects] = useState<PortfolioProject[]>([...initialProjects]);
  const [pendingDelete, setPendingDelete] = useState<PortfolioProject | null>(null);
  const [deleting, setDeleting] = useState(false);
  const table = useUrlTableState(PROJECT_TABLE_DEFAULTS);

  const categoryFilterOptions = useMemo<readonly RetroSelectOption[]>(
    () => [{ value: "", label: t("allCategories") }, ...CATEGORY_OPTIONS],
    [t]
  );
  const workFilterOptions = useMemo<readonly RetroSelectOption[]>(
    () => [{ value: "", label: t("allWorkStates") }, ...WORK_STATUS_OPTIONS],
    [t]
  );
  const publishFilterOptions = useMemo<readonly RetroSelectOption[]>(
    () => [{ value: "", label: t("allVisibility") }, ...PUBLISH_STATUS_OPTIONS],
    [t]
  );

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/projects?id=${encodeURIComponent(pendingDelete.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Failed to delete project.");
        return;
      }
      setProjects((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      showToast("ok", t("deletedToast"));
      setPendingDelete(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const techSuggestions = useMemo(
    () =>
      buildUniqueOptions(
        projects.map((p) => p.techStack),
        CORE_TECH_VOCABULARY
      ),
    [projects]
  );

  const selectedTechFilters = useMemo(
    () => (table.state.filters.tech ? table.state.filters.tech.split(",").filter(Boolean) : []),
    [table.state.filters.tech]
  );

  const queryResult = useMemo(
    () =>
      applyTableQuery(projects, table.state, {
        searchAccessor: (p) =>
          `${p.title} ${p.slug} ${p.category} ${p.summary} ${p.techStack.join(" ")} ${p.year}`,
        filterPredicates: {
          cat: (p, v) => p.category === v,
          work: (p, v) => p.workStatus === v,
          status: (p, v) => p.status === v,
          tech: (p, v) =>
            v
              .split(",")
              .filter(Boolean)
              .every((tag) => p.techStack.some((t) => t.toLowerCase() === tag.toLowerCase())),
        },
        sortAccessors: {
          sortOrder: (p) => p.sortOrder,
          title: (p) => p.title,
          category: (p) => p.category,
          year: (p) => p.year,
          status: (p) => p.status,
          featured: (p) => (p.featured ? 1 : 0),
        },
      }),
    [projects, table.state]
  );

  const activeFilters: ActiveFilterChip[] = [];
  if (table.state.filters.cat) {
    activeFilters.push({
      key: "cat",
      label: `CAT: ${table.state.filters.cat}`,
      onClear: () => table.clearFilter("cat"),
    });
  }
  if (table.state.filters.work) {
    activeFilters.push({
      key: "work",
      label: `WORK: ${table.state.filters.work}`,
      onClear: () => table.clearFilter("work"),
    });
  }
  if (table.state.filters.status) {
    activeFilters.push({
      key: "status",
      label: `STATUS: ${table.state.filters.status.toUpperCase()}`,
      onClear: () => table.clearFilter("status"),
    });
  }
  if (selectedTechFilters.length > 0) {
    activeFilters.push({
      key: "tech",
      label: `TECH: ${selectedTechFilters.join(" + ")}`,
      onClear: () => table.clearFilter("tech"),
    });
  }

  const columns: readonly RetroTableColumn<PortfolioProject>[] = [
    {
      id: "sortOrder",
      header: "#",
      sortable: true,
      widthClass: "w-14",
      renderCell: (p) => (
        <span className="text-accent-orange font-mono text-xs tabular-nums">
          #{String(p.sortOrder).padStart(2, "0")}
        </span>
      ),
    },
    {
      id: "title",
      header: t("colTitle"),
      sortable: true,
      renderCell: (p) => {
        const thumb = p.shots?.front || p.previewImage;
        return (
          <div className="flex max-w-[19rem] items-center gap-3 sm:max-w-[23rem] lg:max-w-[26rem]">
            <div className="border-border bg-surface-deep hidden h-10 w-16 shrink-0 items-center justify-center overflow-hidden border sm:flex">
              {thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumb}
                  alt={p.previewImageAlt || p.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-muted-foreground font-mono text-[9px]">NO IMG</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Link
                  href={`/admin/projects/${encodeURIComponent(p.id)}`}
                  className="text-foreground hover:text-accent-orange truncate font-semibold transition-colors"
                  title={p.title}
                >
                  {p.title}
                </Link>
                {p.featured ? (
                  <span
                    className="text-accent-orange shrink-0 font-mono text-[10px]"
                    title="Featured on Homepage"
                  >
                    ★
                  </span>
                ) : null}
              </div>
              <p
                className="text-muted-foreground truncate font-mono text-[11px]"
                title={`/projects/${p.slug}`}
              >
                /projects/{p.slug}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      id: "category",
      header: t("colCategory"),
      sortable: true,
      widthClass: "w-28",
      renderCell: (p) => (
        <span className="border-border text-text-secondary inline-block border px-2 py-0.5 font-mono text-[10.5px] whitespace-nowrap uppercase">
          {p.category}
        </span>
      ),
    },
    {
      id: "year",
      header: t("colYear"),
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-20",
      renderCell: (p) => (
        <span className="text-foreground font-mono text-xs whitespace-nowrap tabular-nums">
          {p.year}
        </span>
      ),
    },
    {
      id: "status",
      header: t("colStatus"),
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-32",
      renderCell: (p) => (
        <div className="font-mono text-[10.5px] whitespace-nowrap uppercase">
          <span
            className={p.status === "published" ? "text-status-positive" : "text-muted-foreground"}
          >
            {p.status}
          </span>
          <span className="text-muted-foreground block text-[10px]">{p.workStatus}</span>
        </div>
      ),
    },
    {
      id: "actions",
      header: t("colActions"),
      align: "right",
      widthClass: "w-28",
      renderCell: (p) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs">
          <Link
            href={`/admin/projects/${encodeURIComponent(p.id)}`}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 inline-flex h-8 items-center border px-2.5 text-[11px] uppercase transition-colors"
          >
            {t("btnEdit")}
          </Link>
          <RetroActionMenu
            label={`More actions for ${p.title}`}
            menuTitle="PROJECT // ACTIONS"
            items={[
              {
                type: "link",
                id: "view",
                label: t("actionViewLive"),
                href: `/projects/${p.slug}`,
                external: true,
                icon: <ExternalLink className="size-3.5" />,
              },
              {
                type: "link",
                id: "edit",
                label: t("actionEdit"),
                href: `/admin/projects/${encodeURIComponent(p.id)}`,
                icon: <Pencil className="size-3.5" />,
              },
              {
                id: "copy-url",
                label: t("copyPublicUrl"),
                icon: <Copy className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(
                    `${window.location.origin}/projects/${p.slug}`
                  );
                  showToast("ok", `Copied /projects/${p.slug} URL.`);
                },
              },
              {
                id: "copy-edit-link",
                label: t("copyEditorLink"),
                icon: <Link2 className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(
                    `${window.location.origin}/admin/projects/${encodeURIComponent(p.id)}`
                  );
                  showToast("ok", "Copied direct editor URL.");
                },
              },
              { type: "separator", id: "sep-danger" },
              {
                id: "delete",
                label: t("actionDelete"),
                tone: "danger",
                icon: <Trash2 className="size-3.5" />,
                onSelect: () => setPendingDelete(p),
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
          <RetroButton href="/admin/projects/new" variant="primary" size="md">
            <span>+ {t("newButton")}</span>
          </RetroButton>
        }
      />

      <RetroDataTable
        ariaLabel="Admin projects table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(p) => p.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder={t("searchPlaceholder")}
        filters={
          <>
            <RetroSelect
              value={table.state.filters.cat ?? ""}
              onValueChange={(v) => table.setFilter("cat", v)}
              options={categoryFilterOptions}
              clearable
              menuTitle="FILTER // CATEGORY"
              ariaLabel="Filter projects by category"
              triggerClassName="w-40"
            />
            <RetroSelect
              value={table.state.filters.work ?? ""}
              onValueChange={(v) => table.setFilter("work", v)}
              options={workFilterOptions}
              searchable={false}
              menuTitle="FILTER // DELIVERY"
              ariaLabel="Filter projects by delivery status"
              triggerClassName="w-44"
            />
            <RetroSelect
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={publishFilterOptions}
              searchable={false}
              menuTitle="FILTER // VISIBILITY"
              ariaLabel="Filter projects by visibility"
              triggerClassName="w-36"
            />
            <div className="min-w-[14rem]">
              <RetroMultiCombobox
                values={selectedTechFilters}
                onValuesChange={(vals) => table.setFilter("tech", vals.join(","))}
                suggestions={techSuggestions}
                creatable={false}
                maxItems={4}
                placeholder={t("techFilterPlaceholder")}
                menuTitle="FILTER // TECH STACK"
                ariaLabel="Filter projects by tech stack"
              />
            </div>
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
        renderMobileCard={(p) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-accent-orange">
                #{String(p.sortOrder).padStart(2, "0")} · {p.category.toUpperCase()}
              </span>
              <span
                className={cn(
                  "uppercase",
                  p.status === "published" ? "text-status-positive" : "text-muted-foreground"
                )}
              >
                {p.status} · {p.year}
              </span>
            </div>
            <p className="text-foreground truncate text-sm font-semibold" title={p.title}>
              {p.title} {p.featured ? <span className="text-accent-orange">★</span> : null}
            </p>
            <p
              className="text-muted-foreground truncate font-mono text-[11px]"
              title={`/projects/${p.slug}`}
            >
              /projects/{p.slug}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1 font-mono text-xs">
              <Link
                href={`/admin/projects/${encodeURIComponent(p.id)}`}
                className="border-accent-orange/50 text-accent-orange inline-flex h-8 items-center border px-3 text-[11px] uppercase"
              >
                {t("btnEdit")}
              </Link>
              <RetroActionMenu
                label={`Actions for ${p.title}`}
                menuTitle="PROJECT // ACTIONS"
                items={[
                  {
                    type: "link",
                    id: "view",
                    label: t("actionViewLive"),
                    href: `/projects/${p.slug}`,
                    external: true,
                    icon: <ExternalLink className="size-3.5" />,
                  },
                  {
                    id: "copy-url",
                    label: t("copyPublicUrl"),
                    icon: <Copy className="size-3.5" />,
                    onSelect: () => {
                      void navigator.clipboard?.writeText(
                        `${window.location.origin}/projects/${p.slug}`
                      );
                      showToast("ok", `Copied /projects/${p.slug} URL.`);
                    },
                  },
                ]}
              />
            </div>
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
        itemSublabel={pendingDelete ? `/projects/${pendingDelete.slug}` : undefined}
        requirePhrase="DELETE"
        confirmLabel={t("deleteConfirm")}
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
