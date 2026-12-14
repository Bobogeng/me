import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const BASE_URL = (process.env.E2E_BASE_URL || "http://127.0.0.1:3099").replace(/\/+$/, "");

function findChromeBinary() {
  const envPath = process.env.CHROME_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : process.platform === "darwin"
        ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
        : [
            "/usr/bin/google-chrome",
            "/usr/bin/google-chrome-stable",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
          ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(
    "Chrome/Chromium binary not found. Set CHROME_PATH env var or install google-chrome."
  );
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      server.close(() => resolve(port));
    });
    server.on("error", reject);
  });
}

async function sleep(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function waitForCdpTarget(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((item) => item.type === "page" && item.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // Chrome still booting
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for Chrome DevTools target on port ${port}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve(), { once: true });
      this.ws.addEventListener("error", (err) => reject(err), { once: true });
    });

    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method} failed: ${msg.error.message}`));
          } else {
            entry.resolve(msg.result);
          }
        }
      } else if (msg.method) {
        const cbs = this.listeners.get(msg.method);
        if (cbs) {
          for (const cb of cbs) cb(msg.params);
        }
      }
    });
  }

  on(method, cb) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(cb);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        `Runtime eval error: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`
      );
    }
    return res.result?.value;
  }

  async navigate(url) {
    const loadPromise = new Promise((resolve) => {
      const handler = () => {
        const list = this.listeners.get("Page.loadEventFired") || [];
        const idx = list.indexOf(handler);
        if (idx >= 0) list.splice(idx, 1);
        resolve();
      };
      this.on("Page.loadEventFired", handler);
    });
    await this.send("Page.navigate", { url });
    await Promise.race([loadPromise, sleep(15000)]);
    await sleep(600);
  }

  async waitForCondition(expression, timeoutMs = 6000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const ok = await this.eval(`Boolean(${expression})`);
      if (ok) return;
      await sleep(100);
    }
    throw new Error(`Timed out waiting for condition: ${expression}`);
  }

  async waitForSelector(selector, timeoutMs = 5000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const found = await this.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      if (found) return;
      await sleep(100);
    }
    throw new Error(`Timed out waiting for selector: ${selector}`);
  }

  async clickCenter(selector) {
    await this.waitForSelector(selector, 5000);
    const rect = await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      el.scrollIntoView({ block: "center", behavior: "instant" });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    assert.ok(rect, `Element not found for click: ${selector}`);
    await sleep(100);
    await this.send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: rect.x,
      y: rect.y,
      button: "left",
      clickCount: 1,
    });
    await this.send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: rect.x,
      y: rect.y,
      button: "left",
      clickCount: 1,
    });
    await sleep(250);
  }

  async pressKey(key, code = key) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", key, code });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", key, code });
    await sleep(150);
  }

  async setViewport(width, height, mobile = false) {
    await this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
    });
    await sleep(200);
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
  }
}

async function runHttpChecks() {
  console.log(`==> [HTTP] Verifying core endpoints on ${BASE_URL}`);

  const enHeaders = { "Accept-Language": "en-US,en;q=0.9" };

  const home = await fetch(`${BASE_URL}/`, { headers: enHeaders });
  assert.equal(home.status, 200, "GET / must return 200");
  assert.equal(
    home.headers.get("x-powered-by"),
    null,
    "GET / must not expose X-Powered-By framework fingerprint"
  );
  assert.equal(
    home.headers.get("cross-origin-opener-policy"),
    "same-origin",
    "GET / must send Cross-Origin-Opener-Policy: same-origin"
  );
  assert.equal(
    home.headers.get("cross-origin-resource-policy"),
    "same-site",
    "GET / must send Cross-Origin-Resource-Policy: same-site"
  );
  assert.equal(home.headers.get("x-content-type-options"), "nosniff");
  assert.ok(home.headers.get("content-security-policy"), "GET / must send CSP header");
  const homeHtml = await home.text();
  assert.match(homeHtml, /<html[^>]+lang="en"/i, "GET / must SSR <html lang=\"en\">");
  assert.match(homeHtml, /Bobogeng/i);
  assert.match(homeHtml, /hrefLang="id"|hreflang="id"/i, "GET / must expose hreflang=id alternate");
  assert.match(
    homeHtml,
    /hrefLang="x-default"|hreflang="x-default"/i,
    "GET / must expose hreflang=x-default alternate"
  );

  // Verify SSR Indonesian route at /id without client hydration flash
  const homeId = await fetch(`${BASE_URL}/id`, { headers: enHeaders });
  assert.equal(homeId.status, 200, "GET /id must return 200");
  const homeIdHtml = await homeId.text();
  assert.match(homeIdHtml, /<html[^>]+lang="id"/i, "GET /id must SSR <html lang=\"id\">");
  assert.match(homeIdHtml, /Perangkat Lunak End-to-End/i, "GET /id must SSR Indonesian copy");
  assert.match(homeIdHtml, /MATRIKS KARIER/i, "GET /id must SSR localized Career Matrix header");
  assert.match(homeIdHtml, /Merancang Rakit/i, "GET /id must SSR localized Indonesian career highlights");
  assert.match(homeIdHtml, /hrefLang="en"|hreflang="en"/i, "GET /id must expose hreflang=en alternate");

  const projNonFlagshipId = await fetch(`${BASE_URL}/id/projects/kompetisiku-platform`, {
    headers: enHeaders,
  });
  assert.equal(
    projNonFlagshipId.status,
    200,
    "GET /id/projects/kompetisiku-platform must return 200"
  );
  assert.match(
    await projNonFlagshipId.text(),
    /Fullstack Engineer &amp; Desainer UI\/UX|Fullstack Engineer & Desainer UI\/UX/i,
    "Non-flagship Indonesian project must SSR localized roleId"
  );

  // Verify proxy.ts Accept-Language negotiation for new Indonesian visitors on /
  const negotiated = await fetch(`${BASE_URL}/`, {
    headers: { "Accept-Language": "id-ID,id;q=0.9,en;q=0.5" },
    redirect: "manual",
  });
  assert.ok(
    negotiated.status === 307 || negotiated.status === 302,
    `GET / with Accept-Language: id must redirect to /id (got ${negotiated.status})`
  );
  assert.match(
    negotiated.headers.get("location") || "",
    /\/id(?:$|\?)/,
    "Accept-Language: id redirect must target /id"
  );

  const notes = await fetch(`${BASE_URL}/notes`, { headers: enHeaders });
  assert.equal(notes.status, 200, "GET /notes must return 200");
  const notesHtml = await notes.text();
  assert.match(notesHtml, /\/rss\.xml/, "/notes should link to /rss.xml");

  const noteDetail = await fetch(`${BASE_URL}/notes/odoo-19-multi-branch-automotive-erp`, {
    headers: enHeaders,
  });
  assert.equal(noteDetail.status, 200, "GET /notes/[slug] must return 200");

  const noteDetailId = await fetch(`${BASE_URL}/id/notes/odoo-19-multi-branch-automotive-erp`, {
    headers: enHeaders,
  });
  assert.equal(noteDetailId.status, 200, "GET /id/notes/[slug] must return 200");
  const noteDetailIdHtml = await noteDetailId.text();
  assert.match(noteDetailIdHtml, /<html[^>]+lang="id"/i);
  assert.match(noteDetailIdHtml, /Merancang 26\+ Modul Kustom Odoo 19/i);

  const resume = await fetch(`${BASE_URL}/resume`, { headers: enHeaders });
  assert.equal(resume.status, 200, "GET /resume must return 200");

  const resumeId = await fetch(`${BASE_URL}/id/resume`, { headers: enHeaders });
  assert.equal(resumeId.status, 200, "GET /id/resume must return 200");
  assert.match(await resumeId.text(), /Ringkasan Profesional/);

  const rss = await fetch(`${BASE_URL}/rss.xml`);
  assert.equal(rss.status, 200, "GET /rss.xml must return 200");
  assert.match(rss.headers.get("content-type") || "", /application\/rss\+xml/i);
  const rssXml = await rss.text();
  assert.match(rssXml, /<rss version="2\.0"/);
  assert.match(rssXml, /<language>en-us<\/language>/i);
  assert.match(rssXml, /<item>/);
  assert.match(rssXml, /odoo-19-multi-branch-automotive-erp/);
  assert.match(rssXml, /tauri-2-rust-multi-account-desktop-switcher/);
  assert.match(rssXml, /unity-6-urp-webgl-action-roguelike-optimization/);

  const rssId = await fetch(`${BASE_URL}/id/rss.xml`);
  assert.equal(rssId.status, 200, "GET /id/rss.xml must return 200");
  assert.match(rssId.headers.get("content-type") || "", /application\/rss\+xml/i);
  const rssIdXml = await rssId.text();
  assert.match(rssIdXml, /<language>id-id<\/language>/i);
  assert.match(rssIdXml, /Catatan Teknis/i);
  assert.match(rssIdXml, /\/id\/notes\/odoo-19-multi-branch-automotive-erp/);

  // Draft preview route must strictly reject missing or tampered tokens (404, never leaks drafts)
  const previewUnauth = await fetch(
    `${BASE_URL}/notes/preview/odoo-19-multi-branch-automotive-erp`,
    { headers: enHeaders }
  );
  assert.equal(
    previewUnauth.status,
    404,
    `Unauthenticated /notes/preview/[slug] without valid token must return 404 (got ${previewUnauth.status})`
  );

  // First-party Note Engagement telemetry API
  const engagementRes = await fetch(
    `${BASE_URL}/api/notes/odoo-19-multi-branch-automotive-erp/engagement`
  );
  assert.equal(engagementRes.status, 200, "GET /api/notes/[slug]/engagement must return 200");
  const engagementJson = await engagementRes.json();
  assert.equal(engagementJson.ok, true, "Engagement API must return ok: true");
  assert.equal(typeof engagementJson.views, "number", "Engagement API must return numeric views");
  assert.equal(
    typeof engagementJson.helpfulCount,
    "number",
    "Engagement API must return numeric helpfulCount"
  );

  // Engineering Notes double opt-in subscription & scheduled-publish cron guards
  const badSub = await fetch(`${BASE_URL}/api/notes/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "not-a-valid-email", locale: "en" }),
  });
  assert.equal(badSub.status, 400, "POST /api/notes/subscribe with invalid email must return 400");

  const badConfirm = await fetch(`${BASE_URL}/api/notes/subscribe/confirm?token=invalid-token`, {
    redirect: "manual",
  });
  assert.ok(
    badConfirm.status === 307 || badConfirm.status === 302,
    `GET /api/notes/subscribe/confirm with bad token must redirect (got ${badConfirm.status})`
  );
  assert.match(
    badConfirm.headers.get("location") || "",
    /subscribe_error=invalid/,
    "Bad confirmation token redirect must include subscribe_error=invalid"
  );

  const unauthCron = await fetch(`${BASE_URL}/api/cron/publish-scheduled`, { method: "POST" });
  assert.equal(
    unauthCron.status,
    401,
    `Unauthenticated POST /api/cron/publish-scheduled must return 401 (got ${unauthCron.status})`
  );

  for (const adminPostPath of [
    "/api/admin/inquiries/reply",
    "/api/admin/email/test",
    "/api/admin/notes/notify",
  ]) {
    const res = await fetch(`${BASE_URL}${adminPostPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL },
      body: JSON.stringify({}),
    });
    assert.equal(
      res.status,
      401,
      `Unauthenticated POST ${adminPostPath} must return 401 (got ${res.status})`
    );
  }

  const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200, "GET /sitemap.xml must return 200");
  const sitemapXml = await sitemapRes.text();
  assert.match(sitemapXml, /hreflang="id"/i, "sitemap.xml must emit hreflang=id alternates");
  assert.match(sitemapXml, /\/id\/notes\//, "sitemap.xml must include /id/notes/ alternates");
  assert.match(
    sitemapXml,
    /<image:image>\s*<image:loc>https:\/\//i,
    "sitemap.xml must emit image sitemap entries for project screenshots"
  );

  const uses = await fetch(`${BASE_URL}/uses`, { headers: enHeaders });
  assert.equal(uses.status, 200, "GET /uses must return 200");
  const usesHtml = await uses.text();
  assert.match(usesHtml, /Claude Switcher/);

  const statusPage = await fetch(`${BASE_URL}/status`, { headers: enHeaders });
  assert.equal(statusPage.status, 200, "GET /status must return 200");

  const statusApi = await fetch(`${BASE_URL}/api/status`);
  assert.equal(statusApi.status, 200, "GET /api/status must return 200");
  const statusJson = await statusApi.json();
  assert.equal(statusJson.ok, true, "/api/status must report ok: true");
  assert.ok(statusJson.catalog?.projects >= 20, "catalog.projects must be >= 20");
  assert.ok(statusJson.catalog?.notes >= 5, "catalog.notes must be >= 5");
  assert.ok(
    statusJson.services?.emailAutoReply?.status === "operational" ||
      statusJson.services?.emailAutoReply?.status === "standby",
    "/api/status must expose services.emailAutoReply status"
  );

  const cv = await fetch(`${BASE_URL}/api/cv`);
  assert.equal(cv.status, 200, "GET /api/cv must return 200");
  assert.match(cv.headers.get("content-type") || "", /application\/pdf/i);
  const cvBytes = new Uint8Array(await cv.arrayBuffer());
  const magic = Buffer.from(cvBytes.slice(0, 5)).toString("ascii");
  assert.equal(magic, "%PDF-", "/api/cv must return valid PDF magic bytes");

  const cvId = await fetch(`${BASE_URL}/api/cv?lang=id`);
  assert.equal(cvId.status, 200, "GET /api/cv?lang=id must return 200");
  assert.match(cvId.headers.get("content-type") || "", /application\/pdf/i);
  assert.match(cvId.headers.get("content-disposition") || "", /Irsal-Fathi-Farhat-CV-2026-ID\.pdf/);
  const cvIdBytes = new Uint8Array(await cvId.arrayBuffer());
  assert.equal(
    Buffer.from(cvIdBytes.slice(0, 5)).toString("ascii"),
    "%PDF-",
    "/api/cv?lang=id must return valid PDF magic bytes"
  );

  for (const ogPath of [
    "/opengraph-image",
    "/id/opengraph-image",
    "/resume/opengraph-image",
    "/id/resume/opengraph-image",
    "/uses/opengraph-image",
    "/id/uses/opengraph-image",
    "/status/opengraph-image",
    "/id/status/opengraph-image",
    "/id/projects/mflash-odoo-19-erp/opengraph-image",
  ]) {
    const ogRes = await fetch(`${BASE_URL}${ogPath}`, {
      headers: { "Accept-Language": "id-ID,id;q=0.9" },
      redirect: "manual",
    });
    assert.equal(ogRes.status, 200, `GET ${ogPath} must return 200 without locale redirect`);
    assert.match(ogRes.headers.get("content-type") || "", /image\/png/i);
    const ogBuf = new Uint8Array(await ogRes.arrayBuffer());
    assert.ok(ogBuf.length > 10000, `${ogPath} PNG size unexpectedly small: ${ogBuf.length}`);
  }

  const robots = await fetch(`${BASE_URL}/robots.txt`);
  assert.equal(robots.status, 200, "GET /robots.txt must return 200");
  const robotsText = await robots.text();
  assert.match(robotsText, /Sitemap:/i);
  assert.ok(
    !/Content-Signal:/i.test(robotsText),
    "robots.txt must not include non-standard Content-Signal directive"
  );

  const llms = await fetch(`${BASE_URL}/llms.txt`);
  assert.equal(llms.status, 200, "GET /llms.txt must return 200");
  assert.match(llms.headers.get("content-type") || "", /text\/plain/i);
  const llmsText = await llms.text();
  assert.match(llmsText, /\/rss\.xml/);
  assert.match(llmsText, /\/id\/rss\.xml/);
  assert.match(llmsText, /\/llms-full\.txt/);
  assert.match(llmsText, /\/uses/);
  assert.match(llmsText, /\/status/);
  assert.match(llmsText, /Interactive Architecture Blueprints \(8 Systems\)/);

  const llmsFull = await fetch(`${BASE_URL}/llms-full.txt`);
  assert.equal(llmsFull.status, 200, "GET /llms-full.txt must return 200");
  assert.match(llmsFull.headers.get("content-type") || "", /text\/plain/i);
  const llmsFullText = await llmsFull.text();
  assert.match(llmsFullText, /Detailed Architecture Blueprint Specifications/);
  assert.match(llmsFullText, /Full Engineering Notes Archive/);

  // PWA Manifest, Service Worker & Offline Fallback checks
  const manifestRes = await fetch(`${BASE_URL}/manifest.webmanifest`);
  assert.equal(manifestRes.status, 200, "GET /manifest.webmanifest must return 200");
  const manifestJson = await manifestRes.json();
  assert.equal(manifestJson.display, "standalone", "Manifest display must be standalone");
  assert.ok(
    Array.isArray(manifestJson.icons) &&
      manifestJson.icons.some((i) => i.sizes === "192x192" && i.purpose === "any") &&
      manifestJson.icons.some((i) => i.sizes === "512x512" && i.purpose === "any") &&
      manifestJson.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"),
    "Manifest must expose both 'any' and 'maskable' 192/512 PNG icons for Chrome/Android PWA installability"
  );
  assert.ok(
    Array.isArray(manifestJson.shortcuts) && manifestJson.shortcuts.length >= 3,
    "Manifest must expose PWA app shortcuts"
  );
  assert.ok(
    Array.isArray(manifestJson.screenshots) &&
      manifestJson.screenshots.some((s) => s.form_factor === "wide") &&
      manifestJson.screenshots.some((s) => s.form_factor === "narrow"),
    "Manifest must expose both wide and narrow PWA screenshots for Richer Install UI"
  );
  for (const shot of manifestJson.screenshots) {
    const shotRes = await fetch(`${BASE_URL}${shot.src}`);
    assert.equal(shotRes.status, 200, `PWA screenshot ${shot.src} must return 200`);
    assert.match(shotRes.headers.get("content-type") || "", /image\/png/i);
  }

  const swRes = await fetch(`${BASE_URL}/sw.js`);
  assert.equal(swRes.status, 200, "GET /sw.js must return 200");
  assert.match(
    swRes.headers.get("content-type") || "",
    /javascript/i,
    "/sw.js must serve JavaScript Content-Type"
  );
  assert.match(
    swRes.headers.get("cache-control") || "",
    /no-cache/i,
    "/sw.js must disable browser caching so SW updates roll out cleanly"
  );
  assert.equal(
    swRes.headers.get("service-worker-allowed"),
    "/",
    "/sw.js must expose Service-Worker-Allowed: /"
  );

  const offlineRes = await fetch(`${BASE_URL}/offline.html`);
  assert.equal(offlineRes.status, 200, "GET /offline.html must return 200");
  assert.match(await offlineRes.text(), /offline/i);

  for (const bcPath of [
    "/notes",
    "/notes/odoo-19-multi-branch-automotive-erp",
    "/resume",
    "/uses",
    "/status",
  ]) {
    const bcRes = await fetch(`${BASE_URL}${bcPath}`, { headers: enHeaders });
    assert.equal(bcRes.status, 200, `GET ${bcPath} must return 200`);
    assert.match(
      await bcRes.text(),
      /"@type":"BreadcrumbList"/,
      `${bcPath} must emit Schema.org BreadcrumbList JSON-LD`
    );
  }

  for (const adminPath of [
    "/admin",
    "/admin/projects",
    "/admin/notes",
    "/admin/subscribers",
    "/admin/inquiries",
    "/admin/careers/new",
    "/admin/media",
    "/admin/revisions",
    "/admin/security",
  ]) {
    const adminRes = await fetch(`${BASE_URL}${adminPath}`, {
      headers: enHeaders,
      redirect: "manual",
    });
    assert.ok(
      adminRes.status === 307 || adminRes.status === 302 || adminRes.status === 303,
      `Unauthenticated GET ${adminPath} must redirect to /admin/login (got ${adminRes.status})`
    );
    assert.match(
      adminRes.headers.get("location") || "",
      /\/admin\/login/,
      `Unauthenticated ${adminPath} redirect location must target /admin/login`
    );
  }

  for (const idAdminPath of [
    "/id/admin",
    "/id/admin/projects",
    "/id/admin/subscribers",
    "/id/admin/revisions",
  ]) {
    const idAdminRes = await fetch(`${BASE_URL}${idAdminPath}`, {
      headers: enHeaders,
      redirect: "manual",
    });
    assert.ok(
      idAdminRes.status === 307 || idAdminRes.status === 302 || idAdminRes.status === 303,
      `Unauthenticated GET ${idAdminPath} must redirect to /id/admin/login (got ${idAdminRes.status})`
    );
    assert.match(
      idAdminRes.headers.get("location") || "",
      /\/id\/admin\/login/,
      `Unauthenticated ${idAdminPath} redirect location must target /id/admin/login`
    );
  }

  for (const adminGetPath of [
    "/api/admin/subscribers",
    "/api/admin/export?entity=subscribers&format=csv",
  ]) {
    const res = await fetch(`${BASE_URL}${adminGetPath}`);
    assert.equal(
      res.status,
      401,
      `Unauthenticated GET ${adminGetPath} must return 401 (got ${res.status})`
    );
  }

  const adminLoginId = await fetch(`${BASE_URL}/id/admin/login`, { headers: enHeaders });
  assert.equal(adminLoginId.status, 200, "GET /id/admin/login must return 200");
  assert.equal(
    (adminLoginId.headers.get("x-frame-options") || "").toUpperCase(),
    "DENY",
    "/id/admin/login must set X-Frame-Options: DENY"
  );
  assert.match(
    adminLoginId.headers.get("cache-control") || "",
    /no-store/i,
    "/id/admin/login must set Cache-Control: no-store"
  );
  const adminLoginIdHtml = await adminLoginId.text();
  assert.match(adminLoginIdHtml, /<html[^>]+lang="id"/i);
  assert.match(adminLoginIdHtml, /Akses Konsol Admin/i);

  console.log(
    "    ✓ All HTTP routes, SSR EN/ID, Accept-Language negotiation, hreflang, sitemap, OG PNG & /admin + /id/admin guards passed."
  );
}

async function runBrowserChecks() {
  const chromeBin = findChromeBinary();
  const port = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "bobogeng-e2e-"));
  const consoleErrors = [];
  const runtimeExceptions = [];

  console.log(`==> [E2E] Launching headless Chrome (${path.basename(chromeBin)}) on CDP :${port}`);
  const chrome = spawn(
    chromeBin,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--disable-extensions",
      "--no-first-run",
      "--no-default-browser-check",
      "--lang=en-US",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let cdp = null;
  try {
    const wsUrl = await waitForCdpTarget(port);
    cdp = new CdpClient(wsUrl);
    await cdp.connect();

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.setViewport(1440, 900, false);

    cdp.on("Runtime.exceptionThrown", (params) => {
      const msg =
        params.exceptionDetails?.exception?.description ||
        params.exceptionDetails?.text ||
        "Unknown runtime exception";
      runtimeExceptions.push(msg);
    });
    cdp.on("Runtime.consoleAPICalled", (params) => {
      if (params.type === "error") {
        const text = (params.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
        if (!/cloudflareinsights|cdn-cgi/i.test(text)) {
          consoleErrors.push(text);
        }
      }
    });

    // 1. Desktop Homepage + EN/ID bilingual switch
    await cdp.navigate(`${BASE_URL}/`);
    await sleep(950);

    const desktopState = await cdp.eval(`({
      lang: document.documentElement.lang,
      nativeSelects: document.querySelectorAll("select").length,
      nativeCheckboxes: document.querySelectorAll('input[type="checkbox"]').length,
      bodyText: document.body.innerText
    })`);
    assert.equal(desktopState.nativeSelects, 0, "Zero native <select> elements allowed");
    assert.equal(desktopState.nativeCheckboxes, 0, "Zero native checkboxes allowed");
    assert.match(desktopState.bodyText, /End-to-End Software/);

    // Verify PWA Service Worker registers cleanly on root scope
    const swRegistered = await cdp.eval(`(async () => {
      if (!("serviceWorker" in navigator)) return false;
      try {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((r) => setTimeout(() => r(null), 5000))
        ]);
        return Boolean(reg && reg.scope && reg.scope.endsWith("/"));
      } catch {
        return false;
      }
    })()`);
    assert.equal(swRegistered, true, "PWA Service Worker must register cleanly at root scope '/'");
    console.log("    ✓ PWA manifest, /offline.html & root Service Worker registration verified.");

    // Verify ⌘ K shortcut keycap spacing + direct #contact anchor jump from fresh #top
    const kbdGap = await cdp.eval(`(() => {
      const kbd = document.querySelector('[data-testid="navbar-kbd-shortcut"]');
      if (!kbd) return -1;
      const spans = kbd.querySelectorAll("span");
      if (spans.length < 2) return -1;
      const r1 = spans[0].getBoundingClientRect();
      const r2 = spans[1].getBoundingClientRect();
      return Math.round((r2.left - r1.right) * 10) / 10;
    })()`);
    assert.ok(kbdGap >= 2, `Navbar ⌘ K keycap glyphs must have >= 2px gap (got ${kbdGap}px)`);

    await cdp.clickCenter('header nav a[href*="#contact"]');
    await cdp.waitForCondition(
      `(() => {
        const el = document.getElementById("contact");
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
        return rect.top < window.innerHeight && rect.bottom > 0 && (rect.top <= 140 || atBottom);
      })()`,
      4000
    );
    await cdp.eval(`window.scrollTo({ top: 0, behavior: "instant" })`);
    await sleep(150);
    console.log(
      `    ✓ Navbar ⌘ K spacing (${kbdGap}px gap) & direct #top -> #contact anchor jump verified.`
    );

    // Switch to Bahasa Indonesia via LocaleToggle -> URL navigates to /id
    await cdp.clickCenter('button[aria-label="Ganti bahasa ke Indonesia"]');
    await cdp.waitForCondition(
      `document.documentElement.lang === "id" && window.location.pathname === "/id"`,
      6000
    );
    const idState = await cdp.eval(`(() => {
      const proj = document.getElementById("projects");
      if (proj) proj.scrollIntoView({ behavior: "instant" });
      return {
        lang: document.documentElement.lang,
        pathname: window.location.pathname,
        bodyText: document.body.textContent || ""
      };
    })()`);
    assert.equal(idState.lang, "id", "Document lang must switch to 'id'");
    assert.equal(idState.pathname, "/id", "URL pathname must update to /id");
    assert.match(idState.bodyText, /Perangkat Lunak End-to-End/);
    assert.match(idState.bodyText, /Saya membangun sistem web produksi/i);
    assert.match(idState.bodyText, /Lima tahun merilis aplikasi HRIS/i);
    assert.match(idState.bodyText, /SPEC-01 \/\/ PROFIL SISTEM/i);
    assert.match(idState.bodyText, /Stack inti/i);
    assert.match(idState.bodyText, /Infrastruktur/i);
    assert.match(idState.bodyText, /Aplikasi employee self-service Flutter/i);
    assert.match(idState.bodyText, /Mendirikan dan memimpin studio rekayasa/i);
    console.log(
      "    ✓ Bilingual EN <-> ID URL routing (/ <-> /id) verified across Hero, About, Projects & Careers."
    );

    // Switch back to EN -> URL returns to /
    await cdp.eval(`window.scrollTo(0, 0)`);
    await cdp.clickCenter('button[aria-label="Switch language to English"]');
    await cdp.waitForCondition(
      `document.documentElement.lang === "en" && window.location.pathname === "/"`,
      6000
    );
    const backLang = await cdp.eval(`document.documentElement.lang`);
    assert.equal(backLang, "en");

    // Verify Hero rolling numbers settled cleanly without staying stuck at 0
    await cdp.waitForCondition(
      `(() => {
        const nodes = Array.from(document.querySelectorAll('#top [data-rolling-number="true"]'));
        return nodes.length >= 4 && nodes.every((el) => el.getAttribute("data-rolling-state") === "settled");
      })()`,
      4000
    );
    const rollingStats = await cdp.eval(`Array.from(
      document.querySelectorAll('#top [data-rolling-number="true"]')
    ).map((el) => ({
      value: el.getAttribute("data-rolling-value"),
      state: el.getAttribute("data-rolling-state")
    }))`);
    assert.ok(rollingStats.length >= 4, `Expected >= 4 Hero rolling stats, got ${rollingStats.length}`);
    for (const stat of rollingStats) {
      assert.equal(stat.state, "settled", `Hero rolling stat ${stat.value} must settle`);
    }
    console.log(
      `    ✓ Hero rolling odometer numbers verified (${rollingStats.map((s) => s.value).join(", ")}).`
    );

    // 2. Project Brief Modal + Auto-Upgraded Searchable RetroCombobox Popover (>= 6 options)
    await cdp.eval(`window.dispatchEvent(new CustomEvent("bobogeng:open-inquiry"))`);
    await cdp.waitForSelector("#inq-type", 6000);
    await cdp.clickCenter("#inq-type");
    await cdp.waitForSelector('[role="listbox"]', 4000);
    const selectState = await cdp.eval(`({
      isCombobox: document.querySelector("#inq-type")?.getAttribute("data-combobox-trigger") === "true",
      hasSearchInput: Boolean(document.querySelector('input[role="combobox"]')),
      listboxCount: document.querySelectorAll('[role="listbox"]').length,
      optionCount: document.querySelectorAll('[role="listbox"] [role="option"]').length,
      nativeSelects: document.querySelectorAll("select").length
    })`);
    assert.equal(selectState.nativeSelects, 0, "Inquiry modal must have zero native <select>");
    assert.equal(selectState.isCombobox, true, "6-option RetroSelect must auto-upgrade to RetroCombobox");
    assert.equal(
      selectState.hasSearchInput,
      true,
      "RetroCombobox popup must expose input[role=combobox] search input"
    );
    assert.equal(selectState.listboxCount, 1, "Custom RetroCombobox listbox must open");
    assert.ok(
      selectState.optionCount >= 6,
      `Expected >= 6 options, got ${selectState.optionCount}`
    );
    await cdp.eval(`(() => {
      const input = document.querySelector('input[role="combobox"]');
      if (input instanceof HTMLInputElement) input.focus();
    })()`);
    await cdp.send("Input.insertText", { text: "ERP" });
    await sleep(250);
    const filteredCount = await cdp.eval(
      `document.querySelectorAll('[role="listbox"] [role="option"]').length`
    );
    assert.ok(
      filteredCount >= 1 && filteredCount < selectState.optionCount,
      `Expected typing 'ERP' to narrow combobox options (got ${filteredCount} of ${selectState.optionCount})`
    );
    await cdp.pressKey("Escape");
    await sleep(150);
    await cdp.pressKey("Escape");
    await sleep(200);
    console.log(
      "    ✓ Inquiry modal & auto-upgraded searchable RetroCombobox verified (0 native selects)."
    );

    // 3. Command Palette (Ctrl+K)
    await cdp.eval(
      `window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }))`
    );
    await cdp.waitForSelector('[role="dialog"] input', 6000);
    const paletteOpen = await cdp.eval(`Boolean(document.querySelector('[role="dialog"] input'))`);
    assert.equal(paletteOpen, true, "Command Palette dialog must open on Ctrl+K");
    await cdp.pressKey("Escape");
    await sleep(150);
    console.log("    ✓ Command Palette (Ctrl+K) verified.");

    // 3b. Keyboard Shortcuts HUD (?) opens cleanly and dismisses on Escape
    await cdp.pressKey("?", "Slash");
    await cdp.waitForSelector('[data-testid="keyboard-shortcuts-modal"]', 5000);
    const shortcutsText = await cdp.eval(
      `document.querySelector('[data-testid="keyboard-shortcuts-modal"]')?.textContent || ""`
    );
    assert.match(shortcutsText, /Workstation Hotkeys|Tombol Cepat Workstation/i);
    await cdp.pressKey("Escape");
    await sleep(150);
    const shortcutsClosed = await cdp.eval(
      `!document.querySelector('[data-testid="keyboard-shortcuts-modal"]')`
    );
    assert.equal(shortcutsClosed, true, "Keyboard Shortcuts HUD must close on Escape");
    console.log("    ✓ Keyboard Shortcuts HUD (?) verified.");

    // 4. Engineering Note Reader UX (Progress Bar + Sticky TOC + Handles + Icons + Code Copy + Clean Markdown)
    await cdp.navigate(`${BASE_URL}/notes/odoo-19-multi-branch-automotive-erp`);
    const noteState = await cdp.eval(`(() => {
      const stickyToc = document.querySelector('[data-testid="note-toc-sticky"]');
      const tocLinks = Array.from(
        (stickyToc || document.querySelector('[data-testid="note-toc"]')).querySelectorAll('a[href^="#"]')
      );
      const validTargets = tocLinks.filter((a) => {
        const id = a.getAttribute("href").slice(1);
        return Boolean(document.getElementById(id));
      }).length;
      const tocHandles = stickyToc
        ? stickyToc.querySelectorAll('[data-testid="toc-link-handle"]').length
        : 0;
      const headingHandles = document.querySelectorAll('[data-testid="heading-link-handle"]').length;
      return {
        hasProgress: Boolean(document.querySelector('[data-testid="note-reading-progress"]')),
        hasStickyToc: Boolean(stickyToc),
        tocCount: tocLinks.length,
        validTargets,
        tocHandles,
        headingHandles,
        tagIconCount: document.querySelectorAll('[aria-label="Tech stack and topics"] svg').length,
        hasCopyLinkIcon: Boolean(document.querySelector('[data-testid="note-copy-link"] svg')),
        hasRssIcon: Boolean(document.querySelector('[data-testid="note-rss-link"] svg')),
        codeBlocks: document.querySelectorAll('[data-testid="retro-code-block"]').length,
        codeFormatter: document
          .querySelector('[data-testid="code-formatter-badge"]')
          ?.textContent?.trim(),
        highlightedTokens: document.querySelectorAll(
          '[data-testid="retro-code-block"] [data-token="comment"], [data-testid="retro-code-block"] [data-token="string"], [data-testid="retro-code-block"] [data-token="keyword"], [data-testid="retro-code-block"] [data-token="number"]'
        ).length,
        copyCodeButtons: document.querySelectorAll('[data-testid="code-copy-button"]').length,
        hasCopyLink: Boolean(document.querySelector('[data-testid="note-copy-link"]')),
        hasRawAsteriskBug: document.body.innerText.includes("*26+ focused")
      };
    })()`);
    assert.equal(noteState.hasProgress, true, "Reading progress bar must render");
    assert.equal(noteState.hasStickyToc, true, "Desktop sticky TOC rail must render");
    assert.ok(noteState.tocCount >= 4, `Expected >= 4 TOC entries, found ${noteState.tocCount}`);
    assert.equal(
      noteState.validTargets,
      noteState.tocCount,
      "Every TOC link must resolve to an existing heading ID"
    );
    assert.equal(
      noteState.tocHandles,
      noteState.tocCount,
      "Every TOC entry must expose a direct anchor link handle button"
    );
    assert.equal(
      noteState.headingHandles,
      noteState.tocCount,
      "Every H2 heading must expose an inline link handle"
    );
    assert.ok(
      noteState.tagIconCount >= 4,
      `Expected tech stack icons on note tags (got ${noteState.tagIconCount})`
    );
    assert.equal(noteState.hasCopyLinkIcon, true, "Copy link button must render a vector icon");
    assert.equal(noteState.hasRssIcon, true, "RSS feed button must render a vector icon");
    assert.ok(noteState.codeBlocks >= 1, "RetroCodeBlock must render for fenced code blocks");
    assert.match(
      noteState.codeFormatter || "",
      /PEP 8/i,
      `Python code block must show PEP 8 formatter badge (got ${noteState.codeFormatter})`
    );
    assert.ok(
      noteState.highlightedTokens >= 3,
      `Expected syntax-highlighted code tokens (got ${noteState.highlightedTokens})`
    );
    assert.ok(noteState.copyCodeButtons >= 1, "Code block copy button must render");
    assert.equal(noteState.hasCopyLink, true, "Copy link button must render");
    assert.equal(
      noteState.hasRawAsteriskBug,
      false,
      "Inline markdown bold+backtick must render cleanly"
    );

    // Verify sticky TOC stays pinned in viewport after scrolling down the article
    await cdp.eval(`window.scrollTo({ top: 1100, behavior: "instant" })`);
    await sleep(180);
    const stickyTop = await cdp.eval(`(() => {
      const el = document.querySelector('[data-testid="note-toc-sticky"]');
      return el ? Math.round(el.getBoundingClientRect().top) : -1;
    })()`);
    assert.ok(
      stickyTop >= 70 && stickyTop <= 130,
      `Sticky TOC must remain pinned near top-24 while scrolled (got top=${stickyTop}px)`
    );
    await cdp.eval(`window.scrollTo({ top: 0, behavior: "instant" })`);
    await sleep(120);

    const noteArchExists = await cdp.eval(
      `Boolean(document.querySelector('[data-testid="architecture-diagram"]'))`
    );
    assert.equal(
      noteArchExists,
      true,
      "Interactive architecture diagram must render on flagship note"
    );

    // First-party Reader Telemetry & Helpful Reaction Bar (keeps /notes/[slug] static SSG!)
    await cdp.waitForSelector('[data-testid="note-engagement-bar"]', 5000);
    await cdp.waitForCondition(
      `(() => {
        const el = document.querySelector('[data-testid="note-views-count"]');
        return Boolean(el && !el.textContent.includes("—"));
      })()`,
      6000
    );
    const beforePressed = await cdp.eval(
      `document.querySelector('[data-testid="note-helpful-button"]')?.getAttribute("aria-pressed")`
    );
    await cdp.clickCenter('[data-testid="note-helpful-button"]');
    await cdp.waitForCondition(
      `(() => {
        const btn = document.querySelector('[data-testid="note-helpful-button"]');
        return Boolean(btn && !btn.disabled && btn.getAttribute("aria-pressed") !== ${JSON.stringify(beforePressed)});
      })()`,
      6000
    );
    // Toggle back so live DB state remains pristine after test
    await cdp.clickCenter('[data-testid="note-helpful-button"]');
    await cdp.waitForCondition(
      `(() => {
        const btn = document.querySelector('[data-testid="note-helpful-button"]');
        return Boolean(btn && !btn.disabled && btn.getAttribute("aria-pressed") === ${JSON.stringify(beforePressed)});
      })()`,
      6000
    );

    // Switch Engineering Note to Bahasa Indonesia -> navigates to /id/notes/[slug]
    await cdp.clickCenter('button[aria-label="Ganti bahasa ke Indonesia"]');
    await cdp.waitForCondition(
      `document.documentElement.lang === "id" && window.location.pathname.startsWith("/id/notes/")`,
      6000
    );
    const noteIdText = await cdp.eval(`document.body.textContent || ""`);
    assert.match(noteIdText, /Merancang 26\+ Modul Kustom Odoo 19/i);
    assert.match(noteIdText, /Mengapa Kustomisasi ERP Monolitik Rapuh/i);
    await cdp.clickCenter('button[aria-label="Switch language to English"]');
    await cdp.waitForCondition(
      `document.documentElement.lang === "en" && window.location.pathname.startsWith("/notes/")`,
      6000
    );

    // Verify related projects cross-linking and keyboard ArrowRight navigation on /notes/[slug]
    const noteCrossLink = await cdp.eval(`({
      hasRelatedProjects: Boolean(document.querySelector('[data-testid="note-related-projects"]')),
      linksToMflash: Boolean(document.querySelector('[data-testid="note-related-projects"] a[href*="/projects/mflash-odoo-19-erp"]')),
      hasNoteKeyboardHint: Boolean(document.querySelector('[data-testid="note-keyboard-hint"]'))
    })`);
    assert.equal(
      noteCrossLink.hasRelatedProjects,
      true,
      "Engineering note must render related projects cross-link section"
    );
    assert.equal(
      noteCrossLink.linksToMflash,
      true,
      "Odoo 19 note must link directly to /projects/mflash-odoo-19-erp"
    );
    assert.equal(
      noteCrossLink.hasNoteKeyboardHint,
      true,
      "Engineering note must expose keyboard navigation hint"
    );
    await cdp.pressKey("ArrowRight", "ArrowRight");
    await cdp.waitForCondition(
      `window.location.pathname.startsWith("/notes/") && window.location.pathname !== "/notes/odoo-19-multi-branch-automotive-erp"`,
      6000
    );

    // Verify cross-page /notes -> 04 Contact produces clean #contact (never #contact#contact) and lands on #contact
    await cdp.clickCenter('header nav a[href*="#contact"]');
    await cdp.waitForCondition(
      `window.location.pathname === "/" && window.location.hash === "#contact"`,
      6000
    );
    const crossPageHash = await cdp.eval(`window.location.hash`);
    assert.equal(
      crossPageHash,
      "#contact",
      `Cross-page /notes -> Contact must produce single #contact hash (got ${crossPageHash})`
    );
    console.log(
      "    ✓ Engineering Notes sticky TOC, handles, tech/copy/RSS icons, related projects, ArrowRight nav, bilingual routing & clean /notes -> /#contact verified."
    );

    // 4b. Project Detail Bilingual + Hero Lightbox Zoom + Related Notes + Keyboard ArrowRight Nav + Architecture Diagram + Resume Bilingual
    await cdp.navigate(`${BASE_URL}/projects/sihris-platform`);
    await cdp.waitForSelector('[data-testid="project-media-inspect"]', 6000);
    await sleep(600);
    const sihrisNoteCrossLink = await cdp.eval(
      `Boolean(document.querySelector('[data-testid="project-related-notes"] a[href*="/notes/flutter-clean-architecture-bloc-offline-hris"]'))`
    );
    assert.equal(
      sihrisNoteCrossLink,
      true,
      "SiHRIS project dossier must cross-link to its Flutter engineering note"
    );
    await cdp.clickCenter('[data-testid="project-media-inspect"]');
    await cdp.waitForSelector('[role="dialog"]', 8000);
    await cdp.pressKey("Escape");
    await sleep(300);

    const hasKeyboardHint = await cdp.eval(
      `Boolean(document.querySelector('[data-testid="project-keyboard-hint"]'))`
    );
    assert.equal(hasKeyboardHint, true, "Project detail must expose keyboard navigation hint");
    await cdp.pressKey("ArrowRight", "ArrowRight");
    await cdp.waitForCondition(
      `window.location.pathname.startsWith("/projects/") && window.location.pathname !== "/projects/sihris-platform"`,
      6000
    );
    console.log(
      `    ✓ Project detail ArrowRight keyboard nav moved cleanly to ${await cdp.eval("window.location.pathname")}.`
    );

    await cdp.navigate(`${BASE_URL}/projects/mflash-odoo-19-erp`);
    await cdp.clickCenter('button[aria-label="Ganti bahasa ke Indonesia"]');
    await cdp.waitForCondition(
      `document.documentElement.lang === "id" && window.location.pathname.startsWith("/id/projects/")`,
      6000
    );
    const projIdState = await cdp.eval(`({
      text: document.body.textContent || "",
      hasArch: Boolean(document.querySelector('[data-testid="architecture-diagram"]')),
      archButtons: document.querySelectorAll('[data-testid="architecture-diagram"] button').length
    })`);
    assert.match(projIdState.text, /KEMBALI KE PROYEK/);
    assert.match(projIdState.text, /Tampilan & Antarmuka/);
    assert.match(projIdState.text, /Ringkasan & Spesifikasi Teknis/);
    assert.match(projIdState.text, /implementasi penuh ERP Odoo 19/i);
    assert.match(projIdState.text, /operasional bengkel harian/i);
    assert.equal(
      projIdState.hasArch,
      true,
      "Architecture diagram must render on /id/projects/mflash-odoo-19-erp"
    );
    assert.ok(
      projIdState.archButtons >= 4,
      "Architecture diagram must have interactive node buttons"
    );
    await cdp.clickCenter('[data-testid="architecture-diagram"] button[aria-pressed="false"]');

    await cdp.navigate(`${BASE_URL}/projects/rakit-ai-platform`);
    const rakitArch = await cdp.eval(
      `document.querySelectorAll('[data-testid="architecture-diagram"] button').length`
    );
    assert.ok(
      rakitArch >= 4,
      `Expected interactive architecture diagram on /projects/rakit-ai-platform (got ${rakitArch} nodes)`
    );

    await cdp.navigate(`${BASE_URL}/id/resume`);
    const resumeIdText = await cdp.eval(`document.body.textContent || ""`);
    assert.match(resumeIdText, /Ringkasan Profesional/);
    assert.match(resumeIdText, /Pengalaman Profesional/);
    assert.match(resumeIdText, /Pendidikan/);
    await cdp.clickCenter('button[aria-label="Switch language to English"]');
    await cdp.waitForCondition(
      `document.documentElement.lang === "en" && window.location.pathname === "/resume"`,
      6000
    );
    console.log(
      "    ✓ Bilingual /id/projects/[slug], interactive architecture diagram & /id/resume verified."
    );

    // 4c. Searchable /uses, Bilingual /status & /id/status, /id/admin/login + URL-param preservation across locale switch
    await cdp.navigate(`${BASE_URL}/uses`);
    const usesText = await cdp.eval(`document.body.textContent || ""`);
    assert.match(usesText, /Workstation & Tooling/);
    assert.match(usesText, /Resend API \+ Cloudflare Email Routing/);
    await cdp.waitForSelector('[data-testid="uses-search-input"]', 5000);
    await cdp.clickCenter('[data-testid="uses-search-input"]');
    await cdp.send("Input.insertText", { text: "Resend" });
    await sleep(250);
    const usesFilteredCount = await cdp.eval(
      `document.querySelector('[data-testid="uses-count"]')?.textContent || ""`
    );
    assert.match(
      usesFilteredCount,
      /Showing 1 of/i,
      `Expected /uses search for "Resend" to match 1 tool (got "${usesFilteredCount}")`
    );

    await cdp.navigate(`${BASE_URL}/status`);
    const statusText = await cdp.eval(`document.body.textContent || ""`);
    assert.match(statusText, /Live System Status/);

    await cdp.navigate(`${BASE_URL}/id/status`);
    const statusIdText = await cdp.eval(`document.body.textContent || ""`);
    assert.match(statusIdText, /Status Sistem Live/);
    assert.match(statusIdText, /Latensi Ping/);
    assert.match(statusIdText, /Uptime Kontainer/);
    assert.match(statusIdText, /Balasan Email Otomatis/);
    assert.ok(
      !statusIdText.includes("Ping Latency") && !statusIdText.includes("Container Uptime"),
      "/id/status must not leak untranslated English telemetry labels"
    );
    await cdp.navigate(`${BASE_URL}/id/admin/login`);
    const adminIdLoginText = await cdp.eval(`document.body.textContent || ""`);
    assert.match(adminIdLoginText, /Akses Konsol Admin/);
    assert.match(adminIdLoginText, /Email Operator/);
    await cdp.clickCenter('button[aria-label="Switch language to English"]');
    await cdp.waitForCondition(
      `document.documentElement.lang === "en" && window.location.pathname === "/admin/login"`,
      6000
    );
    await sleep(200);
    const loginBtnGeometry = await cdp.eval(`(() => {
      const btn = document.querySelector('form button[type="submit"]');
      const svg = btn?.querySelector(":scope > svg[viewBox]");
      if (!btn || !svg) return null;
      return {
        btnWidth: Math.round(btn.getBoundingClientRect().width),
        svgWidth: Math.round(svg.getBoundingClientRect().width)
      };
    })()`);
    assert.ok(loginBtnGeometry, "Admin login submit RetroButton must render hydrated SVG chrome");
    assert.ok(
      Math.abs(loginBtnGeometry.btnWidth - loginBtnGeometry.svgWidth) <= 2,
      `Full-width RetroButton SVG chrome (${loginBtnGeometry.svgWidth}px) must match button width (${loginBtnGeometry.btnWidth}px)`
    );
    console.log("    ✓ /uses, /status & localized /admin/login <-> /id/admin/login verified.");

    await cdp.navigate(`${BASE_URL}/notes?topic=ERP&sort=oldest`);
    const notesUrlState = await cdp.eval(`({
      text: document.body.textContent || "",
      articles: document.querySelectorAll("article").length,
      hasSubscribeBox: Boolean(document.querySelector('[data-testid="note-subscribe-box"]')),
      nativeSelects: document.querySelectorAll("select").length
    })`);
    assert.equal(notesUrlState.nativeSelects, 0, "/notes must have zero native <select>");
    assert.equal(notesUrlState.hasSubscribeBox, true, "/notes must render double opt-in subscription box");
    assert.equal(notesUrlState.articles, 1, "/notes?topic=ERP must filter to 1 ERP note");
    assert.match(notesUrlState.text, /Odoo 19/);

    // Switching locale on /notes?topic=ERP&sort=oldest must preserve query params on /id/notes
    await cdp.clickCenter('button[aria-label="Ganti bahasa ke Indonesia"]');
    await cdp.waitForCondition(
      `window.location.pathname === "/id/notes" && window.location.search.includes("topic=ERP")`,
      6000
    );
    await cdp.clickCenter('button[aria-label="Switch language to English"]');
    await cdp.waitForCondition(
      `window.location.pathname === "/notes" && window.location.search.includes("topic=ERP")`,
      6000
    );

    await cdp.navigate(`${BASE_URL}/?cat=ERP&q=Odoo`);
    const projUrlState = await cdp.eval(`({
      cards: document.querySelectorAll('[data-project-card]').length,
      text: document.getElementById("projects")?.textContent || "",
      nativeSelects: document.querySelectorAll("select").length
    })`);
    assert.equal(projUrlState.nativeSelects, 0, "/ must have zero native <select>");
    assert.ok(
      projUrlState.cards >= 1 && projUrlState.cards <= 5,
      `Expected /?cat=ERP&q=Odoo to filter projects cleanly (got ${projUrlState.cards})`
    );
    assert.match(projUrlState.text, /Odoo/i);
    console.log("    ✓ URL-param filtering & sorting verified on /notes and /#projects.");

    await cdp.navigate(`${BASE_URL}/id`);
    await sleep(400);
    await cdp.clickCenter('header button[aria-label*="menu" i]');
    await cdp.waitForCondition(
      `(document.body.textContent || "").includes("PETA SEKTOR TAKTIS")`,
      5000
    );
    const idDrawerText = await cdp.eval(`document.body.textContent || ""`);
    assert.match(
      idDrawerText,
      /DEK KOMANDO|DOKUMEN OPERATOR|ARSIP PROYEK/i,
      "Tactical Fullscreen Drawer must render localized Indonesian sector codenames on /id"
    );
    assert.match(
      idDrawerText,
      /SPESIFIKASI PROFIL/i,
      "Tactical Fullscreen Drawer must render localized Indonesian channel subtitles on /id"
    );
    await cdp.pressKey("Escape");
    await sleep(200);
    console.log("    ✓ Indonesian Tactical Fullscreen Drawer & Hero Lightbox zoom verified.");

    // 4d. Automated Core Web Vitals, Accessibility & SEO Quality Gate
    for (const auditPath of ["/", "/notes/odoo-19-multi-branch-automotive-erp"]) {
      await cdp.navigate(`${BASE_URL}${auditPath}`);
      await sleep(700);
      const audit = await cdp.eval(`(async () => {
        let cls = 0;
        try {
          if (typeof PerformanceObserver !== "undefined") {
            const po = new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (!entry.hadRecentInput) cls += entry.value || 0;
              }
            });
            po.observe({ type: "layout-shift", buffered: true });
            await new Promise((r) => setTimeout(r, 80));
            po.disconnect();
          }
        } catch {}
        const paints = performance.getEntriesByType("paint");
        const fcp = paints.find((p) => p.name === "first-contentful-paint")?.startTime ?? 0;
        const nav = performance.getEntriesByType("navigation")[0];
        const dcl = nav ? nav.domContentLoadedEventEnd : 0;
        const imgs = Array.from(document.querySelectorAll("img"));
        const missingAlt = imgs.filter((img) => !img.hasAttribute("alt")).length;
        const brokenVisibleImgs = imgs.filter((img) => {
          const r = img.getBoundingClientRect();
          const visible = r.width > 0 && r.height > 0 && getComputedStyle(img).opacity !== "0";
          return visible && img.complete && img.naturalWidth === 0;
        }).length;
        return {
          cls: Math.round(cls * 10000) / 10000,
          fcpMs: Math.round(fcp),
          dclMs: Math.round(dcl),
          h1Count: document.querySelectorAll("h1").length,
          lang: document.documentElement.lang,
          hasCanonical: Boolean(document.querySelector('link[rel="canonical"]')),
          hasHreflang: document.querySelectorAll('link[rel="alternate"][hreflang]').length >= 2,
          hasRssLink: Boolean(document.querySelector('link[rel="alternate"][type="application/rss+xml"]')),
          missingAlt,
          brokenVisibleImgs,
        };
      })()`);
      assert.ok(audit.cls <= 0.05, `${auditPath} CLS budget exceeded: ${audit.cls} > 0.05`);
      assert.equal(audit.h1Count, 1, `${auditPath} must contain exactly 1 <h1> (got ${audit.h1Count})`);
      assert.equal(audit.missingAlt, 0, `${auditPath} has ${audit.missingAlt} <img> missing alt attribute`);
      assert.equal(
        audit.brokenVisibleImgs,
        0,
        `${auditPath} has ${audit.brokenVisibleImgs} broken visible images`
      );
      assert.equal(audit.hasCanonical, true, `${auditPath} must expose <link rel="canonical">`);
      assert.equal(audit.hasHreflang, true, `${auditPath} must expose hreflang alternates`);
      assert.equal(audit.hasRssLink, true, `${auditPath} must expose RSS alternate link`);
      console.log(
        `    ✓ Quality Gate [${auditPath}]: CLS=${audit.cls} FCP=${audit.fcpMs}ms DCL=${audit.dclMs}ms H1=1 ALT=100% SEO=OK`
      );
    }

    // 5. Mobile 390x844 Layout, Overflow & Careers Accordion DOM trim
    await cdp.setViewport(390, 844, true);
    await cdp.navigate(`${BASE_URL}/`);
    const mobileHome = await cdp.eval(`(() => {
      const expanded = document.querySelectorAll('#careers button[aria-expanded="true"]').length;
      const collapsed = document.querySelectorAll('#careers button[aria-expanded="false"]').length;
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        expanded,
        collapsed
      };
    })()`);
    assert.ok(mobileHome.overflow <= 1, `Mobile / horizontal overflow: ${mobileHome.overflow}px`);
    assert.equal(
      mobileHome.expanded,
      1,
      "Mobile Careers accordion must start with 1 expanded role"
    );
    assert.ok(mobileHome.collapsed >= 5, "Remaining mobile Careers roles must start collapsed");

    // Click second accordion header and verify it expands cleanly
    await cdp.clickCenter('#careers button[aria-expanded="false"]');
    const expandedAfter = await cdp.eval(
      `document.querySelectorAll('#careers button[aria-expanded="true"]').length`
    );
    assert.equal(expandedAfter, 1, "Accordion must keep exactly 1 role expanded when switched");

    await cdp.navigate(`${BASE_URL}/notes`);
    const mobileNotesOverflow = await cdp.eval(
      `document.documentElement.scrollWidth - window.innerWidth`
    );
    assert.ok(mobileNotesOverflow <= 1, `Mobile /notes overflow: ${mobileNotesOverflow}px`);
    console.log("    ✓ Mobile 390x844 zero overflow & Careers hardware accordion verified.");

    assert.equal(
      runtimeExceptions.length,
      0,
      `Uncaught runtime exceptions: ${runtimeExceptions.join(" | ")}`
    );
    assert.equal(consoleErrors.length, 0, `Browser console errors: ${consoleErrors.join(" | ")}`);
    console.log("    ✓ Zero browser console errors & zero uncaught runtime exceptions.");
  } finally {
    cdp?.close();
    try {
      chrome.kill();
    } catch {
      // ignore
    }
    await sleep(250);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore Windows transient lock
    }
  }
}

await runHttpChecks();
await runBrowserChecks();
console.log("\nALL E2E SMOKE CHECKS PASSED.");
