import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { describe, it } from "node:test";
import {
  decodeCbor,
  toBase64Url,
  verifyAuthenticationAssertion,
  verifyRegistrationAttestation,
} from "../lib/auth/webauthn.ts";

/** Minimal CBOR encoder helper for crafting genuine synthetic WebAuthn test fixtures. */
function encodeCborUint(major: number, n: number): Buffer {
  const m = major << 5;
  if (n < 24) return Buffer.from([m | n]);
  if (n < 256) return Buffer.from([m | 24, n]);
  const b = Buffer.alloc(3);
  b[0] = m | 25;
  b.writeUInt16BE(n, 1);
  return b;
}

function encodeCborInt(n: number): Buffer {
  if (n >= 0) return encodeCborUint(0, n);
  return encodeCborUint(1, -1 - n);
}

function encodeCborBytes(buf: Buffer): Buffer {
  return Buffer.concat([encodeCborUint(2, buf.length), buf]);
}

function encodeCborText(str: string): Buffer {
  const b = Buffer.from(str, "utf8");
  return Buffer.concat([encodeCborUint(3, b.length), b]);
}

function encodeCborMap(entries: Array<[Buffer, Buffer]>): Buffer {
  return Buffer.concat([encodeCborUint(5, entries.length), ...entries.flatMap(([k, v]) => [k, v])]);
}

describe("WebAuthn FIDO2 CBOR, COSE P-256 registration & assertion verification", () => {
  it("verifies a genuine ES256 registration attestation and authentication assertion end-to-end", () => {
    const rpId = "bobogeng.com";
    const origin = "https://bobogeng.com";
    const regChallenge = "reg-challenge-token-123456";
    const authChallenge = "auth-challenge-token-789012";

    const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const jwk = publicKey.export({ format: "jwk" }) as { x: string; y: string };
    const xBytes = Buffer.from(jwk.x, "base64url");
    const yBytes = Buffer.from(jwk.y, "base64url");

    // Build COSE EC2 P-256 public key map: { 1: 2, 3: -7, -1: 1, -2: x, -3: y }
    const coseKeyCbor = encodeCborMap([
      [encodeCborInt(1), encodeCborInt(2)],
      [encodeCborInt(3), encodeCborInt(-7)],
      [encodeCborInt(-1), encodeCborInt(1)],
      [encodeCborInt(-2), encodeCborBytes(xBytes)],
      [encodeCborInt(-3), encodeCborBytes(yBytes)],
    ]);

    const rpIdHash = createHash("sha256").update(rpId).digest();
    const credIdBytes = Buffer.from("bobogeng-test-credential-id-001", "utf8");
    const flags = Buffer.from([0x45]); // UP (0x01) | UV (0x04) | AT (0x40)
    const signCount = Buffer.alloc(4);
    signCount.writeUInt32BE(1, 0);
    const aaguid = Buffer.alloc(16, 0);
    const credLen = Buffer.alloc(2);
    credLen.writeUInt16BE(credIdBytes.length, 0);

    const regAuthData = Buffer.concat([
      rpIdHash,
      flags,
      signCount,
      aaguid,
      credLen,
      credIdBytes,
      coseKeyCbor,
    ]);

    const attestationObj = encodeCborMap([
      [encodeCborText("fmt"), encodeCborText("none")],
      [encodeCborText("authData"), encodeCborBytes(regAuthData)],
    ]);

    const regClientData = Buffer.from(
      JSON.stringify({ type: "webauthn.create", challenge: regChallenge, origin }),
      "utf8"
    );

    const decodedCheck = decodeCbor(attestationObj).value as Map<unknown, unknown>;
    assert.equal(decodedCheck.get("fmt"), "none");

    const regResult = verifyRegistrationAttestation({
      clientDataJSON: toBase64Url(regClientData),
      attestationObject: toBase64Url(attestationObj),
      expectedChallenge: regChallenge,
      expectedOrigin: origin,
      expectedRpId: rpId,
    });

    assert.equal(regResult.credentialId, toBase64Url(credIdBytes));
    assert.equal(regResult.algorithm, -7);
    assert.equal(regResult.counter, 1);
    assert.match(regResult.publicKeySpki, /BEGIN PUBLIC KEY/);

    // Now build & sign a real authentication assertion with counter = 2
    const authFlags = Buffer.from([0x05]); // UP | UV
    const authCounter = Buffer.alloc(4);
    authCounter.writeUInt32BE(2, 0);
    const loginAuthData = Buffer.concat([rpIdHash, authFlags, authCounter]);
    const loginClientData = Buffer.from(
      JSON.stringify({ type: "webauthn.get", challenge: authChallenge, origin }),
      "utf8"
    );
    const clientDataHash = createHash("sha256").update(loginClientData).digest();
    const sig = sign("sha256", Buffer.concat([loginAuthData, clientDataHash]), privateKey);

    const authResult = verifyAuthenticationAssertion({
      clientDataJSON: toBase64Url(loginClientData),
      authenticatorData: toBase64Url(loginAuthData),
      signature: toBase64Url(sig),
      publicKeySpki: regResult.publicKeySpki,
      prevCounter: regResult.counter,
      expectedChallenge: authChallenge,
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    assert.equal(authResult.nextCounter, 2);

    // Reject wrong origin
    assert.throws(
      () =>
        verifyAuthenticationAssertion({
          clientDataJSON: toBase64Url(loginClientData),
          authenticatorData: toBase64Url(loginAuthData),
          signature: toBase64Url(sig),
          publicKeySpki: regResult.publicKeySpki,
          prevCounter: regResult.counter,
          expectedChallenge: authChallenge,
          expectedOrigin: "https://evil.example",
          expectedRpId: rpId,
        }),
      /origin mismatch/i
    );

    // Reject replayed/non-monotonic counter
    assert.throws(
      () =>
        verifyAuthenticationAssertion({
          clientDataJSON: toBase64Url(loginClientData),
          authenticatorData: toBase64Url(loginAuthData),
          signature: toBase64Url(sig),
          publicKeySpki: regResult.publicKeySpki,
          prevCounter: 2,
          expectedChallenge: authChallenge,
          expectedOrigin: origin,
          expectedRpId: rpId,
        }),
      /counter did not advance/i
    );
  });
});
