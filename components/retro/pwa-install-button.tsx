"use client";

import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  getPwaInstallSnapshot,
  subscribePwaInstall,
  triggerPwaInstallPrompt,
  type PwaInstallSnapshot,
} from "@/lib/pwa";

const INITIAL_SNAPSHOT: PwaInstallSnapshot = {
  canPrompt: false,
  isStandalone: false,
  isIosSafari: false,
  installed: false,
  updateReady: false,
};

export function PwaInstallButton(): React.JSX.Element | null {
  const t = useTranslations("common.pwa");
  const [state, setState] = useState<PwaInstallSnapshot>(INITIAL_SNAPSHOT);
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    const sync = (): void => setState(getPwaInstallSnapshot());
    const raf = window.requestAnimationFrame(sync);
    const unsub = subscribePwaInstall(sync);
    return () => {
      window.cancelAnimationFrame(raf);
      unsub();
    };
  }, []);

  if (state.installed || (!state.canPrompt && !state.isIosSafari)) {
    return null;
  }

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <button
        type="button"
        data-testid="pwa-install-button"
        onClick={() => {
          if (state.canPrompt) {
            void triggerPwaInstallPrompt();
          } else if (state.isIosSafari) {
            setShowIosHint((prev) => !prev);
          }
        }}
        className="text-accent-orange hover:text-foreground focus-visible:ring-accent-orange inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-sm font-mono text-xs transition-colors duration-150 outline-none focus-visible:ring-2"
      >
        <Smartphone className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{t("installApp")}</span>
      </button>

      {showIosHint ? (
        <p className="border-border bg-background text-text-secondary max-w-xs border px-2.5 py-1.5 font-mono text-[11px] leading-relaxed">
          {t("iosHint")}
        </p>
      ) : null}
    </div>
  );
}
