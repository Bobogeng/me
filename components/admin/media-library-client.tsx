"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Copy, FileCode2, Maximize2, RefreshCw, Search, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import { uploadAdminMedia } from "@/components/admin/admin-types";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import { RetroSelect, type RetroSelectOption } from "@/components/retro/retro-form-controls";
import { RetroMediaDropzone } from "@/components/retro/retro-media-dropzone";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import type { StoredMediaObject } from "@/lib/storage/r2";
import { cn } from "@/lib/utils";

export interface MediaLibraryItem extends StoredMediaObject {
  usedBy: string[];
  inUse: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibraryClient(): React.JSX.Element {
  const t = useTranslations("admin.media");
  const { showToast, r2Configured } = useAdminShell();
  const [items, setItems] = useState<MediaLibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState("");
  const [usageFilter, setUsageFilter] = useState("");
  const [quickUrl, setQuickUrl] = useState("");
  const [lightboxItem, setLightboxItem] = useState<MediaLibraryItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MediaLibraryItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [purgeConfirmOpen, setPurgeConfirmOpen] = useState(false);
  const [purging, setPurging] = useState(false);

  const usageFilterOptions = useMemo<readonly RetroSelectOption[]>(
    () => [
      { value: "", label: t("usageAll") },
      { value: "in-use", label: t("usageInUse"), meta: t("badgeInUse") },
      { value: "orphan", label: t("usageOrphan"), meta: t("badgeOrphan") },
    ],
    [t]
  );

  const loadLibrary = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/media");
      const data = (await res.json()) as { items?: MediaLibraryItem[]; error?: string };
      if (!res.ok) {
        showToast("err", data.error ?? t("loadFailed"));
        return;
      }
      setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [showToast, t]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/media")
      .then(async (res) => {
        const data = (await res.json()) as { items?: MediaLibraryItem[]; error?: string };
        if (cancelled) return;
        if (!res.ok) {
          showToast("err", data.error ?? t("loadFailed"));
          return;
        }
        setItems(data.items ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showToast, t]);

  const folderOptions = useMemo<RetroSelectOption[]>(() => {
    const uniq = Array.from(new Set(items.map((i) => i.folder))).sort();
    return [
      { value: "", label: t("allFolders") },
      ...uniq.map((f) => ({ value: f, label: `${f}/` })),
    ];
  }, [items, t]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (folderFilter && item.folder !== folderFilter) return false;
      if (usageFilter === "in-use" && !item.inUse) return false;
      if (usageFilter === "orphan" && item.inUse) return false;
      if (!q) return true;
      return `${item.key} ${item.url} ${item.usedBy.join(" ")}`.toLowerCase().includes(q);
    });
  }, [folderFilter, items, search, usageFilter]);

  const stats = useMemo(() => {
    const totalBytes = items.reduce((acc, item) => acc + item.bytes, 0);
    const inUseCount = items.filter((i) => i.inUse).length;
    const orphanItems = items.filter((i) => !i.inUse);
    const orphanBytes = orphanItems.reduce((acc, item) => acc + item.bytes, 0);
    return {
      totalCount: items.length,
      totalMb: Math.round((totalBytes / (1024 * 1024)) * 100) / 100,
      inUseCount,
      orphanCount: orphanItems.length,
      orphanBytes,
    };
  }, [items]);

  const handleConfirmPurgeOrphans = async (): Promise<void> => {
    setPurging(true);
    try {
      const res = await fetch("/api/admin/media?mode=orphans", { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        deletedCount?: number;
        deletedKeys?: string[];
        reclaimedBytes?: number;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error ?? t("purgeFailed"));
        return;
      }
      const deletedSet = new Set(data.deletedKeys ?? []);
      if (deletedSet.size > 0) {
        setItems((prev) => prev.filter((item) => !deletedSet.has(item.key)));
        showToast(
          "ok",
          t("purgeSuccessToast", {
            count: data.deletedCount ?? deletedSet.size,
            size: formatBytes(data.reclaimedBytes ?? 0),
          })
        );
      } else {
        showToast("ok", t("purgeEmptyToast"));
      }
      setPurgeConfirmOpen(false);
    } finally {
      setPurging(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/media?key=${encodeURIComponent(pendingDelete.key)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", t("deleteFailed"));
        return;
      }
      setItems((prev) => prev.filter((i) => i.key !== pendingDelete.key));
      showToast("ok", t("deletedToast"));
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: t("title") }]}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {stats.orphanCount > 0 ? (
              <button
                type="button"
                disabled={loading || purging}
                onClick={() => setPurgeConfirmOpen(true)}
                className="border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive/20 inline-flex h-10 cursor-pointer items-center gap-2 border px-3.5 font-mono text-xs uppercase transition-colors disabled:opacity-50"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>{t("purgeOrphans", { count: stats.orphanCount })}</span>
              </button>
            ) : null}
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadLibrary()}
              className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex h-10 cursor-pointer items-center gap-2 border px-3.5 font-mono text-xs uppercase transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
              <span>{t("refresh")}</span>
            </button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="border-border bg-card border p-4">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">MED-01</p>
          <p className="font-display text-foreground mt-1.5 text-3xl font-semibold tabular-nums">
            <RetroRollingNumber value={stats.totalCount} padZero={2} triggerOnView={false} />
          </p>
          <p className="text-text-secondary mt-1 font-mono text-xs">{t("kpiStored")}</p>
        </div>
        <div className="border-border bg-card border p-4">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">MED-02</p>
          <p className="font-display text-foreground mt-1.5 text-3xl font-semibold tabular-nums">
            <RetroRollingNumber
              value={stats.totalMb}
              decimals={2}
              suffix=" MB"
              delayMs={80}
              triggerOnView={false}
            />
          </p>
          <p className="text-text-secondary mt-1 font-mono text-xs">{t("kpiFootprint")}</p>
        </div>
        <div className="border-border bg-card border p-4">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">MED-03</p>
          <p className="font-display text-status-positive mt-1.5 text-3xl font-semibold tabular-nums">
            <RetroRollingNumber
              value={stats.inUseCount}
              padZero={2}
              delayMs={150}
              triggerOnView={false}
            />
          </p>
          <p className="text-text-secondary mt-1 font-mono text-xs">{t("kpiLinked")}</p>
        </div>
        <div className="border-border bg-card border p-4">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">MED-04</p>
          <p className="font-display text-accent-orange mt-1.5 text-3xl font-semibold tabular-nums">
            <RetroRollingNumber
              value={stats.orphanCount}
              padZero={2}
              delayMs={220}
              triggerOnView={false}
            />
          </p>
          <p className="text-text-secondary mt-1 font-mono text-xs">{t("kpiOrphans")}</p>
        </div>
      </div>

      {/* Quick Upload Dropzone */}
      <RetroMediaDropzone
        compact
        label={t("quickUploadLabel")}
        slotLabel={t("quickUploadSlot")}
        value={quickUrl}
        onChange={setQuickUrl}
        r2Configured={r2Configured}
        onUploadFile={async (file) => {
          const res = await uploadAdminMedia(file, "library", "inline");
          showToast("ok", t("uploadedToast", { storage: res.storage.toUpperCase() }));
          setQuickUrl("");
          void loadLibrary();
          return res;
        }}
      />

      {/* Search & Filter Toolbar */}
      <div className="border-border bg-surface-deep/70 flex flex-col gap-3 border p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="border-border-strong bg-card focus-within:border-accent-orange focus-within:ring-accent-orange/35 flex h-10 flex-1 items-center border px-3 sm:max-w-sm">
          <Search className="text-muted-foreground mr-2 size-3.5 shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchAria")}
            className="text-foreground placeholder:text-muted-foreground w-full bg-transparent font-mono text-xs outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={t("clearSearchAria")}
              className="text-muted-foreground hover:text-accent-orange ml-1 cursor-pointer p-0.5"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <RetroSelect
            value={folderFilter}
            onValueChange={setFolderFilter}
            options={folderOptions}
            searchable={false}
            menuTitle={t("filterFolderTitle")}
            ariaLabel={t("filterFolderAria")}
            triggerClassName="w-40"
          />
          <RetroSelect
            value={usageFilter}
            onValueChange={setUsageFilter}
            options={usageFilterOptions}
            searchable={false}
            menuTitle={t("filterUsageTitle")}
            ariaLabel={t("filterUsageAria")}
            triggerClassName="w-44"
          />
          <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
            [{String(filtered.length).padStart(2, "0")}/{String(items.length).padStart(2, "0")}]
          </span>
        </div>
      </div>

      {/* Asset Grid */}
      {loading ? (
        <div className="border-border bg-card text-muted-foreground p-10 text-center font-mono text-xs">
          {t("scanning")}
        </div>
      ) : filtered.length === 0 ? (
        <div className="border-border bg-card text-muted-foreground p-10 text-center font-mono text-xs">
          {items.length === 0 ? t("empty") : t("emptyFiltered")}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.key}
              className="border-border bg-card flex flex-col overflow-hidden border"
            >
              <div className="border-border bg-surface-deep relative flex aspect-[16/10] items-center justify-center overflow-hidden border-b bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:12px_12px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.key}
                  loading="lazy"
                  className="h-full w-full object-contain p-1.5"
                />
                <span
                  className={cn(
                    "absolute top-2 left-2 border px-1.5 py-0.5 font-mono text-[9.5px] uppercase",
                    item.inUse
                      ? "border-status-positive/50 bg-background/90 text-status-positive"
                      : "border-accent-orange/50 bg-background/90 text-accent-orange"
                  )}
                >
                  {item.inUse ? `${t("badgeInUse")} (${item.usedBy.length})` : t("badgeOrphan")}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  aria-label={t("inspectAria", { key: item.key })}
                  className="border-border bg-background/90 text-foreground hover:border-accent-orange absolute top-2 right-2 inline-flex size-7 cursor-pointer items-center justify-center border"
                >
                  <Maximize2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                <div className="min-w-0 space-y-1">
                  <p
                    className="text-foreground truncate font-mono text-xs font-medium"
                    title={item.key}
                  >
                    {item.key}
                  </p>
                  <p className="text-muted-foreground font-mono text-[10.5px] tabular-nums">
                    {formatBytes(item.bytes)} · {new Date(item.lastModified).toLocaleDateString()}
                  </p>
                  {item.usedBy.length > 0 ? (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {item.usedBy.slice(0, 3).map((ref) => (
                        <span
                          key={ref}
                          className="border-border bg-surface-deep text-text-secondary border px-1.5 py-0.5 font-mono text-[9.5px]"
                        >
                          {ref}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="border-border flex flex-wrap items-center justify-between gap-1.5 border-t pt-2.5 font-mono text-[10.5px]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(item.url);
                        showToast("ok", t("copyUrlToast", { key: item.key }));
                      }}
                      className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex h-7 cursor-pointer items-center gap-1 border px-2 uppercase"
                    >
                      <Copy className="size-3" aria-hidden="true" />
                      <span>URL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`![](${item.url})`);
                        showToast("ok", t("copyMdToast", { key: item.key }));
                      }}
                      className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex h-7 cursor-pointer items-center gap-1 border px-2 uppercase"
                    >
                      <FileCode2 className="size-3" aria-hidden="true" />
                      <span>MD</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPendingDelete(item)}
                    aria-label={t("deleteAria", { key: item.key })}
                    className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex h-7 cursor-pointer items-center gap-1 border px-2 uppercase"
                  >
                    <Trash2 className="size-3" aria-hidden="true" />
                    <span>{t("deleteBtnShort")}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Lightbox */}
      <Dialog.Root
        open={Boolean(lightboxItem)}
        onOpenChange={(open) => {
          if (!open) setLightboxItem(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-[1px]" />
          <Dialog.Popup className="border-accent-orange/70 bg-surface-deep fixed top-1/2 left-1/2 z-[120] flex max-h-[90vh] w-[min(94vw,64rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden border shadow-[8px_8px_0px_#060504] outline-none">
            <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2.5 font-mono text-xs uppercase">
              <Dialog.Title className="text-foreground truncate">
                {t("lightboxPrefix")} {"// "}
                {lightboxItem?.key}
              </Dialog.Title>
              <Dialog.Close
                aria-label={t("lightboxCloseAria")}
                className="border-border text-muted-foreground hover:border-accent-orange hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center border"
              >
                <X className="size-4" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">
              {lightboxItem ? t("lightboxDesc", { key: lightboxItem.key }) : ""}
            </Dialog.Description>
            <div className="bg-background flex flex-1 items-center justify-center overflow-auto p-4">
              {lightboxItem ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={lightboxItem.url}
                  alt={lightboxItem.key}
                  className="max-h-[72vh] w-auto max-w-full object-contain"
                />
              ) : null}
            </div>
            <div className="border-border bg-card flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 font-mono text-[11px]">
              <span className="text-muted-foreground truncate">{lightboxItem?.url}</span>
              <span className="text-foreground tabular-nums">
                {lightboxItem ? formatBytes(lightboxItem.bytes) : ""}
              </span>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <RetroConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={t("deleteTitle")}
        description={
          pendingDelete?.inUse
            ? t("deleteInUseWarning", { refs: pendingDelete.usedBy.join(", ") })
            : t("deleteDesc")
        }
        itemLabel={pendingDelete?.key}
        itemSublabel={pendingDelete ? formatBytes(pendingDelete.bytes) : undefined}
        requirePhrase={pendingDelete?.inUse ? "DELETE" : undefined}
        confirmLabel={t("deleteConfirm")}
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />

      <RetroConfirmDialog
        open={purgeConfirmOpen}
        onOpenChange={(open) => {
          if (!open) setPurgeConfirmOpen(false);
        }}
        title={t("purgeTitle")}
        description={t("purgeDesc", {
          count: stats.orphanCount,
          size: formatBytes(stats.orphanBytes),
        })}
        itemLabel={`${stats.orphanCount} ${t("badgeOrphan")}`}
        itemSublabel={formatBytes(stats.orphanBytes)}
        requirePhrase="PURGE"
        confirmLabel={t("purgeConfirm", { count: stats.orphanCount })}
        busy={purging}
        onConfirm={handleConfirmPurgeOrphans}
      />
    </div>
  );
}
