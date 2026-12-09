import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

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
];

const nextConfig: NextConfig = {
  output: "standalone",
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
    "/opengraph-image": ["./lib/og-fonts/**/*"],
    "/twitter-image": ["./lib/og-fonts/**/*"],
    "/resume/opengraph-image": ["./lib/og-fonts/**/*"],
    "/resume/twitter-image": ["./lib/og-fonts/**/*"],
    "/projects/[slug]/opengraph-image": ["./lib/og-fonts/**/*", "./public/images/**/*"],
    "/projects/[slug]/twitter-image": ["./lib/og-fonts/**/*", "./public/images/**/*"],
    "/notes/[slug]/opengraph-image": ["./lib/og-fonts/**/*"],
    "/notes/[slug]/twitter-image": ["./lib/og-fonts/**/*"],
    "/uses/opengraph-image": ["./lib/og-fonts/**/*"],
    "/uses/twitter-image": ["./lib/og-fonts/**/*"],
    "/status/opengraph-image": ["./lib/og-fonts/**/*"],
    "/status/twitter-image": ["./lib/og-fonts/**/*"],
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
        ],
      },
      {
        source: "/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/resume/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/resume/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/projects/:slug/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/projects/:slug/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/notes/:slug/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/notes/:slug/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/uses/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/uses/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/status/opengraph-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/status/twitter-image",
        headers: OG_CACHE_HEADERS,
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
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
        source: "/admin/:path*",
        headers: [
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
      {
        source: "/api/admin/:path*",
        headers: [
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

export default withSentryConfig(nextConfig, {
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
