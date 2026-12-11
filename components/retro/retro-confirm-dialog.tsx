"use client";

import { useRef, useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { useLocale } from "next-intl";
import { RetroInput } from "@/components/retro/retro-form-controls";
import { cn } from "@/lib/utils";

export interface RetroConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  itemLabel?: string;
  itemSublabel?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "warning";
  /** Optional phrase the operator must type to unlock the confirm button. */
  requirePhrase?: string;
  busy?: boolean;
  onConfirm: () => Promise<void> | void;
}

/**
 * Accessible Amber CRT confirmation guard built on @base-ui/react/alert-dialog.
 * Auto-focuses the Cancel button on open so an accidental Enter/Space never executes
 * a destructive mutation.
 */
export function RetroConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  itemLabel,
  itemSublabel,
  confirmLabel,
  cancelLabel,
  tone = "danger",
  requirePhrase,
  busy = false,
  onConfirm,
}: RetroConfirmDialogProps): React.JSX.Element {
  const locale = useLocale();
  const isId = locale === "id";
  const resolvedConfirmLabel = confirmLabel ?? (isId ? "Hapus Permanen" : "Delete Permanently");
  const resolvedCancelLabel = cancelLabel ?? (isId ? "Batal" : "Cancel");
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [typedPhrase, setTypedPhrase] = useState("");

  const phraseSatisfied = !requirePhrase || typedPhrase.trim() === requirePhrase;
  const isDanger = tone === "danger";

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && busy) return;
    if (!nextOpen) setTypedPhrase("");
    onOpenChange(nextOpen);
  };

  const handleConfirm = async () => {
    if (busy || !phraseSatisfied) return;
    await onConfirm();
    setTypedPhrase("");
  };

  return (
    <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-[115] bg-black/80 backdrop-blur-[1px]" />
        <AlertDialog.Popup
          initialFocus={cancelRef}
          className={cn(
            "bg-surface-deep fixed top-1/2 left-1/2 z-[120] w-[min(94vw,30rem)] -translate-x-1/2 -translate-y-1/2 overflow-hidden border shadow-[8px_8px_0px_#060504] outline-none",
            isDanger ? "border-destructive/80" : "border-accent-orange/80"
          )}
        >
          {/* Header Strip */}
          <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2.5 font-mono text-[11px] uppercase">
            <span
              className={cn(
                "inline-flex items-center gap-2 font-semibold",
                isDanger ? "text-destructive" : "text-accent-orange"
              )}
            >
              <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isDanger
                  ? isId
                    ? "PENJAGA // AKSI DESTRUKTIF"
                    : "GUARD // DESTRUCTIVE ACTION"
                  : isId
                    ? "PENJAGA // KONFIRMASI AKSI"
                    : "GUARD // CONFIRM ACTION"}
              </span>
            </span>
            <AlertDialog.Close
              disabled={busy}
              aria-label="Close confirmation dialog"
              className="border-border text-muted-foreground hover:border-accent-orange hover:text-foreground focus-visible:ring-accent-orange inline-flex size-6 cursor-pointer items-center justify-center border outline-none focus-visible:ring-2 disabled:opacity-40"
            >
              <X className="size-3.5" aria-hidden="true" />
            </AlertDialog.Close>
          </div>

          {/* Body */}
          <div className="space-y-4 p-5">
            <div className="space-y-2">
              <AlertDialog.Title className="font-display text-foreground text-lg font-semibold">
                {title}
              </AlertDialog.Title>
              <AlertDialog.Description className="text-text-secondary text-sm leading-relaxed">
                {description}
              </AlertDialog.Description>
            </div>

            {itemLabel ? (
              <div
                className={cn(
                  "bg-card border-l-2 px-3.5 py-2.5",
                  isDanger ? "border-destructive" : "border-accent-orange"
                )}
              >
                <p className="text-foreground truncate text-sm font-medium" title={itemLabel}>
                  {itemLabel}
                </p>
                {itemSublabel ? (
                  <p
                    className="text-muted-foreground mt-0.5 truncate font-mono text-[11px]"
                    title={itemSublabel}
                  >
                    {itemSublabel}
                  </p>
                ) : null}
              </div>
            ) : null}

            {requirePhrase ? (
              <div className="space-y-1.5">
                <label className="text-muted-foreground block font-mono text-[11px] uppercase">
                  {isId ? "Ketik " : "Type "}
                  <span className="text-foreground font-semibold">{requirePhrase}</span>
                  {isId ? " untuk konfirmasi" : " to confirm"}
                </label>
                <RetroInput
                  value={typedPhrase}
                  onChange={(e) => setTypedPhrase(e.target.value)}
                  placeholder={requirePhrase}
                  disabled={busy}
                  className="font-mono text-xs"
                />
              </div>
            ) : null}

            {/* Footer Buttons — Cancel focused by default */}
            <div className="border-border flex flex-wrap items-center justify-end gap-2.5 border-t pt-4 font-mono text-xs uppercase">
              <AlertDialog.Close
                ref={cancelRef}
                disabled={busy}
                className="border-border-strong bg-card text-foreground hover:border-accent-orange focus-visible:ring-accent-orange cursor-pointer border px-4 py-2 transition-colors outline-none focus-visible:ring-2 disabled:opacity-40"
              >
                {resolvedCancelLabel}
              </AlertDialog.Close>

              <button
                type="button"
                disabled={busy || !phraseSatisfied}
                onClick={() => void handleConfirm()}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 border px-4 py-2 font-semibold transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-45",
                  isDanger
                    ? "border-destructive bg-destructive/20 text-destructive hover:bg-destructive/30 focus-visible:ring-destructive"
                    : "border-accent-orange bg-accent-orange/20 text-accent-orange hover:bg-accent-orange/30 focus-visible:ring-accent-orange"
                )}
              >
                {isDanger ? <Trash2 className="size-3.5" aria-hidden="true" /> : null}
                <span>
                  {busy ? (isId ? "Memproses..." : "Processing...") : resolvedConfirmLabel}
                </span>
              </button>
            </div>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
