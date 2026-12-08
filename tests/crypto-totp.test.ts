import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateOpaqueToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../lib/auth/crypto.ts";
import {
  buildTotpUri,
  computeTotpAt,
  decodeBase32,
  encodeBase32,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  normalizeRecoveryCode,
  verifyTotpCode,
} from "../lib/auth/totp.ts";

describe("scrypt password hashing & session tokens", () => {
  it("hashes and verifies passwords with unique random salts", () => {
    const hashA = hashPassword("K9#mV4!qR7@xL2zW");
    const hashB = hashPassword("K9#mV4!qR7@xL2zW");
    assert.notEqual(hashA, hashB);
    assert.equal(verifyPassword("K9#mV4!qR7@xL2zW", hashA), true);
    assert.equal(verifyPassword("wrong-secret-value", hashA), false);
    assert.equal(verifyPassword("K9#mV4!qR7@xL2zW", "invalid$hash"), false);
  });

  it("generates high-entropy opaque tokens and deterministic SHA-256 hashes", () => {
    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    assert.notEqual(t1, t2);
    assert.ok(t1.length >= 40);
    assert.equal(hashSessionToken(t1).length, 64);
    assert.equal(hashSessionToken(t1), hashSessionToken(t1));
  });
});

describe("RFC 6238 TOTP & single-use recovery codes", () => {
  it("round-trips Base32 encoding cleanly", () => {
    const raw = Buffer.from("12345678901234567890", "ascii");
    const encoded = encodeBase32(raw);
    assert.equal(encoded, "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    assert.deepEqual(decodeBase32(encoded), raw);
  });

  it("matches RFC 6238 SHA-1 test vector at T=59s", () => {
    // RFC 6238 Appendix B (SHA-1, secret ASCII "12345678901234567890", t=59s => 94287082 -> 287082)
    const secret = encodeBase32(Buffer.from("12345678901234567890", "ascii"));
    const code = computeTotpAt(secret, 59_000);
    assert.equal(code, "287082");
  });

  it("verifies codes within ±1 step skew and rejects outside window", () => {
    const secret = generateTotpSecret();
    const now = 1_760_000_000_000;
    const prev = computeTotpAt(secret, now - 30_000);
    const curr = computeTotpAt(secret, now);
    const next = computeTotpAt(secret, now + 30_000);
    const stale = computeTotpAt(secret, now - 120_000);

    assert.equal(verifyTotpCode(secret, prev, now), true);
    assert.equal(verifyTotpCode(secret, curr, now), true);
    assert.equal(verifyTotpCode(secret, next, now), true);
    assert.equal(verifyTotpCode(secret, stale, now), false);
    assert.equal(verifyTotpCode(secret, "abcdef", now), false);

    const uri = buildTotpUri({ secret, accountEmail: "admin@bobogeng.com" });
    assert.ok(uri.startsWith("otpauth://totp/"));
    assert.ok(uri.includes(`secret=${secret}`));
  });

  it("generates Crockford recovery codes without ambiguous glyphs and hashes deterministically", () => {
    const codes = generateRecoveryCodes(8);
    assert.equal(codes.length, 8);
    assert.equal(new Set(codes).size, 8);
    for (const code of codes) {
      assert.match(code, /^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
      assert.equal(normalizeRecoveryCode(code.toLowerCase()), code.replace("-", ""));
      assert.equal(hashRecoveryCode(code), hashRecoveryCode(code.toLowerCase().replace("-", " ")));
    }
  });
});
