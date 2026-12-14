"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Fingerprint, Mail, Plus, Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AdminPasskeyItem } from "@/app/api/admin/auth/passkey/route";
import type { AdminAuditLogItem, ShowToastFn } from "@/components/admin/admin-types";
import {
  RetroArrowUpRight,
  RetroSendIcon,
  RetroShieldIcon,
} from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroConfirmDialog } from "@/components/retro/retro-confirm-dialog";
import {
  RetroDataTable,
  type ActiveFilterChip,
  type RetroTableColumn,
} from "@/components/retro/retro-data-table";
import {
  RetroInput,
  RetroOtpInput,
  RetroSelect,
  type RetroSelectOption,
} from "@/components/retro/retro-form-controls";
import {
  checkHibpPwned,
  evaluatePasswordPolicy,
  generateStrongPassword,
  type HibpCheckResult,
} from "@/lib/auth/password-policy";
import { enrollBrowserPasskey, isWebAuthnSupported } from "@/lib/auth/webauthn-browser";
import { useUrlTableState } from "@/lib/hooks/use-url-table-state";
import { applyTableQuery, type TableQueryDefaults } from "@/lib/table/query-state";
import { cn } from "@/lib/utils";

const AUDIT_TABLE_DEFAULTS: TableQueryDefaults = {
  defaultSort: "createdAt",
  defaultDir: "desc",
  defaultSize: 10,
  allowedSizes: [5, 10, 20, 50],
  filterKeys: ["entity", "action"],
};

export function SecurityAuditTab({
  actorEmail,
  fullName,
  auditLogs,
  totpEnabled,
  onTotpEnabledChange,
  initialRecoveryRemaining,
  telegramConfigured,
  r2Configured,
  emailConfigured,
  emailProvider,
  confirmedSubscribers,
  showToast,
}: {
  actorEmail: string;
  fullName: string;
  auditLogs: readonly AdminAuditLogItem[];
  totpEnabled: boolean;
  onTotpEnabledChange: (enabled: boolean) => void;
  initialRecoveryRemaining: number;
  telegramConfigured: boolean;
  r2Configured: boolean;
  emailConfigured: boolean;
  emailProvider: string;
  confirmedSubscribers: number;
  showToast: ShowToastFn;
}): React.JSX.Element {
  const [testingAlert, setTestingAlert] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);

  const [recoveryRemaining, setRecoveryRemaining] = useState(initialRecoveryRemaining);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; qrSvg: string } | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState("");
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState<string[] | null>(null);
  const [totpActionPw, setTotpActionPw] = useState("");
  const [totpBusy, setTotpBusy] = useState(false);
  const [pendingTotpAction, setPendingTotpAction] = useState<"disable" | "regenerate-codes" | null>(
    null
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [hibpRecord, setHibpRecord] = useState<{
    password: string;
    result: HibpCheckResult;
  } | null>(null);
  const [rotatingPw, setRotatingPw] = useState(false);

  // WebAuthn Passkeys state
  const [passkeys, setPasskeys] = useState<AdminPasskeyItem[]>([]);
  const [passkeyLabel, setPasskeyLabel] = useState("");
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [pendingDeletePasskey, setPendingDeletePasskey] = useState<AdminPasskeyItem | null>(null);

  const loadPasskeys = useCallback(async (): Promise<void> => {
    const res = await fetch("/api/admin/auth/passkey");
    if (!res.ok) return;
    const data = (await res.json()) as { passkeys?: AdminPasskeyItem[] };
    setPasskeys(data.passkeys ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const raf = window.requestAnimationFrame(() => setPasskeySupported(isWebAuthnSupported()));
    fetch("/api/admin/auth/passkey")
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { passkeys?: AdminPasskeyItem[] };
        if (!cancelled) setPasskeys(data.passkeys ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const handleEnrollPasskey = async (): Promise<void> => {
    setPasskeyBusy(true);
    try {
      const label = passkeyLabel.trim() || "Workstation Passkey";
      const res = await enrollBrowserPasskey(label);
      if (!res.ok) {
        showToast("err", res.error ?? "Passkey enrollment failed.");
        return;
      }
      setPasskeyLabel("");
      await loadPasskeys();
      showToast("ok", `Registered Passkey "${label}". You can now sign in with biometrics.`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Passkey prompt cancelled.");
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleDeletePasskey = async (): Promise<void> => {
    if (!pendingDeletePasskey) return;
    setPasskeyBusy(true);
    try {
      const res = await fetch(
        `/api/admin/auth/passkey?id=${encodeURIComponent(pendingDeletePasskey.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        showToast("err", "Failed to remove passkey.");
        return;
      }
      setPasskeys((prev) => prev.filter((p) => p.id !== pendingDeletePasskey.id));
      showToast("ok", `Removed passkey "${pendingDeletePasskey.label}".`);
      setPendingDeletePasskey(null);
    } finally {
      setPasskeyBusy(false);
    }
  };

  const pwEval = useMemo(
    () => evaluatePasswordPolicy(newPassword, { email: actorEmail, name: fullName }),
    [actorEmail, fullName, newPassword]
  );

  const hibpState = hibpRecord && hibpRecord.password === newPassword ? hibpRecord.result : null;
  const hibpChecking = Boolean(newPassword && pwEval.valid && !hibpState);

  useEffect(() => {
    if (!newPassword || !pwEval.valid) return;
    let cancelled = false;
    const targetPassword = newPassword;
    const timer = window.setTimeout(async () => {
      const result = await checkHibpPwned(targetPassword);
      if (!cancelled) setHibpRecord({ password: targetPassword, result });
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [newPassword, pwEval.valid]);

  // Audit Logs Data Table synced with URL params
  const auditTable = useUrlTableState(AUDIT_TABLE_DEFAULTS);

  const entityOptions = useMemo<RetroSelectOption[]>(() => {
    const uniq = Array.from(new Set(auditLogs.map((l) => l.entityType).filter(Boolean))).sort();
    return [{ value: "", label: "All entities" }, ...uniq.map((e) => ({ value: e, label: e }))];
  }, [auditLogs]);

  const actionOptions = useMemo<RetroSelectOption[]>(() => {
    const uniq = Array.from(new Set(auditLogs.map((l) => l.action).filter(Boolean))).sort();
    return [{ value: "", label: "All actions" }, ...uniq.map((a) => ({ value: a, label: a }))];
  }, [auditLogs]);

  const auditResult = useMemo(
    () =>
      applyTableQuery(auditLogs, auditTable.state, {
        searchAccessor: (log) =>
          `${log.action} ${log.entityType} ${log.entityId} ${log.actorEmail}`,
        filterPredicates: {
          entity: (log, v) => log.entityType === v,
          action: (log, v) => log.action === v,
        },
        sortAccessors: {
          createdAt: (log) => new Date(log.createdAt).getTime(),
          action: (log) => log.action,
          entityType: (log) => `${log.entityType}:${log.entityId}`,
          actorEmail: (log) => log.actorEmail,
        },
      }),
    [auditLogs, auditTable.state]
  );

  const activeAuditFilters: ActiveFilterChip[] = [];
  if (auditTable.state.filters.entity) {
    activeAuditFilters.push({
      key: "entity",
      label: `ENTITY: ${auditTable.state.filters.entity}`,
      onClear: () => auditTable.clearFilter("entity"),
    });
  }
  if (auditTable.state.filters.action) {
    activeAuditFilters.push({
      key: "action",
      label: `ACTION: ${auditTable.state.filters.action}`,
      onClear: () => auditTable.clearFilter("action"),
    });
  }

  const opsSummary = useMemo(() => {
    const lastBroadcast = auditLogs.find((l) => l.action === "note.subscribers_notified");
    const lastReply = auditLogs.find((l) => l.action === "inquiry.replied_email");
    const lastDiagnostic = auditLogs.find(
      (l) => l.action === "email.test_sent" || l.action === "alerts.telegram_test"
    );
    return { lastBroadcast, lastReply, lastDiagnostic };
  }, [auditLogs]);

  const auditColumns: readonly RetroTableColumn<AdminAuditLogItem>[] = [
    {
      id: "createdAt",
      header: "Timestamp",
      sortable: true,
      widthClass: "w-44",
      renderCell: (log) => (
        <span className="text-muted-foreground font-mono text-[11px] whitespace-nowrap tabular-nums">
          {new Date(log.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      id: "action",
      header: "Action",
      sortable: true,
      widthClass: "w-44",
      renderCell: (log) => (
        <span
          className="text-foreground block max-w-[12rem] truncate font-mono text-xs font-semibold"
          title={log.action}
        >
          {log.action}
        </span>
      ),
    },
    {
      id: "entityType",
      header: "Entity Target",
      sortable: true,
      renderCell: (log) => (
        <span
          className="text-text-secondary block max-w-[16rem] truncate font-mono text-xs sm:max-w-[22rem]"
          title={`${log.entityType}:${log.entityId}`}
        >
          <span className="text-accent-orange">{log.entityType}</span>:{log.entityId}
        </span>
      ),
    },
    {
      id: "actorEmail",
      header: "Operator",
      sortable: true,
      hideOnMobile: true,
      widthClass: "w-48",
      renderCell: (log) => (
        <span
          className="text-muted-foreground block max-w-[12rem] truncate font-mono text-[11px]"
          title={log.actorEmail}
        >
          {log.actorEmail}
        </span>
      ),
    },
  ];

  const handleTestTelegram = async (): Promise<void> => {
    setTestingAlert(true);
    try {
      const res = await fetch("/api/admin/alerts/test", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        showToast("err", data.error ?? "Test alert failed.");
        return;
      }
      showToast("ok", "Test Telegram notification delivered.");
    } finally {
      setTestingAlert(false);
    }
  };

  const handleTestEmail = async (): Promise<void> => {
    setTestingEmail(true);
    try {
      const res = await fetch("/api/admin/email/test", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        recipient?: string;
        provider?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error ?? "Test email failed.");
        return;
      }
      showToast(
        "ok",
        `Test email delivered to ${data.recipient ?? actorEmail} via ${data.provider ?? emailProvider}.`
      );
    } finally {
      setTestingEmail(false);
    }
  };

  const handleStartTotpSetup = async (): Promise<void> => {
    setTotpBusy(true);
    try {
      const res = await fetch("/api/admin/auth/totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        secret?: string;
        qrSvg?: string;
        error?: string;
      };
      if (!res.ok || !data.secret || !data.qrSvg) {
        showToast("err", data.error ?? "Could not initialize 2FA setup.");
        return;
      }
      setTotpSetup({ secret: data.secret, qrSvg: data.qrSvg });
      setTotpVerifyCode("");
      setFreshRecoveryCodes(null);
    } finally {
      setTotpBusy(false);
    }
  };

  const handleEnableTotp = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setTotpBusy(true);
    try {
      const res = await fetch("/api/admin/auth/totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enable", code: totpVerifyCode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        recoveryCodes?: string[];
        error?: string;
      };
      if (!res.ok || !data.recoveryCodes) {
        showToast("err", data.error ?? "Code verification failed.");
        return;
      }
      onTotpEnabledChange(true);
      setTotpSetup(null);
      setFreshRecoveryCodes(data.recoveryCodes);
      setRecoveryRemaining(data.recoveryCodes.length);
      showToast("ok", "TOTP 2FA enabled! Save your 8 single-use recovery codes below.");
    } finally {
      setTotpBusy(false);
    }
  };

  const handleTotpProtectedAction = async (
    action: "disable" | "regenerate-codes"
  ): Promise<void> => {
    if (!totpActionPw) {
      showToast("err", "Enter your current passphrase to confirm.");
      return;
    }
    setTotpBusy(true);
    try {
      const res = await fetch("/api/admin/auth/totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, currentPassword: totpActionPw }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        recoveryCodes?: string[];
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error ?? "Action failed.");
        return;
      }
      setTotpActionPw("");
      if (action === "disable") {
        onTotpEnabledChange(false);
        setRecoveryRemaining(0);
        setFreshRecoveryCodes(null);
        showToast("ok", "TOTP 2FA disabled.");
      } else if (data.recoveryCodes) {
        setFreshRecoveryCodes(data.recoveryCodes);
        setRecoveryRemaining(data.recoveryCodes.length);
        showToast("ok", "8 fresh single-use recovery codes issued.");
      }
    } finally {
      setTotpBusy(false);
    }
  };

  const handleRotatePassword = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!pwEval.valid || hibpState?.status === "pwned") {
      showToast("err", "Resolve all password policy and breach checks before rotating.");
      return;
    }
    setRotatingPw(true);
    try {
      const res = await fetch("/api/admin/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        showToast("err", data.error ?? "Password rotation failed.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setHibpRecord(null);
      showToast("ok", "Operator passphrase rotated; all other sessions revoked.");
    } finally {
      setRotatingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Ops & Telegram Alerting Bar */}
      <div className="border-border bg-card flex flex-col justify-between gap-4 border p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-accent-orange font-mono text-xs uppercase">
            OPS TELEMETRY // ALERTS &amp; LIVE CV
          </p>
          <p className="text-text-secondary mt-1.5 font-mono text-xs">
            Telegram Bot:{" "}
            <span className={telegramConfigured ? "text-status-positive" : "text-accent-orange"}>
              {telegramConfigured ? "CONFIGURED" : "AWAITING TELEGRAM_BOT_TOKEN IN VPS .ENV"}
            </span>{" "}
            · Email Delivery:{" "}
            <span className={emailConfigured ? "text-status-positive" : "text-accent-orange"}>
              {emailConfigured ? `ACTIVE (${emailProvider})` : "STANDBY"}
            </span>{" "}
            · R2 Media:{" "}
            <span className={r2Configured ? "text-status-positive" : "text-text-secondary"}>
              {r2Configured ? "ACTIVE (media.bobogeng.com)" : "LOCAL FALLBACK"}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <RetroButton
            type="button"
            variant="secondary"
            size="md"
            disabled={testingAlert}
            onClick={handleTestTelegram}
          >
            <RetroSendIcon className="size-4" />
            <span>{testingAlert ? "Sending..." : "Send Test Telegram Alert"}</span>
          </RetroButton>
          <RetroButton
            type="button"
            variant="secondary"
            size="md"
            disabled={testingEmail}
            onClick={handleTestEmail}
          >
            <Mail className="size-4" aria-hidden="true" />
            <span>{testingEmail ? "Sending..." : "Send Test Email"}</span>
          </RetroButton>
          <RetroButton href="/api/cv?inline=1" target="_blank" variant="secondary" size="md">
            <span>Preview Live CV PDF</span>
            <RetroArrowUpRight className="size-3.5" />
          </RetroButton>
        </div>
      </div>

      {/* Ops Automation & Dispatch Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/subscribers"
          className="border-border bg-card hover:border-accent-orange/70 block border p-4 transition-colors"
        >
          <p className="text-muted-foreground font-mono text-[10px] uppercase">
            OPS-01 // SUBSCRIBERS
          </p>
          <p className="font-display text-status-positive mt-2 text-2xl font-semibold tabular-nums">
            {confirmedSubscribers}
          </p>
          <p className="text-text-secondary mt-1 font-mono text-[11px]">
            Confirmed Notes Readers →
          </p>
        </Link>

        <div className="border-border bg-card border p-4">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">
            OPS-02 // LAST BROADCAST
          </p>
          <p className="text-foreground mt-2 truncate font-mono text-xs font-semibold">
            {opsSummary.lastBroadcast ? opsSummary.lastBroadcast.entityId : "None dispatched yet"}
          </p>
          <p className="text-muted-foreground mt-1 font-mono text-[11px] tabular-nums">
            {opsSummary.lastBroadcast
              ? new Date(opsSummary.lastBroadcast.createdAt).toLocaleString()
              : "Trigger from Note Editor"}
          </p>
        </div>

        <div className="border-border bg-card border p-4">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">
            OPS-03 // LAST DIRECT REPLY
          </p>
          <p className="text-foreground mt-2 truncate font-mono text-xs font-semibold">
            {opsSummary.lastReply
              ? `INQ-${opsSummary.lastReply.entityId.padStart(4, "0")}`
              : "None yet"}
          </p>
          <p className="text-muted-foreground mt-1 font-mono text-[11px] tabular-nums">
            {opsSummary.lastReply
              ? new Date(opsSummary.lastReply.createdAt).toLocaleString()
              : "Sent via Resend API"}
          </p>
        </div>

        <div className="border-border bg-card border p-4">
          <p className="text-muted-foreground font-mono text-[10px] uppercase">
            OPS-04 // LAST DIAGNOSTIC
          </p>
          <p className="text-foreground mt-2 truncate font-mono text-xs font-semibold">
            {opsSummary.lastDiagnostic ? opsSummary.lastDiagnostic.action : "Standby"}
          </p>
          <p className="text-muted-foreground mt-1 font-mono text-[11px] tabular-nums">
            {opsSummary.lastDiagnostic
              ? new Date(opsSummary.lastDiagnostic.createdAt).toLocaleString()
              : "VPS Cron Watchdog Active"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* TOTP 2FA Panel */}
        <div className="border-border bg-card space-y-4 border p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-accent-orange inline-flex items-center gap-2 font-mono text-xs uppercase">
              <RetroShieldIcon className="size-4" />
              <span>TWO-FACTOR AUTHENTICATION (TOTP 2FA)</span>
            </p>
            <span
              className={cn(
                "border px-2 py-0.5 font-mono text-[10px] uppercase",
                totpEnabled
                  ? "border-status-positive/45 bg-status-positive/10 text-status-positive"
                  : "border-border text-muted-foreground"
              )}
            >
              {totpEnabled ? `ENABLED · ${recoveryRemaining} CODES LEFT` : "OPT-IN · OFF"}
            </span>
          </div>

          {!totpEnabled && !totpSetup ? (
            <div className="space-y-4">
              <p className="text-text-secondary text-sm leading-relaxed">
                Protect your Admin CMS with Google Authenticator, 1Password, or Bitwarden TOTP plus
                8 single-use Crockford recovery codes stored strictly as SHA-256 hashes.
              </p>
              <RetroButton
                type="button"
                variant="primary"
                size="md"
                disabled={totpBusy}
                onClick={handleStartTotpSetup}
              >
                <span>{totpBusy ? "Generating..." : "Enroll Authenticator App"}</span>
              </RetroButton>
            </div>
          ) : null}

          {totpSetup ? (
            <form onSubmit={handleEnableTotp} className="space-y-4">
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <div
                  className="border-accent-orange/50 shrink-0 border bg-[#f5f0e6] p-2"
                  dangerouslySetInnerHTML={{ __html: totpSetup.qrSvg }}
                />
                <div className="min-w-0 space-y-2">
                  <p className="text-foreground text-sm font-medium">
                    1. Scan QR in your Authenticator App
                  </p>
                  <p className="text-muted-foreground font-mono text-[11px] break-all">
                    Manual key: <span className="text-accent-orange">{totpSetup.secret}</span>
                  </p>
                  <p className="text-text-secondary text-xs">
                    2. Enter the 6-digit code below to verify and activate 2FA.
                  </p>
                </div>
              </div>
              <RetroOtpInput
                value={totpVerifyCode}
                onChange={setTotpVerifyCode}
                disabled={totpBusy}
              />
              <div className="flex items-center gap-3">
                <RetroButton
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={totpBusy || totpVerifyCode.length < 6}
                >
                  <span>{totpBusy ? "Activating..." : "Verify & Enable 2FA"}</span>
                </RetroButton>
                <RetroButton
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setTotpSetup(null)}
                >
                  <span>Cancel</span>
                </RetroButton>
              </div>
            </form>
          ) : null}

          {freshRecoveryCodes ? (
            <div className="border-accent-orange/60 bg-surface-deep space-y-3 border p-4">
              <p className="text-accent-orange font-mono text-xs font-semibold uppercase">
                SAVE THESE 8 RECOVERY CODES NOW (SHOWN ONCE)
              </p>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                {freshRecoveryCodes.map((code) => (
                  <div
                    key={code}
                    className="border-border bg-card text-foreground border px-2.5 py-1.5 text-center tracking-[0.12em]"
                  >
                    {code}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(freshRecoveryCodes.join("\n"));
                  showToast("ok", "Recovery codes copied to clipboard.");
                }}
                className="border-border text-text-secondary hover:text-foreground cursor-pointer border px-3 py-1.5 font-mono text-[11px] uppercase"
              >
                Copy all 8 codes
              </button>
            </div>
          ) : null}

          {totpEnabled ? (
            <div className="border-border space-y-3 border-t pt-4">
              <label className="text-muted-foreground block font-mono text-[11px] uppercase">
                Confirm Passphrase to Rotate Codes or Disable 2FA
              </label>
              <RetroInput
                type="password"
                value={totpActionPw}
                onChange={(e) => setTotpActionPw(e.target.value)}
                placeholder="Current operator passphrase"
                className="font-mono"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <RetroButton
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={totpBusy || !totpActionPw}
                  onClick={() => setPendingTotpAction("regenerate-codes")}
                >
                  <span>Regenerate 8 Codes</span>
                </RetroButton>
                <RetroButton
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={totpBusy || !totpActionPw}
                  onClick={() => setPendingTotpAction("disable")}
                >
                  <span>Disable 2FA</span>
                </RetroButton>
              </div>
            </div>
          ) : null}
        </div>

        {/* NIST SP 800-63B-4 / OWASP ASVS Password Rotation */}
        <form
          onSubmit={handleRotatePassword}
          className="border-border bg-card space-y-4 border p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-accent-orange inline-flex items-center gap-2 font-mono text-xs uppercase">
              <RetroShieldIcon className="size-4" />
              <span>ROTATE OPERATOR PASSPHRASE</span>
            </p>
            <button
              type="button"
              onClick={() => {
                const generated = generateStrongPassword(20);
                setNewPassword(generated);
                setShowNewPw(true);
              }}
              className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground cursor-pointer border px-2.5 py-1 font-mono text-[10.5px] uppercase"
            >
              GENERATE CSPRNG
            </button>
          </div>

          <div>
            <label
              htmlFor="sec-cur-pw"
              className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
            >
              Current Passphrase
            </label>
            <div className="relative flex items-center">
              <RetroInput
                id="sec-cur-pw"
                type={showCurrentPw ? "text" : "password"}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="pr-14 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPw((p) => !p)}
                aria-label={showCurrentPw ? "Hide current passphrase" : "Show current passphrase"}
                className="text-muted-foreground hover:text-foreground absolute right-2 cursor-pointer px-1.5 font-mono text-[10px] uppercase"
              >
                {showCurrentPw ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="sec-new-pw"
              className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
            >
              New Passphrase (12–128 chars, paste supported)
            </label>
            <div className="relative flex items-center">
              <RetroInput
                id="sec-new-pw"
                type={showNewPw ? "text" : "password"}
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pr-14 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowNewPw((p) => !p)}
                aria-label={showNewPw ? "Hide new passphrase" : "Show new passphrase"}
                className="text-muted-foreground hover:text-foreground absolute right-2 cursor-pointer px-1.5 font-mono text-[10px] uppercase"
              >
                {showNewPw ? "HIDE" : "SHOW"}
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4].map((seg) => (
                <span
                  key={seg}
                  className={cn(
                    "h-1.5 transition-colors",
                    newPassword.length === 0
                      ? "bg-border"
                      : pwEval.score >= seg
                        ? pwEval.score >= 3
                          ? "bg-status-positive"
                          : "bg-accent-orange"
                        : "bg-border"
                  )}
                />
              ))}
            </div>

            <ul className="mt-3 space-y-1.5 font-mono text-[11px]">
              {pwEval.rules.map((rule) => {
                const initiated = newPassword.length > 0;
                return (
                  <li
                    key={rule.id}
                    className={cn(
                      "flex items-center gap-2",
                      !initiated
                        ? "text-muted-foreground"
                        : rule.passed
                          ? "text-status-positive"
                          : "text-accent-orange"
                    )}
                  >
                    <span>{!initiated ? "○" : rule.passed ? "✓" : "✕"}</span>
                    <span>{rule.label}</span>
                  </li>
                );
              })}
              <li
                className={cn(
                  "flex items-center gap-2",
                  !newPassword || !pwEval.valid
                    ? "text-muted-foreground"
                    : hibpChecking
                      ? "text-text-secondary"
                      : hibpState?.status === "pwned"
                        ? "text-destructive"
                        : "text-status-positive"
                )}
              >
                <span>
                  {!newPassword || !pwEval.valid
                    ? "○"
                    : hibpChecking
                      ? "…"
                      : hibpState?.status === "pwned"
                        ? "✕"
                        : "✓"}
                </span>
                <span>
                  {!newPassword || !pwEval.valid
                    ? "HIBP k-Anonymity breach screening (runs once rules pass)"
                    : hibpChecking
                      ? "Checking HIBP k-Anonymity prefix..."
                      : hibpState?.status === "pwned"
                        ? `Breached in ${hibpState.count.toLocaleString("en-US")} dumps — choose another`
                        : hibpState?.status === "skipped"
                          ? "HIBP unavailable — local OWASP rules enforced"
                          : "Not found in known HIBP password breaches"}
                </span>
              </li>
            </ul>
          </div>

          <RetroButton
            type="submit"
            variant="primary"
            size="md"
            disabled={
              rotatingPw || !currentPassword || !pwEval.valid || hibpState?.status === "pwned"
            }
          >
            <span>{rotatingPw ? "Rotating..." : "Update Passphrase"}</span>
          </RetroButton>
        </form>
      </div>

      {/* Passkeys // WebAuthn FIDO2 Panel */}
      <div className="border-border bg-card space-y-4 border p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-accent-orange inline-flex items-center gap-2 font-mono text-xs uppercase">
            <Fingerprint className="size-4" aria-hidden="true" />
            <span>PASSKEYS // WEBAUTHN FIDO2 (WINDOWS HELLO · TOUCHID · FACEID)</span>
          </p>
          <span
            className={cn(
              "border px-2 py-0.5 font-mono text-[10px] uppercase",
              passkeys.length > 0
                ? "border-status-positive/45 bg-status-positive/10 text-status-positive"
                : "border-border text-muted-foreground"
            )}
          >
            {passkeys.length} REGISTERED
          </span>
        </div>

        <p className="text-text-secondary text-sm leading-relaxed">
          Sign in to <code className="text-foreground font-mono text-xs">/admin/login</code>{" "}
          instantly with hardware-backed ES256 / RS256 biometric credentials. Passkeys are
          phishing-resistant and satisfy AAL2 authentication directly.
        </p>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <RetroInput
            value={passkeyLabel}
            onChange={(e) => setPasskeyLabel(e.target.value)}
            placeholder="Device label (e.g. ThinkPad Windows Hello, iPhone FaceID)"
            className="sm:max-w-sm"
            disabled={passkeyBusy || !passkeySupported}
          />
          <RetroButton
            type="button"
            variant="primary"
            size="md"
            disabled={passkeyBusy || !passkeySupported}
            onClick={() => void handleEnrollPasskey()}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>{passkeyBusy ? "Waiting for device..." : "Register New Passkey"}</span>
          </RetroButton>
        </div>

        {!passkeySupported ? (
          <p className="text-muted-foreground font-mono text-[11px]">
            WebAuthn Passkeys require HTTPS or localhost in a modern browser.
          </p>
        ) : null}

        {passkeys.length > 0 ? (
          <ul className="border-border divide-border divide-y border">
            {passkeys.map((pk) => (
              <li
                key={pk.id}
                className="bg-surface-deep/50 flex flex-wrap items-center justify-between gap-3 px-4 py-3 font-mono text-xs"
              >
                <div className="min-w-0">
                  <p className="text-foreground font-semibold">{pk.label}</p>
                  <p className="text-muted-foreground mt-0.5 text-[10.5px] tabular-nums">
                    ALG {pk.algorithm === -7 ? "ES256 (P-256)" : "RS256"} · Added{" "}
                    {new Date(pk.createdAt).toLocaleDateString()}
                    {pk.lastUsedAt
                      ? ` · Last used ${new Date(pk.lastUsedAt).toLocaleString()}`
                      : " · Never used yet"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={passkeyBusy}
                  onClick={() => setPendingDeletePasskey(pk)}
                  className="border-destructive/40 text-destructive hover:bg-destructive/15 inline-flex h-8 cursor-pointer items-center gap-1.5 border px-2.5 text-[10.5px] uppercase"
                >
                  <Trash2 className="size-3" aria-hidden="true" />
                  <span>Revoke</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/* Audit Logs Data Table */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-accent-orange font-mono text-xs uppercase">
            ADMIN AUDIT TRAIL // SEARCHABLE &amp; PAGINATED ({auditLogs.length})
          </p>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase">
            <a
              href="/api/admin/export?entity=audit&format=csv"
              download
              className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex h-8 items-center border px-2.5 transition-colors"
            >
              EXPORT CSV
            </a>
            <a
              href="/api/admin/export?entity=audit&format=json"
              download
              className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-8 items-center border px-2.5 transition-colors"
            >
              EXPORT JSON
            </a>
          </div>
        </div>
        <RetroDataTable
          ariaLabel="Admin audit logs table"
          columns={auditColumns}
          rows={auditResult.pageRows}
          getRowId={(log) => log.id}
          searchValue={auditTable.searchInput}
          onSearchChange={auditTable.setSearchInput}
          searchPlaceholder="Search action, entity ID, or operator email..."
          filters={
            <>
              <RetroSelect
                value={auditTable.state.filters.entity ?? ""}
                onValueChange={(v) => auditTable.setFilter("entity", v)}
                options={entityOptions}
                clearable
                menuTitle="AUDIT // ENTITY"
                ariaLabel="Filter audit logs by entity"
                triggerClassName="w-40"
              />
              <RetroSelect
                value={auditTable.state.filters.action ?? ""}
                onValueChange={(v) => auditTable.setFilter("action", v)}
                options={actionOptions}
                clearable
                menuTitle="AUDIT // ACTION"
                ariaLabel="Filter audit logs by action"
                triggerClassName="w-48"
              />
            </>
          }
          activeFilters={activeAuditFilters}
          onResetAll={auditTable.resetAll}
          sortBy={auditTable.state.sort}
          sortDir={auditTable.state.dir}
          onSortChange={auditTable.toggleSortColumn}
          page={auditResult.safePage}
          pageSize={auditTable.state.size}
          totalFiltered={auditResult.totalFiltered}
          totalAll={auditResult.totalAll}
          onPageChange={auditTable.setPage}
          onPageSizeChange={auditTable.setSize}
          renderMobileCard={(log) => (
            <div className="space-y-1 font-mono text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-foreground truncate font-semibold" title={log.action}>
                  {log.action}
                </span>
                <span className="text-muted-foreground shrink-0 text-[10.5px]">
                  {new Date(log.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p
                className="text-text-secondary truncate text-[11px]"
                title={`${log.entityType}:${log.entityId}`}
              >
                <span className="text-accent-orange">{log.entityType}</span>:{log.entityId}
              </p>
              <p className="text-muted-foreground truncate text-[10.5px]" title={log.actorEmail}>
                {log.actorEmail}
              </p>
            </div>
          )}
          emptyTitle="No audit events match your filters"
          emptyDescription="Admin mutations, logins, media uploads, and cache revalidations appear here."
        />
      </div>

      <RetroConfirmDialog
        open={Boolean(pendingTotpAction)}
        onOpenChange={(open) => {
          if (!open) setPendingTotpAction(null);
        }}
        title={
          pendingTotpAction === "disable"
            ? "Disable Two-Factor Authentication?"
            : "Regenerate 8 Recovery Codes?"
        }
        description={
          pendingTotpAction === "disable"
            ? "Disabling TOTP 2FA lowers your Admin CMS login back to passphrase-only (AAL1) and invalidates all recovery codes."
            : "Generating 8 fresh recovery codes immediately invalidates all previously saved single-use codes."
        }
        tone={pendingTotpAction === "disable" ? "danger" : "warning"}
        confirmLabel={pendingTotpAction === "disable" ? "Disable 2FA" : "Regenerate Codes"}
        busy={totpBusy}
        onConfirm={async () => {
          if (!pendingTotpAction) return;
          const action = pendingTotpAction;
          await handleTotpProtectedAction(action);
          setPendingTotpAction(null);
        }}
      />
      <RetroConfirmDialog
        open={Boolean(pendingDeletePasskey)}
        onOpenChange={(open) => {
          if (!open) setPendingDeletePasskey(null);
        }}
        title="Revoke Registered Passkey?"
        description="This device will no longer be able to sign in to /admin/login with biometrics until enrolled again."
        itemLabel={pendingDeletePasskey?.label}
        confirmLabel="Revoke Passkey"
        busy={passkeyBusy}
        onConfirm={handleDeletePasskey}
      />
    </div>
  );
}
