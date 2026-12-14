import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");

test("PWA manifest exposes any + maskable icons, standalone mode, scope, and app shortcuts", () => {
  const manifestSrc = fs.readFileSync(path.join(ROOT, "app/manifest.ts"), "utf8");
  assert.match(manifestSrc, /display:\s*"standalone"/);
  assert.match(manifestSrc, /scope:\s*"\/"/);
  assert.match(manifestSrc, /id:\s*"\/"/);
  assert.match(manifestSrc, /purpose:\s*"any"/);
  assert.match(manifestSrc, /purpose:\s*"maskable"/);
  assert.match(manifestSrc, /screenshots:/);
  assert.match(manifestSrc, /form_factor:\s*"wide"/);
  assert.match(manifestSrc, /form_factor:\s*"narrow"/);
  assert.match(manifestSrc, /shortcuts:/);

  for (const asset of [
    "public/web-app-manifest-192x192.png",
    "public/web-app-manifest-512x512.png",
    "public/apple-icon.png",
    "public/images/pwa/screenshot-wide.png",
    "public/images/pwa/screenshot-mobile.png",
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, asset)), `Required PWA asset missing: ${asset}`);
  }
});

test("PWA service worker exists and strictly bypasses /admin, /api, /monitoring, and draft previews", () => {
  const swPath = path.join(ROOT, "public/sw.js");
  assert.ok(fs.existsSync(swPath), "public/sw.js must exist");
  const sw = fs.readFileSync(swPath, "utf8");

  assert.match(sw, /pathname\.startsWith\("\/api\/"\)/, "SW must bypass /api/");
  assert.match(sw, /pathname\.startsWith\("\/admin"\)/, "SW must bypass /admin");
  assert.match(sw, /pathname\.startsWith\("\/id\/admin"\)/, "SW must bypass /id/admin");
  assert.match(sw, /pathname\.startsWith\("\/monitoring"\)/, "SW must bypass /monitoring");
  assert.match(sw, /pathname\.startsWith\("\/notes\/preview\/"\)/, "SW must bypass draft previews");
  assert.match(sw, /request\.method !== "GET"/, "SW must only handle GET requests");
  assert.match(sw, /SKIP_WAITING/, "SW must listen for SKIP_WAITING update handoff");
  assert.match(sw, /\/offline\.html/, "SW must precache and fall back to /offline.html");
});

test("PWA offline fallback page exists and is self-contained without external network requests", () => {
  const offlinePath = path.join(ROOT, "public/offline.html");
  assert.ok(fs.existsSync(offlinePath), "public/offline.html must exist");
  const html = fs.readFileSync(offlinePath, "utf8");

  assert.match(html, /<!doctype html>/i);
  assert.match(html, /offline/i);
  assert.ok(
    !/https?:\/\/[^"'\s]*\.(js|css)/i.test(html),
    "offline.html must not depend on external CSS/JS"
  );
});
