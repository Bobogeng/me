"use client";

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator.credentials !== "undefined"
  );
}

function base64UrlToUint8Array(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = window.atob(padded + "=".repeat(padLen));
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function enrollBrowserPasskey(label: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!isWebAuthnSupported()) {
    return { ok: false, error: "This browser does not support WebAuthn Passkeys." };
  }

  const optRes = await fetch("/api/admin/auth/passkey", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "register-options" }),
  });
  const optData = (await optRes.json()) as {
    options?: {
      challenge: string;
      rp: { name: string; id: string };
      user: { id: string; name: string; displayName: string };
      pubKeyCredParams: PublicKeyCredentialParameters[];
      excludeCredentials?: Array<{ id: string; type: "public-key" }>;
      authenticatorSelection?: AuthenticatorSelectionCriteria;
      timeout?: number;
      attestation?: AttestationConveyancePreference;
    };
    error?: string;
  };
  if (!optRes.ok || !optData.options) {
    return { ok: false, error: optData.error ?? "Could not initialize passkey enrollment." };
  }

  const opts = optData.options;
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: base64UrlToUint8Array(opts.challenge),
      rp: opts.rp,
      user: {
        id: base64UrlToUint8Array(opts.user.id),
        name: opts.user.name,
        displayName: opts.user.displayName,
      },
      pubKeyCredParams: opts.pubKeyCredParams,
      excludeCredentials: (opts.excludeCredentials ?? []).map((c) => ({
        id: base64UrlToUint8Array(c.id),
        type: "public-key",
      })),
      authenticatorSelection: opts.authenticatorSelection,
      timeout: opts.timeout ?? 60_000,
      attestation: opts.attestation ?? "none",
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    return { ok: false, error: "Passkey creation was cancelled." };
  }

  const attResp = credential.response as AuthenticatorAttestationResponse;
  const transports = typeof attResp.getTransports === "function" ? attResp.getTransports() : [];

  const verifyRes = await fetch("/api/admin/auth/passkey", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "register-verify",
      label,
      transports,
      response: {
        id: credential.id,
        clientDataJSON: arrayBufferToBase64Url(attResp.clientDataJSON),
        attestationObject: arrayBufferToBase64Url(attResp.attestationObject),
      },
    }),
  });
  const verifyData = (await verifyRes.json()) as { ok?: boolean; error?: string };
  if (!verifyRes.ok) {
    return { ok: false, error: verifyData.error ?? "Passkey verification failed." };
  }
  return { ok: true };
}

export async function authenticateWithPasskey(email?: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!isWebAuthnSupported()) {
    return { ok: false, error: "Passkeys are not supported in this browser." };
  }

  const optRes = await fetch("/api/admin/auth/passkey-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "options", email: email?.trim() || undefined }),
  });
  const optData = (await optRes.json()) as {
    options?: {
      challenge: string;
      rpId: string;
      timeout?: number;
      userVerification?: UserVerificationRequirement;
      allowCredentials?: Array<{ id: string; type: "public-key" }>;
    };
    error?: string;
  };
  if (!optRes.ok || !optData.options) {
    return { ok: false, error: optData.error ?? "Could not start passkey sign-in." };
  }

  const opts = optData.options;
  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: base64UrlToUint8Array(opts.challenge),
      rpId: opts.rpId,
      timeout: opts.timeout ?? 60_000,
      userVerification: opts.userVerification ?? "preferred",
      allowCredentials:
        opts.allowCredentials && opts.allowCredentials.length > 0
          ? opts.allowCredentials.map((c) => ({
              id: base64UrlToUint8Array(c.id),
              type: "public-key",
            }))
          : undefined,
    },
  })) as PublicKeyCredential | null;

  if (!assertion) {
    return { ok: false, error: "Passkey authentication was cancelled." };
  }

  const resp = assertion.response as AuthenticatorAssertionResponse;
  const verifyRes = await fetch("/api/admin/auth/passkey-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "verify",
      credentialId: arrayBufferToBase64Url(assertion.rawId),
      response: {
        clientDataJSON: arrayBufferToBase64Url(resp.clientDataJSON),
        authenticatorData: arrayBufferToBase64Url(resp.authenticatorData),
        signature: arrayBufferToBase64Url(resp.signature),
      },
    }),
  });
  const verifyData = (await verifyRes.json()) as { ok?: boolean; error?: string };
  if (!verifyRes.ok) {
    return { ok: false, error: verifyData.error ?? "Passkey sign-in failed." };
  }
  return { ok: true };
}
