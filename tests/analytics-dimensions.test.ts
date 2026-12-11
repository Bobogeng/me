import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeCountryCode, normalizeReferrerHost } from "../lib/analytics/dimensions.ts";

describe("privacy-first analytics dimension normalizers", () => {
  it("normalizes valid ISO-3166 country codes and drops unknown/invalid codes", () => {
    assert.equal(normalizeCountryCode("id"), "ID");
    assert.equal(normalizeCountryCode(" US "), "US");
    assert.equal(normalizeCountryCode("SG"), "SG");
    assert.equal(normalizeCountryCode("XX"), null);
    assert.equal(normalizeCountryCode("USA"), null);
    assert.equal(normalizeCountryCode(""), null);
    assert.equal(normalizeCountryCode(null), null);
  });

  it("extracts clean external referrer hostnames and strips self/unsafe schemes", () => {
    assert.equal(
      normalizeReferrerHost("https://www.github.com/Bobogeng/me?tab=readme"),
      "github.com"
    );
    assert.equal(normalizeReferrerHost("https://www.linkedin.com/in/irsal/"), "linkedin.com");
    assert.equal(normalizeReferrerHost("https://bobogeng.com/projects/sihris-platform"), null);
    assert.equal(normalizeReferrerHost("https://media.bobogeng.com/test.webp"), null);
    assert.equal(normalizeReferrerHost("http://localhost:3099/"), null);
    assert.equal(normalizeReferrerHost("javascript:alert(1)"), null);
    assert.equal(normalizeReferrerHost("not-a-url"), null);
  });
});
