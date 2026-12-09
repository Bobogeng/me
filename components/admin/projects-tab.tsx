"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Copy, ExternalLink, Link2, Pencil } from "lucide-react";
import {
  buildUniqueOptions,
  CATEGORY_OPTIONS,
  CORE_TECH_VOCABULARY,
  PUBLISH_STATUS_OPTIONS,
  SHOT_LAYOUT_OPTIONS,
  uploadAdminMedia,
  WORK_STATUS_OPTIONS,
  type ShowToastFn,
} from "@/components/admin/admin-types";
import { LiveEditSplitLayout, ProjectLivePreview } from "@/components/admin/live-preview-pane";
import { RetroActionMenu } from "@/components/retro/retro-action-menu";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import {
  RetroCheckbox,
  RetroInput,
  RetroSelect,
  RetroTextarea,
  type RetroSelectOption,
} from "@/components/retro/retro-form-controls";
import { RetroMediaDropzone } from "@/components/retro/retro-media-dropzone";
import type { PortfolioProject, ProjectCategory, ProjectWorkStatus } from "@/lib/content/schema";
import {
  updateUrlSearchParams,
  useUrlSearchString,
  useUrlTableState,
} from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";
import { cn } from "@/lib/utils";

const PROJECT_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "sortOrder",
  defaultDir: "asc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["cat", "work", "status", "tech"],
};

const CATEGORY_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All categories" },
  ...CATEGORY_OPTIONS,
];

const WORK_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All delivery states" },
  ...WORK_STATUS_OPTIONS,
];

const PUBLISH_FILTER_OPTIONS: readonly RetroSelectOption[] = [
  { value: "", label: "All visibility" },
  ...PUBLISH_STATUS_OPTIONS,
];

export function ProjectsTab({
  projects,
  onProjectsChange,
  r2Configured,
  showToast,
}: {
  projects: readonly PortfolioProject[];
  onProjectsChange: (updater: (prev: PortfolioProject[]) => PortfolioProject[]) => void;
  r2Configured: boolean;
  showToast: ShowToastFn;
}): React.JSX.Element {
  const urlSearch = useUrlSearchString();
  const table = useUrlTableState(PROJECT_TABLE_DEFAULTS);

  const editParam = useMemo(() => new URLSearchParams(urlSearch).get("edit") ?? "", [urlSearch]);
  const sourceProject = useMemo(
    () =>
      editParam ? (projects.find((p) => p.id === editParam || p.slug === editParam) ?? null) : null,
    [editParam, projects]
  );

  const [draftProject, setDraftProject] = useState<PortfolioProject | null>(null);
  const editingProject =
    draftProject && sourceProject && draftProject.id === sourceProject.id
      ? draftProject
      : sourceProject;
  const isEditDirty = Boolean(
    draftProject &&
    sourceProject &&
    draftProject.id === sourceProject.id &&
    JSON.stringify(draftProject) !== JSON.stringify(sourceProject)
  );

  const [creatingProject, setCreatingProject] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newProj, setNewProj] = useState({
    title: "",
    slug: "",
    category: "Web" as ProjectCategory,
    workStatus: "Production" as ProjectWorkStatus,
    year: 2026,
    summary: "",
    architectureNote: "",
    techStack: [] as string[],
    featured: false,
  });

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

  const openEditor = (project: PortfolioProject) => {
    setCreatingProject(false);
    setDraftProject(project);
    updateUrlSearchParams((params) => params.set("edit", project.id));
  };

  const closeEditor = () => {
    setDraftProject(null);
    updateUrlSearchParams((params) => params.delete("edit"));
  };

  const patchEditing = (updater: (cur: PortfolioProject) => PortfolioProject) => {
    if (!editingProject) return;
    setDraftProject(updater(editingProject));
  };

  const handleCreateProject = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProj),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        project?: PortfolioProject;
        error?: string;
      };
      if (!res.ok || !data.project) {
        showToast("err", data.error ?? "Failed to create project.");
        return;
      }
      onProjectsChange((prev) => [...prev, data.project!]);
      setCreatingProject(false);
      setNewProj({
        title: "",
        slug: "",
        category: "Web",
        workStatus: "Production",
        year: 2026,
        summary: "",
        architectureNote: "",
        techStack: [],
        featured: false,
      });
      showToast("ok", `Created "${data.project.title}" & revalidated live portfolio.`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProject = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!editingProject) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editingProject,
          shots: editingProject.shots ?? null,
          expectedUpdatedAt: editingProject.updatedAt,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        project?: PortfolioProject;
        error?: string;
      };
      if (!res.ok || !data.project) {
        showToast("err", data.error ?? "Failed to update project.");
        return;
      }
      onProjectsChange((prev) =>
        prev
          .map((p) => (p.id === data.project!.id ? data.project! : p))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
      closeEditor();
      showToast("ok", `Saved "${data.project.title}" & revalidated live portfolio.`);
    } finally {
      setSaving(false);
    }
  };

  const newProjPreviewModel: PortfolioProject = useMemo(
    () => ({
      id: "draft-new",
      slug: newProj.slug || "new-project",
      title: newProj.title || "Untitled Project",
      category: newProj.category,
      status: "published",
      workStatus: newProj.workStatus,
      year: newProj.year,
      featured: newProj.featured,
      sortOrder: projects.length + 1,
      summary: newProj.summary,
      architectureNote: newProj.architectureNote || newProj.techStack.join(" · "),
      techStack: newProj.techStack,
      credits: [{ label: "Year", value: String(newProj.year) }],
      links: [],
      gallery: [],
      updatedAt: new Date().toISOString(),
    }),
    [newProj, projects.length]
  );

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
      header: "Project",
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
                <p className="text-foreground truncate font-semibold" title={p.title}>
                  {p.title}
                </p>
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
      header: "Category",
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
      header: "Year",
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
      header: "Status",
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
      header: "Actions",
      align: "right",
      widthClass: "w-28",
      renderCell: (p) => (
        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => openEditor(p)}
            className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 h-8 cursor-pointer border px-2.5 text-[11px] uppercase transition-colors"
          >
            EDIT
          </button>
          <RetroActionMenu
            label={`More actions for ${p.title}`}
            menuTitle="PROJECT // ACTIONS"
            items={[
              {
                type: "link",
                id: "view",
                label: "View Case Study",
                href: `/projects/${p.slug}`,
                external: true,
                icon: <ExternalLink className="size-3.5" />,
              },
              {
                id: "edit",
                label: "Open Rich Editor",
                icon: <Pencil className="size-3.5" />,
                onSelect: () => openEditor(p),
              },
              {
                id: "copy-url",
                label: "Copy Public URL",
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
                label: "Copy Editor Link",
                icon: <Link2 className="size-3.5" />,
                onSelect: () => {
                  void navigator.clipboard?.writeText(
                    `${window.location.origin}/admin?tab=projects&edit=${encodeURIComponent(p.id)}`
                  );
                  showToast("ok", "Copied direct editor deep-link.");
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
      {/* Create New Project Form (Split-Pane Live Preview) */}
      {creatingProject ? (
        <LiveEditSplitLayout
          title="CREATE NEW PROJECT"
          subtitle="Live card preview updates as you type"
          isDirty={Boolean(newProj.title || newProj.summary)}
          onCancel={() => setCreatingProject(false)}
          editor={
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Project Title <span className="text-accent-orange">*</span>
                  </label>
                  <RetroInput
                    required
                    placeholder="Project title"
                    value={newProj.title}
                    onChange={(e) => setNewProj({ ...newProj, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Slug <span className="text-accent-orange">*</span>
                  </label>
                  <RetroInput
                    required
                    placeholder="slug-lowercase-hyphen"
                    value={newProj.slug}
                    onChange={(e) => setNewProj({ ...newProj, slug: e.target.value })}
                    className="font-mono"
                  />
                </div>
                <RetroSelect
                  label="Category"
                  menuTitle="PROJECT // CATEGORY"
                  value={newProj.category}
                  onValueChange={(v) => setNewProj({ ...newProj, category: v as ProjectCategory })}
                  options={CATEGORY_OPTIONS}
                />
                <RetroSelect
                  label="Work Status"
                  menuTitle="PROJECT // STATUS"
                  value={newProj.workStatus}
                  onValueChange={(v) =>
                    setNewProj({ ...newProj, workStatus: v as ProjectWorkStatus })
                  }
                  options={WORK_STATUS_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Year
                  </label>
                  <RetroInput
                    type="number"
                    value={newProj.year}
                    onChange={(e) =>
                      setNewProj({
                        ...newProj,
                        year: Number.parseInt(e.target.value, 10) || 2026,
                      })
                    }
                    className="font-mono"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Architecture Note
                  </label>
                  <RetroInput
                    placeholder="Short technical callout..."
                    value={newProj.architectureNote}
                    onChange={(e) => setNewProj({ ...newProj, architectureNote: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Summary <span className="text-accent-orange">*</span>
                </label>
                <RetroTextarea
                  required
                  rows={3}
                  placeholder="Project summary..."
                  value={newProj.summary}
                  onChange={(e) => setNewProj({ ...newProj, summary: e.target.value })}
                />
              </div>

              <RetroMultiCombobox
                label="Tech Stack"
                menuTitle="STACK // SELECT OR CREATE"
                values={newProj.techStack}
                onValuesChange={(next) => setNewProj({ ...newProj, techStack: next })}
                suggestions={techSuggestions}
                creatable
                maxItems={12}
                placeholder="Type to search or add stack..."
              />

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <RetroCheckbox
                  checked={newProj.featured}
                  onCheckedChange={(checked) => setNewProj({ ...newProj, featured: checked })}
                  label="Featured on Homepage"
                />
                <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                  <span>{saving ? "Publishing..." : "Publish Project"}</span>
                </RetroButton>
              </div>
            </form>
          }
          renderPreview={({ locale }) => (
            <ProjectLivePreview project={newProjPreviewModel} locale={locale} />
          )}
        />
      ) : null}

      {/* Rich Edit Project Form (Split-Pane Live Preview + Media Dropzones + Multi-Combobox) */}
      {editingProject ? (
        <LiveEditSplitLayout
          title={`RICH EDITOR // ${editingProject.slug}`}
          subtitle={`Deep-link: /admin?tab=projects&edit=${editingProject.id}`}
          isDirty={isEditDirty}
          onCancel={closeEditor}
          editor={
            <form onSubmit={handleSaveProject} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Title
                  </label>
                  <RetroInput
                    value={editingProject.title}
                    onChange={(e) => patchEditing((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <RetroSelect
                  label="Category"
                  menuTitle="PROJECT // CATEGORY"
                  value={editingProject.category}
                  onValueChange={(v) =>
                    patchEditing((p) => ({ ...p, category: v as ProjectCategory }))
                  }
                  options={CATEGORY_OPTIONS}
                />
                <RetroSelect
                  label="Visibility"
                  menuTitle="PUBLISH // STATE"
                  value={editingProject.status}
                  onValueChange={(v) =>
                    patchEditing((p) => ({ ...p, status: v as "published" | "draft" }))
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroSelect
                  label="Work Status"
                  menuTitle="DELIVERY // STATE"
                  value={editingProject.workStatus}
                  onValueChange={(v) =>
                    patchEditing((p) => ({ ...p, workStatus: v as ProjectWorkStatus }))
                  }
                  options={WORK_STATUS_OPTIONS}
                />
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Year
                  </label>
                  <RetroInput
                    type="number"
                    value={editingProject.year}
                    onChange={(e) =>
                      patchEditing((p) => ({
                        ...p,
                        year: Number.parseInt(e.target.value, 10) || 2026,
                      }))
                    }
                    className="font-mono"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Sort Order
                  </label>
                  <RetroInput
                    type="number"
                    value={editingProject.sortOrder}
                    onChange={(e) =>
                      patchEditing((p) => ({
                        ...p,
                        sortOrder: Number.parseInt(e.target.value, 10) || 1,
                      }))
                    }
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Role
                  </label>
                  <RetroInput
                    value={editingProject.role ?? ""}
                    onChange={(e) => patchEditing((p) => ({ ...p, role: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Scope
                  </label>
                  <RetroInput
                    value={editingProject.scope ?? ""}
                    onChange={(e) => patchEditing((p) => ({ ...p, scope: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (EN)
                  </label>
                  <RetroTextarea
                    rows={3}
                    value={editingProject.summary}
                    onChange={(e) => patchEditing((p) => ({ ...p, summary: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (ID — Optional Override)
                  </label>
                  <RetroTextarea
                    rows={3}
                    placeholder="Kosongkan untuk memakai terjemahan bawaan sistem..."
                    value={editingProject.summaryId ?? ""}
                    onChange={(e) => patchEditing((p) => ({ ...p, summaryId: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Overview Paragraphs (blank line separates paragraphs)
                </label>
                <RetroTextarea
                  rows={4}
                  value={(editingProject.overview ?? []).join("\n\n")}
                  onChange={(e) =>
                    patchEditing((p) => ({
                      ...p,
                      overview: e.target.value
                        .split(/\n\s*\n/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                />
              </div>

              <RetroMultiCombobox
                label="Tech Stack"
                menuTitle="STACK // SELECT OR CREATE"
                values={editingProject.techStack}
                onValuesChange={(next) => patchEditing((p) => ({ ...p, techStack: next }))}
                suggestions={techSuggestions}
                creatable
                maxItems={14}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Architecture Note (EN)
                  </label>
                  <RetroInput
                    value={editingProject.architectureNote}
                    onChange={(e) =>
                      patchEditing((p) => ({ ...p, architectureNote: e.target.value }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Architecture Note (ID — Optional)
                  </label>
                  <RetroInput
                    value={editingProject.architectureNoteId ?? ""}
                    onChange={(e) =>
                      patchEditing((p) => ({ ...p, architectureNoteId: e.target.value }))
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Key Outcomes (1 per line)
                </label>
                <RetroTextarea
                  rows={3}
                  value={(editingProject.outcomes ?? []).join("\n")}
                  onChange={(e) =>
                    patchEditing((p) => ({ ...p, outcomes: e.target.value.split("\n") }))
                  }
                />
              </div>

              {/* Enhanced Accessible Media Dropzones */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-accent-orange font-mono text-[11px] uppercase">
                    MEDIA VIEWPORTS // AUTO-WEBP + OG-JPG (
                    {r2Configured ? "CLOUDFLARE R2" : "LOCAL"})
                  </p>
                  <RetroSelect
                    value={editingProject.shots?.layout ?? "landscape"}
                    onValueChange={(v) =>
                      patchEditing((p) => ({
                        ...p,
                        shots: {
                          front: p.shots?.front ?? p.previewImage ?? "",
                          back: p.shots?.back ?? p.shots?.front ?? p.previewImage ?? "",
                          layout: v as "landscape" | "portrait",
                        },
                      }))
                    }
                    options={SHOT_LAYOUT_OPTIONS}
                    searchable={false}
                    menuTitle="FRAME // ORIENTATION"
                    ariaLabel="Screenshot frame orientation"
                    triggerClassName="h-8 w-44 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <RetroMediaDropzone
                    label="Front Screenshot"
                    slotLabel="VIEW-01"
                    value={editingProject.shots?.front ?? editingProject.previewImage ?? ""}
                    onChange={(url) =>
                      patchEditing((p) => {
                        const nextBack = p.shots?.back ?? "";
                        if (!url && !nextBack) {
                          return { ...p, previewImage: undefined, shots: undefined };
                        }
                        return {
                          ...p,
                          previewImage: url || undefined,
                          shots: {
                            front: url,
                            back: nextBack || url,
                            layout: p.shots?.layout,
                          },
                        };
                      })
                    }
                    altValue={editingProject.previewImageAlt ?? ""}
                    onAltChange={(alt) => patchEditing((p) => ({ ...p, previewImageAlt: alt }))}
                    onUploadFile={async (file) => {
                      const res = await uploadAdminMedia(file, editingProject.slug, "front");
                      showToast(
                        "ok",
                        `Front screenshot uploaded (${res.storage.toUpperCase()}). Save project to publish.`
                      );
                      return res;
                    }}
                    r2Configured={r2Configured}
                  />

                  <RetroMediaDropzone
                    label="Back Screenshot"
                    slotLabel="VIEW-02"
                    value={editingProject.shots?.back ?? ""}
                    onChange={(url) =>
                      patchEditing((p) => {
                        const front = p.shots?.front ?? p.previewImage ?? "";
                        if (!front && !url) {
                          return { ...p, shots: undefined };
                        }
                        return {
                          ...p,
                          shots: {
                            front: front || url,
                            back: url,
                            layout: p.shots?.layout,
                          },
                        };
                      })
                    }
                    onUploadFile={async (file) => {
                      const res = await uploadAdminMedia(file, editingProject.slug, "back");
                      showToast(
                        "ok",
                        `Back screenshot uploaded (${res.storage.toUpperCase()}). Save project to publish.`
                      );
                      return res;
                    }}
                    r2Configured={r2Configured}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <RetroCheckbox
                  checked={editingProject.featured}
                  onCheckedChange={(checked) => patchEditing((p) => ({ ...p, featured: checked }))}
                  label="Featured on Homepage"
                />
                <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                  <span>{saving ? "Saving..." : "Save & Revalidate"}</span>
                </RetroButton>
              </div>
            </form>
          }
          renderPreview={({ locale }) => (
            <ProjectLivePreview project={editingProject} locale={locale} />
          )}
        />
      ) : null}

      {/* Full Projects Data Table */}
      <RetroDataTable
        ariaLabel="Admin projects table"
        columns={columns}
        rows={queryResult.pageRows}
        getRowId={(p) => p.id}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search title, slug, summary, or tech stack..."
        filters={
          <>
            <RetroSelect
              value={table.state.filters.cat ?? ""}
              onValueChange={(v) => table.setFilter("cat", v)}
              options={CATEGORY_FILTER_OPTIONS}
              clearable
              menuTitle="FILTER // CATEGORY"
              ariaLabel="Filter projects by category"
              triggerClassName="w-40"
            />
            <RetroSelect
              value={table.state.filters.work ?? ""}
              onValueChange={(v) => table.setFilter("work", v)}
              options={WORK_FILTER_OPTIONS}
              searchable={false}
              menuTitle="FILTER // DELIVERY"
              ariaLabel="Filter projects by delivery status"
              triggerClassName="w-44"
            />
            <RetroSelect
              value={table.state.filters.status ?? ""}
              onValueChange={(v) => table.setFilter("status", v)}
              options={PUBLISH_FILTER_OPTIONS}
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
                placeholder="Filter tech tags..."
                menuTitle="FILTER // TECH STACK"
                ariaLabel="Filter projects by tech stack"
              />
            </div>
          </>
        }
        toolbarActions={
          <RetroButton
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              closeEditor();
              setCreatingProject((p) => !p);
            }}
          >
            <span>{creatingProject ? "Close Form" : "+ New Project"}</span>
          </RetroButton>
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
              <button
                type="button"
                onClick={() => openEditor(p)}
                className="border-accent-orange/50 text-accent-orange h-8 border px-3 text-[11px] uppercase"
              >
                EDIT
              </button>
              <RetroActionMenu
                label={`Actions for ${p.title}`}
                menuTitle="PROJECT // ACTIONS"
                items={[
                  {
                    type: "link",
                    id: "view",
                    label: "View Case Study",
                    href: `/projects/${p.slug}`,
                    external: true,
                    icon: <ExternalLink className="size-3.5" />,
                  },
                  {
                    id: "copy-url",
                    label: "Copy Public URL",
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
    </div>
  );
}
