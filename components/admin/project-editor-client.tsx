"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import {
  buildUniqueOptions,
  CATEGORY_OPTIONS,
  CORE_TECH_VOCABULARY,
  LINK_KIND_OPTIONS,
  PUBLISH_STATUS_OPTIONS,
  SHOT_LAYOUT_OPTIONS,
  uploadAdminMedia,
  WORK_STATUS_OPTIONS,
} from "@/components/admin/admin-types";
import { LiveEditSplitLayout, ProjectLivePreview } from "@/components/admin/live-preview-pane";
import { RevisionHistoryPanel } from "@/components/admin/revision-history-panel";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroCheckbox,
  RetroInput,
  RetroSelect,
  RetroTextarea,
} from "@/components/retro/retro-form-controls";
import { RetroMediaDropzone } from "@/components/retro/retro-media-dropzone";
import { useRouter } from "@/i18n/navigation";
import type {
  PortfolioProject,
  ProjectCategory,
  ProjectGalleryItem,
  ProjectLink,
  ProjectWorkStatus,
} from "@/lib/content/schema";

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
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [revRefreshKey, setRevRefreshKey] = useState(0);
  const [galleryUploadUrl, setGalleryUploadUrl] = useState("");
  const [galleryUploadAlt, setGalleryUploadAlt] = useState("");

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
      setRevRefreshKey((k) => k + 1);
      showToast("ok", `Saved "${data.project.title}" & revalidated live portfolio.`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!project) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/projects?id=${encodeURIComponent(project.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Failed to delete project.");
        return;
      }
      showToast(
        "ok",
        `Deleted "${project.title}" (recoverable snapshot saved in Revisions & Trash).`
      );
      setConfirmDeleteOpen(false);
      router.push("/admin/projects");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const moveGalleryItem = (fromIdx: number, toIdx: number): void => {
    if (!project) return;
    if (toIdx < 0 || toIdx >= project.gallery.length) return;
    const next = [...project.gallery];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setProject({ ...project, gallery: next });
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

            {/* Multi-Slide Carousel Gallery Manager */}
            <div className="border-border bg-surface-deep/55 space-y-3 border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-accent-orange font-mono text-[11px] uppercase">
                  CAROUSEL GALLERY SLIDES ({project.gallery.length})
                </p>
                <span className="text-muted-foreground font-mono text-[10px]">
                  SHOWN IN /projects/{project.slug} SCREEN CAROUSEL
                </span>
              </div>

              {project.gallery.length > 0 ? (
                <div className="space-y-3">
                  {project.gallery.map((slide, idx) => (
                    <div
                      key={`${slide.src}-${idx}`}
                      className="border-border bg-card grid grid-cols-1 gap-3 border p-3 sm:grid-cols-[96px_1fr]"
                    >
                      <div className="border-border bg-surface-deep flex aspect-[16/10] items-center justify-center overflow-hidden border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slide.src}
                          alt={slide.alt || project.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-accent-orange font-mono text-[10.5px]">
                            SLIDE {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveGalleryItem(idx, idx - 1)}
                              aria-label={`Move slide ${idx + 1} up`}
                              className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center border disabled:opacity-35"
                            >
                              <ArrowUp className="size-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === project.gallery.length - 1}
                              onClick={() => moveGalleryItem(idx, idx + 1)}
                              aria-label={`Move slide ${idx + 1} down`}
                              className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center border disabled:opacity-35"
                            >
                              <ArrowDown className="size-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setProject({
                                  ...project,
                                  gallery: project.gallery.filter((_, i) => i !== idx),
                                })
                              }
                              aria-label={`Remove slide ${idx + 1}`}
                              className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex size-7 cursor-pointer items-center justify-center border"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <RetroInput
                            placeholder="Accessible alt text"
                            value={slide.alt}
                            onChange={(e) => {
                              const next: ProjectGalleryItem[] = project.gallery.map((g, i) =>
                                i === idx ? { ...g, alt: e.target.value } : g
                              );
                              setProject({ ...project, gallery: next });
                            }}
                            className="h-8 text-xs"
                          />
                          <RetroInput
                            placeholder="Short caption (optional)"
                            value={slide.caption ?? ""}
                            onChange={(e) => {
                              const next: ProjectGalleryItem[] = project.gallery.map((g, i) =>
                                i === idx ? { ...g, caption: e.target.value } : g
                              );
                              setProject({ ...project, gallery: next });
                            }}
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              <RetroMediaDropzone
                compact
                label="Add Gallery Slide"
                slotLabel={`SLIDE-${String(project.gallery.length + 1).padStart(2, "0")}`}
                value={galleryUploadUrl}
                onChange={setGalleryUploadUrl}
                altValue={galleryUploadAlt}
                onAltChange={setGalleryUploadAlt}
                r2Configured={r2Configured}
                onUploadFile={async (file) => {
                  const res = await uploadAdminMedia(file, project.slug, "gallery");
                  setProject((prev) =>
                    prev
                      ? {
                          ...prev,
                          gallery: [
                            ...prev.gallery,
                            {
                              src: res.url,
                              alt: galleryUploadAlt.trim() || `${prev.title} screenshot`,
                            },
                          ],
                        }
                      : prev
                  );
                  setGalleryUploadUrl("");
                  setGalleryUploadAlt("");
                  showToast("ok", "Uploaded & appended gallery slide. Click Save to publish.");
                  return res;
                }}
              />
              {galleryUploadUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    setProject({
                      ...project,
                      gallery: [
                        ...project.gallery,
                        {
                          src: galleryUploadUrl.trim(),
                          alt: galleryUploadAlt.trim() || `${project.title} screenshot`,
                        },
                      ],
                    });
                    setGalleryUploadUrl("");
                    setGalleryUploadAlt("");
                  }}
                  className="border-accent-orange bg-accent-orange/15 text-accent-orange hover:bg-accent-orange/25 inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 font-mono text-[11px] uppercase"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>Append URL to Gallery</span>
                </button>
              ) : null}
            </div>

            {/* External Links (Live / Source / Case Study) */}
            <div className="border-border bg-surface-deep/55 space-y-3 border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-accent-orange font-mono text-[11px] uppercase">
                  EXTERNAL LINKS ({project.links.length})
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setProject({
                      ...project,
                      links: [
                        ...project.links,
                        { label: "Live site", href: "https://", kind: "live" },
                      ],
                    })
                  }
                  className="border-border bg-card text-foreground hover:border-accent-orange inline-flex cursor-pointer items-center gap-1 border px-2.5 py-1 font-mono text-[10.5px] uppercase"
                >
                  <Plus className="size-3" aria-hidden="true" />
                  <span>Add Link</span>
                </button>
              </div>
              {project.links.map((link, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_130px_36px]"
                >
                  <RetroInput
                    placeholder="Label (e.g. Live App)"
                    value={link.label}
                    onChange={(e) => {
                      const next: ProjectLink[] = project.links.map((l, i) =>
                        i === idx ? { ...l, label: e.target.value } : l
                      );
                      setProject({ ...project, links: next });
                    }}
                    className="h-9 text-xs"
                  />
                  <RetroInput
                    placeholder="https://... or /#contact"
                    value={link.href}
                    onChange={(e) => {
                      const next: ProjectLink[] = project.links.map((l, i) =>
                        i === idx ? { ...l, href: e.target.value } : l
                      );
                      setProject({ ...project, links: next });
                    }}
                    className="h-9 font-mono text-xs"
                  />
                  <RetroSelect
                    value={link.kind}
                    onValueChange={(v) => {
                      const next: ProjectLink[] = project.links.map((l, i) =>
                        i === idx ? { ...l, kind: v as ProjectLink["kind"] } : l
                      );
                      setProject({ ...project, links: next });
                    }}
                    options={LINK_KIND_OPTIONS}
                    searchable={false}
                    menuTitle="LINK // KIND"
                    ariaLabel={`Link ${idx + 1} kind`}
                    triggerClassName="h-9 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProject({
                        ...project,
                        links: project.links.filter((_, i) => i !== idx),
                      })
                    }
                    aria-label={`Remove link ${idx + 1}`}
                    className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex h-9 w-9 cursor-pointer items-center justify-center border"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            {/* Feature Highlights & Architecture Stack */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="border-border bg-surface-deep/55 space-y-2.5 border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-accent-orange font-mono text-[11px] uppercase">
                    HIGHLIGHTS ({(project.highlights ?? []).length})
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setProject({
                        ...project,
                        highlights: [...(project.highlights ?? []), { title: "", detail: "" }],
                      })
                    }
                    className="border-border bg-card text-foreground hover:border-accent-orange inline-flex cursor-pointer items-center gap-1 border px-2 py-1 font-mono text-[10px] uppercase"
                  >
                    <Plus className="size-3" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
                {(project.highlights ?? []).map((hl, idx) => (
                  <div key={idx} className="border-border bg-card space-y-1.5 border p-2.5">
                    <div className="flex items-center gap-1.5">
                      <RetroInput
                        placeholder="Highlight heading"
                        value={hl.title}
                        onChange={(e) =>
                          setProject({
                            ...project,
                            highlights: (project.highlights ?? []).map((h, i) =>
                              i === idx ? { ...h, title: e.target.value } : h
                            ),
                          })
                        }
                        className="h-8 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setProject({
                            ...project,
                            highlights: (project.highlights ?? []).filter((_, i) => i !== idx),
                          })
                        }
                        aria-label={`Remove highlight ${idx + 1}`}
                        className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center border"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <RetroTextarea
                      rows={2}
                      placeholder="Concise technical detail..."
                      value={hl.detail}
                      onChange={(e) =>
                        setProject({
                          ...project,
                          highlights: (project.highlights ?? []).map((h, i) =>
                            i === idx ? { ...h, detail: e.target.value } : h
                          ),
                        })
                      }
                      className="text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="border-border bg-surface-deep/55 space-y-2.5 border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-accent-orange font-mono text-[11px] uppercase">
                    ARCHITECTURE STACK ({(project.architectureStack ?? []).length})
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setProject({
                        ...project,
                        architectureStack: [
                          ...(project.architectureStack ?? []),
                          { layer: "", detail: "" },
                        ],
                      })
                    }
                    className="border-border bg-card text-foreground hover:border-accent-orange inline-flex cursor-pointer items-center gap-1 border px-2 py-1 font-mono text-[10px] uppercase"
                  >
                    <Plus className="size-3" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
                {(project.architectureStack ?? []).map((row, idx) => (
                  <div key={idx} className="border-border bg-card space-y-1.5 border p-2.5">
                    <div className="flex items-center gap-1.5">
                      <RetroInput
                        placeholder="Layer (e.g. Backend / Infra)"
                        value={row.layer}
                        onChange={(e) =>
                          setProject({
                            ...project,
                            architectureStack: (project.architectureStack ?? []).map((a, i) =>
                              i === idx ? { ...a, layer: e.target.value } : a
                            ),
                          })
                        }
                        className="h-8 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setProject({
                            ...project,
                            architectureStack: (project.architectureStack ?? []).filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        aria-label={`Remove architecture layer ${idx + 1}`}
                        className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center border"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <RetroInput
                      placeholder="Stack / architecture detail..."
                      value={row.detail}
                      onChange={(e) =>
                        setProject({
                          ...project,
                          architectureStack: (project.architectureStack ?? []).map((a, i) =>
                            i === idx ? { ...a, detail: e.target.value } : a
                          ),
                        })
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-border flex flex-wrap items-center justify-between gap-4 border-t pt-4">
              <RetroCheckbox
                checked={project.featured}
                onCheckedChange={(checked) => setProject({ ...project, featured: checked })}
                label="Featured on Homepage"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex h-10 cursor-pointer items-center gap-1.5 border px-3 font-mono text-xs uppercase transition-colors"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  <span>Delete Project...</span>
                </button>
                <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                  <span>{saving ? "Saving..." : "Save & Revalidate"}</span>
                </RetroButton>
              </div>
            </div>
          </form>
        }
        renderPreview={({ locale }) => <ProjectLivePreview project={project} locale={locale} />}
      />

      <RevisionHistoryPanel entityType="project" entityId={project.id} refreshKey={revRefreshKey} />

      <RetroConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete Portfolio Project?"
        description="A recovery snapshot will be saved automatically in Revisions & Trash before removing this project from the live portfolio."
        itemLabel={project.title}
        itemSublabel={`/projects/${project.slug}`}
        requirePhrase="DELETE"
        confirmLabel="Delete Project"
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
