"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

/**
 * Self-contained Amber CRT Fault Recovery Console for root-level crashes.
 * Uses inline Warm Obsidian styles so the recovery UI remains readable even if globals.css fails.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#0b0a09",
          color: "#f5f0e6",
          fontFamily:
            "ui-monospace, SFMono-Regular, 'Cascadia Mono', Menlo, Monaco, Consolas, monospace",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "560px",
            backgroundColor: "#181614",
            border: "1px solid rgba(255, 102, 0, 0.55)",
            boxShadow: "6px 6px 0 #060504",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 16px",
              backgroundColor: "#0b0a09",
              borderBottom: "1px solid rgba(245, 240, 230, 0.14)",
              fontSize: "11px",
              letterSpacing: "0.06em",
            }}
          >
            <span style={{ color: "#ff6600", fontWeight: 600 }}>
              ■ ERR-500 // WORKSTATION FAULT
            </span>
            <span style={{ color: "#a69e92" }}>BOBOGENG.COM</span>
          </div>

          <div style={{ padding: "28px 24px" }}>
            <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 600, color: "#f5f0e6" }}>
              Unexpected Runtime Fault
            </h1>
            <p
              style={{
                marginTop: "12px",
                marginBottom: 0,
                fontSize: "14px",
                lineHeight: 1.6,
                color: "#cbc3b6",
                fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
              }}
            >
              An unexpected error interrupted this viewport. Diagnostic telemetry has been reported
              automatically.
            </p>
            {error.digest ? (
              <p style={{ marginTop: "14px", fontSize: "11px", color: "#a69e92" }}>
                DIGEST // <span style={{ color: "#ff6600" }}>{error.digest}</span>
              </p>
            ) : null}

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "24px",
                paddingTop: "20px",
                borderTop: "1px dashed rgba(245, 240, 230, 0.16)",
              }}
            >
              <button
                type="button"
                onClick={reset}
                style={{
                  cursor: "pointer",
                  padding: "10px 18px",
                  backgroundColor: "#ff6600",
                  color: "#11100e",
                  border: "1px solid #ff8533",
                  fontFamily: "inherit",
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                }}
              >
                REBOOT VIEWPORT
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "10px 18px",
                  backgroundColor: "#11100e",
                  color: "#f5f0e6",
                  border: "1px solid rgba(245, 240, 230, 0.24)",
                  textDecoration: "none",
                  fontSize: "12px",
                  letterSpacing: "0.04em",
                }}
              >
                RETURN HOME ↗
              </a>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
