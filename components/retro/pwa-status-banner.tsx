"use client";

import { useEffect, useState } from "react";
import { RefreshCw, WifiOff, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { applyServiceWorkerUpdate, getPwaInstallSnapshot, subscribePwaInstall } from "@/lib/pwa";

export function PwaStatusBanner(): React.JSX.Element | null {
  const t = useTranslations("common.pwa");
  const [offline, setOffline] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const [dismissedUpdate, setDismissedUpdate] = useState(false);

  useEffect(() => {
    const syncNetwork = (): void => setOffline(!window.navigator.onLine);
    const syncUpdate = (): void => setUpdateReady(getPwaInstallSnapshot().updateReady);
    const raf = window.requestAnimationFrame(() => {
      syncNetwork();
      syncUpdate();
    });

    window.addEventListener("offline", syncNetwork);
    window.addEventListener("online", syncNetwork);
    const unsub = subscribePwaInstall(syncUpdate);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("offline", syncNetwork);
      window.removeEventListener("online", syncNetwork);
      unsub();
    };
  }, []);

  const showUpdate = updateReady && !dismissedUpdate;
  if (!offline && !showUpdate) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pwa-status-banner"
      className="fixed right-4 bottom-4 z-[65] flex max-w-sm flex-col gap-2 font-mono text-xs"
    >
      {offline ? (
        <div className="border-accent-orange/60 bg-surface-deep/95 text-foreground flex items-center gap-2.5 border px-3.5 py-2.5 shadow-lg backdrop-blur-sm">
          <WifiOff className="text-accent-orange size-3.5 shrink-0" aria-hidden="true" />
          <span>{t("offlineBadge")}</span>
        </div>
      ) : null}

      {showUpdate ? (
        <div className="border-status-positive/55 bg-surface-deep/95 text-foreground flex items-center gap-3 border px-3.5 py-2.5 shadow-lg backdrop-blur-sm">
          <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
          <span className="flex-1">{t("updateReady")}</span>
          <button
            type="button"
            onClick={() => applyServiceWorkerUpdate()}
            className="border-accent-orange bg-accent-orange/20 text-accent-orange hover:bg-accent-orange/30 inline-flex cursor-pointer items-center gap-1 border px-2 py-1 text-[10.5px] uppercase transition-colors"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            <span>{t("reloadNow")}</span>
          </button>
          <button
            type="button"
            aria-label="Dismiss update notice"
            onClick={() => setDismissedUpdate(true)}
            className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5 transition-colors"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
