import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  evaluatePasswordPolicy,
  generateStrongPassword,
  normalizeLeetspeak,
} from "../lib/auth/password-policy.ts";

describe("NIST SP 800-63B-4 password policy", () => {
  it("normalizes common leetspeak substitutions", () => {
    assert.equal(normalizeLeetspeak("P@55w0rd!"), "passwordi");
    assert.equal(normalizeLeetspeak("B0b0g3ng+1"), "bobogengti");
  });

  it("rejects short passwords, dictionary words, and personal/brand tokens", () => {
    const tooShort = evaluatePasswordPolicy("Ab1!short");
    assert.equal(tooShort.valid, false);

    const leetspeakDict = evaluatePasswordPolicy("P@55w0rd!2026!!");
    assert.equal(leetspeakDict.valid, false);

    const personal = evaluatePasswordPolicy("SuperIrsal#2026!", {
      email: "irsal@example.com",
      name: "Irsal Farhat",
    });
    assert.equal(personal.valid, false);

    const repeated = evaluatePasswordPolicy("aaaaBBBB1111!!!!");
    assert.equal(repeated.valid, false);
  });

  it("accepts strong 16+ char passphrases and complex 12+ char secrets", () => {
    const passphrase = evaluatePasswordPolicy("amber-horizon-cobalt-quartz");
    assert.equal(passphrase.valid, true);
    assert.ok(passphrase.score >= 3);

    const complex = evaluatePasswordPolicy("K9#mV4!qR7@xL2");
    assert.equal(complex.valid, true);
  });

  it("generates CSPRNG passwords that always satisfy the policy", () => {
    for (let i = 0; i < 10; i++) {
      const candidate = generateStrongPassword(20);
      assert.equal(candidate.length, 20);
      const res = evaluatePasswordPolicy(candidate, {
        email: "admin@bobogeng.com",
        name: "Bobogeng",
      });
      assert.equal(res.valid, true);
      assert.equal(res.score, 4);
    }
  });
});
