"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Mail, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { RetroCheckIcon, RetroRssIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroInput } from "@/components/retro/retro-form-controls";
import { RetroPanel } from "@/components/retro/retro-panel";
import { cn } from "@/lib/utils";

type QueryBannerState = "subscribed" | "unsubscribed" | "invalid" | null;

export function NoteSubscribeBox({
  showQueryBanner = false,
  compact = false,
}: {
  showQueryBanner?: boolean;
  compact?: boolean;
}): React.JSX.Element {
  const locale = useLocale();
  const t = useTranslations("notes");

  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ kind: "ok" | "err"; message: string } | null>(null);
  const [queryBanner, setQueryBanner] = useState<QueryBannerState>(null);

  useEffect(() => {
    if (!showQueryBanner) return;
    const raf = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("subscribed") === "1") {
        setQueryBanner("subscribed");
      } else if (params.get("unsubscribed") === "1") {
        setQueryBanner("unsubscribed");
      } else if (params.get("subscribe_error")) {
        setQueryBanner("invalid");
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [showQueryBanner]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch("/api/notes/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          locale: locale === "id" ? "id" : "en",
          website,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        alreadyConfirmed?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setResult({ kind: "err", message: data.error ?? t("subscribeError") });
        return;
      }
      setEmail("");
      setResult({
        kind: "ok",
        message: data.alreadyConfirmed ? t("subscribeAlready") : t("subscribePending"),
      });
    } catch {
      setResult({ kind: "err", message: t("subscribeError") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="note-subscribe-box" className="space-y-4">
      {queryBanner ? (
        <div
          role="status"
          aria-live="polite"
          data-testid="subscribe-query-banner"
          className={cn(
            "flex items-center justify-between gap-3 border px-4 py-3 font-mono text-xs",
            queryBanner === "invalid"
              ? "border-destructive/60 bg-destructive/10 text-foreground"
              : "border-status-positive/50 bg-status-positive/10 text-status-positive"
          )}
        >
          <span className="inline-flex items-center gap-2">
            {queryBanner !== "invalid" ? (
              <RetroCheckIcon className="size-3.5 shrink-0" />
            ) : (
              <Mail className="text-accent-orange size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {queryBanner === "subscribed"
                ? t("subscribeConfirmedBanner")
                : queryBanner === "unsubscribed"
                  ? t("subscribeUnsubscribedBanner")
                  : t("subscribeInvalidBanner")}
            </span>
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setQueryBanner(null)}
            className="hover:text-foreground cursor-pointer p-1 opacity-75 transition-opacity hover:opacity-100"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <RetroPanel
        chamfer="sm"
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span className="text-foreground">{t("subscribeHeader")}</span>
          </>
        }
        headerRight={
          <a
            href={locale === "id" ? "/id/rss.xml" : "/rss.xml"}
            className="text-muted-foreground hover:text-accent-orange inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase transition-colors"
          >
            <RetroRssIcon className="size-3 shrink-0" />
            <span>{t("rssFeed")}</span>
          </a>
        }
        showVents={false}
      >
        <div className={cn("space-y-4", compact ? "p-5" : "p-5 sm:p-6")}>
          <div className="space-y-1.5">
            <h2 className="text-foreground text-base font-semibold">{t("subscribeTitle")}</h2>
            <p className="text-text-secondary text-sm leading-6">{t("subscribeDesc")}</p>
          </div>

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="flex flex-col gap-3 sm:flex-row sm:items-stretch"
          >
            <div className="flex-1">
              <label
                htmlFor={compact ? "note-sub-email-detail" : "note-sub-email"}
                className="sr-only"
              >
                {t("subscribeEmailLabel")}
              </label>
              <RetroInput
                id={compact ? "note-sub-email-detail" : "note-sub-email"}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("subscribePlaceholder")}
                disabled={submitting}
                className="h-11 font-mono text-xs"
              />
            </div>

            {/* Silent honeypot field */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
            />

            <RetroButton type="submit" variant="primary" size="md" disabled={submitting}>
              <Mail className="size-3.5" aria-hidden="true" />
              <span>{submitting ? t("subscribing") : t("subscribeButton")}</span>
            </RetroButton>
          </form>

          {result ? (
            <p
              role="status"
              aria-live="polite"
              className={cn(
                "font-mono text-xs",
                result.kind === "ok" ? "text-status-positive" : "text-destructive"
              )}
            >
              {result.message}
            </p>
          ) : (
            <p className="text-muted-foreground font-mono text-[11px]">{t("subscribePrivacy")}</p>
          )}
        </div>
      </RetroPanel>
    </div>
  );
}
