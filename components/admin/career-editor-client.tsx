"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import {
  buildUniqueOptions,
  CORE_TECH_VOCABULARY,
  EMPLOYMENT_TYPE_OPTIONS,
  PUBLISH_STATUS_OPTIONS,
} from "@/components/admin/admin-types";
import { CareerLivePreview, LiveEditSplitLayout } from "@/components/admin/live-preview-pane";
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
import { useRouter } from "@/i18n/navigation";
import type { CareerEntry } from "@/lib/content/schema";

export function CareerEditorClient({
  mode,
  initialEntry,
  existingTechStacks,
}: {
  mode: "create" | "edit";
  initialEntry?: CareerEntry;
  existingTechStacks: readonly (readonly string[])[];
}): React.JSX.Element {
  const router = useRouter();
  const { showToast } = useAdminShell();
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [revRefreshKey, setRevRefreshKey] = useState(0);

  const [newEntry, setNewEntry] = useState<Omit<CareerEntry, "id" | "slug" | "updatedAt">>({
    role: "",
    company: "",
    period: "2026 — Present",
    location: "Jakarta, Indonesia (Remote)",
    employmentType: "Full-time",
    durationMonths: 12,
    isCurrent: true,
    summary: "",
    summaryId: "",
    highlights: [],
    projects: [],
    techStack: [],
    status: "published",
    sortOrder: 1,
  });

  const [entry, setEntry] = useState<CareerEntry | null>(initialEntry ?? null);
  const [savedSnapshot, setSavedSnapshot] = useState<CareerEntry | null>(initialEntry ?? null);

  const techSuggestions = useMemo(
    () => buildUniqueOptions(existingTechStacks, CORE_TECH_VOCABULARY),
    [existingTechStacks]
  );

  const isEditDirty = Boolean(
    mode === "edit" &&
    entry &&
    savedSnapshot &&
    JSON.stringify(entry) !== JSON.stringify(savedSnapshot)
  );

  const newPreviewModel = useMemo<CareerEntry>(
    () => ({
      id: "draft-career",
      slug: "draft-career",
      ...newEntry,
      summaryId: newEntry.summaryId || undefined,
      updatedAt: new Date().toISOString(),
    }),
    [newEntry]
  );

  const handleCreate = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEntry),
      });
      const data = (await res.json()) as { ok?: boolean; career?: CareerEntry; error?: string };
      if (!res.ok || !data.career) {
        showToast("err", data.error ?? "Failed to create career entry.");
        return;
      }
      showToast("ok", `Added "${data.career.role}" & revalidated live CV / resume.`);
      router.push(`/admin/careers/${encodeURIComponent(data.career.id)}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!entry) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/careers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...entry,
          expectedUpdatedAt: entry.updatedAt,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; career?: CareerEntry; error?: string };
      if (!res.ok || !data.career) {
        showToast("err", data.error ?? "Failed to update career entry.");
        return;
      }
      setEntry(data.career);
      setSavedSnapshot(data.career);
      setRevRefreshKey((k) => k + 1);
      showToast("ok", `Updated "${data.career.role}" & revalidated live CV / resume.`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!entry) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/careers?id=${encodeURIComponent(entry.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Failed to delete career entry.");
        return;
      }
      showToast("ok", `Deleted "${entry.role}" (recoverable snapshot saved in Revisions & Trash).`);
      setConfirmDeleteOpen(false);
      router.push("/admin/careers");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  if (mode === "create" || !entry) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Careers", href: "/admin/careers" },
            { label: "New Role" },
          ]}
          title="Add Career Role"
          subtitle="Automatically syncs to /#careers, /resume, and Live ATS CV PDF"
          backHref="/admin/careers"
          backLabel="All Careers"
        />

        <LiveEditSplitLayout
          title="CREATE CAREER ENTRY"
          isDirty={Boolean(newEntry.role || newEntry.company || newEntry.summary)}
          editor={
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Role <span className="text-accent-orange">*</span>
                  </label>
                  <RetroInput
                    required
                    placeholder="e.g. Senior Fullstack Engineer"
                    value={newEntry.role}
                    onChange={(e) => setNewEntry({ ...newEntry, role: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Company <span className="text-accent-orange">*</span>
                  </label>
                  <RetroInput
                    required
                    placeholder="Organization name"
                    value={newEntry.company}
                    onChange={(e) => setNewEntry({ ...newEntry, company: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Period <span className="text-accent-orange">*</span>
                  </label>
                  <RetroInput
                    required
                    value={newEntry.period}
                    onChange={(e) => setNewEntry({ ...newEntry, period: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Location
                  </label>
                  <RetroInput
                    value={newEntry.location}
                    onChange={(e) => setNewEntry({ ...newEntry, location: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroSelect
                  label="Contract Type"
                  value={newEntry.employmentType}
                  onValueChange={(v) => setNewEntry({ ...newEntry, employmentType: v })}
                  options={EMPLOYMENT_TYPE_OPTIONS}
                  menuTitle="CAREER // CONTRACT"
                />
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Duration (Months)
                  </label>
                  <RetroInput
                    type="number"
                    min={1}
                    max={240}
                    value={newEntry.durationMonths}
                    onChange={(e) =>
                      setNewEntry({
                        ...newEntry,
                        durationMonths: Number.parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="font-mono"
                  />
                </div>
                <RetroSelect
                  label="Visibility"
                  value={newEntry.status}
                  onValueChange={(v) =>
                    setNewEntry({ ...newEntry, status: v as "published" | "draft" })
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                  menuTitle="CAREER // VISIBILITY"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (EN) <span className="text-accent-orange">*</span>
                  </label>
                  <RetroTextarea
                    required
                    rows={3}
                    value={newEntry.summary}
                    onChange={(e) => setNewEntry({ ...newEntry, summary: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (ID — Optional)
                  </label>
                  <RetroTextarea
                    rows={3}
                    value={newEntry.summaryId ?? ""}
                    onChange={(e) => setNewEntry({ ...newEntry, summaryId: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Highlights (1 per line)
                  </label>
                  <RetroTextarea
                    rows={4}
                    value={newEntry.highlights.join("\n")}
                    onChange={(e) =>
                      setNewEntry({ ...newEntry, highlights: e.target.value.split("\n") })
                    }
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Key Deliverables (1 per line)
                  </label>
                  <RetroTextarea
                    rows={4}
                    value={newEntry.projects.join("\n")}
                    onChange={(e) =>
                      setNewEntry({ ...newEntry, projects: e.target.value.split("\n") })
                    }
                  />
                </div>
              </div>

              <RetroMultiCombobox
                label="Tech Stack"
                menuTitle="CAREER // TECH STACK"
                values={newEntry.techStack}
                onValuesChange={(techStack) => setNewEntry({ ...newEntry, techStack })}
                suggestions={techSuggestions}
                creatable
              />

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <RetroCheckbox
                  checked={newEntry.isCurrent}
                  onCheckedChange={(checked) => setNewEntry({ ...newEntry, isCurrent: checked })}
                  label="Current Active Role"
                />
                <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                  <span>{saving ? "Creating..." : "Create Career Role"}</span>
                </RetroButton>
              </div>
            </form>
          }
          renderPreview={({ locale }) => (
            <CareerLivePreview entry={newPreviewModel} locale={locale} />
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
          { label: "Careers", href: "/admin/careers" },
          { label: entry.company },
        ]}
        title={`${entry.role} — ${entry.company}`}
        subtitle={`${entry.period} · ${entry.location} (${entry.employmentType})`}
        backHref="/admin/careers"
        backLabel="All Careers"
      />

      <LiveEditSplitLayout
        title={`EDITING CAREER // ${entry.company}`}
        isDirty={isEditDirty}
        editor={
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Role
                </label>
                <RetroInput
                  value={entry.role}
                  onChange={(e) => setEntry({ ...entry, role: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Company
                </label>
                <RetroInput
                  value={entry.company}
                  onChange={(e) => setEntry({ ...entry, company: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Period
                </label>
                <RetroInput
                  value={entry.period}
                  onChange={(e) => setEntry({ ...entry, period: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Location
                </label>
                <RetroInput
                  value={entry.location}
                  onChange={(e) => setEntry({ ...entry, location: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Contract / Employment Type
                </label>
                <RetroInput
                  value={entry.employmentType}
                  onChange={(e) => setEntry({ ...entry, employmentType: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Duration (Mo)
                </label>
                <RetroInput
                  type="number"
                  min={1}
                  max={240}
                  value={entry.durationMonths}
                  onChange={(e) =>
                    setEntry({
                      ...entry,
                      durationMonths: Number.parseInt(e.target.value, 10) || 1,
                    })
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
                  value={entry.sortOrder}
                  onChange={(e) =>
                    setEntry({
                      ...entry,
                      sortOrder: Number.parseInt(e.target.value, 10) || 1,
                    })
                  }
                  className="font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RetroSelect
                label="Visibility"
                value={entry.status}
                onValueChange={(v) => setEntry({ ...entry, status: v as "published" | "draft" })}
                options={PUBLISH_STATUS_OPTIONS}
                menuTitle="CAREER // VISIBILITY"
              />
              <div className="flex items-end pb-2">
                <RetroCheckbox
                  checked={entry.isCurrent}
                  onCheckedChange={(checked) => setEntry({ ...entry, isCurrent: checked })}
                  label="Current Active Role"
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
                  value={entry.summary}
                  onChange={(e) => setEntry({ ...entry, summary: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Summary (ID — Optional)
                </label>
                <RetroTextarea
                  rows={3}
                  value={entry.summaryId ?? ""}
                  onChange={(e) => setEntry({ ...entry, summaryId: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Highlights (1 per line)
                </label>
                <RetroTextarea
                  rows={5}
                  value={entry.highlights.join("\n")}
                  onChange={(e) => setEntry({ ...entry, highlights: e.target.value.split("\n") })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Key Deliverables (1 per line)
                </label>
                <RetroTextarea
                  rows={5}
                  value={entry.projects.join("\n")}
                  onChange={(e) => setEntry({ ...entry, projects: e.target.value.split("\n") })}
                />
              </div>
            </div>

            <RetroMultiCombobox
              label="Tech Stack"
              menuTitle="CAREER // TECH STACK"
              values={entry.techStack}
              onValuesChange={(techStack) => setEntry({ ...entry, techStack })}
              suggestions={techSuggestions}
              creatable
            />

            <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
                <span>{saving ? "Saving..." : "Save Career & Revalidate"}</span>
              </RetroButton>

              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex h-10 cursor-pointer items-center gap-1.5 border px-3 font-mono text-xs uppercase transition-colors"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Delete Role...</span>
              </button>
            </div>
          </form>
        }
        renderPreview={({ locale }) => <CareerLivePreview entry={entry} locale={locale} />}
      />

      <RevisionHistoryPanel entityType="career" entityId={entry.id} refreshKey={revRefreshKey} />

      <RetroConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete Career Entry?"
        description="A snapshot will be saved automatically in Revisions & Trash before removing this career role from PostgreSQL and revalidating /resume & Live CV."
        itemLabel={`${entry.role} — ${entry.company}`}
        itemSublabel={entry.period}
        requirePhrase="DELETE"
        confirmLabel="Delete Role"
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
