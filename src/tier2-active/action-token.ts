/**
 * Action-match on a signed token (C-ABT01, PASS-lab C1144; origin
 * abitech-antibot-laravel N2/N4 - only the action-match idea
 * transfers; the third-party captcha itself does not).
 *
 * WHAT IT DOES. The SDK mints a small signed token whose payload
 * carries an ACTION claim: `base64url(JSON {action, nonce}) + "." +
 * hex(HMAC-SHA256(secret, payloadPart))`. Verification runs in the
 * frozen order - format -> signature (constant-time) -> strict
 * action match - and returns a DISTINCT reason per failure:
 * `invalid_format`, `invalid_signature`, or `action-mismatch`. The
 * distinct action-mismatch reason is the whole deliverable: a
 * validly-signed token presented at the wrong action is replay or
 * staleness evidence, a different signal from forgery, and the host
 * decides what it means (the C-ABT02R taxonomy maps it to STEP-UP at
 * the enforcement layer; this module returns the reason and converts
 * it into nothing). The signature is verified over the PRESENTED
 * payload part, byte for byte - the payload is never re-serialized
 * before verification.
 *
 * WHAT THE LAB MEASURED (JS re-implementation of the construction,
 * seeded harness, N=100/arm; internal validity only): cross-action
 * replay (login token at checkout) accepted 0/100, all labelled
 * `action-mismatch`; genuine tokens 100/100; forged tokens 0/100,
 * all labelled `invalid_signature`.
 *
 * FROZEN ABSENCES AND MEASURED LIMITS (do not soften, do not "fix"
 * silently - each would be a new construction needing its own
 * registration):
 * - SAME-ACTION REPLAY PASSES, 100/100 measured. The nonce is never
 *   checked for reuse; there is no nonce store and no expiry claim.
 * - Renaming an action invalidates 100% of outstanding legitimate
 *   tokens for the old name (measured operational cost; no aliasing
 *   or versioning was measured).
 * - Advisory/weak vs REA: a real-browser REA/Craft client obtains a
 *   fresh token for the correct action each time and passes. This
 *   catches cross-action replay kits only; it is a trap/maze-tier
 *   signal, not an REA blocker.
 * - The token is verified by VALUE, never by presence (ABP-01
 *   doctrine).
 *
 * ADDITIONS BEYOND THE LAB (house discipline, recorded): an
 * empty/missing secret throws at issue and verify entry (C-ABT03R
 * RC-1), and a token length cap (8192 chars, the cursor NV-2
 * precedent) is enforced before any parsing. The hex signature
 * encoding is kept from the lab (house tokens elsewhere use
 * base64url signatures; the difference is cosmetic and the lab
 * format was kept to stay byte-faithful to the measured token).
 */

type HmacLike = {
  update(data: string, inputEncoding: string): HmacLike;
  digest(encoding: "hex"): string;
};

type NodeCryptoLike = {
  createHmac?: (algorithm: string, key: string | Uint8Array) => HmacLike;
  timingSafeEqual?: (a: Uint8Array, b: Uint8Array) => boolean;
  randomBytes?: (size: number) => Uint8Array;
};

declare const require: ((id: string) => NodeCryptoLike) | undefined;

function getNodeCrypto(): NodeCryptoLike {
  if (typeof require === "function") {
    try {
      const nodeCrypto = require("node:crypto");
      if (nodeCrypto && typeof nodeCrypto.createHmac === "function") return nodeCrypto;
    } catch {
      /* fall through to the explicit error */
    }
  }
  throw new Error("node:crypto is not available in this runtime; action tokens require Node.js");
}

function requireCrypto(): Required<NodeCryptoLike> {
  const crypto = getNodeCrypto();
  if (
    typeof crypto.createHmac !== "function" ||
    typeof crypto.timingSafeEqual !== "function" ||
    typeof crypto.randomBytes !== "function"
  ) {
    throw new Error("action-token: node:crypto hmac/timingSafeEqual/randomBytes are required.");
  }
  return crypto as Required<NodeCryptoLike>;
}

function assertSecret(secret: string | Uint8Array, caller: string): void {
  if (typeof secret === "string" && secret.length > 0) return;
  if (secret instanceof Uint8Array && secret.length > 0) return;
  throw new Error(`action-token: ${caller} requires a non-empty secret (fail-closed, C-ABT03R RC-1).`);
}

/** Token length cap enforced before parsing (house NV-2 precedent). Build addition, not lab-frozen. */
export const ACTION_TOKEN_MAX_LENGTH = 8192;

const B64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function base64UrlEncode(text: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
  }
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] as number;
    const b1 = i + 1 < bytes.length ? (bytes[i + 1] as number) : 0;
    const b2 = i + 2 < bytes.length ? (bytes[i + 2] as number) : 0;
    out += B64URL[(b0 >> 2) & 63];
    out += B64URL[((b0 & 3) << 4) | (b1 >> 4)];
    if (i + 1 < bytes.length) out += B64URL[((b1 & 15) << 2) | (b2 >> 6)];
    if (i + 2 < bytes.length) out += B64URL[b2 & 63];
  }
  return out;
}

function base64UrlDecode(segment: string): string | undefined {
  if (!/^[A-Za-z0-9_-]+$/.test(segment)) return undefined;
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of segment) {
    const value = B64URL.indexOf(char);
    if (value < 0) return undefined;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  // UTF-8 decode (payloads are JSON with ASCII action names in
  // practice; a full decoder keeps non-ASCII actions honest).
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    const b0 = bytes[i] as number;
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if ((b0 & 0xe0) === 0xc0 && i + 1 < bytes.length) {
      out += String.fromCharCode(((b0 & 0x1f) << 6) | ((bytes[i + 1] as number) & 0x3f));
      i += 1;
    } else if ((b0 & 0xf0) === 0xe0 && i + 2 < bytes.length) {
      out += String.fromCharCode(
        ((b0 & 0x0f) << 12) | (((bytes[i + 1] as number) & 0x3f) << 6) | ((bytes[i + 2] as number) & 0x3f),
      );
      i += 2;
    } else {
      return undefined;
    }
  }
  return out;
}

function hmacSha256Hex(secret: string | Uint8Array, message: string): string {
  return requireCrypto().createHmac("sha256", secret).update(message, "utf8").digest("hex");
}

function hexToBytes(hex: string): Uint8Array | undefined {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return undefined;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function randomHex(bytes: number): string {
  const raw = requireCrypto().randomBytes(bytes);
  let hex = "";
  for (const b of raw) hex += b.toString(16).padStart(2, "0");
  return hex;
}

export type ActionTokenRejection = "invalid_format" | "invalid_signature" | "action-mismatch";

export type ActionTokenValidation =
  | { ok: true; action: string; nonce: string }
  | { ok: false; reason: ActionTokenRejection };

export interface IssueActionTokenOptions {
  /** Per-token nonce. Defaults to 16 fresh CSPRNG hex chars (frozen shape). */
  nonce?: string;
}

/** Mint an action token for `action` (frozen construction). */
export function issueActionToken(
  secret: string | Uint8Array,
  action: string,
  options: IssueActionTokenOptions = {},
): string {
  assertSecret(secret, "issueActionToken");
  if (typeof action !== "string" || action.length === 0) {
    throw new Error("action-token: action must be a non-empty string.");
  }
  const nonce = options.nonce ?? randomHex(8);
  // Insertion order action, nonce - the lab's payload shape. The
  // signature covers the encoded string verbatim.
  const payloadPart = base64UrlEncode(JSON.stringify({ action, nonce }));
  return `${payloadPart}.${hmacSha256Hex(secret, payloadPart)}`;
}

/**
 * Verify an action token against the host-supplied expected action,
 * in the frozen order: format -> signature -> action match.
 */
export function validateActionToken(
  secret: string | Uint8Array,
  token: string,
  expectedAction: string,
): ActionTokenValidation {
  assertSecret(secret, "validateActionToken");

  // 1. Format.
  if (typeof token !== "string" || token.length === 0 || token.length > ACTION_TOKEN_MAX_LENGTH) {
    return { ok: false, reason: "invalid_format" };
  }
  const parts = token.split(".");
  if (parts.length !== 2) return { ok: false, reason: "invalid_format" };
  const [payloadPart, signaturePart] = parts as [string, string];
  const payloadText = base64UrlDecode(payloadPart);
  if (payloadText === undefined) return { ok: false, reason: "invalid_format" };
  let payload: unknown;
  try {
    payload = JSON.parse(payloadText);
  } catch {
    return { ok: false, reason: "invalid_format" };
  }
  if (
    payload === null ||
    typeof payload !== "object" ||
    typeof (payload as { action?: unknown }).action !== "string" ||
    typeof (payload as { nonce?: unknown }).nonce !== "string"
  ) {
    return { ok: false, reason: "invalid_format" };
  }
  const claims = payload as { action: string; nonce: string };

  // 2. Signature over the PRESENTED payload part, constant-time.
  const expectedSig = hexToBytes(hmacSha256Hex(secret, payloadPart));
  const presentedSig = hexToBytes(signaturePart);
  if (
    !expectedSig ||
    !presentedSig ||
    presentedSig.length !== expectedSig.length ||
    !requireCrypto().timingSafeEqual(presentedSig, expectedSig)
  ) {
    return { ok: false, reason: "invalid_signature" };
  }

  // 3. Action match, strict string equality.
  if (claims.action !== expectedAction) {
    return { ok: false, reason: "action-mismatch" };
  }
  return { ok: true, action: claims.action, nonce: claims.nonce };
}
