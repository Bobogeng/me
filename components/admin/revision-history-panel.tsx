"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Eye, History, RotateCcw, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useAdminShell } from "@/components/admin/admin-shell";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import { RetroPanel } from "@/components/retro/retro-panel";
import { useRouter } from "@/i18n/navigation";
import type { ContentRevisionItem, RevisionEntityType } from "@/lib/admin/revisions";
import { cn } from "@/lib/utils";

const REASON_LABELS: Record<ContentRevisionItem["reason"], string> = {
  before_update: "PRE-EDIT",
  before_delete: "DELETED",
  before_restore: "PRE-RESTORE",
};

/**
 * Compact inline revision timeline embedded beneath any Admin CMS editor.
 * Loads entity snapshots lazily on demand and allows safe 1-click restore via confirm dialog.
 */
export function RevisionHistoryPanel({
  entityType,
  entityId,
  refreshKey = 0,
}: {
  entityType: RevisionEntityType;
  entityId: string;
  refreshKey?: number;
}): React.JSX.Element {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("admin.revisions");
  const { showToast } = useAdminShell();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [revisions, setRevisions] = useState<ContentRevisionItem[]>([]);
  const [inspectRev, setInspectRev] = useState<ContentRevisionItem | null>(null);
  const [pendingRestore, setPendingRestore] = useState<ContentRevisionItem | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const raf = window.requestAnimationFrame(() => {
      if (cancelled) return;
      setLoading(true);
      fetch(
        `/api/admin/revisions?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}&limit=20`
      )
        .then(async (res) => {
          if (!res.ok || cancelled) return;
          const data = (await res.json()) as { revisions?: ContentRevisionItem[] };
          if (!cancelled) setRevisions(data.revisions ?? []);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [entityId, entityType, open, refreshKey]);

  const handleConfirmRestore = async (): Promise<void> => {
    if (!pendingRestore) return;
    setRestoring(true);
    try {
      const res = await fetch("/api/admin/revisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", revisionId: pendingRestore.id }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; entityTitle?: string };
      if (!res.ok) {
        showToast("err", data.error ?? "Failed to restore revision.");
        return;
      }
      showToast("ok", t("restoredToast"));
      setPendingRestore(null);
      router.refresh();
      window.location.reload();
    } finally {
      setRestoring(false);
    }
  };

  return (
    <RetroPanel
      chamfer="sm"
      showVents={false}
      headerLeft={
        <>
          <History className="text-accent-orange size-3.5" aria-hidden="true" />
          <span>
            {t("panelHeading")} {"// AUTO-SNAPSHOTS"}
          </span>
        </>
      }
      headerRight={
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="text-accent-orange hover:text-foreground cursor-pointer font-mono text-[10.5px] uppercase"
        >
          {open ? "HIDE HISTORY" : "LOAD SNAPSHOTS"}
        </button>
      }
    >
      {!open ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 font-mono text-xs">
          <span className="text-muted-foreground">
            Every edit &amp; delete automatically stores a restorable PostgreSQL snapshot.
          </span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="border-border bg-surface-deep text-foreground hover:border-accent-orange cursor-pointer border px-2.5 py-1 text-[11px] uppercase"
          >
            Inspect Revisions
          </button>
        </div>
      ) : loading ? (
        <p className="text-muted-foreground p-4 font-mono text-xs">Loading snapshot history...</p>
      ) : revisions.length === 0 ? (
        <p className="text-muted-foreground p-4 font-mono text-xs">{t("empty")}</p>
      ) : (
        <ul className="divide-border divide-y">
          {revisions.map((rev) => (
            <li
              key={rev.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 font-mono text-xs"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-accent-orange font-semibold">REV-{rev.id}</span>
                  <span
                    className={cn(
                      "border px-1.5 py-0.5 text-[9.5px] uppercase",
                      rev.reason === "before_delete"
                        ? "border-destructive/50 bg-destructive/10 text-destructive"
                        : "border-border text-text-secondary"
                    )}
                  >
                    {REASON_LABELS[rev.reason]}
                  </span>
                  <span className="text-muted-foreground text-[11px] tabular-nums">
                    {new Date(rev.createdAt).toLocaleString(locale === "id" ? "id-ID" : "en-US")}
                  </span>
                </div>
                <p className="text-muted-foreground truncate text-[11px]">
                  Actor: {rev.actorEmail}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectRev(rev)}
                  className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-8 cursor-pointer items-center gap-1.5 border px-2.5 text-[10.5px] uppercase"
                >
                  <Eye className="size-3" aria-hidden="true" />
                  <span>JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPendingRestore(rev)}
                  className="border-accent-orange/50 bg-accent-orange/10 text-accent-orange hover:bg-accent-orange/20 inline-flex h-8 cursor-pointer items-center gap-1.5 border px-2.5 text-[10.5px] uppercase"
                >
                  <RotateCcw className="size-3" aria-hidden="true" />
                  <span>Restore</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Snapshot JSON Inspector */}
      <Dialog.Root
        open={Boolean(inspectRev)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setInspectRev(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-[1px]" />
          <Dialog.Popup className="border-accent-orange/70 bg-surface-deep fixed top-1/2 left-1/2 z-[120] flex max-h-[85vh] w-[min(94vw,52rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden border shadow-[8px_8px_0px_#060504] outline-none">
            <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2.5 font-mono text-xs uppercase">
              <Dialog.Title className="text-foreground truncate">
                SNAPSHOT // REV-{inspectRev?.id} ({inspectRev?.entityType})
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close snapshot preview"
                className="border-border text-muted-foreground hover:border-accent-orange hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center border"
              >
                <X className="size-4" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">
              Full JSON snapshot stored in PostgreSQL content_revisions
            </Dialog.Description>
            <pre className="bg-background text-text-secondary flex-1 overflow-auto p-4 font-mono text-[11px] leading-relaxed">
              {inspectRev ? JSON.stringify(inspectRev.snapshot, null, 2) : ""}
            </pre>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <RetroConfirmDialog
        open={Boolean(pendingRestore)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setPendingRestore(null);
        }}
        tone="warning"
        title="Restore Previous Snapshot?"
        description="The current live version will automatically be saved as a new backup snapshot before restoring this revision and revalidating the live site."
        itemLabel={
          pendingRestore ? `REV-${pendingRestore.id} — ${pendingRestore.entityTitle}` : undefined
        }
        itemSublabel={
          pendingRestore ? new Date(pendingRestore.createdAt).toLocaleString() : undefined
        }
        confirmLabel="Restore Snapshot"
        busy={restoring}
        onConfirm={handleConfirmRestore}
      />
    </RetroPanel>
  );
}
