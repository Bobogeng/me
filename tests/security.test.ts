import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkRateLimit, extractClientIp, hashClientIp } from "../lib/security/rate-limit.ts";
import { validateSafeHttpsWebhookUrl } from "../lib/security/ssrf.ts";

describe("SSRF-hardened webhook URL validator", () => {
  it("allows clean public HTTPS endpoints", () => {
    const parsed = validateSafeHttpsWebhookUrl("https://hooks.example.com/notify/123");
    assert.ok(parsed);
    assert.equal(parsed.hostname, "hooks.example.com");
  });

  it("blocks plaintext HTTP, credentials, loopback, RFC1918, metadata & internal hosts", () => {
    const blocked = [
      "http://hooks.example.com/notify",
      "https://user:pass@hooks.example.com/notify",
      "https://localhost/hook",
      "https://127.0.0.1/hook",
      "https://10.0.0.5/hook",
      "https://172.16.0.9/hook",
      "https://192.168.1.10/hook",
      "https://169.254.169.254/latest/meta-data/",
      "https://[::1]/hook",
      "https://service.internal/webhook",
      "https://nas.local/webhook",
      "not-a-url",
    ];
    for (const url of blocked) {
      assert.equal(validateSafeHttpsWebhookUrl(url), null, `Expected blocked: ${url}`);
    }
  });
});

describe("Sliding-window rate limiter & IP extraction", () => {
  it("enforces request limits and returns retryAfterSeconds when exhausted", () => {
    const key = `unit-test-${Date.now()}-${Math.random()}`;
    const r1 = checkRateLimit(key, 2, 60_000);
    const r2 = checkRateLimit(key, 2, 60_000);
    const r3 = checkRateLimit(key, 2, 60_000);

    assert.equal(r1.allowed, true);
    assert.equal(r1.remaining, 1);
    assert.equal(r2.allowed, true);
    assert.equal(r2.remaining, 0);
    assert.equal(r3.allowed, false);
    assert.equal(r3.remaining, 0);
    assert.ok(r3.retryAfterSeconds >= 1);
  });

  it("prefers Cloudflare cf-connecting-ip over x-forwarded-for and hashes deterministically", () => {
    const headers = new Headers({
      "cf-connecting-ip": "203.0.113.42",
      "x-forwarded-for": "198.51.100.7, 10.0.0.1",
    });
    assert.equal(extractClientIp(headers), "203.0.113.42");
    assert.equal(hashClientIp("203.0.113.42").length, 24);
    assert.notEqual(hashClientIp("203.0.113.42"), hashClientIp("198.51.100.7"));
  });
});
