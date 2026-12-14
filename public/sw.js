const STATIC_CACHE = "bobogeng-static-v2";
const PAGES_CACHE = "bobogeng-pages-v2";
const ALLOWED_CACHES = new Set([STATIC_CACHE, PAGES_CACHE]);

const PRECACHE_URLS = [
  "/offline.html",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
];

function isBypassedPath(pathname) {
  return (
    pathname.startsWith("/api/") ||
    pathname === "/api" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/en/admin") ||
    pathname.startsWith("/id/admin") ||
    pathname.startsWith("/monitoring") ||
    pathname.startsWith("/notes/preview/") ||
    pathname.startsWith("/en/notes/preview/") ||
    pathname.startsWith("/id/notes/preview/") ||
    pathname.startsWith("/_next/webpack-hmr") ||
    pathname === "/sw.js"
  );
}

function isStaticAssetPath(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/images/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/web-app-manifest-192x192.png" ||
    pathname === "/web-app-manifest-512x512.png" ||
    pathname === "/apple-icon.png" ||
    pathname === "/favicon.ico"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => undefined)
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !ALLOWED_CACHES.has(key)).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (isBypassedPath(url.pathname)) return;

  // HTML page navigations: network-first, fall back to cached page, then /offline.html
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const cc = response.headers.get("cache-control") || "";
          if (response.ok && response.type === "basic" && !/no-store/i.test(cc)) {
            const copy = response.clone();
            caches.open(PAGES_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offline = await caches.match("/offline.html");
          return (
            offline ||
            new Response("Offline — please check your connection.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        })
    );
    return;
  }

  // Immutable & local static assets: stale-while-revalidate
  if (isStaticAssetPath(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response.ok && response.type === "basic") {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});
