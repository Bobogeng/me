"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import {
  buildUniqueOptions,
  CATEGORY_OPTIONS,
  CORE_TECH_VOCABULARY,
  PUBLISH_STATUS_OPTIONS,
  SHOT_LAYOUT_OPTIONS,
  uploadAdminMedia,
  WORK_STATUS_OPTIONS,
} from "@/components/admin/admin-types";
import { LiveEditSplitLayout, ProjectLivePreview } from "@/components/admin/live-preview-pane";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import {
  RetroCheckbox,
  RetroInput,
  RetroSelect,
  RetroTextarea,
} from "@/components/retro/retro-form-controls";
import { RetroMediaDropzone } from "@/components/retro/retro-media-dropzone";
import type { PortfolioProject, ProjectCategory, ProjectWorkStatus } from "@/lib/content/schema";

interface ProjectEditorClientProps {
  mode: "create" | "edit";
  initialProject?: PortfolioProject;
  existingTechStacks: readonly (readonly string[])[];
}

export function ProjectEditorClient({
  mode,
  initialProject,
  existingTechStacks,
}: ProjectEditorClientProps): React.JSX.Element {
  const router = useRouter();
  const { showToast, r2Configured } = useAdminShell();
  const [saving, setSaving] = useState(false);

  const [newProj, setNewProj] = useState({
    title: "",
    slug: "",
    category: "Web" as ProjectCategory,
    workStatus: "Production" as ProjectWorkStatus,
    year: 2026,
    summary: "",
    summaryId: "",
    architectureNote: "",
    techStack: [] as string[],
    featured: false,
  });

  const [project, setProject] = useState<PortfolioProject | null>(initialProject ?? null);
  const [savedSnapshot, setSavedSnapshot] = useState<PortfolioProject | null>(
    initialProject ?? null
  );

  const techSuggestions = useMemo(
    () => buildUniqueOptions(existingTechStacks, CORE_TECH_VOCABULARY),
    [existingTechStacks]
  );

  const isEditDirty = Boolean(
    mode === "edit" &&
    project &&
    savedSnapshot &&
    JSON.stringify(project) !== JSON.stringify(savedSnapshot)
  );

  const newProjPreviewModel = useMemo<PortfolioProject>(
    () => ({
      id: "draft-new",
      slug: newProj.slug || "new-project",
      title: newProj.title || "Untitled Project",
      category: newProj.category,
      status: "published",
      workStatus: newProj.workStatus,
      year: newProj.year,
      featured: newProj.featured,
      sortOrder: existingTechStacks.length + 1,
      summary: newProj.summary,
      summaryId: newProj.summaryId || undefined,
      architectureNote: newProj.architectureNote || newProj.techStack.join(" · "),
      techStack: newProj.techStack,
      credits: [{ label: "Year", value: String(newProj.year) }],
      links: [],
      gallery: [],
      updatedAt: new Date().toISOString(),
    }),
    [existingTechStacks.length, newProj]
  );

  const handleCreate = async (e: FormEvent): Promise<void> => {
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
      showToast("ok", `Created "${data.project.title}" & revalidated live portfolio.`);
      router.push(`/admin/projects/${encodeURIComponent(data.project.id)}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!project) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...project,
          shots: project.shots ?? null,
          expectedUpdatedAt: project.updatedAt,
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
      setProject(data.project);
      setSavedSnapshot(data.project);
      showToast("ok", `Saved "${data.project.title}" & revalidated live portfolio.`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  if (mode === "create" || !project) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Projects", href: "/admin/projects" },
            { label: "New Project" },
          ]}
          title="Create New Project"
          subtitle="Live card preview updates as you compose"
          backHref="/admin/projects"
          backLabel="All Projects"
        />

        <LiveEditSplitLayout
          title="CREATE NEW PROJECT"
          subtitle="After creation you will land directly in the Rich Media Editor"
          isDirty={Boolean(newProj.title || newProj.summary)}
          editor={
            <form onSubmit={handleCreate} className="space-y-4">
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (EN) <span className="text-accent-orange">*</span>
                  </label>
                  <RetroTextarea
                    required
                    rows={3}
                    placeholder="Project summary..."
                    value={newProj.summary}
                    onChange={(e) => setNewProj({ ...newProj, summary: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (ID — Optional)
                  </label>
                  <RetroTextarea
                    rows={3}
                    placeholder="Ringkasan bahasa Indonesia (opsional)..."
                    value={newProj.summaryId}
                    onChange={(e) => setNewProj({ ...newProj, summaryId: e.target.value })}
                  />
                </div>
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Projects", href: "/admin/projects" },
          { label: project.title },
        ]}
        title={project.title}
        subtitle={`/projects/${project.slug} · Last updated ${new Date(project.updatedAt).toLocaleString()}`}
        backHref="/admin/projects"
        backLabel="All Projects"
        actions={
          <RetroButton
            href={`/projects/${project.slug}`}
            target="_blank"
            variant="secondary"
            size="md"
          >
            <ExternalLink className="size-3.5" />
            <span>View Live Page</span>
          </RetroButton>
        }
      />

      <LiveEditSplitLayout
        title={`RICH EDITOR // ${project.slug}`}
        subtitle="Changes preview live on the right in EN / ID and Desktop / 390px viewports"
        isDirty={isEditDirty}
        editor={
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Title
                </label>
                <RetroInput
                  value={project.title}
                  onChange={(e) => setProject({ ...project, title: e.target.value })}
                />
              </div>
              <RetroSelect
                label="Category"
                menuTitle="PROJECT // CATEGORY"
                value={project.category}
                onValueChange={(v) => setProject({ ...project, category: v as ProjectCategory })}
                options={CATEGORY_OPTIONS}
              />
              <RetroSelect
                label="Visibility"
                menuTitle="PUBLISH // STATE"
                value={project.status}
                onValueChange={(v) =>
                  setProject({ ...project, status: v as "published" | "draft" })
                }
                options={PUBLISH_STATUS_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <RetroSelect
                label="Work Status"
                menuTitle="DELIVERY // STATE"
                value={project.workStatus}
                onValueChange={(v) =>
                  setProject({ ...project, workStatus: v as ProjectWorkStatus })
                }
                options={WORK_STATUS_OPTIONS}
              />
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Year
                </label>
                <RetroInput
                  type="number"
                  value={project.year}
                  onChange={(e) =>
                    setProject({ ...project, year: Number.parseInt(e.target.value, 10) || 2026 })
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
                  value={project.sortOrder}
                  onChange={(e) =>
                    setProject({
                      ...project,
                      sortOrder: Number.parseInt(e.target.value, 10) || 1,
                    })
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
                  value={project.role ?? ""}
                  onChange={(e) => setProject({ ...project, role: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Scope
                </label>
                <RetroInput
                  value={project.scope ?? ""}
                  onChange={(e) => setProject({ ...project, scope: e.target.value })}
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
                  value={project.summary}
                  onChange={(e) => setProject({ ...project, summary: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Summary (ID — Optional Override)
                </label>
                <RetroTextarea
                  rows={3}
                  placeholder="Kosongkan untuk memakai terjemahan bawaan sistem..."
                  value={project.summaryId ?? ""}
                  onChange={(e) => setProject({ ...project, summaryId: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                Overview Paragraphs (blank line separates paragraphs)
              </label>
              <RetroTextarea
                rows={4}
                value={(project.overview ?? []).join("\n\n")}
                onChange={(e) =>
                  setProject({
                    ...project,
                    overview: e.target.value
                      .split(/\n\s*\n/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>

            <RetroMultiCombobox
              label="Tech Stack"
              menuTitle="STACK // SELECT OR CREATE"
              values={project.techStack}
              onValuesChange={(next) => setProject({ ...project, techStack: next })}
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
                  value={project.architectureNote}
                  onChange={(e) => setProject({ ...project, architectureNote: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Architecture Note (ID — Optional)
                </label>
                <RetroInput
                  value={project.architectureNoteId ?? ""}
                  onChange={(e) => setProject({ ...project, architectureNoteId: e.target.value })}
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
                value={(project.outcomes ?? []).join("\n")}
                onChange={(e) => setProject({ ...project, outcomes: e.target.value.split("\n") })}
              />
            </div>

            {/* Accessible Media Dropzones */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-accent-orange font-mono text-[11px] uppercase">
                  MEDIA VIEWPORTS // AUTO-WEBP + OG-JPG ({r2Configured ? "CLOUDFLARE R2" : "LOCAL"})
                </p>
                <RetroSelect
                  value={project.shots?.layout ?? "landscape"}
                  onValueChange={(v) =>
                    setProject({
                      ...project,
                      shots: {
                        front: project.shots?.front ?? project.previewImage ?? "",
                        back:
                          project.shots?.back ?? project.shots?.front ?? project.previewImage ?? "",
                        layout: v as "landscape" | "portrait",
                      },
                    })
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
                  value={project.shots?.front ?? project.previewImage ?? ""}
                  onChange={(url) => {
                    const nextBack = project.shots?.back ?? "";
                    if (!url && !nextBack) {
                      setProject({ ...project, previewImage: undefined, shots: undefined });
                      return;
                    }
                    setProject({
                      ...project,
                      previewImage: url || undefined,
                      shots: {
                        front: url,
                        back: nextBack || url,
                        layout: project.shots?.layout,
                      },
                    });
                  }}
                  altValue={project.previewImageAlt ?? ""}
                  onAltChange={(alt) => setProject({ ...project, previewImageAlt: alt })}
                  onUploadFile={async (file) => {
                    const res = await uploadAdminMedia(file, project.slug, "front");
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
                  value={project.shots?.back ?? ""}
                  onChange={(url) => {
                    const front = project.shots?.front ?? project.previewImage ?? "";
                    if (!front && !url) {
                      setProject({ ...project, shots: undefined });
                      return;
                    }
                    setProject({
                      ...project,
                      shots: {
                        front: front || url,
                        back: url,
                        layout: project.shots?.layout,
                      },
                    });
                  }}
                  onUploadFile={async (file) => {
                    const res = await uploadAdminMedia(file, project.slug, "back");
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
                checked={project.featured}
                onCheckedChange={(checked) => setProject({ ...project, featured: checked })}
                label="Featured on Homepage"
              />
              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Save & Revalidate"}</span>
              </RetroButton>
            </div>
          </form>
        }
        renderPreview={({ locale }) => <ProjectLivePreview project={project} locale={locale} />}
      />
    </div>
  );
}
