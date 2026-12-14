import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const isDev = process.env.NODE_ENV !== "production";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://media.bobogeng.com",
  "font-src 'self' data:",
  "connect-src 'self' https://api.pwnedpasswords.com https://cloudflareinsights.com https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io",
  "worker-src 'self' blob:",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const OG_CACHE_HEADERS = [
  {
    key: "Cache-Control",
    value: "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
  },
  {
    key: "Cross-Origin-Resource-Policy",
    value: "cross-origin",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.bobogeng.com",
      },
    ],
  },
  outputFileTracingIncludes: {
    "/[locale]/opengraph-image": ["./lib/og-fonts/**/*"],
    "/[locale]/twitter-image": ["./lib/og-fonts/**/*"],
    "/[locale]/resume/opengraph-image": ["./lib/og-fonts/**/*"],
    "/[locale]/resume/twitter-image": ["./lib/og-fonts/**/*"],
    "/[locale]/projects/[slug]/opengraph-image": ["./lib/og-fonts/**/*", "./public/images/**/*"],
    "/[locale]/projects/[slug]/twitter-image": ["./lib/og-fonts/**/*", "./public/images/**/*"],
    "/[locale]/notes/[slug]/opengraph-image": ["./lib/og-fonts/**/*"],
    "/[locale]/notes/[slug]/twitter-image": ["./lib/og-fonts/**/*"],
    "/[locale]/uses/opengraph-image": ["./lib/og-fonts/**/*"],
    "/[locale]/uses/twitter-image": ["./lib/og-fonts/**/*"],
    "/[locale]/status/opengraph-image": ["./lib/og-fonts/**/*"],
    "/[locale]/status/twitter-image": ["./lib/og-fonts/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: CONTENT_SECURITY_POLICY,
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "same-site",
          },
        ],
      },
      {
        source: "/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/resume/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/resume/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/resume/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/resume/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/projects/:slug/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/projects/:slug/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/projects/:slug/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/projects/:slug/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/notes/:slug/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/notes/:slug/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/notes/:slug/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/notes/:slug/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/uses/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/uses/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/uses/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/uses/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/status/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/status/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/status/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/:locale(en|id)/status/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "cross-origin",
          },
        ],
      },
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "cross-origin",
          },
        ],
      },
      {
        source: "/cv/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "same-origin",
          },
          {
            key: "Cache-Control",
            value: "no-store, max-age=0",
          },
        ],
      },
      {
        source: "/:locale(en|id)/admin/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "same-origin",
          },
          {
            key: "Cache-Control",
            value: "no-store, max-age=0",
          },
        ],
      },
      {
        source: "/api/admin/:path*",
        headers: [
          {
            key: "Cross-Origin-Resource-Policy",
            value: "same-origin",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Cache-Control",
            value: "no-store, max-age=0",
          },
        ],
      },
    ];
  },
};

export default withSentryConfig(withNextIntl(nextConfig), {
  org: "personal-fhm",
  project: "me",

  authToken: process.env.SENTRY_AUTH_TOKEN,

  widenClientFileUpload: true,

  tunnelRoute: "/monitoring",

  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeReplayIframe: true,
    excludeReplayShadowDom: true,
    excludeReplayWorker: true,
  },

  silent: !process.env.CI,
});
