"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import {
  buildUniqueOptions,
  CORE_TECH_VOCABULARY,
  PUBLISH_STATUS_OPTIONS,
} from "@/components/admin/admin-types";
import { LiveEditSplitLayout, NdaLivePreview } from "@/components/admin/live-preview-pane";
import { RevisionHistoryPanel } from "@/components/admin/revision-history-panel";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import { RetroInput, RetroSelect, RetroTextarea } from "@/components/retro/retro-form-controls";
import { useRouter } from "@/i18n/navigation";
import type { ConfidentialProject } from "@/lib/content/schema";

export function NdaEditorClient({
  mode,
  initialItem,
  existingTechStacks,
}: {
  mode: "create" | "edit";
  initialItem?: ConfidentialProject;
  existingTechStacks: readonly (readonly string[])[];
}): React.JSX.Element {
  const router = useRouter();
  const { showToast } = useAdminShell();
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [revRefreshKey, setRevRefreshKey] = useState(0);

  const [newNda, setNewNda] = useState({
    title: "",
    sector: "",
    year: "2026",
    summary: "",
    summaryId: "",
    techStack: [] as string[],
  });

  const [item, setItem] = useState<ConfidentialProject | null>(initialItem ?? null);
  const [savedSnapshot, setSavedSnapshot] = useState<ConfidentialProject | null>(
    initialItem ?? null
  );

  const techSuggestions = useMemo(
    () => buildUniqueOptions(existingTechStacks, CORE_TECH_VOCABULARY),
    [existingTechStacks]
  );

  const isEditDirty = Boolean(
    mode === "edit" &&
    item &&
    savedSnapshot &&
    JSON.stringify(item) !== JSON.stringify(savedSnapshot)
  );

  const newPreviewModel = useMemo<ConfidentialProject>(
    () => ({
      id: "draft-nda",
      slug: "draft-nda",
      title: newNda.title || "Confidential System",
      sector: newNda.sector || "Enterprise",
      year: newNda.year || "2026",
      summary: newNda.summary,
      summaryId: newNda.summaryId || undefined,
      points: [],
      techStack: newNda.techStack,
      status: "published",
      sortOrder: existingTechStacks.length + 1,
    }),
    [existingTechStacks.length, newNda]
  );

  const handleCreate = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/confidential", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newNda),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: ConfidentialProject;
        error?: string;
      };
      if (!res.ok || !data.item) {
        showToast("err", data.error ?? "Failed to add NDA dossier.");
        return;
      }
      showToast("ok", `Added NDA dossier "${data.item.title}".`);
      router.push(`/admin/nda/${encodeURIComponent(data.item.id)}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!item) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/confidential", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: ConfidentialProject;
        error?: string;
      };
      if (!res.ok || !data.item) {
        showToast("err", data.error ?? "Failed to update NDA entry.");
        return;
      }
      setItem(data.item);
      setSavedSnapshot(data.item);
      setRevRefreshKey((k) => k + 1);
      showToast("ok", `Updated NDA dossier "${data.item.title}".`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!item) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/confidential?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Failed to delete NDA dossier.");
        return;
      }
      showToast(
        "ok",
        `Deleted NDA dossier "${item.title}" (recoverable snapshot saved in Revisions & Trash).`
      );
      setConfirmDeleteOpen(false);
      router.push("/admin/nda");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  if (mode === "create" || !item) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "NDA", href: "/admin/nda" },
            { label: "New Dossier" },
          ]}
          title="Add Confidential NDA Dossier"
          subtitle="Live redacted dossier preview on the right"
          backHref="/admin/nda"
          backLabel="All NDA Dossiers"
        />

        <LiveEditSplitLayout
          title="ADD NDA CONFIDENTIAL DOSSIER"
          isDirty={Boolean(newNda.title || newNda.summary)}
          editor={
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroInput
                  required
                  placeholder="NDA System Title"
                  value={newNda.title}
                  onChange={(e) => setNewNda({ ...newNda, title: e.target.value })}
                  className="sm:col-span-2"
                />
                <RetroInput
                  required
                  placeholder="Sector (e.g. FinTech)"
                  value={newNda.sector}
                  onChange={(e) => setNewNda({ ...newNda, sector: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroInput
                  placeholder="Year (e.g. 2025–2026)"
                  value={newNda.year}
                  onChange={(e) => setNewNda({ ...newNda, year: e.target.value })}
                  className="font-mono text-xs"
                />
                <div className="sm:col-span-2">
                  <RetroMultiCombobox
                    values={newNda.techStack}
                    onValuesChange={(techStack) => setNewNda({ ...newNda, techStack })}
                    suggestions={techSuggestions}
                    creatable
                    placeholder="Tech stack tags..."
                    menuTitle="NDA // TECH STACK"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <RetroTextarea
                  required
                  rows={4}
                  placeholder="Sanitized architecture scope summary (EN)..."
                  value={newNda.summary}
                  onChange={(e) => setNewNda({ ...newNda, summary: e.target.value })}
                />
                <RetroTextarea
                  rows={4}
                  placeholder="Ringkasan ruang lingkup arsitektur (ID — Opsional)..."
                  value={newNda.summaryId}
                  onChange={(e) => setNewNda({ ...newNda, summaryId: e.target.value })}
                />
              </div>
              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Save NDA Dossier"}</span>
              </RetroButton>
            </form>
          }
          renderPreview={({ locale }) => <NdaLivePreview item={newPreviewModel} locale={locale} />}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "NDA", href: "/admin/nda" },
          { label: item.title },
        ]}
        title={item.title}
        subtitle={`${item.sector} · ${item.year} · ${item.status.toUpperCase()}`}
        backHref="/admin/nda"
        backLabel="All NDA Dossiers"
      />

      <LiveEditSplitLayout
        title={`EDITING NDA // ${item.title}`}
        isDirty={isEditDirty}
        editor={
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Title
                </label>
                <RetroInput
                  value={item.title}
                  onChange={(e) => setItem({ ...item, title: e.target.value })}
                />
              </div>
              <RetroSelect
                label="Status"
                value={item.status}
                onValueChange={(v) => setItem({ ...item, status: v as "published" | "draft" })}
                options={PUBLISH_STATUS_OPTIONS}
                menuTitle="NDA // STATUS"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Sector
                </label>
                <RetroInput
                  value={item.sector}
                  onChange={(e) => setItem({ ...item, sector: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Year
                </label>
                <RetroInput
                  value={item.year}
                  onChange={(e) => setItem({ ...item, year: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Sort Order
                </label>
                <RetroInput
                  type="number"
                  value={item.sortOrder}
                  onChange={(e) =>
                    setItem({ ...item, sortOrder: Number.parseInt(e.target.value, 10) || 1 })
                  }
                  className="font-mono text-xs"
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
                  value={item.summary}
                  onChange={(e) => setItem({ ...item, summary: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Summary (ID — Optional)
                </label>
                <RetroTextarea
                  rows={3}
                  value={item.summaryId ?? ""}
                  onChange={(e) => setItem({ ...item, summaryId: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                Key Scope Points (1 per line)
              </label>
              <RetroTextarea
                rows={4}
                value={item.points.join("\n")}
                onChange={(e) => setItem({ ...item, points: e.target.value.split("\n") })}
              />
            </div>

            <RetroMultiCombobox
              label="Tech Stack"
              menuTitle="NDA // TECH STACK"
              values={item.techStack}
              onValuesChange={(techStack) => setItem({ ...item, techStack })}
              suggestions={techSuggestions}
              creatable
            />

            <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Update NDA & Revalidate"}</span>
              </RetroButton>

              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex h-10 cursor-pointer items-center gap-1.5 border px-3 font-mono text-xs uppercase transition-colors"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Delete Dossier...</span>
              </button>
            </div>
          </form>
        }
        renderPreview={({ locale }) => <NdaLivePreview item={item} locale={locale} />}
      />

      <RevisionHistoryPanel entityType="nda" entityId={item.id} refreshKey={revRefreshKey} />

      <RetroConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete NDA Dossier?"
        description="A recovery snapshot will be stored automatically in Revisions & Trash before removing this NDA dossier."
        itemLabel={item.title}
        itemSublabel={`${item.sector} · ${item.year}`}
        requirePhrase="DELETE"
        confirmLabel="Delete Dossier"
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
