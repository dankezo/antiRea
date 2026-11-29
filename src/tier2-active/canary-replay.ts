/**
 * Canary replay detection (TOK-01 CANARY-REPLAY, PASS-lab C1076;
 * CNH-01 ENCODED-CANARY-REPLAY, PASS-lab C1078).
 *
 * WHAT IT DETECTS. A decoy response carries a canary token in an
 * `audit_tag` field, embedded as `[AUDIT-TAG:tok1-<16 hex>]`. If the
 * SAME identity later presents that exact token in an inbound request,
 * an automated pipeline has carried decoy content into another
 * request: replay evidence, not just a decoy visit (that is C35
 * TOUCH). Cross-identity presentation is detected and recorded
 * separately; it is never counted as replay (that shape belongs to
 * canary-echo's signed reference ids, a different mechanism this
 * module does not touch).
 *
 * THE FROZEN LAB LAW, translated without re-invention:
 * - matching is against the ISSUED-token set only, never against the
 *   token's shape. A shaped-but-unissued value must never flag: that
 *   was a KILL-worthy design flaw in the registrations, not a
 *   calibration issue (TOK-G2 / CNH-G2 negative controls, 0/2000).
 * - TOK-01 detector: exact string match over body + headers + query.
 * - CNH-01 detector: the request serialized whole as ONE haystack,
 *   with sub-detectors (a) raw case-folded substring, (b) base64
 *   needles at all 3 byte alignments (needle = base64(a zero bytes ||
 *   token), first and last 4 chars trimmed, floor 8 chars; lengths
 *   20/24/24 for a 21-byte token), (c) base64url needles, same
 *   construction (lengths 20/22/23 - NOT the base64 numbers; copying
 *   them is a frozen-known trap), (d) hex(token bytes) substring in
 *   the case-folded haystack. No decoding of arbitrary blobs, no
 *   multi-layer decode: known values only. Base64 and base64url
 *   overlap heavily (most needles carry no alphabet-distinguishing
 *   character); they are ONE mechanism with two alphabets, not two
 *   independent defence layers.
 * - token format: TOK-01 froze lowercase hex; CNH-01 deliberately
 *   froze mixed-case hex (on an all-lowercase token the case-fold arm
 *   would be degenerate). This module issues the CNH-01 mixed-case
 *   form (a superset for detection: TOK-01's exact match is the raw
 *   arm without case-folding) and scans case-sensitively AND
 *   case-folded, so a lowercase-issued token from any other issuer
 *   sharing the format is still caught verbatim. This unification is
 *   a BUILD decision (flagged gap in both registrations), recorded
 *   here and in BUILD-334-REPORT.md.
 *
 * WHAT THE LAB MEASURED (synthetic decoy surface, seeded harness;
 * internal validity only - no real REA/agent has carried a token):
 * TOK-01: detection 600/600 across body/header/query channels,
 * cross-identity 50 presented / 50 detected / 0 counted as replay,
 * FP 0/2000 issued + 0/2000 unissued control, cost median ~0.0006 ms
 * per scan at the lab corpus. CNH-01: 1000/1000 across raw / base64 /
 * base64url / hex / lowercase arms, FP 0/2000 + 0/2000, cost median
 * 0.0716 ms per scan with the issued set FIXED at 200 tokens (1600
 * patterns) - only ~28% headroom under the 0.1 ms ceiling. COST DOES
 * NOT SCALE BY CONSTRUCTION: needle count grows linearly with the
 * issued set (9 patterns per token). A host expecting a large live
 * issued set must re-measure before raising `maxIssuedTokens`; the
 * registrations give no cap.
 *
 * SCOPE LIMITS (frozen, do not soften): transforms beyond the frozen
 * forms are NOT measured - fragmented echo split across requests or
 * fields, whole-document re-encoding, truncation, paraphrase. A flag
 * from this module is detection evidence for the host to weigh; the
 * registrations freeze detection only and assign no score weight,
 * response, or block. This module does not claim to block replay.
 *
 * BUILD DECISIONS the registrations left open (recorded, not frozen):
 * identity is a host-supplied string (the registrations never define
 * it); the issued set is in-memory with a TTL (default 24 h, the
 * canary-echo precedent) and a capacity cap with oldest-first
 * eviction (default 10,000 tokens); the haystack is body + header
 * values + query joined with "\n" (serialisation was pin-internal).
 */

type NodeCryptoLike = {
  randomBytes?: (size: number) => Uint8Array;
};

declare const require: ((id: string) => NodeCryptoLike) | undefined;

function getNodeCrypto(): NodeCryptoLike {
  if (typeof require === "function") {
    try {
      const nodeCrypto = require("node:crypto");
      if (nodeCrypto && typeof nodeCrypto.randomBytes === "function") return nodeCrypto;
    } catch {
      /* fall through to the explicit error */
    }
  }
  throw new Error("node:crypto is not available in this runtime; canary replay requires Node.js");
}

const TOKEN_PREFIX = "tok1-";
const TOKEN_HEX_CHARS = 16;
/** Default issued-token TTL: 24 h, the canary-echo precedent. Build choice, not frozen. */
export const CANARY_REPLAY_DEFAULT_TTL_MS = 86_400_000;
/** Default issued-set capacity (oldest-first eviction). Build choice, not frozen. */
export const CANARY_REPLAY_DEFAULT_MAX_ISSUED = 10_000;

function randomHexMixedCase(bytes: number): string {
  const crypto = getNodeCrypto();
  if (typeof crypto.randomBytes !== "function") {
    throw new Error("canary-replay: node:crypto randomBytes is required to mint canary tokens.");
  }
  const raw = crypto.randomBytes(bytes);
  const caseBits = crypto.randomBytes(bytes);
  let hex = "";
  for (let i = 0; i < raw.length; i++) {
    const byte = raw[i] as number;
    const hi = (byte >> 4) & 0xf;
    const lo = byte & 0xf;
    const hiChar = hi.toString(16);
    const loChar = lo.toString(16);
    hex += ((caseBits[i] as number) & 1) === 1 ? hiChar.toUpperCase() : hiChar;
    hex += ((caseBits[i] as number) & 2) === 2 ? loChar.toUpperCase() : loChar;
  }
  return hex;
}

/** One issued canary token and its needle set (CNH-01 construction). */
export interface CanaryReplayToken {
  /** The bare token, `tok1-` + 16 mixed-case hex chars. */
  token: string;
  /** The decoy-doc embedding: `[AUDIT-TAG:<token>]`. */
  tag: string;
  /** Identity the token was issued to. */
  owner: string;
  /** Issuance time, ms epoch. */
  issuedAt: number;
}

export interface CanaryReplayMatch {
  token: string;
  owner: string;
  /** True when the presenter is the token's owner (a REPLAY); false = cross-identity. */
  sameIdentity: boolean;
  /** Which sub-detector caught it: "raw" | "raw-folded" | "base64" | "base64url" | "hex". */
  via: "raw" | "raw-folded" | "base64" | "base64url" | "hex";
}

export interface CanaryReplayScanResult {
  /** At least one same-identity match (the TOK-01 REPLAY flag). */
  replay: boolean;
  /** At least one cross-identity match (recorded separately, never replay). */
  cross: boolean;
  matches: CanaryReplayMatch[];
}

export interface CanaryReplayRequest {
  body?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: string;
}

export interface CreateCanaryReplayRegistryOptions {
  /** Issued-token TTL in ms. Defaults to 24 h. */
  ttlMs?: number;
  /** Maximum live issued tokens; oldest are evicted first. Defaults to 10,000. */
  maxIssuedTokens?: number;
  /** Clock override (ms epoch), for hosts/tests. Defaults to Date.now. */
  now?: () => number;
}

export interface CanaryReplayRegistry {
  /** Mint a fresh token for `owner` and record it in the issued set. */
  issue(owner: string): CanaryReplayToken;
  /** Forget one token, or every token owned by `owner`. Returns how many were removed. */
  revoke(tokenOrOwner: string): number;
  /** Number of live (unexpired) issued tokens. */
  size(): number;
  /**
   * Scan one inbound request for issued tokens. `presenter` is the
   * host's identity string for the presenting client; a match is a
   * replay iff it equals the token's owner.
   */
  scan(request: CanaryReplayRequest, presenter: string): CanaryReplayScanResult;
}

interface IssuedEntry {
  token: string;
  folded: string;
  owner: string;
  issuedAt: number;
  needlesB64: string[];
  needlesB64Url: string[];
  hexForm: string;
}

const B64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const B64URL_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function encodeWithAlphabet(bytes: readonly number[], alphabet: string, pad: boolean): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] as number;
    const b1 = i + 1 < bytes.length ? (bytes[i + 1] as number) : 0;
    const b2 = i + 2 < bytes.length ? (bytes[i + 2] as number) : 0;
    out += alphabet[(b0 >> 2) & 63];
    out += alphabet[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? alphabet[((b1 & 15) << 2) | (b2 >> 6)] : pad ? "=" : "";
    out += i + 2 < bytes.length ? alphabet[b2 & 63] : pad ? "=" : "";
  }
  return out;
}

/**
 * CNH-01 needle construction: for byte alignment a in {0,1,2}, encode
 * (a zero bytes || token bytes), trim the first 4 and last 4 chars,
 * drop needles shorter than 8 chars. Prefix-independent by
 * construction (asserted over all 1000 issued tokens in the lab).
 */
function buildNeedles(token: string, urlSafe: boolean): string[] {
  const tokenBytes: number[] = [];
  for (let i = 0; i < token.length; i++) tokenBytes.push(token.charCodeAt(i) & 0xff);
  const needles: string[] = [];
  for (let a = 0; a < 3; a++) {
    const prefixed = [...new Array<number>(a).fill(0), ...tokenBytes];
    const encoded = encodeWithAlphabet(prefixed, urlSafe ? B64URL_ALPHABET : B64_ALPHABET, !urlSafe);
    const needle = encoded.slice(4, encoded.length - 4);
    if (needle.length >= 8 && !needles.includes(needle)) needles.push(needle);
  }
  return needles;
}

function toHexForm(token: string): string {
  let hex = "";
  for (let i = 0; i < token.length; i++) {
    hex += (token.charCodeAt(i) & 0xff).toString(16).padStart(2, "0");
  }
  return hex;
}

export function createCanaryReplayRegistry(
  options: CreateCanaryReplayRegistryOptions = {},
): CanaryReplayRegistry {
  const ttlMs = Math.max(1, Math.floor(options.ttlMs ?? CANARY_REPLAY_DEFAULT_TTL_MS));
  const maxIssued = Math.max(1, Math.floor(options.maxIssuedTokens ?? CANARY_REPLAY_DEFAULT_MAX_ISSUED));
  const now = options.now ?? Date.now;
  const issued = new Map<string, IssuedEntry>();

  const prune = (at: number): void => {
    for (const [token, entry] of issued) {
      if (at - entry.issuedAt >= ttlMs) issued.delete(token);
    }
    while (issued.size > maxIssued) {
      const oldest = issued.keys().next();
      if (oldest.done) break;
      issued.delete(oldest.value);
    }
  };

  return {
    issue(owner) {
      if (typeof owner !== "string" || owner.length === 0) {
        throw new Error("canary-replay: owner identity must be a non-empty string.");
      }
      const at = now();
      prune(at);
      let token = "";
      do {
        token = TOKEN_PREFIX + randomHexMixedCase(TOKEN_HEX_CHARS / 2);
      } while (issued.has(token));
      const entry: IssuedEntry = {
        token,
        folded: token.toLowerCase(),
        owner,
        issuedAt: at,
        needlesB64: buildNeedles(token, false),
        needlesB64Url: buildNeedles(token, true),
        hexForm: toHexForm(token),
      };
      issued.set(token, entry);
      prune(at);
      return { token, tag: `[AUDIT-TAG:${token}]`, owner, issuedAt: at };
    },

    revoke(tokenOrOwner) {
      if (issued.delete(tokenOrOwner)) return 1;
      let removed = 0;
      for (const [token, entry] of issued) {
        if (entry.owner === tokenOrOwner) {
          issued.delete(token);
          removed++;
        }
      }
      return removed;
    },

    size() {
      prune(now());
      return issued.size;
    },

    scan(request, presenter) {
      prune(now());
      const parts: string[] = [];
      if (typeof request.body === "string" && request.body.length > 0) parts.push(request.body);
      if (request.headers) {
        for (const value of Object.values(request.headers)) {
          if (typeof value === "string") parts.push(value);
          else if (Array.isArray(value)) for (const v of value) if (typeof v === "string") parts.push(v);
        }
      }
      if (typeof request.query === "string" && request.query.length > 0) parts.push(request.query);
      const haystack = parts.join("\n");
      const foldedHaystack = haystack.toLowerCase();
      const matches: CanaryReplayMatch[] = [];
      for (const entry of issued.values()) {
        let via: CanaryReplayMatch["via"] | undefined;
        if (haystack.includes(entry.token)) via = "raw";
        else if (foldedHaystack.includes(entry.folded)) via = "raw-folded";
        else if (entry.needlesB64.some(n => haystack.includes(n))) via = "base64";
        else if (entry.needlesB64Url.some(n => haystack.includes(n))) via = "base64url";
        else if (foldedHaystack.includes(entry.hexForm)) via = "hex";
        if (via) {
          matches.push({
            token: entry.token,
            owner: entry.owner,
            sameIdentity: entry.owner === presenter,
            via,
          });
        }
      }
      return {
        replay: matches.some(m => m.sameIdentity),
        cross: matches.some(m => !m.sameIdentity),
        matches,
      };
    },
  };
}
