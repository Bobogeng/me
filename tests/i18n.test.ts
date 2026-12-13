import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { normalizeAnalyticsPath } from "../lib/analytics/paths.ts";
import { isAppLocale, pickLocaleText } from "../lib/i18n/locale-text.ts";
import { buildLocaleAlternates, localizePath } from "../lib/seo.ts";

const MESSAGES_DIR = path.join(process.cwd(), "messages");
const NAMESPACES = ["common", "portfolio", "notes", "admin"] as const;

type JsonValue = string | number | boolean | null | JsonValue[] | { [k: string]: JsonValue };

function flattenKeys(obj: Record<string, JsonValue>, prefix = ""): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      result.set(fullKey, value);
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const [childKey, childVal] of flattenKeys(value, fullKey)) {
        result.set(childKey, childVal);
      }
    } else {
      throw new Error(`Unexpected non-string/non-object value at key "${fullKey}"`);
    }
  }
  return result;
}

function extractPlaceholders(template: string): string[] {
  const found = new Set<string>();
  const re = /\{([a-zA-Z0-9_]+)(?:,|\})/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(template)) !== null) {
    found.add(match[1]);
  }
  return [...found].sort();
}

test("messages/en and messages/id have 100% key and ICU placeholder parity across all namespaces", () => {
  for (const ns of NAMESPACES) {
    const enPath = path.join(MESSAGES_DIR, "en", `${ns}.json`);
    const idPath = path.join(MESSAGES_DIR, "id", `${ns}.json`);
    assert.ok(fs.existsSync(enPath), `Missing ${enPath}`);
    assert.ok(fs.existsSync(idPath), `Missing ${idPath}`);

    const enMap = flattenKeys(JSON.parse(fs.readFileSync(enPath, "utf8")));
    const idMap = flattenKeys(JSON.parse(fs.readFileSync(idPath, "utf8")));

    assert.ok(enMap.size > 0, `Namespace ${ns} must not be empty`);

    for (const [key, enVal] of enMap) {
      assert.ok(idMap.has(key), `Missing ID translation key "${ns}.${key}"`);
      const idVal = idMap.get(key)!;
      assert.ok(idVal.trim().length > 0, `Empty ID translation for "${ns}.${key}"`);
      assert.deepEqual(
        extractPlaceholders(idVal),
        extractPlaceholders(enVal),
        `ICU placeholder mismatch at "${ns}.${key}"`
      );
    }

    for (const key of idMap.keys()) {
      assert.ok(enMap.has(key), `Extra ID translation key "${ns}.${key}" not in EN`);
    }
  }
});

test("pickLocaleText returns Indonesian when locale=id and ID text is non-empty, else falls back to EN", () => {
  assert.equal(pickLocaleText("en", "Hello", "Halo"), "Hello");
  assert.equal(pickLocaleText("id", "Hello", "Halo"), "Halo");
  assert.equal(pickLocaleText("id", "Hello", "   "), "Hello");
  assert.equal(pickLocaleText("id", "Hello", undefined), "Hello");
  assert.equal(isAppLocale("en"), true);
  assert.equal(isAppLocale("id"), true);
  assert.equal(isAppLocale("fr"), false);
});

test("localizePath and buildLocaleAlternates generate canonical and hreflang links for as-needed routing", () => {
  assert.equal(localizePath("en", "/"), "/");
  assert.equal(localizePath("id", "/"), "/id");
  assert.equal(localizePath("en", "/notes/odoo"), "/notes/odoo");
  assert.equal(localizePath("id", "/notes/odoo"), "/id/notes/odoo");

  assert.deepEqual(buildLocaleAlternates("en", "/"), {
    canonical: "/",
    languages: { en: "/", id: "/id", "x-default": "/" },
    types: {
      "application/rss+xml": [{ url: "/rss.xml", title: "Bobogeng Engineering Notes RSS" }],
    },
  });
  assert.deepEqual(buildLocaleAlternates("id", "/notes/odoo"), {
    canonical: "/id/notes/odoo",
    languages: { en: "/notes/odoo", id: "/id/notes/odoo", "x-default": "/notes/odoo" },
    types: {
      "application/rss+xml": [{ url: "/id/rss.xml", title: "RSS Catatan Teknis Bobogeng" }],
    },
  });

  assert.equal(normalizeAnalyticsPath("/id"), "/");
  assert.equal(normalizeAnalyticsPath("/id/notes/odoo-19-erp"), "/notes/odoo-19-erp");
  assert.equal(normalizeAnalyticsPath("/id/admin"), null);
  assert.equal(normalizeAnalyticsPath("/en/admin/projects"), null);
});
