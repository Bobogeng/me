"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { RetroCheckIcon, RetroCloseIcon, RetroSendIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import {
  RetroInput,
  RetroSelect,
  RetroTextarea,
  type RetroSelectOption,
} from "@/components/retro/retro-form-controls";
import { OPEN_INQUIRY_EVENT } from "@/lib/events";

const PROJECT_TYPE_OPTIONS: readonly RetroSelectOption[] = [
  { value: "Fullstack Web / SaaS", label: "Fullstack Web / SaaS" },
  { value: "Flutter Mobile App", label: "Flutter Mobile App" },
  { value: "Odoo 19 ERP", label: "Odoo 19 ERP" },
  { value: "Unity 6 Game / Interactive", label: "Unity 6 Game / Interactive" },
  { value: "Architecture / Consulting", label: "Architecture / Consulting" },
  { value: "Other", label: "Other" },
] as const;

export function ProjectInquiryModal({
  email,
  initialOpen = false,
  initialSubject,
}: {
  email: string;
  initialOpen?: boolean;
  initialSubject?: string;
}): React.JSX.Element | null {
  const locale = useLocale();
  const t = useTranslations("common");
  const [open, setOpen] = useState(initialOpen);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [name, setName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [company, setCompany] = useState("");
  const [projectType, setProjectType] = useState<string>(PROJECT_TYPE_OPTIONS[0].value);
  const [budgetRange, setBudgetRange] = useState("");
  const [message, setMessage] = useState(
    initialSubject ? `Inquiry regarding: ${initialSubject}\n\n` : ""
  );
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);

  const resetForm = useCallback(() => {
    setName("");
    setSenderEmail("");
    setCompany("");
    setProjectType(PROJECT_TYPE_OPTIONS[0].value);
    setBudgetRange("");
    setMessage("");
    setWebsite("");
    setError(null);
    setTicketId(null);
    setStartedAt(Date.now());
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setError(null);
  }, []);

  useEffect(() => {
    const onOpen = (evt: Event): void => {
      const detail = (evt as CustomEvent<{ subject?: string }>).detail;
      setOpen(true);
      setStartedAt(Date.now());
      setError(null);
      setTicketId(null);
      if (detail?.subject && !message) {
        setMessage(`Inquiry regarding: ${detail.subject}\n\n`);
      }
    };

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    };

    window.addEventListener(OPEN_INQUIRY_EVENT, onOpen);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(OPEN_INQUIRY_EVENT, onOpen);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [close, message, open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => nameRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: senderEmail,
          company,
          projectType,
          budgetRange,
          message,
          locale,
          website,
          startedAt,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; ticketId?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to transmit brief. Please try again.");
        return;
      }
      setTicketId(data.ticketId ?? "INQ-0001");
    } catch {
      setError(`Network error. You can also reach me directly at ${email}.`);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Send project brief"
      className="fixed inset-0 z-[85] flex items-center justify-center bg-[#060504]/82 px-4 py-6 backdrop-blur-[2px] print:hidden"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="retro-chassis-shadow w-full max-w-xl">
        <div data-chamfer="md" className="retro-chamfer-outer !bg-[rgba(255,102,0,0.62)]">
          <div className="retro-chamfer-inner bg-surface-deep flex max-h-[88vh] flex-col overflow-hidden">
            {/* Header */}
            <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-5 py-2.5 font-mono text-[11px] uppercase tabular-nums">
              <span className="text-foreground inline-flex items-center gap-2">
                <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                <span>{t("inquiry.header")}</span>
              </span>
              <button
                type="button"
                onClick={close}
                aria-label="Close project brief modal"
                className="text-muted-foreground hover:text-foreground focus-visible:ring-accent-orange inline-flex size-6 cursor-pointer items-center justify-center outline-none focus-visible:ring-2"
              >
                <RetroCloseIcon className="size-3.5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-5 sm:p-6">
              {ticketId ? (
                <div className="space-y-5 py-4">
                  <div className="border-status-positive/40 bg-status-positive/10 flex items-start gap-3 border p-4">
                    <RetroCheckIcon className="text-status-positive mt-0.5 size-5 shrink-0" />
                    <div>
                      <p className="text-status-positive font-mono text-xs font-semibold uppercase">
                        {t("inquiry.confirmed")} · {ticketId}
                      </p>
                      <p className="text-foreground mt-1.5 text-sm leading-relaxed">
                        {t("inquiry.confirmedBody")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <RetroButton type="button" variant="primary" size="md" onClick={close}>
                      <span>{t("inquiry.done")}</span>
                    </RetroButton>
                    <RetroButton type="button" variant="secondary" size="md" onClick={resetForm}>
                      <span>{t("inquiry.sendAnother")}</span>
                    </RetroButton>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <p className="text-text-secondary text-sm leading-relaxed">
                    {t("inquiry.intro")}{" "}
                    <a
                      href={`mailto:${email}`}
                      className="text-accent-orange underline-offset-4 hover:underline"
                    >
                      {email}
                    </a>
                    .
                  </p>

                  {/* Hidden honeypot */}
                  <div aria-hidden="true" className="hidden">
                    <label htmlFor="inq-website">Website</label>
                    <input
                      id="inq-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="inq-name"
                        className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                      >
                        {t("inquiry.name")} <span className="text-accent-orange">*</span>
                      </label>
                      <RetroInput
                        ref={nameRef}
                        id="inq-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t("inquiry.namePlaceholder")}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="inq-email"
                        className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                      >
                        {t("inquiry.email")} <span className="text-accent-orange">*</span>
                      </label>
                      <RetroInput
                        id="inq-email"
                        type="email"
                        required
                        maxLength={160}
                        value={senderEmail}
                        onChange={(e) => setSenderEmail(e.target.value)}
                        placeholder="you@company.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <RetroSelect
                      id="inq-type"
                      label={t("inquiry.scope")}
                      menuTitle="SCOPE // DISCIPLINE"
                      value={projectType}
                      onValueChange={setProjectType}
                      options={PROJECT_TYPE_OPTIONS}
                    />

                    <div>
                      <label
                        htmlFor="inq-company"
                        className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                      >
                        {t("inquiry.company")}
                      </label>
                      <RetroInput
                        id="inq-company"
                        type="text"
                        maxLength={120}
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder={t("inquiry.companyPlaceholder")}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="inq-budget"
                      className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                    >
                      {t("inquiry.timeline")}
                    </label>
                    <RetroInput
                      id="inq-budget"
                      type="text"
                      maxLength={80}
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      placeholder={t("inquiry.timelinePlaceholder")}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inq-message"
                      className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                    >
                      {t("inquiry.brief")} <span className="text-accent-orange">*</span>
                    </label>
                    <RetroTextarea
                      id="inq-message"
                      required
                      minLength={15}
                      maxLength={4000}
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t("inquiry.briefPlaceholder")}
                    />
                  </div>

                  {error ? (
                    <div
                      role="alert"
                      className="border-destructive/60 bg-destructive/10 text-foreground border px-3.5 py-2.5 font-mono text-xs"
                    >
                      {error}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-muted-foreground font-mono text-[10.5px] uppercase">
                      RATE-LIMITED · ENCRYPTED HTTPS
                    </span>
                    <div className="flex items-center gap-3">
                      <RetroButton type="button" variant="secondary" size="md" onClick={close}>
                        <span>{t("inquiry.cancel")}</span>
                      </RetroButton>
                      <RetroButton type="submit" variant="primary" size="md" disabled={submitting}>
                        <RetroSendIcon className="size-4" />
                        <span>{submitting ? t("inquiry.transmitting") : t("inquiry.send")}</span>
                      </RetroButton>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
