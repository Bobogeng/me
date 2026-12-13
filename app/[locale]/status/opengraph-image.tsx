import { ImageResponse } from "next/og";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { localizePath } from "@/lib/seo";
import {
  loadOgFonts,
  OgBayerDotBackdrop,
  OgCornerCrosshair,
  OgDiagonalGutters,
  OgGhostMark,
  OgMeridianGlobe,
  OgRegistrationStar,
  OgSpecBarcode,
  OgTickRule,
} from "@/lib/og-assets";

export const alt = "System Status — Live Self-Hosted Infrastructure Telemetry for bobogeng.com";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SERVICES = [
  { code: "SVC-01", name: "PostgreSQL 16 (Internal Bridge)", badge: "ISOLATED" },
  { code: "SVC-02", name: "Cloudflare R2 Media CDN", badge: "MEDIA.BOBOGENG.COM" },
  { code: "SVC-03", name: "Off-Site R2 Backups + Restore Drill", badge: "WEEKLY VERIFIED" },
  { code: "SVC-04", name: "Next.js 16 Standalone + Telegram Ops", badge: "OPERATIONAL" },
] as const;

export default async function StatusOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ImageResponse> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const isId = locale === "id";
  const fonts = await loadOgFonts();

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        position: "relative",
        backgroundColor: "#0b0a09",
        color: "#f5f0e6",
        fontFamily: "Geist Mono",
        padding: "0 42px",
      }}
    >
      <OgDiagonalGutters />

      <div
        style={{
          width: "1116px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          backgroundColor: "#11100e",
          borderLeft: "1px solid rgba(245, 240, 230, 0.14)",
          borderRight: "1px solid rgba(245, 240, 230, 0.14)",
        }}
      >
        <div
          style={{
            display: "flex",
            height: "50px",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 32px",
            backgroundColor: "#0b0a09",
            borderBottom: "1px solid rgba(245, 240, 230, 0.12)",
            fontSize: "12px",
            letterSpacing: "0.06em",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <OgGhostMark size={22} />
            <span style={{ fontFamily: "Doto", fontWeight: 600, fontSize: "16px" }}>BOBOGENG</span>
            <span style={{ color: "#ff6600" }}>{"//"}</span>
            <span style={{ fontWeight: 600 }}>SYS-STATUS · LIVE TELEMETRY</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#4cc38a" }}>
            <div
              style={{
                display: "flex",
                width: "7px",
                height: "7px",
                borderRadius: "999px",
                backgroundColor: "#4cc38a",
              }}
            />
            <span>{isId ? "SEMUA SISTEM NORMAL" : "ALL SYSTEMS OPERATIONAL"}</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flex: 1,
            position: "relative",
            padding: "34px 36px",
            gap: "32px",
            alignItems: "stretch",
            justifyContent: "space-between",
            overflow: "hidden",
          }}
        >
          <OgBayerDotBackdrop width={1114} height={430} variant="home" />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              flex: 1,
              position: "relative",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "12px",
                  color: "#4cc38a",
                  letterSpacing: "0.08em",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: "7px",
                    height: "7px",
                    backgroundColor: "#4cc38a",
                  }}
                />
                <span>SELF-HOSTED DOCKER INFRASTRUCTURE</span>
              </div>

              <div
                style={{
                  display: "flex",
                  marginTop: "18px",
                  fontFamily: "Doto",
                  fontWeight: 600,
                  fontSize: "52px",
                  lineHeight: 1.05,
                  letterSpacing: "-0.02em",
                }}
              >
                {isId ? "Status Sistem" : "System Status"}
              </div>

              <div
                style={{
                  display: "flex",
                  marginTop: "16px",
                  fontFamily: "Geist",
                  fontWeight: 500,
                  fontSize: "17px",
                  lineHeight: 1.5,
                  color: "#cbc3b6",
                  maxWidth: "540px",
                }}
              >
                {isId
                  ? "Pemantauan latensi PostgreSQL 16 real-time, pengiriman media Cloudflare R2, backup terenkripsi harian, dan uji restore mingguan otomatis."
                  : "Real-time PostgreSQL 16 latency checks, Cloudflare R2 media delivery, daily off-site encrypted dumps, and automated weekly restore verification."}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <OgSpecBarcode width={110} height={16} />
              <span style={{ fontSize: "11px", color: "#a69e92", letterSpacing: "0.08em" }}>
                GET /API/STATUS · LIVE JSON
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: "430px",
              padding: "18px 20px",
              backgroundColor: "rgba(11, 10, 9, 0.92)",
              border: "1px solid rgba(76, 195, 138, 0.45)",
              position: "relative",
              gap: "12px",
            }}
          >
            {SERVICES.map((svc) => (
              <div
                key={svc.code}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  paddingBottom: "10px",
                  borderBottom: "1px solid rgba(245, 240, 230, 0.1)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px" }}>
                  <span style={{ color: "#ff6600", fontWeight: 600 }}>{svc.code}</span>
                  <span style={{ color: "#4cc38a", fontWeight: 600 }}>{svc.badge}</span>
                </div>
                <span
                  style={{
                    fontFamily: "Geist",
                    fontSize: "13.5px",
                    color: "#f5f0e6",
                    fontWeight: 500,
                  }}
                >
                  {svc.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            position: "relative",
            flexDirection: "column",
            backgroundColor: "#0b0a09",
            borderTop: "1px solid rgba(245, 240, 230, 0.12)",
          }}
        >
          <OgCornerCrosshair top={-6} left={-6} />
          <OgCornerCrosshair top={-6} right={-6} />
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "7px",
              borderBottom: "1px solid rgba(245, 240, 230, 0.12)",
            }}
          >
            <OgTickRule width={1114} />
          </div>
          <div
            style={{
              display: "flex",
              height: "42px",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 28px",
              fontSize: "12px",
              color: "#a69e92",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <OgGhostMark size={16} />
              <span style={{ color: "#f5f0e6", fontWeight: 600 }}>
                {`bobogeng.com${localizePath(locale, "/status")}`}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px" }}>
              <OgMeridianGlobe size={13} />
              <OgRegistrationStar size={12} />
              <span>DEPOK, INDONESIA · UTC+7</span>
            </div>
          </div>
        </div>

        <OgCornerCrosshair top={44} left={-6} />
        <OgCornerCrosshair top={44} right={-6} />
      </div>
    </div>,
    { ...size, fonts }
  );
}
