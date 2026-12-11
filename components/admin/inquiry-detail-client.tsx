"use client";

import { useState } from "react";
import { Archive, CheckCircle2, Copy, Mail, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import type { AdminInquiryItem } from "@/components/admin/admin-types";
import { RetroCheckIcon } from "@/components/icons/retro-ui-icons";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import { RetroPanel } from "@/components/retro/retro-panel";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function InquiryDetailClient({
  initialInquiry,
}: {
  initialInquiry: AdminInquiryItem;
}): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.inquiries");
  const { showToast } = useAdminShell();
  const [inquiry, setInquiry] = useState<AdminInquiryItem>(initialInquiry);
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleStatus = async (status: "new" | "replied" | "archived") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: inquiry.id, status }),
      });
      if (!res.ok) {
        showToast("err", "Could not update inquiry status.");
        return;
      }
      setInquiry((prev) => ({ ...prev, status }));
      showToast("ok", t("statusUpdated"));
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/inquiries?id=${encodeURIComponent(inquiry.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("err", "Could not delete inquiry.");
        return;
      }
      showToast("ok", t("deletedToast"));
      setConfirmOpen(false);
      router.push("/admin/inquiries");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Inquiries", href: "/admin/inquiries" },
          { label: inquiry.ticketId },
        ]}
        title={`${inquiry.ticketId} — ${inquiry.name}`}
        subtitle={`${inquiry.projectType} · Received ${new Date(inquiry.createdAt).toLocaleString()}`}
        backHref="/admin/inquiries"
        backLabel="All Inquiries"
      />

      <RetroPanel
        chamfer="md"
        headerLeft={
          <>
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 shrink-0",
                inquiry.status === "new"
                  ? "bg-accent-orange"
                  : inquiry.status === "replied"
                    ? "bg-status-positive"
                    : "bg-muted-foreground"
              )}
            />
            <span>
              CLIENT BRIEF {"//"} {inquiry.ticketId}
            </span>
          </>
        }
        headerRight={<span className="uppercase">{inquiry.status}</span>}
        showVents={false}
      >
        <div className="space-y-6 p-6">
          <dl className="border-border divide-border grid grid-cols-1 divide-y border sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            <div className="bg-surface-deep/60 p-3.5">
              <dt className="text-muted-foreground font-mono text-[10px] uppercase">Sender</dt>
              <dd className="text-foreground mt-1 text-sm font-medium">
                {inquiry.name}
                {inquiry.company ? ` (${inquiry.company})` : ""}
              </dd>
            </div>
            <div className="bg-surface-deep/60 p-3.5">
              <dt className="text-muted-foreground font-mono text-[10px] uppercase">Email</dt>
              <dd className="text-accent-orange mt-1 truncate font-mono text-xs">
                {inquiry.email}
              </dd>
            </div>
            <div className="bg-surface-deep/60 p-3.5">
              <dt className="text-muted-foreground font-mono text-[10px] uppercase">
                Project Type
              </dt>
              <dd className="text-foreground mt-1 font-mono text-xs">{inquiry.projectType}</dd>
            </div>
            <div className="bg-surface-deep/60 p-3.5">
              <dt className="text-muted-foreground font-mono text-[10px] uppercase">
                Budget / Scope
              </dt>
              <dd className="text-foreground mt-1 font-mono text-xs">
                {inquiry.budgetRange || "Not specified"}
              </dd>
            </div>
          </dl>

          <div>
            <p className="text-muted-foreground mb-2 font-mono text-[10.5px] uppercase">
              Full Project Brief Message
            </p>
            <div className="border-border bg-surface-deep text-text-secondary border p-5 text-sm leading-relaxed whitespace-pre-wrap">
              {inquiry.message}
            </div>
          </div>

          <div className="border-border flex flex-wrap items-center gap-2.5 border-t pt-4 font-mono text-xs uppercase">
            <a
              href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: [${inquiry.ticketId}] ${inquiry.projectType}`)}`}
              className="border-accent-orange bg-accent-orange/15 text-accent-orange hover:bg-accent-orange/25 inline-flex h-9 items-center gap-1.5 border px-3 transition-colors"
            >
              <Mail className="size-3.5" aria-hidden="true" />
              <span>Reply via Email</span>
            </a>

            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(inquiry.email);
                setCopied(true);
                showToast("ok", `Copied ${inquiry.email}.`);
                window.setTimeout(() => setCopied(false), 1800);
              }}
              className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex h-9 cursor-pointer items-center gap-1.5 border px-3 transition-colors"
            >
              {copied ? (
                <RetroCheckIcon className="text-status-positive size-3.5" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              <span>{copied ? "Copied" : "Copy Email"}</span>
            </button>

            {inquiry.status !== "replied" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleStatus("replied")}
                className="border-status-positive/40 bg-status-positive/10 text-status-positive inline-flex h-9 cursor-pointer items-center gap-1.5 border px-3 disabled:opacity-45"
              >
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                <span>Mark Replied</span>
              </button>
            ) : null}

            {inquiry.status !== "archived" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleStatus("archived")}
                className="border-border text-text-secondary hover:text-foreground inline-flex h-9 cursor-pointer items-center gap-1.5 border px-3 disabled:opacity-45"
              >
                <Archive className="size-3.5" aria-hidden="true" />
                <span>Archive</span>
              </button>
            ) : null}

            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmOpen(true)}
              className="border-destructive/40 text-destructive hover:bg-destructive/15 ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 border px-3 disabled:opacity-45"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Delete Inquiry...</span>
            </button>
          </div>
        </div>
      </RetroPanel>

      <RetroConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete Project Inquiry?"
        description="This permanently removes this inquiry from PostgreSQL. Archive it instead if you want to keep a record."
        itemLabel={`${inquiry.ticketId} — ${inquiry.name}`}
        itemSublabel={inquiry.email}
        confirmLabel="Delete Inquiry"
        busy={busy}
        onConfirm={handleDelete}
      />
    </div>
  );
}
