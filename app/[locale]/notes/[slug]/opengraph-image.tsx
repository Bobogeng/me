import { ImageResponse } from "next/og";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getAllNoteSlugs, getNoteBySlug } from "@/lib/content/repository";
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

export const alt = "Engineering Note — Bobogeng (Irsal Fathi Farhat)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const slugs = await getAllNoteSlugs();
  return slugs.map((slug) => ({ slug }));
}

export default async function NoteOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<ImageResponse> {
  const { locale: rawLocale, slug } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const isId = locale === "id";
  const [note, fonts] = await Promise.all([getNoteBySlug(slug), loadOgFonts()]);

  const title = note
    ? pickLocaleText(locale, note.title, note.titleId)
    : locale === "id"
      ? "Catatan Teknis"
      : "Engineering Field Notes";
  const excerpt = note
    ? pickLocaleText(locale, note.excerpt, note.excerptId)
    : "Production architecture breakdowns on Odoo 19 ERP, Flutter Clean Architecture, and self-hosted Linux infrastructure.";
  const category = (note?.category ?? "ENGINEERING").toUpperCase();
  const readingMinutes = note?.readingMinutes ?? 5;
  const tags = (note?.tags ?? ["Next.js 16", "Odoo 19", "Flutter", "PostgreSQL"]).slice(0, 5);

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
              style={{ fontFamily: "Doto", fontWeight: 600, fontSize: "16px", color: "#f5f0e6" }}
            >
              BOBOGENG
            </span>
            <span style={{ color: "#ff6600" }}>{"//"}</span>
            <span style={{ color: "#f5f0e6", fontWeight: 600 }}>
              {isId ? "CH-05 · CATATAN TEKNIS" : "CH-05 · ENGINEERING NOTES"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "14px", color: "#a69e92" }}>
            <span style={{ color: "#ff6600", fontWeight: 600 }}>{category}</span>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <OgMeridianGlobe size={14} />
              <span>{`${readingMinutes} ${isId ? "MNT BACA" : "MIN READ"}`}</span>
            </div>
          </div>
        </div>

        {/* Main CRT Note Viewport */}
        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "space-between",
            position: "relative",
            padding: "36px 40px",
            backgroundColor: "#11100e",
            overflow: "hidden",
          }}
        >
          <OgBayerDotBackdrop width={1114} height={470} variant="home" />

          <div style={{ display: "flex", flexDirection: "column", position: "relative" }}>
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
                style={{ display: "flex", width: "7px", height: "7px", backgroundColor: "#ff6600" }}
              />
              <span>{`FIELD LOG // ${category}`}</span>
            </div>

            <div
              style={{
                display: "flex",
                marginTop: "20px",
                fontFamily: "Doto",
                fontWeight: 600,
                fontSize: "40px",
                lineHeight: 1.12,
                letterSpacing: "-0.02em",
                color: "#f5f0e6",
                maxWidth: "980px",
              }}
            >
              {title}
            </div>

            <div
              style={{
                display: "flex",
                marginTop: "18px",
                fontFamily: "Geist",
                fontWeight: 500,
                fontSize: "18px",
                lineHeight: 1.5,
                color: "#cbc3b6",
                maxWidth: "900px",
              }}
            >
              {excerpt}
            </div>
          </div>

          {/* Tags & Barcode footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              position: "relative",
              marginTop: "20px",
            }}
          >
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {tags.map((tag) => (
                <div
                  key={tag}
                  style={{
                    display: "flex",
                    padding: "6px 12px",
                    backgroundColor: "rgba(11, 10, 9, 0.92)",
                    border: "1px solid rgba(255, 102, 0, 0.42)",
                    color: "#f5f0e6",
                    fontSize: "12px",
                  }}
                >
                  {tag}
                </div>
              ))}
            </div>

            <OgSpecBarcode width={110} height={16} />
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
                {`bobogeng.com${localizePath(locale, `/notes/${slug}`)}`}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <OgRegistrationStar size={12} />
              <span>{"IRSAL FATHI FARHAT · S. KOM."}</span>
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
