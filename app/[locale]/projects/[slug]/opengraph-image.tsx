import { ImageResponse } from "next/og";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import {
  getAllProjectSlugs,
  getProjectBySlug,
  getProjectNeighbours,
} from "@/lib/content/repository";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { localizePath } from "@/lib/seo";
import {
  loadOgFonts,
  loadOgShotAsset,
  OgBayerDotBackdrop,
  OgBlueprintGrid,
  OgCornerCrosshair,
  OgDiagonalGutters,
  OgGhostMark,
  OgRegistrationStar,
  OgScanlineOverlay,
  OgSpecBarcode,
  OgTickRule,
} from "@/lib/og-assets";

export const alt = "Bobogeng Project Case Study";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateStaticParams(): Promise<Array<{ locale: string; slug: string }>> {
  const slugs = await getAllProjectSlugs();
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

function truncateAtWord(input: string, maxLen: number): string {
  if (input.length <= maxLen) return input;
  const sliced = input.slice(0, maxLen).replace(/[\s,—–·-]+$/u, "");
  const lastSpace = sliced.lastIndexOf(" ");
  const clean = lastSpace > maxLen * 0.65 ? sliced.slice(0, lastSpace) : sliced;
  return `${clean.replace(/[\s,—–·-]+$/u, "")}...`;
}

export default async function ProjectOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<ImageResponse> {
  const { locale: rawLocale, slug } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const isId = locale === "id";
  const [project, neighbours, fonts] = await Promise.all([
    getProjectBySlug(slug),
    getProjectNeighbours(slug),
    loadOgFonts(),
  ]);

  const title = project?.title ?? (isId ? "Dokumen Proyek Teknis" : "Engineering Project Dossier");
  const category = project?.category ?? "SYSTEM";
  const summary = project
    ? pickLocaleText(locale, project.summary, project.summaryId)
    : isId
      ? "Studi kasus rekayasa produksi oleh Irsal Fathi Farhat (Bobogeng)."
      : "Production engineering case study by Irsal Fathi Farhat (Bobogeng).";
  const stack = (project?.techStack ?? ["Next.js", "Laravel", "Flutter", "Odoo 19"]).slice(0, 6);
  const workStatus = project?.workStatus ?? "Production";
  const year = project?.year ?? 2026;
  const roleLabel =
    project?.role ??
    project?.credits.find((c) => c.label.toLowerCase() === "role")?.value ??
    "Lead Engineer";
  const scopeLabel = project?.scope ?? project?.architectureNote ?? "Production System";
  const moduleCode = `MOD-${String(neighbours?.index ?? 1).padStart(2, "0")}`;
  const isPositive = workStatus === "Production" || workStatus === "Shipped";
  const layers = (
    project?.architectureStack ?? [{ layer: "STACK", detail: project?.architectureNote ?? "" }]
  ).slice(0, 4);

  const frontPublicPath = project?.shots?.front ?? project?.previewImage;
  const backPublicPath = project?.shots?.back ?? frontPublicPath;
  const [frontShot, backShot] = await Promise.all([
    loadOgShotAsset(frontPublicPath, "front"),
    loadOgShotAsset(backPublicPath, "back"),
  ]);
  const hasTwinMedia = Boolean(frontShot);
  const resolvedBackShot = backShot ?? frontShot;
  const frontPortrait = frontShot?.orientation === "portrait";
  const backPortrait = resolvedBackShot?.orientation === "portrait";

  /* Compute crisp uncropped Satori image box heights matching Home TwinWindowPreview */
  const backWinW = backPortrait ? 192 : 300;
  const frontWinW = frontPortrait ? 198 : 310;
  const backImgH =
    resolvedBackShot && !backPortrait
      ? Math.min(
          204,
          Math.round(((backWinW - 2) * resolvedBackShot.height) / resolvedBackShot.width)
        )
      : 216;
  const frontImgH =
    frontShot && !frontPortrait
      ? Math.min(206, Math.round(((frontWinW - 2) * frontShot.height) / frontShot.width))
      : 220;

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
        {/* Top dossier telemetry bar (exact fixed 50px height; borderBottom sits at y=49.5px) */}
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
            <span style={{ color: "rgba(245, 240, 230, 0.25)" }}>|</span>
            <span style={{ color: "#ff6600", fontWeight: 600 }}>
              {`${moduleCode} // ${category.toUpperCase()} SYSTEM`}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <div
                style={{
                  display: "flex",
                  width: "7px",
                  height: "7px",
                  backgroundColor: isPositive ? "#4cc38a" : "#ff6600",
                }}
              />
              <span style={{ color: "#f5f0e6" }}>{workStatus.toUpperCase()}</span>
            </div>
            <span style={{ color: "#a69e92" }}>{String(year)}</span>
          </div>
        </div>

        {/* Split CRT Case Study Body */}
        <div
          style={{
            display: "flex",
            flex: 1,
            position: "relative",
            padding: "28px 34px",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "32px",
            backgroundColor: "#11100e",
            overflow: "hidden",
          }}
        >
          <OgBayerDotBackdrop width={1114} height={470} variant="project" />

          {/* Left Column: Title, Summary & Tech Pills */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              position: "relative",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                alignSelf: "flex-start",
                padding: "4px 10px",
                backgroundColor: "rgba(11, 10, 9, 0.9)",
                border: "1px solid rgba(245, 240, 230, 0.2)",
                fontSize: "11px",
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
              <span style={{ color: "#ff6600", fontWeight: 600 }}>CASE STUDY</span>
              <span style={{ color: "#a69e92" }}>{"//"}</span>
              <span style={{ color: "#cbc3b6" }}>{slug}</span>
            </div>

            <div
              style={{
                display: "flex",
                marginTop: "16px",
                fontFamily: "Doto",
                fontWeight: 600,
                fontSize: title.length > 34 ? "38px" : "44px",
                lineHeight: 1.06,
                letterSpacing: "-0.02em",
                color: "#f5f0e6",
              }}
            >
              {title}
            </div>

            <div
              style={{
                display: "flex",
                marginTop: "14px",
                fontFamily: "Geist",
                fontWeight: 500,
                fontSize: "16px",
                lineHeight: 1.5,
                color: "#cbc3b6",
              }}
            >
              {truncateAtWord(summary, 158)}
            </div>

            {/* Tech Stack Tags */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginTop: "20px",
              }}
            >
              {stack.map((tech) => (
                <div
                  key={tech}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "5px 10px",
                    backgroundColor: "#181614",
                    border: "1px solid rgba(245, 240, 230, 0.18)",
                    fontSize: "12px",
                    color: "#f5f0e6",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      width: "4px",
                      height: "4px",
                      backgroundColor: "#ff6600",
                    }}
                  />
                  <span>{tech}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Twin Staggered Hardware Window CRT Monitor (matches Home thumbnail bay) */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "452px",
              height: "338px",
              backgroundColor: "#0b0a09",
              border: "1px solid rgba(245, 240, 230, 0.22)",
              boxShadow: "5px 5px 0px #060504",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Monitor Bezel Header */}
            <div
              style={{
                display: "flex",
                height: "32px",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 12px",
                backgroundColor: "#141210",
                borderBottom: "1px solid rgba(245, 240, 230, 0.14)",
                fontSize: "10px",
                letterSpacing: "0.06em",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                <div
                  style={{
                    display: "flex",
                    width: "6px",
                    height: "6px",
                    backgroundColor: "#ff6600",
                  }}
                />
                <span style={{ color: "#f5f0e6" }}>{`PREVIEW // ${slug}`}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ color: "#a69e92", fontSize: "9.5px" }}>
                  {category.toUpperCase()}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                  <div
                    style={{
                      display: "flex",
                      width: "1px",
                      height: "10px",
                      backgroundColor: "rgba(245,240,230,0.4)",
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      width: "1px",
                      height: "10px",
                      backgroundColor: "rgba(245,240,230,0.4)",
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      width: "1px",
                      height: "10px",
                      backgroundColor: "rgba(245,240,230,0.4)",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Monitor Viewport: Twin Staggered Hardware Windows OR CRT Architecture Blueprint */}
            {hasTwinMedia && frontShot && resolvedBackShot ? (
              <div
                style={{
                  display: "flex",
                  flex: 1,
                  position: "relative",
                  overflow: "hidden",
                  backgroundColor: "#0b0a09",
                }}
              >
                {/* Technical 24px drafting grid + warm bottom CRT phosphor glow */}
                <OgBlueprintGrid width={450} height={304} />
                <div
                  style={{
                    display: "flex",
                    position: "absolute",
                    top: 0,
                    right: 0,
                    bottom: 0,
                    left: 0,
                    backgroundImage:
                      "radial-gradient(ellipse 72% 48% at 50% 98%, rgba(255, 102, 0, 0.16) 0%, transparent 72%)",
                  }}
                />

                {/* Back staggered hardware window (top-right): {CATEGORY} // VIEW-02 */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    position: "absolute",
                    top: "22px",
                    right: backPortrait ? "46px" : "20px",
                    width: `${backWinW}px`,
                    height: `${backImgH + 22}px`,
                    backgroundColor: "#181614",
                    border: "1px solid rgba(245, 240, 230, 0.2)",
                    boxShadow: "5px 5px 0px #060504",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      height: "22px",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0 8px",
                      backgroundColor: "#0b0a09",
                      borderBottom: "1px solid rgba(245, 240, 230, 0.12)",
                      fontSize: "8.5px",
                      letterSpacing: "0.05em",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <div
                        style={{
                          display: "flex",
                          width: "5px",
                          height: "5px",
                          backgroundColor: "rgba(245, 240, 230, 0.3)",
                        }}
                      />
                      <div
                        style={{
                          display: "flex",
                          width: "5px",
                          height: "5px",
                          backgroundColor: "rgba(245, 240, 230, 0.2)",
                        }}
                      />
                      <div
                        style={{
                          display: "flex",
                          width: "5px",
                          height: "5px",
                          backgroundColor: "rgba(255, 102, 0, 0.85)",
                        }}
                      />
                    </div>
                    <span
                      style={{ color: "#a69e92" }}
                    >{`${category.toUpperCase()} // VIEW-02`}</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flex: 1,
                      position: "relative",
                      overflow: "hidden",
                      backgroundColor: "#0b0a09",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvedBackShot.dataUri}
                      alt=""
                      style={{
                        width: "100%",
                        height: backPortrait ? "100%" : `${backImgH}px`,
                        objectFit: "cover",
                        objectPosition: "top",
                        opacity: 0.88,
                      }}
                    />
                  </div>
                </div>

                {/* Front staggered hardware window (bottom-left): VIEW-01 / APP */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    position: "absolute",
                    bottom: frontPortrait ? "0px" : "14px",
                    left: frontPortrait ? "46px" : "20px",
                    width: `${frontWinW}px`,
                    height: `${frontImgH + 22}px`,
                    backgroundColor: "#0b0a09",
                    border: "1px solid rgba(245, 240, 230, 0.28)",
                    borderBottom: frontPortrait ? "none" : "1px solid rgba(245, 240, 230, 0.28)",
                    boxShadow: frontPortrait ? "6px 0px 0px #060504" : "6px 6px 0px #060504",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      height: "22px",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0 8px",
                      backgroundColor: "#181614",
                      borderBottom: "1px solid rgba(245, 240, 230, 0.14)",
                      fontSize: "8.5px",
                      letterSpacing: "0.05em",
                    }}
                  >
                    <span style={{ color: "#ff6600", fontWeight: 600 }}>
                      {frontPortrait ? "APP" : "VIEW-01"}
                    </span>
                    <span style={{ color: "#a69e92" }}>{truncateAtWord(slug, 22)}</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flex: 1,
                      position: "relative",
                      overflow: "hidden",
                      backgroundColor: "#0b0a09",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={frontShot.dataUri}
                      alt={title}
                      style={{
                        width: "100%",
                        height: frontPortrait ? "100%" : `${frontImgH}px`,
                        objectFit: "cover",
                        objectPosition: "top",
                      }}
                    />
                  </div>
                </div>

                {/* Subtle CRT horizontal scanline overlay */}
                <OgScanlineOverlay width={450} height={304} />

                {/* 4 Corner Viewfinder Ticks matching Home ProjectMediaBay */}
                <div
                  style={{
                    display: "flex",
                    position: "absolute",
                    top: "10px",
                    left: "10px",
                    width: "9px",
                    height: "9px",
                    borderTop: "1px solid rgba(245, 240, 230, 0.36)",
                    borderLeft: "1px solid rgba(245, 240, 230, 0.36)",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    position: "absolute",
                    top: "10px",
                    right: "10px",
                    width: "9px",
                    height: "9px",
                    borderTop: "1px solid rgba(245, 240, 230, 0.36)",
                    borderRight: "1px solid rgba(245, 240, 230, 0.36)",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    position: "absolute",
                    bottom: "10px",
                    left: "10px",
                    width: "9px",
                    height: "9px",
                    borderBottom: "1px solid rgba(245, 240, 230, 0.36)",
                    borderLeft: "1px solid rgba(245, 240, 230, 0.36)",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    position: "absolute",
                    bottom: "10px",
                    right: "10px",
                    width: "9px",
                    height: "9px",
                    borderBottom: "1px solid rgba(245, 240, 230, 0.36)",
                    borderRight: "1px solid rgba(245, 240, 230, 0.36)",
                  }}
                />
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flex: 1,
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: "16px",
                  position: "relative",
                  backgroundColor: "#0b0a09",
                  overflow: "hidden",
                }}
              >
                <OgBlueprintGrid width={418} height={302} />
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: "10px",
                      letterSpacing: "0.08em",
                      color: "#ff6600",
                    }}
                  >
                    <span>{`TOPOLOGY // ${category.toUpperCase()} STACK`}</span>
                    <span style={{ color: "#a69e92" }}>VERIFIED SPEC</span>
                  </div>

                  {layers.map((item, idx) => (
                    <div
                      key={item.layer}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "3px",
                        padding: "8px 10px",
                        backgroundColor: "#141210",
                        border:
                          idx === 0
                            ? "1px solid rgba(255, 102, 0, 0.52)"
                            : "1px solid rgba(245, 240, 230, 0.14)",
                      }}
                    >
                      <span
                        style={{ fontSize: "9.5px", color: "#ff6600", letterSpacing: "0.06em" }}
                      >
                        {`L0${idx + 1} · ${item.layer.toUpperCase()}`}
                      </span>
                      <span style={{ fontSize: "11px", color: "#f5f0e6" }}>
                        {truncateAtWord(item.detail, 42)}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderTop: "1px dashed rgba(245, 240, 230, 0.14)",
                    paddingTop: "8px",
                    fontSize: "9.5px",
                    color: "#a69e92",
                  }}
                >
                  <OgSpecBarcode width={76} height={12} />
                  <span>{`${moduleCode} · ${year}`}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Facts Strip (hosts bottom + registration crosshairs right on its top seam) */}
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
          <div style={{ display: "flex", width: "100%", height: "66px" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "12px 24px",
                gap: "4px",
              }}
            >
              <span style={{ fontSize: "10px", color: "#a69e92", letterSpacing: "0.06em" }}>
                {"F-01 // ROLE"}
              </span>
              <span style={{ fontSize: "13px", color: "#f5f0e6" }}>{roleLabel}</span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "12px 24px",
                gap: "4px",
                borderLeft: "1px solid rgba(245, 240, 230, 0.12)",
              }}
            >
              <span style={{ fontSize: "10px", color: "#a69e92", letterSpacing: "0.06em" }}>
                {"F-02 // SCOPE"}
              </span>
              <span style={{ fontSize: "13px", color: "#f5f0e6" }}>
                {truncateAtWord(scopeLabel, 34)}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "12px 24px",
                gap: "4px",
                borderLeft: "1px solid rgba(245, 240, 230, 0.12)",
              }}
            >
              <span style={{ fontSize: "10px", color: "#a69e92", letterSpacing: "0.06em" }}>
                {"F-03 // ARCHIVE URL"}
              </span>
              <span style={{ fontSize: "13px", color: "#ff6600" }}>
                {`bobogeng.com${localizePath(locale, `/projects/${slug}`)}`}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              width: "100%",
              height: "7px",
              borderTop: "1px solid rgba(245, 240, 230, 0.12)",
              borderBottom: "1px solid rgba(245, 240, 230, 0.12)",
            }}
          >
            <OgTickRule width={1114} />
          </div>

          <div
            style={{
              display: "flex",
              height: "36px",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 24px",
              fontSize: "11px",
              color: "#a69e92",
            }}
          >
            <span style={{ color: "#f5f0e6", fontWeight: 600 }}>
              IRSAL FATHI FARHAT, S. KOM. · BOBOGENG.COM
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <OgRegistrationStar size={12} />
              <span>{isId ? "STUDI KASUS REKAYASA" : "ENGINEERING CASE STUDY"}</span>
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
