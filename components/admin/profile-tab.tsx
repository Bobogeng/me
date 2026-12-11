"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useAdminShell } from "@/components/admin/admin-shell";
import { uploadAdminMedia, type ShowToastFn } from "@/components/admin/admin-types";
import { LiveEditSplitLayout, ProfileLivePreview } from "@/components/admin/live-preview-pane";
import { RevisionHistoryPanel } from "@/components/admin/revision-history-panel";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroInput, RetroTextarea } from "@/components/retro/retro-form-controls";
import { RetroMediaDropzone } from "@/components/retro/retro-media-dropzone";
import type { CredentialItem, ProfileStatistic, SiteProfile } from "@/lib/content/schema";

export function ProfileTab({
  profile,
  onProfileChange,
  showToast,
}: {
  profile: SiteProfile;
  onProfileChange: (next: SiteProfile) => void;
  showToast: ShowToastFn;
}): React.JSX.Element {
  const { r2Configured } = useAdminShell();
  const [savedSnapshot, setSavedSnapshot] = useState<SiteProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [revRefreshKey, setRevRefreshKey] = useState(0);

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
          aboutParagraphs: profile.aboutParagraphs,
          aboutParagraphsId: profile.aboutParagraphsId ?? [],
          portraitSrc: profile.portraitSrc,
          portraitCaption: profile.portraitCaption,
          statistics: profile.statistics,
          credentials: profile.credentials,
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
      setRevRefreshKey((k) => k + 1);
      showToast("ok", "Site profile saved & live cache + CV revalidated.");
    } finally {
      setSaving(false);
    }
  };

  const updateStat = (idx: number, patch: Partial<ProfileStatistic>): void => {
    const next = profile.statistics.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onProfileChange({ ...profile, statistics: next });
  };

  const updateCredential = (idx: number, patch: Partial<CredentialItem>): void => {
    const next = profile.credentials.map((c, i) => (i === idx ? { ...c, ...patch } : c));
    onProfileChange({ ...profile, credentials: next });
  };

  return (
    <div className="space-y-6">
      <LiveEditSplitLayout
        title="SITE PROFILE & AVAILABILITY TELEMETRY"
        subtitle="Switch EN | ID in the Live Preview pane to verify bilingual overrides instantly"
        isDirty={isDirty}
        editor={
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                  Availability Label (Hero Bezel)
                </label>
                <RetroInput
                  value={profile.availabilityLabel}
                  onChange={(e) =>
                    onProfileChange({ ...profile, availabilityLabel: e.target.value })
                  }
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
                  About Paragraphs (EN — blank line separates paragraphs)
                </label>
                <RetroTextarea
                  rows={5}
                  value={profile.aboutParagraphs.join("\n\n")}
                  onChange={(e) =>
                    onProfileChange({
                      ...profile,
                      aboutParagraphs: e.target.value
                        .split(/\n\s*\n/)
                        .map((p) => p.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                  About Paragraphs (ID — Optional Override)
                </label>
                <RetroTextarea
                  rows={5}
                  placeholder="Kosongkan untuk memakai terjemahan bawaan..."
                  value={(profile.aboutParagraphsId ?? []).join("\n\n")}
                  onChange={(e) => {
                    const next = e.target.value
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean);
                    onProfileChange({
                      ...profile,
                      aboutParagraphsId: next.length > 0 ? next : undefined,
                    });
                  }}
                />
              </div>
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
                  onChange={(e) =>
                    onProfileChange({ ...profile, availabilityNote: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Portrait Photo Upload */}
            <div className="space-y-3">
              <RetroMediaDropzone
                compact
                label="Operator Portrait (Bayer Dither Monitor)"
                slotLabel="PROFILE // PORTRAIT"
                value={profile.portraitSrc}
                onChange={(url) => onProfileChange({ ...profile, portraitSrc: url })}
                altValue={profile.portraitCaption}
                onAltChange={(caption) => onProfileChange({ ...profile, portraitCaption: caption })}
                r2Configured={r2Configured}
                onUploadFile={async (file) => {
                  const res = await uploadAdminMedia(file, "profile", "portrait");
                  showToast(
                    "ok",
                    `Portrait uploaded (${res.storage.toUpperCase()}). Save profile to publish.`
                  );
                  return res;
                }}
              />
            </div>

            {/* Hero Rolling Statistics Strip Editor */}
            <div className="border-border bg-surface-deep/65 space-y-3 border p-4">
              <p className="text-accent-orange font-mono text-[11px] uppercase">
                HERO METRICS // ROLLING ODOMETER STATS ({profile.statistics.length})
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {profile.statistics.map((stat, idx) => (
                  <div key={stat.id} className="border-border bg-card space-y-2 border p-3">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-accent-orange">{stat.index}</span>
                      <span className="text-muted-foreground">{stat.id}</span>
                    </div>
                    <div className="grid grid-cols-[1fr_72px] gap-2">
                      <RetroInput
                        placeholder="Value (e.g. 26, 3.95)"
                        value={stat.value}
                        onChange={(e) => updateStat(idx, { value: e.target.value })}
                        className="h-8 font-mono text-xs"
                      />
                      <RetroInput
                        placeholder="+"
                        value={stat.accentSuffix ?? ""}
                        onChange={(e) => updateStat(idx, { accentSuffix: e.target.value })}
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <RetroInput
                        placeholder="Label (EN)"
                        value={stat.label}
                        onChange={(e) => updateStat(idx, { label: e.target.value })}
                        className="h-8 text-xs"
                      />
                      <RetroInput
                        placeholder="Label (ID)"
                        value={stat.labelId ?? ""}
                        onChange={(e) => updateStat(idx, { labelId: e.target.value })}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <RetroInput
                        placeholder="Detail (EN)"
                        value={stat.detail}
                        onChange={(e) => updateStat(idx, { detail: e.target.value })}
                        className="h-8 text-xs"
                      />
                      <RetroInput
                        placeholder="Detail (ID)"
                        value={stat.detailId ?? ""}
                        onChange={(e) => updateStat(idx, { detailId: e.target.value })}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Verified Credentials & Awards Editor */}
            <div className="border-border bg-surface-deep/65 space-y-3 border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-accent-orange font-mono text-[11px] uppercase">
                  VERIFIED AWARDS &amp; CREDENTIALS ({profile.credentials.length})
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onProfileChange({
                      ...profile,
                      credentials: [
                        ...profile.credentials,
                        {
                          id: `cred-${Date.now().toString(36)}`,
                          year: "2026",
                          title: "",
                          issuer: "",
                        },
                      ],
                    })
                  }
                  className="border-border bg-card text-foreground hover:border-accent-orange inline-flex cursor-pointer items-center gap-1 border px-2.5 py-1 font-mono text-[10.5px] uppercase"
                >
                  <Plus className="size-3" aria-hidden="true" />
                  <span>Add Award</span>
                </button>
              </div>
              <div className="space-y-2">
                {profile.credentials.map((cred, idx) => (
                  <div
                    key={cred.id}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-[76px_1.4fr_1fr_36px]"
                  >
                    <RetroInput
                      placeholder="2026"
                      value={cred.year}
                      onChange={(e) => updateCredential(idx, { year: e.target.value })}
                      className="h-9 font-mono text-xs"
                    />
                    <RetroInput
                      placeholder="Award / certification title"
                      value={cred.title}
                      onChange={(e) => updateCredential(idx, { title: e.target.value })}
                      className="h-9 text-xs"
                    />
                    <RetroInput
                      placeholder="Issuer / organization"
                      value={cred.issuer}
                      onChange={(e) => updateCredential(idx, { issuer: e.target.value })}
                      className="h-9 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onProfileChange({
                          ...profile,
                          credentials: profile.credentials.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label={`Remove credential ${cred.title || idx + 1}`}
                      className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex h-9 w-9 cursor-pointer items-center justify-center border"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Bilingual Overrides */}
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

      <RevisionHistoryPanel entityType="profile" entityId="1" refreshKey={revRefreshKey} />
    </div>
  );
}
