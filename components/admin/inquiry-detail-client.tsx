"use client";

import { useState } from "react";
import { Archive, CheckCircle2, Copy, Mail, Send, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import type { AdminInquiryItem, AdminInquiryReplyItem } from "@/components/admin/admin-types";
import { RetroCheckIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroInput,
  RetroSelect,
  RetroTextarea,
  type RetroSelectOption,
} from "@/components/retro/retro-form-controls";
import { RetroPanel } from "@/components/retro/retro-panel";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type ReplyTemplateId = "custom" | "discovery" | "scope" | "estimate";

function buildReplyTemplate(
  template: ReplyTemplateId,
  locale: "en" | "id",
  inquiry: AdminInquiryItem
): { subject: string; body: string } | null {
  if (template === "custom") return null;

  if (locale === "id") {
    switch (template) {
      case "discovery":
        return {
          subject: `Re: [${inquiry.ticketId}] Jadwal Diskusi Singkat — ${inquiry.projectType}`,
          body: [
            `Halo ${inquiry.name},`,
            "",
            `Terima kasih atas brief untuk proyek ${inquiry.projectType}. Saya sudah membaca detail yang Anda kirimkan dan tertarik membahas kebutuhan arsitektur serta target jadwalnya.`,
            "",
            "Apakah Anda berkenan menjadwalkan panggilan diskusi singkat 20–30 menit minggu ini (UTC+7)? Silakan balas beberapa pilihan waktu yang nyaman bagi Anda.",
          ].join("\n"),
        };
      case "scope":
        return {
          subject: `Re: [${inquiry.ticketId}] Klarifikasi Ruang Lingkup — ${inquiry.projectType}`,
          body: [
            `Halo ${inquiry.name},`,
            "",
            `Terima kasih telah menghubungi saya terkait ${inquiry.projectType}. Agar saya bisa menyusun estimasi arsitektur dan waktu pengerjaan yang akurat, boleh dibantu beberapa detail berikut:`,
            "",
            "1. Target tanggal rilis atau milestone prioritas pertama",
            "2. Sistem/API existing yang perlu diintegrasikan (jika ada)",
            "3. Perkiraan jumlah pengguna aktif dan kebutuhan hosting",
            "",
            "Jika sudah ada dokumen spesifikasi, Figma, atau diagram alur, silakan lampirkan langsung di balasan email ini.",
          ].join("\n"),
        };
      case "estimate":
        return {
          subject: `Re: [${inquiry.ticketId}] Estimasi Awal & Tahapan — ${inquiry.projectType}`,
          body: [
            `Halo ${inquiry.name},`,
            "",
            `Berdasarkan brief ${inquiry.projectType} yang Anda kirimkan, berikut gambaran tahapan implementasi yang biasanya paling efektif:`,
            "",
            "- Fase 1 (Minggu 1): Audit kebutuhan, desain skema data & kontrak API",
            "- Fase 2 (Minggu 2–4): Implementasi inti, integrasi layanan & pengujian otomatis",
            "- Fase 3 (Minggu 5): UAT, hardening keamanan & deployment produksi",
            "",
            "Beri tahu saya jika pendekatan bertahap ini sesuai agar kita bisa membahas estimasi finalnya.",
          ].join("\n"),
        };
    }
  }

  switch (template) {
    case "discovery":
      return {
        subject: `Re: [${inquiry.ticketId}] Discovery Call — ${inquiry.projectType}`,
        body: [
          `Hi ${inquiry.name},`,
          "",
          `Thank you for sharing the brief for ${inquiry.projectType}. I've reviewed your notes and would love to walk through the architecture requirements and target timeline together.`,
          "",
          "Would you be open to a 20–30 minute discovery call this week (UTC+7)? Feel free to reply with two or three time slots that work best for you.",
        ].join("\n"),
      };
    case "scope":
      return {
        subject: `Re: [${inquiry.ticketId}] Scope Clarification — ${inquiry.projectType}`,
        body: [
          `Hi ${inquiry.name},`,
          "",
          `Thanks for reaching out regarding ${inquiry.projectType}. To prepare an accurate technical plan and estimate, could you share a few quick details:`,
          "",
          "1. Target launch date or first priority milestone",
          "2. Existing APIs, ERPs, or databases we need to integrate with",
          "3. Expected active users and preferred hosting environment",
          "",
          "If you already have a spec doc, Figma link, or architecture sketch, feel free to reply directly with them.",
        ].join("\n"),
      };
    case "estimate":
      return {
        subject: `Re: [${inquiry.ticketId}] Initial Approach & Timeline — ${inquiry.projectType}`,
        body: [
          `Hi ${inquiry.name},`,
          "",
          `Based on your ${inquiry.projectType} brief, here is how I recommend structuring delivery so you get production checkpoints early:`,
          "",
          "- Phase 1 (Week 1): Technical discovery, data schema & API contract design",
          "- Phase 2 (Weeks 2–4): Core implementation, integrations & automated verification",
          "- Phase 3 (Week 5): Staging UAT, security hardening & production rollout",
          "",
          "Let me know if this phased roadmap aligns with your goals and we can lock in the exact scope.",
        ].join("\n"),
      };
  }
}

export function InquiryDetailClient({
  initialInquiry,
  initialReplies,
}: {
  initialInquiry: AdminInquiryItem;
  initialReplies: AdminInquiryReplyItem[];
}): React.JSX.Element {
  const router = useRouter();
  const activeLocale = useLocale();
  const t = useTranslations("admin.inquiries");
  const { showToast, emailConfigured, emailProvider } = useAdminShell();

  const [inquiry, setInquiry] = useState<AdminInquiryItem>(initialInquiry);
  const [replies, setReplies] = useState<AdminInquiryReplyItem[]>(initialReplies);
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [replyLocale, setReplyLocale] = useState<"en" | "id">(activeLocale === "id" ? "id" : "en");
  const [template, setTemplate] = useState<ReplyTemplateId>("custom");
  const [subject, setSubject] = useState(
    `Re: [${initialInquiry.ticketId}] ${initialInquiry.projectType}`
  );
  const [replyBody, setReplyBody] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const languageOptions: readonly RetroSelectOption[] = [
    { value: "en", label: "English (EN)", meta: "EN" },
    { value: "id", label: "Bahasa Indonesia (ID)", meta: "ID" },
  ];

  const templateOptions: readonly RetroSelectOption[] = [
    { value: "custom", label: t("templateCustom") },
    { value: "discovery", label: t("templateDiscovery") },
    { value: "scope", label: t("templateScope") },
    { value: "estimate", label: t("templateEstimate") },
  ];

  const applyTemplate = (nextTemplate: ReplyTemplateId, nextLocale: "en" | "id") => {
    setTemplate(nextTemplate);
    const built = buildReplyTemplate(nextTemplate, nextLocale, inquiry);
    if (built) {
      setSubject(built.subject);
      setReplyBody(built.body);
    }
  };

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

  const handleSendReply = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sendingReply) return;
    setSendingReply(true);
    try {
      const res = await fetch("/api/admin/inquiries/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiryId: inquiry.id,
          subject: subject.trim(),
          body: replyBody.trim(),
          locale: replyLocale,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        reply?: AdminInquiryReplyItem;
        error?: string;
      };
      if (!res.ok || !data.reply) {
        showToast("err", data.error ?? t("replySendFailed"));
        return;
      }
      setReplies((prev) => [...prev, data.reply!]);
      setInquiry((prev) => ({ ...prev, status: "replied" }));
      setReplyBody("");
      setTemplate("custom");
      showToast("ok", t("replySentToast", { email: inquiry.email }));
      router.refresh();
    } catch {
      showToast("err", t("replySendFailed"));
    } finally {
      setSendingReply(false);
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
        backLabel={t("backToList")}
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
              <dt className="text-muted-foreground font-mono text-[10px] uppercase">
                {t("colSender")}
              </dt>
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
                {t("colScope")}
              </dt>
              <dd className="text-foreground mt-1 font-mono text-xs">{inquiry.projectType}</dd>
            </div>
            <div className="bg-surface-deep/60 p-3.5">
              <dt className="text-muted-foreground font-mono text-[10px] uppercase">
                {t("budgetLabel")}
              </dt>
              <dd className="text-foreground mt-1 font-mono text-xs">
                {inquiry.budgetRange || t("notSpecified")}
              </dd>
            </div>
          </dl>

          <div>
            <p className="text-muted-foreground mb-2 font-mono text-[10.5px] uppercase">
              {t("fullBriefLabel")}
            </p>
            <div className="border-border bg-surface-deep text-text-secondary border p-5 text-sm leading-relaxed whitespace-pre-wrap">
              {inquiry.message}
            </div>
          </div>

          <div className="border-border flex flex-wrap items-center gap-2.5 border-t pt-4 font-mono text-xs uppercase">
            <a
              href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: [${inquiry.ticketId}] ${inquiry.projectType}`)}`}
              className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-9 items-center gap-1.5 border px-3 transition-colors"
            >
              <Mail className="size-3.5" aria-hidden="true" />
              <span>{t("openMailClient")}</span>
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
              <span>{copied ? t("copiedEmail") : t("copyEmail")}</span>
            </button>

            {inquiry.status !== "replied" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleStatus("replied")}
                className="border-status-positive/40 bg-status-positive/10 text-status-positive inline-flex h-9 cursor-pointer items-center gap-1.5 border px-3 disabled:opacity-45"
              >
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                <span>{t("markReplied")}</span>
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
                <span>{t("markArchived")}</span>
              </button>
            ) : null}

            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmOpen(true)}
              className="border-destructive/40 text-destructive hover:bg-destructive/15 ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 border px-3 disabled:opacity-45"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>{t("deleteInquiry")}</span>
            </button>
          </div>
        </div>
      </RetroPanel>

      {/* Direct Email Reply Composer */}
      <RetroPanel
        chamfer="md"
        headerLeft={
          <>
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 shrink-0",
                emailConfigured ? "bg-status-positive" : "bg-accent-orange"
              )}
            />
            <span>{t("composerHeading")}</span>
          </>
        }
        headerRight={
          <span className="font-mono text-[10px] uppercase">
            {emailConfigured ? emailProvider : "STANDBY"}
          </span>
        }
        showVents={false}
      >
        <form onSubmit={(e) => void handleSendReply(e)} className="space-y-4 p-6">
          {!emailConfigured ? (
            <div className="border-accent-orange/40 bg-accent-orange/10 text-accent-orange border px-3.5 py-2.5 font-mono text-xs">
              {t("emailUnconfiguredHint")}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <RetroSelect
              id="reply-language"
              label={t("replyLanguageLabel")}
              value={replyLocale}
              onValueChange={(next) => {
                const loc: "en" | "id" = next === "id" ? "id" : "en";
                setReplyLocale(loc);
                if (template !== "custom") {
                  applyTemplate(template, loc);
                }
              }}
              options={languageOptions}
              searchable={false}
              menuTitle="REPLY // LOCALE"
            />

            <RetroSelect
              id="reply-template"
              label={t("replyTemplateLabel")}
              value={template}
              onValueChange={(next) => applyTemplate(next as ReplyTemplateId, replyLocale)}
              options={templateOptions}
              searchable={false}
              menuTitle="REPLY // TEMPLATE"
            />
          </div>

          <div>
            <label
              htmlFor="reply-subject"
              className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
            >
              {t("replySubjectLabel")} <span className="text-accent-orange">*</span>
            </label>
            <RetroInput
              id="reply-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
              required
              disabled={sendingReply}
            />
          </div>

          <div>
            <label
              htmlFor="reply-body"
              className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
            >
              {t("replyBodyLabel")} <span className="text-accent-orange">*</span>
            </label>
            <RetroTextarea
              id="reply-body"
              rows={7}
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder={t("replyBodyPlaceholder")}
              maxLength={8000}
              required
              disabled={sendingReply}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-muted-foreground font-mono text-[11px]">
              TO: <span className="text-accent-orange">{inquiry.email}</span>
            </span>
            <RetroButton
              type="submit"
              variant="primary"
              disabled={sendingReply || replyBody.trim().length < 10 || subject.trim().length < 3}
            >
              <Send className="size-3.5" aria-hidden="true" />
              <span>{sendingReply ? t("sendingReply") : t("sendReplyButton")}</span>
            </RetroButton>
          </div>
        </form>
      </RetroPanel>

      {/* Sent Reply Thread */}
      <RetroPanel
        chamfer="md"
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>{t("replyThreadHeading")}</span>
          </>
        }
        headerRight={<span className="font-mono text-[10px]">{replies.length} SENT</span>}
        showVents={false}
      >
        <div className="p-6">
          {replies.length === 0 ? (
            <p className="text-muted-foreground font-mono text-xs">{t("replyThreadEmpty")}</p>
          ) : (
            <ol className="space-y-4">
              {replies.map((item) => (
                <li key={item.id} className="border-border bg-surface-deep border p-4">
                  <div className="border-border mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-2 font-mono text-[11px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-accent-orange font-semibold">{item.subject}</span>
                      <span className="text-muted-foreground">· {item.actorEmail}</span>
                    </div>
                    <div className="text-muted-foreground flex items-center gap-2 text-[10px] uppercase">
                      <span>{item.provider}</span>
                      {item.providerMessageId ? (
                        <span className="text-status-positive">
                          #{item.providerMessageId.slice(0, 8)}
                        </span>
                      ) : null}
                      <span>{new Date(item.sentAt).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="text-text-secondary text-sm leading-relaxed whitespace-pre-wrap">
                    {item.body}
                  </div>
                </li>
              ))}
            </ol>
          )}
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
