import { ImageResponse } from "next/og";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getPortfolioContent } from "@/lib/content/repository";
import { CV_SKILL_GROUPS } from "@/lib/cv";
import { pickLocaleText } from "@/lib/i18n/locale-text";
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
  "Resume / CV — Irsal Fathi Farhat, S. Kom. (Bobogeng) | Fullstack, Flutter, Odoo 19 & Game Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ResumeOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ImageResponse> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const isId = locale === "id";
  const [{ profile, projects, confidentialProjects, careers }, fonts] = await Promise.all([
    getPortfolioContent(),
    loadOgFonts(),
  ]);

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
        {/* Top solid telemetry bezel */}
        <div
          style={{
            display: "flex",
            position: "relative",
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
            <span
              style={{
                fontFamily: "Doto",
                fontWeight: 600,
                fontSize: "16px",
                color: "#f5f0e6",
              }}
            >
              BOBOGENG
            </span>
            <span style={{ color: "#ff6600" }}>{"//"}</span>
            <span style={{ color: "#f5f0e6", fontWeight: 600 }}>DOSSIER · CURRICULUM VITAE</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "14px", color: "#a69e92" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div
                style={{
                  display: "flex",
                  width: "7px",
                  height: "7px",
                  borderRadius: "999px",
                  backgroundColor: "#4cc38a",
                }}
              />
              <span style={{ color: "#4cc38a" }}>
                {isId ? "CV ATS TERVERIFIKASI A4" : "ATS-VERIFIED A4 PDF"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <OgMeridianGlobe size={14} />
              <span>REV 2026</span>
            </div>
          </div>
        </div>

        {/* Main CRT Dossier Viewport */}
        <div
          style={{
            display: "flex",
            flex: 1,
            position: "relative",
            padding: "32px 36px",
            gap: "32px",
            alignItems: "stretch",
            justifyContent: "space-between",
            backgroundColor: "#11100e",
            overflow: "hidden",
          }}
        >
          <OgBayerDotBackdrop width={1114} height={430} variant="home" />

          {/* Left Identity & Career Summary */}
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
                  letterSpacing: "0.08em",
                  color: "#ff6600",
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
                <span>OPERATOR RECORD · BOBOGENG.COM/RESUME</span>
              </div>

              <div
                style={{
                  display: "flex",
                  marginTop: "16px",
                  fontFamily: "Doto",
                  fontWeight: 600,
                  fontSize: "40px",
                  lineHeight: 1.06,
                  letterSpacing: "-0.02em",
                  color: "#f5f0e6",
                  whiteSpace: "nowrap",
                }}
              >
                {`${profile.fullName}, ${profile.degreeSuffix}`}
              </div>

              <div
                style={{
                  display: "flex",
                  marginTop: "12px",
                  fontFamily: "Geist",
                  fontWeight: 500,
                  fontSize: "22px",
                  color: "#ff8533",
                }}
              >
                {profile.role}
              </div>

              <div
                style={{
                  display: "flex",
                  marginTop: "14px",
                  fontFamily: "Geist",
                  fontWeight: 500,
                  fontSize: "15.5px",
                  lineHeight: 1.5,
                  color: "#cbc3b6",
                  maxWidth: "640px",
                }}
              >
                {pickLocaleText(locale, profile.aboutLead, profile.aboutLeadId)}
              </div>
            </div>

            {/* Bottom Key Stats Pills */}
            <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
              {[
                { k: "EXPERIENCE", v: `${String(careers.length).padStart(2, "0")} ROLES` },
                {
                  k: "SYSTEMS",
                  v: `${projects.length + confidentialProjects.length}+ SHIPPED`,
                },
                { k: "ACADEMIC", v: "3.95 CUMLAUDE" },
                { k: "FORMAT", v: "2-PAGE A4 PDF" },
              ].map((item) => (
                <div
                  key={item.k}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    padding: "10px 14px",
                    backgroundColor: "rgba(11, 10, 9, 0.92)",
                    border: "1px solid rgba(245, 240, 230, 0.16)",
                  }}
                >
                  <span style={{ fontSize: "9.5px", color: "#a69e92", letterSpacing: "0.08em" }}>
                    {item.k}
                  </span>
                  <span style={{ fontSize: "13px", color: "#f5f0e6", fontWeight: 600 }}>
                    {item.v}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Technical Spec Card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: "350px",
              padding: "18px 20px",
              backgroundColor: "rgba(11, 10, 9, 0.92)",
              border: "1px solid rgba(255, 102, 0, 0.45)",
              position: "relative",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderBottom: "1px solid rgba(245, 240, 230, 0.12)",
                  paddingBottom: "10px",
                  fontSize: "11px",
                }}
              >
                <span style={{ color: "#ff6600", fontWeight: 600 }}>{"SPEC-CV // MATRIX"}</span>
                <span style={{ color: "#a69e92" }}>04 DISCIPLINES</span>
              </div>

              {CV_SKILL_GROUPS.map((group) => (
                <div
                  key={group.label}
                  style={{ display: "flex", flexDirection: "column", gap: "3px" }}
                >
                  <span
                    style={{
                      fontSize: "10.5px",
                      color: "#f5f0e6",
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                    }}
                  >
                    {group.label}
                  </span>
                  <span
                    style={{
                      fontFamily: "Geist",
                      fontSize: "12px",
                      lineHeight: 1.38,
                      color: "#a69e92",
                    }}
                  >
                    {group.value}
                  </span>
                </div>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: "1px solid rgba(245, 240, 230, 0.12)",
                paddingTop: "10px",
                marginTop: "10px",
              }}
            >
              <OgSpecBarcode width={96} height={14} />
              <span style={{ fontSize: "10px", color: "#cbc3b6", letterSpacing: "0.08em" }}>
                CV-2026-ID
              </span>
            </div>
          </div>
        </div>

        {/* Bottom ruler & domain bar */}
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
              backgroundColor: "#0b0a09",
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
                {`bobogeng.com${localizePath(locale, "/resume")}`}
              </span>
              <span>·</span>
              <span>{profile.email}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <OgRegistrationStar size={12} />
              <span>{"DEPOK, INDONESIA · UTC+7"}</span>
            </div>
          </div>
        </div>

        <OgCornerCrosshair top={44} left={-6} />
        <OgCornerCrosshair top={44} right={-6} />
      </div>
    </div>,
    {
      ...size,
      fonts,
    }
  );
}
