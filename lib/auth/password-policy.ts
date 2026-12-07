export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

const WEAK_DICTIONARY_WORDS = [
  "password",
  "passphrase",
  "admin",
  "administrator",
  "welcome",
  "letmein",
  "rahasia",
  "bobogeng",
  "portfolio",
  "qwerty",
  "asdfgh",
  "zxcvbn",
  "iloveyou",
  "monkey",
  "dragon",
  "123456",
  "654321",
  "12345678",
  "000000",
] as const;

const GENERIC_EMAIL_PROVIDERS = new Set([
  "gmail",
  "yahoo",
  "outlook",
  "hotmail",
  "icloud",
  "proton",
  "protonmail",
  "live",
  "mail",
]);

export function normalizeLeetspeak(value: string): string {
  return value
    .toLowerCase()
    .replaceAll("@", "a")
    .replaceAll("4", "a")
    .replaceAll("0", "o")
    .replaceAll("3", "e")
    .replaceAll("1", "i")
    .replaceAll("!", "i")
    .replaceAll("$", "s")
    .replaceAll("5", "s")
    .replaceAll("7", "t")
    .replaceAll("+", "t");
}

export interface PasswordRuleResult {
  id: string;
  label: string;
  passed: boolean;
}

export interface PasswordPolicyEvaluation {
  valid: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  rules: PasswordRuleResult[];
  errors: string[];
}

export function evaluatePasswordPolicy(
  password: string,
  context: { email?: string; name?: string } = {}
): PasswordPolicyEvaluation {
  const normalized = normalizeLeetspeak(password);
  const lengthOk = password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH;

  const hasRepeatRun = /(.)\1{3,}/.test(password) || /(.{2,4})\1{2,}/.test(normalized);
  const hasWeakWord = WEAK_DICTIONARY_WORDS.some((word) => normalized.includes(word));

  const personalTokens: string[] = [];
  if (context.email) {
    const localPart = context.email.split("@")[0] ?? "";
    for (const token of localPart.split(/[._\-+\s]+/)) {
      const clean = token.toLowerCase();
      if (clean.length >= 4 && !GENERIC_EMAIL_PROVIDERS.has(clean)) {
        personalTokens.push(clean);
      }
    }
  }
  if (context.name) {
    for (const token of context.name.split(/[._\-+\s]+/)) {
      const clean = token.toLowerCase();
      if (clean.length >= 4) personalTokens.push(clean);
    }
  }
  const hasPersonalToken = personalTokens.some((tok) => normalized.includes(tok));

  const classesCount = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length;

  const complexityOk = classesCount >= 3 || password.length >= 16;

  const rules: PasswordRuleResult[] = [
    {
      id: "length",
      label: `${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters (paste supported)`,
      passed: lengthOk,
    },
    {
      id: "variety",
      label: "3+ character classes (or 16+ char passphrase)",
      passed: complexityOk,
    },
    {
      id: "patterns",
      label: "No common words, keyboard walks, or repeated sequences",
      passed: !hasWeakWord && !hasRepeatRun,
    },
    {
      id: "personal",
      label: "Does not contain your email or brand tokens",
      passed: !hasPersonalToken,
    },
  ];

  const errors = rules.filter((r) => !r.passed).map((r) => r.label);
  const valid = errors.length === 0;

  let score: 0 | 1 | 2 | 3 | 4 = 0;
  if (password.length > 0) {
    const passedCount = rules.filter((r) => r.passed).length;
    if (!lengthOk || hasWeakWord || hasPersonalToken) {
      score = 1;
    } else if (passedCount === 4 && password.length >= 18) {
      score = 4;
    } else if (passedCount === 4) {
      score = 3;
    } else {
      score = 2;
    }
  }

  return { valid, score, rules, errors };
}

async function sha1HexUpper(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

export interface HibpCheckResult {
  status: "safe" | "pwned" | "skipped";
  count: number;
}

/**
 * HIBP k-Anonymity check (NIST SP 800-63B-4):
 * Only sends the first 5 uppercase SHA-1 hex characters with `Add-Padding: true`.
 * Fails open safely after 3.5s so upstream outages never lock out legitimate admins.
 */
export async function checkHibpPwned(password: string): Promise<HibpCheckResult> {
  if (!password || typeof globalThis.crypto?.subtle === "undefined") {
    return { status: "skipped", count: 0 };
  }

  const hash = await sha1HexUpper(password);
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "Add-Padding": "true" },
      signal: controller.signal,
    });
    if (!res.ok) return { status: "skipped", count: 0 };
    const text = await res.text();
    for (const line of text.split(/\r?\n/)) {
      const [rowSuffix, rawCount] = line.split(":");
      if (!rowSuffix || !rawCount) continue;
      const count = Number.parseInt(rawCount.trim(), 10);
      if (count > 0 && rowSuffix.trim().toUpperCase() === suffix) {
        return { status: "pwned", count };
      }
    }
    return { status: "safe", count: 0 };
  } catch {
    return { status: "skipped", count: 0 };
  } finally {
    clearTimeout(timer);
  }
}

/** Unbiased CSPRNG password generator using rejection sampling over Web Crypto. */
export function generateStrongPassword(length = 20): string {
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const symbols = "!@#$%^&*-_=+";
  const all = lower + upper + digits + symbols;

  const pick = (charset: string): string => {
    const maxUnbiased = Math.floor(256 / charset.length) * charset.length;
    const buf = new Uint8Array(1);
    while (true) {
      globalThis.crypto.getRandomValues(buf);
      if (buf[0] < maxUnbiased) {
        return charset[buf[0] % charset.length];
      }
    }
  };

  const chars = [pick(lower), pick(upper), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
