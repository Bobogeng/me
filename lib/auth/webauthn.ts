import { createHash, createPublicKey, randomBytes, verify } from "node:crypto";

export function toBase64Url(buf: Buffer | Uint8Array): string {
  return Buffer.from(buf).toString("base64url");
}

export function fromBase64Url(str: string): Buffer {
  return Buffer.from(str, "base64url");
}

export function generateWebAuthnChallenge(): string {
  return randomBytes(32).toString("base64url");
}

function sha256(data: Buffer | string): Buffer {
  return createHash("sha256").update(data).digest();
}

/**
 * Minimal RFC 8949 CBOR decoder supporting integers, byte/text strings,
 * arrays, maps (Map<unknown, unknown>), booleans, and null for WebAuthn attestation objects.
 */
export function decodeCbor(buf: Buffer, startOffset = 0): { value: unknown; nextOffset: number } {
  let offset = startOffset;

  function readUint(additionalInfo: number): number {
    if (additionalInfo < 24) return additionalInfo;
    if (additionalInfo === 24) {
      const val = buf.readUInt8(offset);
      offset += 1;
      return val;
    }
    if (additionalInfo === 25) {
      const val = buf.readUInt16BE(offset);
      offset += 2;
      return val;
    }
    if (additionalInfo === 26) {
      const val = buf.readUInt32BE(offset);
      offset += 4;
      return val;
    }
    if (additionalInfo === 27) {
      const hi = buf.readUInt32BE(offset);
      const lo = buf.readUInt32BE(offset + 4);
      offset += 8;
      return hi * 2 ** 32 + lo;
    }
    throw new Error(`Unsupported CBOR additional info: ${additionalInfo}`);
  }

  function decodeItem(): unknown {
    if (offset >= buf.length) throw new Error("Unexpected end of CBOR buffer");
    const initial = buf.readUInt8(offset);
    offset += 1;

    const major = initial >> 5;
    const info = initial & 0x1f;

    switch (major) {
      case 0: // Unsigned integer
        return readUint(info);
      case 1: // Negative integer (-1 - n)
        return -1 - readUint(info);
      case 2: {
        // Byte string
        const len = readUint(info);
        const slice = buf.subarray(offset, offset + len);
        offset += len;
        return Buffer.from(slice);
      }
      case 3: {
        // UTF-8 text string
        const len = readUint(info);
        const text = buf.subarray(offset, offset + len).toString("utf8");
        offset += len;
        return text;
      }
      case 4: {
        // Array
        const len = readUint(info);
        const arr: unknown[] = [];
        for (let i = 0; i < len; i++) arr.push(decodeItem());
        return arr;
      }
      case 5: {
        // Map
        const len = readUint(info);
        const map = new Map<unknown, unknown>();
        for (let i = 0; i < len; i++) {
          const k = decodeItem();
          const v = decodeItem();
          map.set(k, v);
        }
        return map;
      }
      case 6: {
        // Tag — ignore tag number and decode tagged value
        readUint(info);
        return decodeItem();
      }
      case 7: {
        if (info === 20) return false;
        if (info === 21) return true;
        if (info === 22) return null;
        if (info === 23) return undefined;
        throw new Error(`Unsupported CBOR simple value: ${info}`);
      }
      default:
        throw new Error(`Unsupported CBOR major type: ${major}`);
    }
  }

  const value = decodeItem();
  return { value, nextOffset: offset };
}

export interface ParsedAuthData {
  rpIdHash: Buffer;
  flags: number;
  userPresent: boolean;
  userVerified: boolean;
  hasAttestedCredentialData: boolean;
  counter: number;
  credentialId?: string;
  cosePublicKey?: Map<unknown, unknown>;
}

export function parseAuthenticatorData(authData: Buffer): ParsedAuthData {
  if (authData.length < 37) {
    throw new Error("Authenticator data too short.");
  }

  const rpIdHash = authData.subarray(0, 32);
  const flags = authData.readUInt8(32);
  const counter = authData.readUInt32BE(33);
  const userPresent = Boolean(flags & 0x01);
  const userVerified = Boolean(flags & 0x04);
  const hasAttestedCredentialData = Boolean(flags & 0x40);

  let credentialId: string | undefined;
  let cosePublicKey: Map<unknown, unknown> | undefined;

  if (hasAttestedCredentialData) {
    if (authData.length < 55) {
      throw new Error("Attested credential data truncated.");
    }
    const credIdLen = authData.readUInt16BE(53);
    const credEnd = 55 + credIdLen;
    if (authData.length < credEnd) {
      throw new Error("Credential ID length exceeds buffer.");
    }
    credentialId = toBase64Url(authData.subarray(55, credEnd));
    const decoded = decodeCbor(authData, credEnd);
    if (!(decoded.value instanceof Map)) {
      throw new Error("Invalid COSE public key structure.");
    }
    cosePublicKey = decoded.value;
  }

  return {
    rpIdHash,
    flags,
    userPresent,
    userVerified,
    hasAttestedCredentialData,
    counter,
    credentialId,
    cosePublicKey,
  };
}

/**
 * Converts a WebAuthn COSE public key map (ES256 P-256 alg -7 or RS256 alg -257)
 * into a standard PEM-encoded SPKI public key using Node's native JWK importer.
 */
export function coseKeyToSpkiPem(coseKey: Map<unknown, unknown>): {
  spkiPem: string;
  algorithm: number;
} {
  const kty = coseKey.get(1);
  const alg = coseKey.get(3);

  // EC2 / ES256 (P-256)
  if (kty === 2 && alg === -7) {
    const crv = coseKey.get(-1);
    const x = coseKey.get(-2);
    const y = coseKey.get(-3);
    if (crv !== 1 || !Buffer.isBuffer(x) || !Buffer.isBuffer(y)) {
      throw new Error("Unsupported EC2 COSE key parameters (expected P-256).");
    }
    const keyObj = createPublicKey({
      key: {
        kty: "EC",
        crv: "P-256",
        x: toBase64Url(x),
        y: toBase64Url(y),
      },
      format: "jwk",
    });
    return {
      spkiPem: keyObj.export({ type: "spki", format: "pem" }).toString(),
      algorithm: -7,
    };
  }

  // RSA / RS256
  if (kty === 3 && alg === -257) {
    const n = coseKey.get(-1);
    const e = coseKey.get(-2);
    if (!Buffer.isBuffer(n) || !Buffer.isBuffer(e)) {
      throw new Error("Unsupported RSA COSE key parameters.");
    }
    const keyObj = createPublicKey({
      key: {
        kty: "RSA",
        n: toBase64Url(n),
        e: toBase64Url(e),
      },
      format: "jwk",
    });
    return {
      spkiPem: keyObj.export({ type: "spki", format: "pem" }).toString(),
      algorithm: -257,
    };
  }

  throw new Error(`Unsupported WebAuthn COSE algorithm (kty=${String(kty)}, alg=${String(alg)}).`);
}

interface ClientDataJson {
  type?: string;
  challenge?: string;
  origin?: string;
}

function verifyClientData(params: {
  clientDataJsonB64: string;
  expectedType: "webauthn.create" | "webauthn.get";
  expectedChallenge: string;
  expectedOrigin: string;
}): Buffer {
  const clientDataBuf = fromBase64Url(params.clientDataJsonB64);
  let parsed: ClientDataJson;
  try {
    parsed = JSON.parse(clientDataBuf.toString("utf8")) as ClientDataJson;
  } catch {
    throw new Error("Invalid clientDataJSON.");
  }

  if (parsed.type !== params.expectedType) {
    throw new Error(`Unexpected WebAuthn ceremony type: ${String(parsed.type)}.`);
  }
  if (parsed.challenge !== params.expectedChallenge) {
    throw new Error("WebAuthn challenge mismatch.");
  }
  if (parsed.origin !== params.expectedOrigin) {
    throw new Error(`WebAuthn origin mismatch (got ${String(parsed.origin)}).`);
  }

  return clientDataBuf;
}

export function verifyRegistrationAttestation(params: {
  clientDataJSON: string;
  attestationObject: string;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
}): {
  credentialId: string;
  publicKeySpki: string;
  algorithm: number;
  counter: number;
} {
  verifyClientData({
    clientDataJsonB64: params.clientDataJSON,
    expectedType: "webauthn.create",
    expectedChallenge: params.expectedChallenge,
    expectedOrigin: params.expectedOrigin,
  });

  const attBuf = fromBase64Url(params.attestationObject);
  const decoded = decodeCbor(attBuf, 0).value;
  if (!(decoded instanceof Map)) {
    throw new Error("Invalid attestationObject CBOR.");
  }

  const authData = decoded.get("authData");
  if (!Buffer.isBuffer(authData)) {
    throw new Error("Missing authData in attestationObject.");
  }

  const parsed = parseAuthenticatorData(authData);
  const expectedRpHash = sha256(params.expectedRpId);
  if (!parsed.rpIdHash.equals(expectedRpHash)) {
    throw new Error("RP ID hash mismatch during registration.");
  }
  if (!parsed.userPresent) {
    throw new Error("Authenticator did not verify user presence.");
  }
  if (!parsed.credentialId || !parsed.cosePublicKey) {
    throw new Error("Missing attested credential public key.");
  }

  const { spkiPem, algorithm } = coseKeyToSpkiPem(parsed.cosePublicKey);
  return {
    credentialId: parsed.credentialId,
    publicKeySpki: spkiPem,
    algorithm,
    counter: parsed.counter,
  };
}

export function verifyAuthenticationAssertion(params: {
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
  publicKeySpki: string;
  prevCounter: number;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
}): { nextCounter: number } {
  const clientDataBuf = verifyClientData({
    clientDataJsonB64: params.clientDataJSON,
    expectedType: "webauthn.get",
    expectedChallenge: params.expectedChallenge,
    expectedOrigin: params.expectedOrigin,
  });

  const authDataBuf = fromBase64Url(params.authenticatorData);
  const sigBuf = fromBase64Url(params.signature);

  const parsed = parseAuthenticatorData(authDataBuf);
  const expectedRpHash = sha256(params.expectedRpId);
  if (!parsed.rpIdHash.equals(expectedRpHash)) {
    throw new Error("RP ID hash mismatch during authentication.");
  }
  if (!parsed.userPresent) {
    throw new Error("User presence flag not set.");
  }

  // W3C WebAuthn §7.2 counter check (when authenticator supports monotonic sign counters)
  if (params.prevCounter > 0 && parsed.counter > 0 && parsed.counter <= params.prevCounter) {
    throw new Error("Passkey signature counter did not advance (possible cloned authenticator).");
  }

  const signedPayload = Buffer.concat([authDataBuf, sha256(clientDataBuf)]);
  const ok = verify("sha256", signedPayload, params.publicKeySpki, sigBuf);
  if (!ok) {
    throw new Error("Invalid Passkey cryptographic signature.");
  }

  return { nextCounter: parsed.counter };
}

export function resolveWebAuthnRp(request: Request): {
  rpId: string;
  origin: string;
  rpName: string;
} {
  const rawHost =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host") ||
    new URL(request.url).host;
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (request.url.startsWith("https://") ? "https" : "http");
  const hostname = rawHost.split(":")[0].toLowerCase();
  const rpId = hostname === "127.0.0.1" ? "localhost" : hostname;
  const origin = `${proto}://${rawHost}`;
  return {
    rpId,
    origin,
    rpName: "Bobogeng Admin Workstation",
  };
}
