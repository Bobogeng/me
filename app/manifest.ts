import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SITE_NAME} — Irsal Fathi Farhat`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    background_color: "#0b0a09",
    theme_color: "#11100e",
    categories: ["technology", "developer", "portfolio"],
    icons: [
      {
        src: "/web-app-manifest-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/web-app-manifest-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/web-app-manifest-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/web-app-manifest-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
    screenshots: [
      {
        src: "/images/pwa/screenshot-wide.png",
        sizes: "1280x720",
        type: "image/png",
        form_factor: "wide",
        label: "Bobogeng Swiss-CRT Workstation Desktop View",
      },
      {
        src: "/images/pwa/screenshot-mobile.png",
        sizes: "390x844",
        type: "image/png",
        form_factor: "narrow",
        label: "Bobogeng Mobile Portfolio View",
      },
    ],
    shortcuts: [
      {
        name: "Engineering Notes",
        short_name: "Notes",
        description: "Read production architecture field logs",
        url: "/notes",
        icons: [{ src: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Interactive Resume",
        short_name: "Resume",
        description: "Open printable ATS Curriculum Vitae",
        url: "/resume",
        icons: [{ src: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Workstation /uses",
        short_name: "Uses",
        description: "Browse hardware, editors, and Docker stack",
        url: "/uses",
        icons: [{ src: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "System Status",
        short_name: "Status",
        description: "Check live PostgreSQL, R2 & Resend health",
        url: "/status",
        icons: [{ src: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
