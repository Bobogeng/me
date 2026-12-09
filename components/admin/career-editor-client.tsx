"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import {
  buildUniqueOptions,
  CORE_TECH_VOCABULARY,
  PUBLISH_STATUS_OPTIONS,
} from "@/components/admin/admin-types";
import { CareerLivePreview, LiveEditSplitLayout } from "@/components/admin/live-preview-pane";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroMultiCombobox } from "@/components/retro/retro-combobox";
import { RetroInput, RetroSelect, RetroTextarea } from "@/components/retro/retro-form-controls";
import type { CareerEntry } from "@/lib/content/schema";

export function CareerEditorClient({
  initialEntry,
  existingTechStacks,
}: {
  initialEntry: CareerEntry;
  existingTechStacks: readonly (readonly string[])[];
}): React.JSX.Element {
  const router = useRouter();
  const { showToast } = useAdminShell();
  const [entry, setEntry] = useState<CareerEntry>(initialEntry);
  const [savedSnapshot, setSavedSnapshot] = useState<CareerEntry>(initialEntry);
  const [saving, setSaving] = useState(false);

  const techSuggestions = useMemo(
    () => buildUniqueOptions(existingTechStacks, CORE_TECH_VOCABULARY),
    [existingTechStacks]
  );

  const isDirty = JSON.stringify(entry) !== JSON.stringify(savedSnapshot);

  const handleSave = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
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
      showToast("ok", `Updated "${data.career.role}" & revalidated live CV / resume.`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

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
        isDirty={isDirty}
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
              <RetroSelect
                label="Visibility"
                value={entry.status}
                onValueChange={(v) => setEntry({ ...entry, status: v as "published" | "draft" })}
                options={PUBLISH_STATUS_OPTIONS}
                menuTitle="CAREER // VISIBILITY"
              />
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

            <RetroMultiCombobox
              label="Tech Stack"
              menuTitle="CAREER // TECH STACK"
              values={entry.techStack}
              onValuesChange={(techStack) => setEntry({ ...entry, techStack })}
              suggestions={techSuggestions}
              creatable
            />

            <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
              <span>{saving ? "Saving..." : "Save Career & Revalidate"}</span>
            </RetroButton>
          </form>
        }
        renderPreview={({ locale }) => <CareerLivePreview entry={entry} locale={locale} />}
      />
    </div>
  );
}
