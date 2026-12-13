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

export const alt =
  "Workstation & Toolchain (/uses) — Irsal Fathi Farhat (Bobogeng) | Fullstack, Flutter, Odoo 19 & Unity 6";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BAYS = [
  {
    code: "BAY-01",
    title: "Editor & Shell",
    spec: "VS Code · PowerShell 7 · Claude Switcher · CI/CD",
  },
  {
    code: "BAY-02",
    title: "App Frameworks",
    spec: "Next.js 16 · Laravel · Flutter BLoC · Odoo 19",
  },
  { code: "BAY-03", title: "Game & Design", spec: "Unity 6 URP · C# · Figma · Sharp · Satori" },
  {
    code: "BAY-04",
    title: "Self-Hosted Ops",
    spec: "Ubuntu VPS · Docker · Postgres 16 · Cloudflare R2",
  },
] as const;

export default async function UsesOpenGraphImage({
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
        {/* Top telemetry bezel */}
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
            <span style={{ fontWeight: 600 }}>SPEC-USES · WORKSTATION</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#a69e92" }}>
            <OgMeridianGlobe size={14} />
            <span>04 HARDWARE BAYS · REV 2026</span>
          </div>
        </div>

        {/* Main body */}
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
                  color: "#ff6600",
                  letterSpacing: "0.08em",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: "7px",
                    height: "7px",
                    backgroundColor: "#ff6600",
                  }}
                />
                <span>{isId ? "06 / PERANGKAT & TOOLCHAIN" : "06 / WORKSTATION & TOOLCHAIN"}</span>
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
                {isId ? "Perangkat Harian" : "What I Use Daily"}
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
                  maxWidth: "560px",
                }}
              >
                {isId
                  ? "Editor, Next.js 16, Laravel, Flutter BLoC, Odoo 19, Tauri 2 + Rust, Unity 6 URP, dan infrastruktur Docker Linux + Cloudflare R2 di balik bobogeng.com."
                  : "Editors, Next.js 16, Laravel, Flutter BLoC, Odoo 19, Tauri 2 + Rust, Unity 6 URP, and the self-hosted Linux Docker + Cloudflare R2 stack behind bobogeng.com."}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <OgSpecBarcode width={110} height={16} />
              <span style={{ fontSize: "11px", color: "#a69e92", letterSpacing: "0.08em" }}>
                BOBOGENG.COM/USES
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: "420px",
              padding: "18px 20px",
              backgroundColor: "rgba(11, 10, 9, 0.92)",
              border: "1px solid rgba(255, 102, 0, 0.45)",
              position: "relative",
              gap: "10px",
            }}
          >
            {BAYS.map((bay) => (
              <div
                key={bay.code}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "3px",
                  paddingBottom: "10px",
                  borderBottom: "1px solid rgba(245, 240, 230, 0.1)",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", fontSize: "10.5px" }}
                >
                  <span style={{ color: "#ff6600", fontWeight: 600 }}>{bay.code}</span>
                  <span style={{ color: "#f5f0e6", fontWeight: 600 }}>
                    {bay.title.toUpperCase()}
                  </span>
                </div>
                <span style={{ fontFamily: "Geist", fontSize: "12.5px", color: "#a69e92" }}>
                  {bay.spec}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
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
                {`bobogeng.com${localizePath(locale, "/uses")}`}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <OgRegistrationStar size={12} />
              <span>IRSAL FATHI FARHAT, S. KOM.</span>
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
