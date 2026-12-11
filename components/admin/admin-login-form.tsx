"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Fingerprint } from "lucide-react";
import { useTranslations } from "next-intl";
import { RetroShieldIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroInput, RetroOtpInput } from "@/components/retro/retro-form-controls";
import { useRouter } from "@/i18n/navigation";
import { authenticateWithPasskey, isWebAuthnSupported } from "@/lib/auth/webauthn-browser";

export function AdminLoginForm({ dbConfigured }: { dbConfigured: boolean }): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // TOTP 2FA second step
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setPasskeySupported(isWebAuthnSupported()));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handlePasskeyLogin = async (): Promise<void> => {
    setError(null);
    setPasskeyBusy(true);
    try {
      const result = await authenticateWithPasskey(email);
      if (!result.ok) {
        setError(result.error ?? t("errPasskeyFailed"));
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("errPasskeyFailed");
      setError(msg);
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        requiresTotp?: boolean;
        challengeToken?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? t("errInvalidCreds"));
        return;
      }
      if (data.requiresTotp && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setOtpCode("");
        setRecoveryCode("");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError(t("errNetwork"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTwoFactorSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!challengeToken) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeToken,
          code: useRecovery ? recoveryCode.trim() : otpCode.trim(),
          mode: useRecovery ? "recovery" : "totp",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? t("errInvalidCode"));
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError(t("errNetwork"));
    } finally {
      setSubmitting(false);
    }
  };

  if (challengeToken) {
    return (
      <form onSubmit={handleTwoFactorSubmit} className="space-y-5">
        <div className="border-accent-orange/45 bg-accent-orange/10 border px-3.5 py-2.5 font-mono text-xs">
          <p className="text-accent-orange uppercase">AAL2 // {t("totpHeading")}</p>
          <p className="text-text-secondary mt-1">{t("totpIntro", { email })}</p>
        </div>

        {useRecovery ? (
          <div>
            <label
              htmlFor="admin-recovery"
              className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
            >
              {t("totpLabel")}
            </label>
            <RetroInput
              id="admin-recovery"
              type="text"
              required
              autoComplete="off"
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value.toUpperCase())}
              placeholder={t("totpPlaceholder")}
              className="font-mono tracking-[0.14em] uppercase"
            />
          </div>
        ) : (
          <div>
            <p className="text-muted-foreground mb-2 font-mono text-[11px] uppercase">
              {t("totpLabel")}
            </p>
            <RetroOtpInput value={otpCode} onChange={setOtpCode} disabled={submitting} />
          </div>
        )}

        {error ? (
          <div
            role="alert"
            className="border-destructive/60 bg-destructive/10 text-foreground border px-3.5 py-2.5 font-mono text-xs"
          >
            {error}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => {
                setUseRecovery((prev) => !prev);
                setError(null);
              }}
              className="text-text-secondary hover:text-accent-orange cursor-pointer underline-offset-4 hover:underline"
            >
              {useRecovery ? "Use authenticator OTP" : "Use recovery code"}
            </button>
            <span className="text-border-strong">|</span>
            <button
              type="button"
              onClick={() => {
                setChallengeToken(null);
                setError(null);
              }}
              className="text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {t("backToPassword")}
            </button>
          </div>

          <RetroButton
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting || (useRecovery ? recoveryCode.length < 8 : otpCode.length < 6)}
          >
            <RetroShieldIcon className="size-4" />
            <span>{submitting ? t("verifying2fa") : t("verify2fa")}</span>
          </RetroButton>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handlePasswordSubmit} className="space-y-5">
      {!dbConfigured ? (
        <div
          role="alert"
          className="border-accent-orange/50 bg-accent-orange/10 text-foreground border px-4 py-3 font-mono text-xs leading-relaxed"
        >
          {t("dbNotConfigured")}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="admin-email"
          className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
        >
          {t("emailLabel")}
        </label>
        <RetroInput
          id="admin-email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          className="py-2.5 font-mono"
        />
      </div>

      <div>
        <label
          htmlFor="admin-password"
          className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
        >
          {t("passwordLabel")}
        </label>
        <div className="relative flex items-center">
          <RetroInput
            id="admin-password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("passwordPlaceholder")}
            className="py-2.5 pr-16 font-mono"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide passphrase" : "Show passphrase"}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-accent-orange absolute right-2 cursor-pointer px-2 py-1 font-mono text-[10.5px] uppercase outline-none focus-visible:ring-2"
          >
            {showPassword ? "HIDE" : "SHOW"}
          </button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="border-destructive/60 bg-destructive/10 text-foreground border px-3.5 py-2.5 font-mono text-xs"
        >
          {error}
        </div>
      ) : null}

      <div className="space-y-3 pt-1">
        <RetroButton
          type="submit"
          variant="primary"
          size="md"
          className="w-full justify-center"
          disabled={submitting || passkeyBusy || !dbConfigured}
        >
          <RetroShieldIcon className="size-4" />
          <span>{submitting ? t("authenticating") : t("authenticate")}</span>
        </RetroButton>

        {passkeySupported ? (
          <>
            <div className="flex items-center gap-3 py-0.5 font-mono text-[10px] uppercase">
              <span aria-hidden="true" className="bg-border h-px flex-1" />
              <span className="text-muted-foreground">{t("passkeyDivider")}</span>
              <span aria-hidden="true" className="bg-border h-px flex-1" />
            </div>

            <RetroButton
              type="button"
              variant="secondary"
              size="md"
              className="w-full justify-center"
              disabled={passkeyBusy || submitting || !dbConfigured}
              onClick={() => void handlePasskeyLogin()}
            >
              <Fingerprint className="text-accent-orange size-4" aria-hidden="true" />
              <span>{passkeyBusy ? t("verifyingPasskey") : t("signInPasskey")}</span>
            </RetroButton>
          </>
        ) : null}

        <p className="text-muted-foreground pt-1 text-center font-mono text-[10px] uppercase">
          SCRYPT · TOTP 2FA · FIDO2 PASSKEY
        </p>
      </div>
    </form>
  );
}
