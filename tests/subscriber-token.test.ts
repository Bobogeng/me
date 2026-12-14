import assert from "node:assert/strict";
import test from "node:test";
import {
  createSubscriberToken,
  isValidSubscriberEmail,
  verifySubscriberToken,
} from "../lib/auth/subscriber-token.ts";

const TEST_SECRET = "unit-test-subscriber-hmac-secret-key-2026";

test("isValidSubscriberEmail accepts normal emails and rejects malformed values", () => {
  assert.equal(isValidSubscriberEmail("irsal@bobogeng.com"), true);
  assert.equal(isValidSubscriberEmail("  USER+tag@sub.domain.co.id "), true);
  assert.equal(isValidSubscriberEmail("not-an-email"), false);
  assert.equal(isValidSubscriberEmail("bad@localhost"), false);
  assert.equal(isValidSubscriberEmail(""), false);
});

test("createSubscriberToken & verifySubscriberToken verify confirm tokens with TTL enforcement", () => {
  const startMs = Date.UTC(2026, 5, 1, 10, 0, 0);
  const { token, expiresAt } = createSubscriberToken("Reader@Example.COM", "confirm", "id", {
    ttlSeconds: 3600,
    nowMs: startMs,
    secret: TEST_SECRET,
  });

  assert.ok(expiresAt, "Confirm token should expose expiresAt ISO string");

  const valid = verifySubscriberToken(token, "confirm", {
    nowMs: startMs + 30 * 60 * 1000,
    secret: TEST_SECRET,
  });
  assert.deepEqual(valid, { valid: true, email: "reader@example.com", locale: "id" });

  // Wrong purpose must fail
  assert.equal(
    verifySubscriberToken(token, "unsubscribe", { nowMs: startMs + 1000, secret: TEST_SECRET })
      .valid,
    false
  );

  // Expired confirm token must fail
  assert.equal(
    verifySubscriberToken(token, "confirm", {
      nowMs: startMs + 3601 * 1000,
      secret: TEST_SECRET,
    }).valid,
    false
  );

  // Tampered signature must fail
  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(
    verifySubscriberToken(tampered, "confirm", { nowMs: startMs + 1000, secret: TEST_SECRET })
      .valid,
    false
  );
});

test("unsubscribe tokens remain valid indefinitely and reject secret mismatch", () => {
  const startMs = Date.UTC(2026, 0, 1, 0, 0, 0);
  const { token, expiresAt } = createSubscriberToken("reader@example.com", "unsubscribe", "en", {
    nowMs: startMs,
    secret: TEST_SECRET,
  });

  assert.equal(expiresAt, null);

  // Valid 5 years later
  const later = verifySubscriberToken(token, "unsubscribe", {
    nowMs: Date.UTC(2031, 0, 1, 0, 0, 0),
    secret: TEST_SECRET,
  });
  assert.deepEqual(later, { valid: true, email: "reader@example.com", locale: "en" });

  // Fails with wrong signing secret
  assert.equal(
    verifySubscriberToken(token, "unsubscribe", {
      nowMs: startMs,
      secret: "different-secret",
    }).valid,
    false
  );
});
