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
 *
 * TOK-01 DELTA (classification and alert hygiene, no new detection):
 * - TTL: the default stays 24 h for compatibility with existing
 *   hosts. The TOK-01 lab ran a 30 d token lifetime; a host that
 *   wants the lab lifetime passes `ttlMs: 30 * 24 * 60 * 60 * 1000`
 *   explicitly. Nothing silently changes lifetime under a host.
 * - RETIRED: an expired entry is not forgotten at expiry. It moves
 *   to a retired set kept for `retiredRetentionMs` past expiry
 *   (default 30 d, capacity-capped like the live set). A retired
 *   match is reported with `retired: true` and counts as neither
 *   replay nor cross: before this delta an expired token produced
 *   no match and no flag, and that classification is preserved;
 *   only the visibility is new. After the retention window the
 *   entry is dropped and matches nothing. Capacity eviction from
 *   the live set is unchanged: an evicted token is dropped, not
 *   retired (only expiry retires).
 * - ECHO: `echoSources` names presenter ids the host already knows
 *   echo content back (its own previewer, indexer, or similar). A
 *   match presented by one is labelled `echoSource: true`. A live
 *   cross-identity echo match still sets `cross`, but it is never
 *   upgraded to strong evidence: `strongCross` is exactly
 *   `cross && !echo`, so an echo presenter can never produce it.
 * - ALERT FLOOD CAP: `alerts` counts this scan's matches that pass
 *   a flood cap of `floodCapPerWindow` (default 5) per decoy token
 *   plus presenter per rolling 10 min window. Matches past the cap
 *   are still returned in full; only the alert count is capped, so
 *   a presenter replaying one token in a loop cannot drown the
 *   host's alert channel, and the evidence is never hidden.
 * - NO AUTO-BLOCK: `autoBlock` is always `false`. This module
 *   classifies evidence; any response is the host's decision.
 * - HASH-ONLY LIMIT (honest): the lab store kept token hashes
 *   only. This registry cannot: substring and encoded-needle
 *   scanning needs the token-derived patterns in memory, so each
 *   entry retains the token plus its derived needles (raw, folded,
 *   base64, base64url, hex forms) for its live and retired life.
 *   A memory disclosure of the registry therefore exposes live and
 *   retired tokens, which a hash-only store would not. The delta
 *   adds no new exposure: none of the new fields (`echoSource`,
 *   `retired`, `strongCross`, `alerts`, `autoBlock`) carries the
 *   token or any needle, and the pre-existing `match.token` field
 *   is unchanged for compatibility.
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
/** Default issued-token TTL: 24 h, the canary-echo precedent. Build choice, not frozen.
 * The TOK-01 lab lifetime was 30 d; pass `ttlMs: 30 * 24 * 60 * 60 * 1000` for it. */
export const CANARY_REPLAY_DEFAULT_TTL_MS = 86_400_000;
/** Default issued-set capacity (oldest-first eviction). Build choice, not frozen. */
export const CANARY_REPLAY_DEFAULT_MAX_ISSUED = 10_000;
/** Default retired retention past expiry: 30 d. Build choice, not frozen. */
export const CANARY_REPLAY_DEFAULT_RETIRED_RETENTION_MS = 30 * 86_400_000;
/** Default alert flood cap per decoy token plus presenter per window. */
export const CANARY_REPLAY_DEFAULT_FLOOD_CAP = 5;
/** Alert flood window: a rolling 10 min. */
export const CANARY_REPLAY_FLOOD_WINDOW_MS = 600_000;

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
  /** True when the presenter is a host-declared echo source (`echoSources`). */
  echoSource: boolean;
  /** True when the token had already expired and matched from the retired set. */
  retired: boolean;
}

export interface CanaryReplayScanResult {
  /** At least one live same-identity match (the TOK-01 REPLAY flag). Retired never counts. */
  replay: boolean;
  /** At least one live cross-identity match (recorded separately, never replay). Retired never counts. */
  cross: boolean;
  /** Strong cross-identity evidence: exactly `cross && !echo`. An echo presenter never sets it. */
  strongCross: boolean;
  /**
   * Matches in this scan that pass the alert flood cap (default 5
   * per decoy token plus presenter per rolling 10 min). Matches
   * past the cap are still returned in `matches` in full.
   */
  alerts: number;
  /** Always false: detection and classification only, the host decides any response. */
  autoBlock: false;
  matches: CanaryReplayMatch[];
}

export interface CanaryReplayRequest {
  body?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: string;
}

export interface CreateCanaryReplayRegistryOptions {
  /**
   * Issued-token TTL in ms. Defaults to 24 h for compatibility.
   * The TOK-01 lab lifetime was 30 d: pass `30 * 24 * 60 * 60 * 1000`.
   */
  ttlMs?: number;
  /** Maximum live issued tokens; oldest are evicted first. Defaults to 10,000. */
  maxIssuedTokens?: number;
  /** Clock override (ms epoch), for hosts/tests. Defaults to Date.now. */
  now?: () => number;
  /**
   * Presenter ids the host knows echo content back (its own
   * previewer, indexer, or similar). Their matches are labelled
   * `echoSource: true` and never produce `strongCross`.
   */
  echoSources?: string[];
  /**
   * Alert flood cap per decoy token plus presenter per rolling
   * 10 min window. Defaults to 5; 0 suppresses every alert count
   * while matches are still returned in full.
   */
  floodCapPerWindow?: number;
  /**
   * How long an expired entry stays in the retired set, in ms past
   * expiry, matching as `retired: true`. Defaults to 30 d; 0
   * disables retired matching.
   */
  retiredRetentionMs?: number;
}

export interface CanaryReplayRegistry {
  /** Mint a fresh token for `owner` and record it in the issued set. */
  issue(owner: string): CanaryReplayToken;
  /** Forget one token, or every token owned by `owner`, live or retired. Returns how many were removed. */
  revoke(tokenOrOwner: string): number;
  /** Number of live (unexpired) issued tokens. Retired entries are not counted. */
  size(): number;
  /**
   * Scan one inbound request for issued and retired tokens.
   * `presenter` is the host's identity string for the presenting
   * client; a live match is a replay iff it equals the token's
   * owner. Retired and echo matches are labelled, never upgraded.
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
  /** Alert timestamps inside the flood window, keyed by presenter id. */
  alertLog: Map<string, number[]>;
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
  const echoSources = new Set<string>(
    (options.echoSources ?? []).filter(s => typeof s === "string" && s.length > 0),
  );
  const floodCap = Math.max(
    0,
    Math.floor(options.floodCapPerWindow ?? CANARY_REPLAY_DEFAULT_FLOOD_CAP),
  );
  const retiredRetentionMs = Math.max(
    0,
    Math.floor(options.retiredRetentionMs ?? CANARY_REPLAY_DEFAULT_RETIRED_RETENTION_MS),
  );
  const issued = new Map<string, IssuedEntry>();
  const retired = new Map<string, IssuedEntry>();

  const pruneRetired = (at: number): void => {
    for (const [token, entry] of retired) {
      if (at - entry.issuedAt >= ttlMs + retiredRetentionMs) retired.delete(token);
    }
    while (retired.size > maxIssued) {
      const oldest = retired.keys().next();
      if (oldest.done) break;
      retired.delete(oldest.value);
    }
  };

  const prune = (at: number): void => {
    for (const [token, entry] of issued) {
      if (at - entry.issuedAt >= ttlMs) {
        issued.delete(token);
        // Expiry retires the entry (retention runs from expiry, not
        // from when a later call happens to notice it). Retention 0
        // or an already-elapsed retention window drops it outright.
        if (retiredRetentionMs > 0 && at - entry.issuedAt < ttlMs + retiredRetentionMs) {
          retired.set(token, entry);
        }
      }
    }
    // Capacity eviction is not expiry: evicted tokens are dropped,
    // exactly as before this delta.
    while (issued.size > maxIssued) {
      const oldest = issued.keys().next();
      if (oldest.done) break;
      issued.delete(oldest.value);
    }
    pruneRetired(at);
  };

  /** True when this match may count as an alert under the flood cap. */
  const claimAlert = (entry: IssuedEntry, presenter: string, at: number): boolean => {
    // Drop out-of-window timestamps for every presenter of this
    // decoy, so the log cannot grow past one window of matches.
    for (const [who, stamps] of entry.alertLog) {
      const kept = stamps.filter(ts => at - ts < CANARY_REPLAY_FLOOD_WINDOW_MS);
      if (kept.length === 0) entry.alertLog.delete(who);
      else if (kept.length !== stamps.length) entry.alertLog.set(who, kept);
    }
    if (floodCap === 0) return false;
    const stamps = entry.alertLog.get(presenter) ?? [];
    if (stamps.length >= floodCap) return false;
    stamps.push(at);
    entry.alertLog.set(presenter, stamps);
    return true;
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
      } while (issued.has(token) || retired.has(token));
      const entry: IssuedEntry = {
        token,
        folded: token.toLowerCase(),
        owner,
        issuedAt: at,
        needlesB64: buildNeedles(token, false),
        needlesB64Url: buildNeedles(token, true),
        hexForm: toHexForm(token),
        alertLog: new Map<string, number[]>(),
      };
      issued.set(token, entry);
      prune(at);
      return { token, tag: `[AUDIT-TAG:${token}]`, owner, issuedAt: at };
    },

    revoke(tokenOrOwner) {
      // Revoking forgets the token entirely, live or retired.
      if (issued.delete(tokenOrOwner) || retired.delete(tokenOrOwner)) return 1;
      let removed = 0;
      for (const [token, entry] of issued) {
        if (entry.owner === tokenOrOwner) {
          issued.delete(token);
          removed++;
        }
      }
      for (const [token, entry] of retired) {
        if (entry.owner === tokenOrOwner) {
          retired.delete(token);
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
      const at = now();
      prune(at);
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
      const echoSource = echoSources.has(presenter);
      const matches: CanaryReplayMatch[] = [];
      let alerts = 0;
      const collect = (entries: Iterable<IssuedEntry>, isRetired: boolean): void => {
        for (const entry of entries) {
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
              echoSource,
              retired: isRetired,
            });
            if (claimAlert(entry, presenter, at)) alerts++;
          }
        }
      };
      collect(issued.values(), false);
      collect(retired.values(), true);
      const replay = matches.some(m => m.sameIdentity && !m.retired);
      const cross = matches.some(m => !m.sameIdentity && !m.retired);
      return {
        replay,
        cross,
        strongCross: cross && !echoSource,
        alerts,
        autoBlock: false,
        matches,
      };
    },
  };
}
