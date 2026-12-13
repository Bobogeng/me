import { ImageResponse } from "next/og";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getSiteProfile } from "@/lib/content/repository";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import {
  loadOgFonts,
  OgBayerDotBackdrop,
  OgContentRatedBadge,
  OgCorePillarIcon,
  OgCornerCrosshair,
  OgDiagonalGutters,
  OgGhostMark,
  OgMeridianGlobe,
  OgOrbitalAxis,
  OgRegistrationStar,
  OgSpecBarcode,
  OgTickRule,
} from "@/lib/og-assets";

export const alt = "Bobogeng — Irsal Fathi Farhat | Fullstack, Flutter & Odoo 19 Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CORE_PILLARS = ["NEXT.JS", "LARAVEL", "FLUTTER", "ODOO 19", "TAURI"] as const;

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ImageResponse> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const isId = locale === "id";
  const [profile, fonts] = await Promise.all([getSiteProfile(), loadOgFonts()]);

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

      {/* Inner framed Amber CRT Workstation chassis (1116px wide) */}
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
        {/* Top solid telemetry bezel (exact fixed 50px height; borderBottom sits at y=49.5px) */}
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
            fontSize: "13px",
            letterSpacing: "0.06em",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <OgGhostMark size={24} />
            <span
              style={{
                fontFamily: "Doto",
                fontWeight: 600,
                fontSize: "17px",
                color: "#f5f0e6",
                letterSpacing: "0.02em",
              }}
            >
              BOBOGENG
            </span>
            <div
              style={{
                display: "flex",
                width: "1px",
                height: "14px",
                backgroundColor: "rgba(245, 240, 230, 0.16)",
                marginLeft: "6px",
                marginRight: "6px",
              }}
            />
            <div
              style={{
                display: "flex",
                width: "7px",
                height: "7px",
                borderRadius: "999px",
                backgroundColor: "#4cc38a",
              }}
            />
            <span style={{ color: "#cbc3b6", fontSize: "12px" }}>
              {isId
                ? "Konsultasi Fullstack, Flutter & Odoo 19"
                : "Fullstack, Flutter & Odoo 19 Consulting"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "18px", color: "#a69e92" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "11px" }}>
              <OgMeridianGlobe size={14} />
              <span>{"SYS.01 // BAYER 4×4 GRAPHITE"}</span>
            </div>
            <span style={{ color: "#cbc3b6", fontSize: "12px" }}>
              {`${profile.location} · ${profile.timezone}`}
            </span>
          </div>
        </div>

        {/* Main CRT Viewport with graphite Bayer 4x4 dot-matrix & editorial split */}
        <div
          style={{
            display: "flex",
            flex: 1,
            position: "relative",
            padding: "30px 36px",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#11100e",
            overflow: "hidden",
          }}
        >
          <OgBayerDotBackdrop width={1114} height={430} variant="home" />

          {/* Oscilloscope corner reticle brackets */}
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: "14px",
              left: "18px",
              width: "12px",
              height: "12px",
              borderTop: "1px solid rgba(245, 240, 230, 0.34)",
              borderLeft: "1px solid rgba(245, 240, 230, 0.34)",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: "14px",
              right: "18px",
              width: "12px",
              height: "12px",
              borderTop: "1px solid rgba(245, 240, 230, 0.34)",
              borderRight: "1px solid rgba(245, 240, 230, 0.34)",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              bottom: "14px",
              left: "18px",
              width: "12px",
              height: "12px",
              borderBottom: "1px solid rgba(245, 240, 230, 0.34)",
              borderLeft: "1px solid rgba(245, 240, 230, 0.34)",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              bottom: "14px",
              right: "18px",
              width: "12px",
              height: "12px",
              borderBottom: "1px solid rgba(245, 240, 230, 0.34)",
              borderRight: "1px solid rgba(245, 240, 230, 0.34)",
            }}
          />

          {/* Left Editorial Column */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              position: "relative",
              maxWidth: "820px",
            }}
          >
            {/* Identity + active discipline badge */}
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <span
                style={{
                  fontSize: "14px",
                  color: "#cbc3b6",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                {`${profile.fullName.toUpperCase()}, ${profile.degreeSuffix.toUpperCase()}`}
              </span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "5px 11px",
                  backgroundColor: "rgba(11, 10, 9, 0.9)",
                  border: "1px solid rgba(245, 240, 230, 0.22)",
                  fontSize: "12px",
                  letterSpacing: "0.06em",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: "6px",
                    height: "6px",
                    backgroundColor: "#ff6600",
                  }}
                />
                <span style={{ color: "#ff6600", fontWeight: 600 }}>01</span>
                <span style={{ color: "#a69e92" }}>{"//"}</span>
                <span style={{ color: "#f5f0e6" }}>FULLSTACK · FLUTTER · ODOO 19</span>
              </div>
            </div>

            {/* Massive Dot-Matrix Doto Wordmark */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginTop: "14px",
              }}
            >
              <span
                style={{
                  fontFamily: "Doto",
                  fontWeight: 600,
                  fontSize: "92px",
                  lineHeight: 0.94,
                  letterSpacing: "-0.02em",
                  color: "#f5f0e6",
                }}
              >
                {profile.brandName}
              </span>
            </div>

            {/* Editorial Lead Headline */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginTop: "16px",
                fontFamily: "Geist",
                fontWeight: 500,
                fontSize: "26px",
                letterSpacing: "-0.015em",
                color: "#f5f0e6",
              }}
            >
              <span>{isId ? "Perangkat Lunak End-to-End" : "End-to-End Software"}</span>
              <span style={{ color: "#ff6600" }}>{"//"}</span>
              <span>{isId ? "Untuk Operasional Nyata." : "Built for Real Operations."}</span>
            </div>

            {/* Concise Supporting Description */}
            <div
              style={{
                display: "flex",
                marginTop: "10px",
                fontFamily: "Geist",
                fontWeight: 500,
                fontSize: "17px",
                lineHeight: 1.48,
                color: "#cbc3b6",
                maxWidth: "720px",
              }}
            >
              {pickLocaleText(locale, profile.tagline, profile.taglineId)}
            </div>

            {/* Core Stack Spec Footer */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                marginTop: "22px",
                fontSize: "12px",
                letterSpacing: "0.08em",
                color: "#a69e92",
              }}
            >
              {CORE_PILLARS.map((tech, idx) => (
                <div key={tech} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  {idx > 0 ? (
                    <div
                      style={{
                        display: "flex",
                        width: "4px",
                        height: "4px",
                        backgroundColor: "rgba(255, 102, 0, 0.78)",
                      }}
                    />
                  ) : null}
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <OgCorePillarIcon name={tech} />
                    <span style={{ lineHeight: 1, paddingTop: "1px" }}>{tech}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Packaging Spec Rail + Exact Transparent Knockout Content Rated Stamp */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              justifyContent: "space-between",
              height: "100%",
              width: "172px",
              paddingLeft: "28px",
              borderLeft: "1px solid rgba(245, 240, 230, 0.12)",
              position: "relative",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: "8px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <OgOrbitalAxis size={24} />
                <OgMeridianGlobe size={24} />
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-end",
                  fontSize: "10px",
                  letterSpacing: "0.08em",
                  color: "#a69e92",
                  lineHeight: 1.5,
                }}
              >
                <span>{"UNIT // BG-01"}</span>
                <span>REV 2021—2026</span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: "5px",
              }}
            >
              <OgSpecBarcode width={96} height={15} />
              <span style={{ fontSize: "9.5px", letterSpacing: "0.14em", color: "#a69e92" }}>
                BG-01-395-ID
              </span>
            </div>

            <OgContentRatedBadge width={96} />
          </div>
        </div>

        {/* Bottom Statistics Strip (hosts bottom + registration crosshairs right on its top seam) */}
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
          <div style={{ display: "flex", width: "100%", height: "104px" }}>
            {profile.statistics.map((stat, idx) => (
              <div
                key={stat.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  flex: 1,
                  padding: "14px 22px",
                  borderLeft: idx > 0 ? "1px solid rgba(245, 240, 230, 0.12)" : "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span style={{ fontSize: "11px", color: "#a69e92" }}>{stat.index}</span>
                  <div
                    style={{
                      display: "flex",
                      width: "6px",
                      height: "6px",
                      backgroundColor: "#ff6600",
                    }}
                  />
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    marginTop: "6px",
                    fontFamily: "Doto",
                    fontWeight: 600,
                    fontSize: "32px",
                    lineHeight: 1,
                  }}
                >
                  <span style={{ color: "#f5f0e6" }}>{stat.value}</span>
                  {stat.accentSuffix ? (
                    <span style={{ color: "#ff6600" }}>{stat.accentSuffix}</span>
                  ) : null}
                </div>
                <span
                  style={{
                    marginTop: "5px",
                    fontFamily: "Geist",
                    fontWeight: 500,
                    fontSize: "13px",
                    color: "#cbc3b6",
                  }}
                >
                  {pickLocaleText(locale, stat.label, stat.labelId)}
                </span>
              </div>
            ))}
          </div>

          {/* Centered recessed tick ruler seam */}
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "7px",
              borderTop: "1px solid rgba(245, 240, 230, 0.12)",
              borderBottom: "1px solid rgba(245, 240, 230, 0.12)",
              backgroundColor: "#0b0a09",
            }}
          >
            <OgTickRule width={1114} />
          </div>

          {/* Bottom telemetry domain footer */}
          <div
            style={{
              display: "flex",
              height: "38px",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 24px",
              fontSize: "12px",
              color: "#a69e92",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <OgGhostMark size={16} />
              <span style={{ color: "#f5f0e6", fontWeight: 600 }}>{profile.domain}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <OgRegistrationStar size={12} />
              <span>{"6°S 107°E"}</span>
            </div>
          </div>
        </div>

        {/* Top + registration crosshairs rendered last in DOM so they never get covered */}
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
