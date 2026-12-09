"use client";

import { useState, type FormEvent } from "react";
import type { ShowToastFn } from "@/components/admin/admin-types";
import { LiveEditSplitLayout, ProfileLivePreview } from "@/components/admin/live-preview-pane";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroInput, RetroTextarea } from "@/components/retro/retro-form-controls";
import type { SiteProfile } from "@/lib/content/schema";

export function ProfileTab({
  profile,
  onProfileChange,
  showToast,
}: {
  profile: SiteProfile;
  onProfileChange: (next: SiteProfile) => void;
  showToast: ShowToastFn;
}): React.JSX.Element {
  const [savedSnapshot, setSavedSnapshot] = useState<SiteProfile>(profile);
  const [saving, setSaving] = useState(false);

  const isDirty = JSON.stringify(profile) !== JSON.stringify(savedSnapshot);

  const handleSaveProfile = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: profile.role,
          tagline: profile.tagline,
          taglineId: profile.taglineId ?? "",
          availabilityLabel: profile.availabilityLabel,
          availabilityLabelId: profile.availabilityLabelId ?? "",
          availabilityDetail: profile.availabilityDetail,
          availabilityDetailId: profile.availabilityDetailId ?? "",
          availabilityNote: profile.availabilityNote,
          availabilityNoteId: profile.availabilityNoteId ?? "",
          aboutLead: profile.aboutLead,
          aboutLeadId: profile.aboutLeadId ?? "",
          location: profile.location,
          email: profile.email,
          expectedUpdatedAt: profile.updatedAt,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; profile?: SiteProfile; error?: string };
      if (!res.ok || !data.profile) {
        showToast("err", data.error ?? "Failed to update profile.");
        return;
      }
      onProfileChange(data.profile);
      setSavedSnapshot(data.profile);
      showToast("ok", "Site profile saved & live cache + CV revalidated.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <LiveEditSplitLayout
      title="SITE PROFILE & AVAILABILITY TELEMETRY"
      subtitle="Switch EN | ID in the Live Preview pane to verify bilingual overrides instantly"
      isDirty={isDirty}
      editor={
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Availability Label (Hero Bezel)
              </label>
              <RetroInput
                value={profile.availabilityLabel}
                onChange={(e) => onProfileChange({ ...profile, availabilityLabel: e.target.value })}
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Contact Email
              </label>
              <RetroInput
                type="email"
                value={profile.email}
                onChange={(e) => onProfileChange({ ...profile, email: e.target.value })}
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Role Headline
              </label>
              <RetroInput
                value={profile.role}
                onChange={(e) => onProfileChange({ ...profile, role: e.target.value })}
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Location
              </label>
              <RetroInput
                value={profile.location}
                onChange={(e) => onProfileChange({ ...profile, location: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
              Hero Tagline (EN)
            </label>
            <RetroTextarea
              rows={2}
              value={profile.tagline}
              onChange={(e) => onProfileChange({ ...profile, tagline: e.target.value })}
            />
          </div>

          <div>
            <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
              About Lead Statement (EN)
            </label>
            <RetroTextarea
              rows={2}
              value={profile.aboutLead}
              onChange={(e) => onProfileChange({ ...profile, aboutLead: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Footer Availability Detail (EN)
              </label>
              <RetroTextarea
                rows={2}
                value={profile.availabilityDetail}
                onChange={(e) =>
                  onProfileChange({ ...profile, availabilityDetail: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Footer Availability Note (EN)
              </label>
              <RetroTextarea
                rows={2}
                value={profile.availabilityNote}
                onChange={(e) => onProfileChange({ ...profile, availabilityNote: e.target.value })}
              />
            </div>
          </div>

          <div className="border-border bg-surface-deep/75 space-y-4 border p-4">
            <p className="text-accent-orange font-mono text-[11px] uppercase">
              BILINGUAL OVERRIDES // BAHASA INDONESIA (OPTIONAL)
            </p>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                Availability Label (ID)
              </label>
              <RetroInput
                placeholder="Terbuka untuk proyek selektif"
                value={profile.availabilityLabelId ?? ""}
                onChange={(e) =>
                  onProfileChange({ ...profile, availabilityLabelId: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                Hero Tagline (ID)
              </label>
              <RetroTextarea
                rows={2}
                placeholder="Kosongkan untuk memakai terjemahan Indonesia bawaan..."
                value={profile.taglineId ?? ""}
                onChange={(e) => onProfileChange({ ...profile, taglineId: e.target.value })}
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                About Lead Statement (ID)
              </label>
              <RetroTextarea
                rows={2}
                placeholder="Kosongkan untuk memakai terjemahan Indonesia bawaan..."
                value={profile.aboutLeadId ?? ""}
                onChange={(e) => onProfileChange({ ...profile, aboutLeadId: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Footer Availability Detail (ID)
                </label>
                <RetroTextarea
                  rows={2}
                  placeholder="Kosongkan untuk default bawaan..."
                  value={profile.availabilityDetailId ?? ""}
                  onChange={(e) =>
                    onProfileChange({ ...profile, availabilityDetailId: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Footer Availability Note (ID)
                </label>
                <RetroTextarea
                  rows={2}
                  placeholder="Kosongkan untuk default bawaan..."
                  value={profile.availabilityNoteId ?? ""}
                  onChange={(e) =>
                    onProfileChange({ ...profile, availabilityNoteId: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          <RetroButton type="submit" variant="primary" size="md" disabled={saving}>
            <span>{saving ? "Saving..." : "Save Profile & Revalidate"}</span>
          </RetroButton>
        </form>
      }
      renderPreview={({ locale }) => <ProfileLivePreview profile={profile} locale={locale} />}
    />
  );
}
