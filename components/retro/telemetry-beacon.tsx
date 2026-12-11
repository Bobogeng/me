"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * Privacy-first, zero-cookie pageview beacon.
 * Fires once per route visit after idle delay so it adds 0ms to FCP/LCP/TBT.
 */
export function TelemetryBeacon(): null {
  const pathname = usePathname();
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (lastTrackedRef.current === pathname) return;
    lastTrackedRef.current = pathname;

    const send = (): void => {
      const payload = JSON.stringify({
        eventType: "pageview",
        path: pathname,
        referrer: typeof document !== "undefined" ? document.referrer || undefined : undefined,
      });
      try {
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon("/api/telemetry", blob);
        } else {
          void fetch("/api/telemetry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            keepalive: true,
          });
        }
      } catch {
        // Non-critical telemetry failure is silently ignored
      }
    };

    const timer = window.setTimeout(send, 1400);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
