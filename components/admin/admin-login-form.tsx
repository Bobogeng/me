"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { RetroShieldIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";

export function AdminLoginForm({ dbConfigured }: { dbConfigured: boolean }): React.JSX.Element {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error while reaching auth service.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!dbConfigured ? (
        <div
          role="alert"
          className="border-accent-orange/50 bg-accent-orange/10 text-foreground border px-4 py-3 font-mono text-xs leading-relaxed"
        >
          PostgreSQL (`DATABASE_URL`) is not configured in this environment. Set `DATABASE_URL`,
          `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD` to activate the Admin CMS.
        </div>
      ) : null}

      <div>
        <label
          htmlFor="admin-email"
          className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
        >
          Operator Email
        </label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@bobogeng.com"
          className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-accent-orange w-full border px-3.5 py-2.5 font-mono text-sm outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="admin-password"
          className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
        >
          Passphrase
        </label>
        <div className="relative flex items-center">
          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter operator passphrase"
            className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-accent-orange w-full border py-2.5 pr-16 pl-3.5 font-mono text-sm outline-none"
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

      <div className="flex items-center justify-between gap-4 pt-1">
        <span className="text-muted-foreground font-mono text-[10.5px] uppercase">
          SCRYPT · HTTPONLY SESSION
        </span>
        <RetroButton
          type="submit"
          variant="primary"
          size="md"
          disabled={submitting || !dbConfigured}
        >
          <RetroShieldIcon className="size-4" />
          <span>{submitting ? "Verifying..." : "Authenticate"}</span>
        </RetroButton>
      </div>
    </form>
  );
}
