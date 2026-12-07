"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { RetroCheckIcon, RetroCloseIcon, RetroSendIcon } from "@/components/icons/retro-ui-icons";
import { OPEN_INQUIRY_EVENT } from "@/components/retro/command-palette";
import { RetroButton } from "@/components/retro/retro-button";

const PROJECT_TYPES = [
  "Fullstack Web / SaaS",
  "Flutter Mobile App",
  "Odoo 19 ERP",
  "Unity 6 Game / Interactive",
  "Architecture / Consulting",
  "Other",
] as const;

export function ProjectInquiryModal({ email }: { email: string }): React.JSX.Element | null {
  const [open, setOpen] = useState(false);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [name, setName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [company, setCompany] = useState("");
  const [projectType, setProjectType] = useState<string>(PROJECT_TYPES[0]);
  const [budgetRange, setBudgetRange] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);

  const resetForm = useCallback(() => {
    setName("");
    setSenderEmail("");
    setCompany("");
    setProjectType(PROJECT_TYPES[0]);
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
    const t = window.setTimeout(() => nameRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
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
                <span>COMMS {"// DIRECT PROJECT BRIEF"}</span>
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
                        TRANSMISSION CONFIRMED · {ticketId}
                      </p>
                      <p className="text-foreground mt-1.5 text-sm leading-relaxed">
                        Your project brief has been logged directly into the Bobogeng workstation
                        inbox. I typically reply within 24 hours (UTC+7).
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <RetroButton type="button" variant="primary" size="md" onClick={close}>
                      <span>Done</span>
                    </RetroButton>
                    <RetroButton type="button" variant="secondary" size="md" onClick={resetForm}>
                      <span>Send another brief</span>
                    </RetroButton>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <p className="text-text-secondary text-sm leading-relaxed">
                    Share your scope, timeline, or architecture problem. Messages are saved directly
                    to my private PostgreSQL inbox — or email{" "}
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
                        Name <span className="text-accent-orange">*</span>
                      </label>
                      <input
                        ref={nameRef}
                        id="inq-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-accent-orange w-full border px-3 py-2 text-sm outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="inq-email"
                        className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                      >
                        Email <span className="text-accent-orange">*</span>
                      </label>
                      <input
                        id="inq-email"
                        type="email"
                        required
                        maxLength={160}
                        value={senderEmail}
                        onChange={(e) => setSenderEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-accent-orange w-full border px-3 py-2 text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="inq-type"
                        className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                      >
                        Engagement Scope
                      </label>
                      <select
                        id="inq-type"
                        value={projectType}
                        onChange={(e) => setProjectType(e.target.value)}
                        className="border-border bg-card text-foreground focus:border-accent-orange w-full border px-3 py-2 text-sm outline-none"
                      >
                        {PROJECT_TYPES.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="inq-company"
                        className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                      >
                        Company / Team (Optional)
                      </label>
                      <input
                        id="inq-company"
                        type="text"
                        maxLength={120}
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Organization or studio"
                        className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-accent-orange w-full border px-3 py-2 text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="inq-budget"
                      className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                    >
                      Target Timeline / Budget (Optional)
                    </label>
                    <input
                      id="inq-budget"
                      type="text"
                      maxLength={80}
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      placeholder="e.g. Q1 2027 · 4–8 weeks"
                      className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-accent-orange w-full border px-3 py-2 text-sm outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inq-message"
                      className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                    >
                      Project Brief <span className="text-accent-orange">*</span>
                    </label>
                    <textarea
                      id="inq-message"
                      required
                      minLength={15}
                      maxLength={4000}
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell me what you're building, current tech stack, and goals..."
                      className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-accent-orange w-full resize-y border px-3 py-2 text-sm leading-relaxed outline-none"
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
                        <span>Cancel</span>
                      </RetroButton>
                      <RetroButton type="submit" variant="primary" size="md" disabled={submitting}>
                        <RetroSendIcon className="size-4" />
                        <span>{submitting ? "Transmitting..." : "Send brief"}</span>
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
