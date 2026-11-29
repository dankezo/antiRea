/**
 * Form armor: a parameter NAME bound to secret + session + form
 * config (C-JK01, PASS-lab C1127; origin jkphl/antibot N2 + N6).
 *
 * WHAT IT DOES. A form (or a Canary Maze bait/trap surface) carries
 * an armor value under a parameter whose NAME is not fixed: the name
 * is `"antibot_" + sha1(secret + session + serialize([prefix,
 * validators]))`. The armor value is `HMAC-SHA1(key = secret +
 * session, serialize([unique, timestamp]))`. Changing the session,
 * the form, or the validator/config set changes the name, so armor
 * replayed under any other binding is simply NOT FOUND there - it
 * validates as `unvalidated`, never as valid. Validation order is
 * frozen: prefix -> HMAC (constant-time) -> timing window (min 3 s,
 * max 3600 s) checked ONLY after the HMAC passes, so only genuine
 * armor can ever be `stale`; a forgery with an out-of-window
 * timestamp is `invalid_hmac`, never `stale` (the N6 rule: sign
 * first, window after).
 *
 * FAITHFULNESS NOTES (deviations from house pattern, deliberate):
 * - The hashes are SHA-1 / HMAC-SHA-1, NOT the house HMAC-SHA-256.
 *   The frozen construction (PHP original and JS lab alike) uses
 *   SHA-1; the lab measured the BINDING property, and the Node stack
 *   does not force a change. This module is therefore the SDK's only
 *   SHA-1 surface - recorded here and in BUILD-334-REPORT.md as a
 *   conscious decision, open to a future separately-registered
 *   SHA-256 variant.
 * - `serialize` is the lab's stableSerialize (arrays keep order,
 *   object keys sorted, no whitespace, JSON primitives) - NOT PHP
 *   serialize() and NOT the CS-02 canonical serializer. Issuer and
 *   validator share it, which is the measured property; byte values
 *   therefore differ from a jkphl armor for the same inputs (no PHP
 *   interop is claimed or measured).
 * - The lab's simplified HMAC params `[unique, timestamp]` and the
 *   single collapsed `stale` label are kept as measured; the
 *   original's method vector, followup interval and EXPIRED vs
 *   TOO_EARLY split are NOT restored here (that taxonomy is C-JK02's
 *   territory).
 * - No wire format was frozen; the armor is an in-memory object
 *   `{ prefix, unique, timestamp, hmac }`, as in the lab.
 *
 * WHAT THE LAB MEASURED (JS re-implementation of the construction,
 * seeded harness, N=100/arm; internal validity only): cross-session,
 * cross-form/config, forged-session and cross-both replay all
 * accepted 0/100 and labelled `unvalidated` (the kill happens at the
 * prefix step); genuine armor accepted 100/100; validate performs at
 * most 1 HMAC (400 of 500 validations short-circuit at the prefix).
 *
 * VALUE CEILING (frozen, do not soften): advisory/weak vs REA. A
 * real-browser REA/Craft client fetches fresh armor every session
 * and passes; this catches OLD REPLAY KITS. Stateless by design: no
 * server storage; without a secret the whole binding rests on the
 * session id's quality. A config change invalidates ALL outstanding
 * armor - that is the point of config-binding, and its operational
 * cost.
 *
 * ADDITION BEYOND THE LAB (from C-ABT03R RC-1, same build): an
 * empty/missing secret throws at issue and validate entry. The lab
 * never tested empty-secret behaviour; the SDK-wide fail-closed
 * secret discipline does not exempt new modules.
 *
 * C-JK05 ADDITION (3.3.4 fold-in): `checkFormFieldSet` below is the
 * N13 field-set matching rule from the same jkphl dissection,
 * measured in the C-JK05 Step-0 probe (PASS-lab, C1156: all 10 arms
 * at 100/100 over N=100 trials, gates G1-G8, genuine arm FP 0,
 * double run byte-identical). A submission is judged against the
 * field set the server issued: unexpected fields are reported
 * first, missing issued fields second, exactly one verdict per
 * submission. Names compare by FULL path (the N13 path law): a
 * declared `address` covers every `address[...]` child; a declared
 * `address[city]` covers exactly itself. The SDK's own parameters
 * (prefix `antibot_`) are permanently exempt from both checks -
 * which is also the rule's frozen blind spot: a missing honeypot
 * field passes by design, because own params are exempt from the
 * missing check. Framework fields are exempt from the unexpected
 * check only when the host declares them in advance via
 * `frameworkFields` (the lab's frozen declaration was `__state`;
 * the SDK ships no default - a host declares its own framework's
 * fields, never after seeing a verdict).
 *
 * VALUE CEILING (frozen, do not soften): advisory/weak vs REA. A
 * real-browser REA/Craft client submits exactly the issued field
 * set and passes; this rule catches kit form-fillers that add or
 * drop fields. The probe was construction-only on synthetic
 * submissions; the real deviation rate of REA/Craft submissions is
 * unmeasured (that is C-JK05R's territory, needing real captures).
 */

type HashLike = {
  update(data: string, inputEncoding: string): HashLike;
  digest(encoding: "hex"): string;
};

type HmacLike = {
  update(data: string, inputEncoding: string): HmacLike;
  digest(encoding: "hex"): string;
};

type NodeCryptoLike = {
  createHash?: (algorithm: string) => HashLike;
  createHmac?: (algorithm: string, key: string) => HmacLike;
  timingSafeEqual?: (a: Uint8Array, b: Uint8Array) => boolean;
  randomBytes?: (size: number) => Uint8Array;
};

declare const require: ((id: string) => NodeCryptoLike) | undefined;

function getNodeCrypto(): NodeCryptoLike {
  if (typeof require === "function") {
    try {
      const nodeCrypto = require("node:crypto");
      if (nodeCrypto && typeof nodeCrypto.createHash === "function") return nodeCrypto;
    } catch {
      /* fall through to the explicit error */
    }
  }
  throw new Error("node:crypto is not available in this runtime; form armor requires Node.js");
}

function requireCrypto(): Required<NodeCryptoLike> {
  const crypto = getNodeCrypto();
  if (
    typeof crypto.createHash !== "function" ||
    typeof crypto.createHmac !== "function" ||
    typeof crypto.timingSafeEqual !== "function" ||
    typeof crypto.randomBytes !== "function"
  ) {
    throw new Error("form-armor: node:crypto hash/hmac/timingSafeEqual/randomBytes are required.");
  }
  return crypto as Required<NodeCryptoLike>;
}

/** Frozen default armor prefix literal (the lab's `prefix` parameter). */
export const ARMOR_PREFIX_LITERAL = "antibot";
/** Frozen timing window, seconds: armor younger than this is stale (too fast to be a filled form). */
export const ARMOR_MIN_AGE_SEC = 3;
/** Frozen timing window, seconds: armor older than this is stale. */
export const ARMOR_MAX_AGE_SEC = 3600;

/**
 * The lab's stableSerialize: arrays keep order (significant), plain
 * object keys are sorted, primitives render as JSON, no whitespace.
 * Shared by issue and validate - that sharing is the measured
 * property.
 */
export function stableSerializeArmorValue(value: unknown): string {
  if (Array.isArray(value)) {
    return "[" + value.map(stableSerializeArmorValue).join(",") + "]";
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return "{" + keys.map(k => JSON.stringify(k) + ":" + stableSerializeArmorValue(record[k])).join(",") + "}";
  }
  return JSON.stringify(value) ?? "null";
}

function secretToString(secret: string | Uint8Array, caller: string): string {
  if (typeof secret === "string") {
    if (secret.length === 0) {
      throw new Error(`form-armor: ${caller} requires a non-empty secret (fail-closed, C-ABT03R RC-1).`);
    }
    return secret;
  }
  if (secret instanceof Uint8Array) {
    if (secret.length === 0) {
      throw new Error(`form-armor: ${caller} requires a non-empty secret (fail-closed, C-ABT03R RC-1).`);
    }
    // Build choice (the lab's secret was a string): byte secrets are
    // hex-encoded before concatenation.
    let hex = "";
    for (const b of secret) hex += b.toString(16).padStart(2, "0");
    return hex;
  }
  throw new Error(`form-armor: ${caller} requires a non-empty secret (fail-closed, C-ABT03R RC-1).`);
}

function sha1Hex(input: string): string {
  return requireCrypto().createHash("sha1").update(input, "utf8").digest("hex");
}

function hmacSha1Hex(key: string, message: string): string {
  return requireCrypto().createHmac("sha1", key).update(message, "utf8").digest("hex");
}

function randomHex(bytes: number): string {
  const raw = requireCrypto().randomBytes(bytes);
  let hex = "";
  for (const b of raw) hex += b.toString(16).padStart(2, "0");
  return hex;
}

function utf8Bytes(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 0xff;
  return bytes;
}

/** The armor object (in-memory shape, as frozen by the lab). */
export interface FormArmor {
  /** The bound parameter name: `antibot_<40 hex>`. */
  prefix: string;
  /** Per-issuance random id, 16 hex chars. */
  unique: string;
  /** Issuance time, integer seconds. */
  timestamp: number;
  /** HMAC-SHA-1 hex over serialize([unique, timestamp]). */
  hmac: string;
}

export type FormArmorLabel = "valid" | "unvalidated" | "invalid_hmac" | "stale";

export interface FormArmorValidation {
  label: FormArmorLabel;
  ok: boolean;
}

export interface IssueFormArmorOptions {
  /** Prefix literal bound into the name. Defaults to "antibot" (frozen). */
  prefixLiteral?: string;
  /** Per-issuance random id. Defaults to 16 fresh CSPRNG hex chars. */
  unique?: string;
  /** Issuance time, integer seconds. Defaults to the current time. */
  timestamp?: number;
}

export interface ValidateFormArmorOptions {
  /** Prefix literal the armor was issued under. Defaults to "antibot" (frozen). */
  prefixLiteral?: string;
  /** Evaluation time, integer seconds. Defaults to the current time. */
  now?: number;
  /** Minimum armor age, seconds. Defaults to 3 (frozen). */
  minAgeSec?: number;
  /** Maximum armor age, seconds. Defaults to 3600 (frozen). */
  maxAgeSec?: number;
}

/**
 * Compute the bound parameter name for (secret, session, validators)
 * without issuing armor - the name a host renders the field under.
 */
export function armorParameterName(
  secret: string | Uint8Array,
  session: string,
  validators: readonly string[],
  prefixLiteral: string = ARMOR_PREFIX_LITERAL,
): string {
  const secretStr = secretToString(secret, "armorParameterName");
  const digest = sha1Hex(secretStr + session + stableSerializeArmorValue([prefixLiteral, [...validators]]));
  return `${prefixLiteral}_${digest}`;
}

/** Issue armor bound to (secret, session, validators). */
export function issueFormArmor(
  secret: string | Uint8Array,
  session: string,
  validators: readonly string[],
  options: IssueFormArmorOptions = {},
): FormArmor {
  const secretStr = secretToString(secret, "issueFormArmor");
  const prefixLiteral = options.prefixLiteral ?? ARMOR_PREFIX_LITERAL;
  const unique = options.unique ?? randomHex(8);
  const timestamp = Math.floor(options.timestamp ?? Date.now() / 1000);
  const prefix = armorParameterName(secret, session, validators, prefixLiteral);
  const hmac = hmacSha1Hex(secretStr + session, stableSerializeArmorValue([unique, timestamp]));
  return { prefix, unique, timestamp, hmac };
}

/**
 * Validate presented armor under the frozen order: prefix ->
 * HMAC (constant-time) -> timing window. Exactly one label per call.
 */
export function validateFormArmor(
  secret: string | Uint8Array,
  session: string,
  validators: readonly string[],
  armor: FormArmor,
  options: ValidateFormArmorOptions = {},
): FormArmorValidation {
  const secretStr = secretToString(secret, "validateFormArmor");
  const prefixLiteral = options.prefixLiteral ?? ARMOR_PREFIX_LITERAL;
  const now = Math.floor(options.now ?? Date.now() / 1000);
  const minAge = options.minAgeSec ?? ARMOR_MIN_AGE_SEC;
  const maxAge = options.maxAgeSec ?? ARMOR_MAX_AGE_SEC;

  // 1. Prefix: replayed armor is not found under another binding.
  // (Plain inequality, as frozen by the lab; only the HMAC
  // comparison is specified constant-time.)
  const expectedPrefix = armorParameterName(secret, session, validators, prefixLiteral);
  if (!armor || armor.prefix !== expectedPrefix) {
    return { label: "unvalidated", ok: false };
  }

  // Structural sanity before the value check (build choice for the
  // unfrozen malformed-input case): a prefix-matching armor with
  // malformed fields is a value failure, never valid or stale.
  if (
    typeof armor.unique !== "string" ||
    typeof armor.hmac !== "string" ||
    typeof armor.timestamp !== "number" ||
    !Number.isFinite(armor.timestamp)
  ) {
    return { label: "invalid_hmac", ok: false };
  }

  // 2. HMAC, constant-time, over the presented values.
  const expectedHmac = hmacSha1Hex(secretStr + session, stableSerializeArmorValue([armor.unique, armor.timestamp]));
  const presented = utf8Bytes(armor.hmac);
  const expected = utf8Bytes(expectedHmac);
  if (presented.length !== expected.length || !requireCrypto().timingSafeEqual(presented, expected)) {
    return { label: "invalid_hmac", ok: false };
  }

  // 3. Timing window, only after the HMAC passes (N6).
  const age = now - armor.timestamp;
  if (age < minAge || age > maxAge) {
    return { label: "stale", ok: false };
  }
  return { label: "valid", ok: true };
}

/* ------------------------------------------------------------------ */
/* C-JK05 field-set matching (N13) - see the module header.            */
/* ------------------------------------------------------------------ */

export type FormFieldSetVerdict = "pass" | "unexpected_field" | "missing_field";

export interface FormFieldSetResult {
  verdict: FormFieldSetVerdict;
  /** Machine-stable reason: "ok", "not_a_submission", "unexpected:<name>" or "missing:<declared>". */
  reason: string;
}

export interface CheckFormFieldSetOptions {
  /** When true (default), an issued field absent from the submission is `missing_field`. */
  requireComplete?: boolean;
  /** When true, unexpected fields are tolerated (the missing check still applies). Default false. */
  tolerateUnexpected?: boolean;
  /**
   * Framework field names declared IN ADVANCE by the host (e.g.
   * "__state"); exempt from the unexpected check. Declaring a parent
   * name without brackets covers its bracketed children (path law).
   * Default: none.
   */
  frameworkFields?: readonly string[];
  /** Prefix of the SDK's own parameters, permanently exempt from both checks. Default "antibot_". */
  ownPrefix?: string;
}

/**
 * The N13 path law: `declared` covers `name` when they are equal, or
 * when `declared` carries no bracket and `name` is one of its
 * bracketed children. A bracketed declaration covers exactly itself.
 */
function fieldSetCovers(declared: string, name: string): boolean {
  if (declared === name) return true;
  if (!declared.includes("[")) return name.startsWith(declared + "[");
  return false;
}

/**
 * Judge a form submission's field-name set against the issued set.
 * `submittedNames === null` means "no submission in scope" and
 * passes as `not_a_submission` (N13: not a submission to judge).
 * Check order is frozen: unexpected first, missing second; exactly
 * one verdict per call. Advisory signal only - see the header's
 * value ceiling.
 */
export function checkFormFieldSet(
  issued: readonly string[],
  submittedNames: readonly string[] | null,
  options: CheckFormFieldSetOptions = {},
): FormFieldSetResult {
  if (submittedNames === null) return { verdict: "pass", reason: "not_a_submission" };
  const ownPrefix = options.ownPrefix ?? "antibot_";
  const framework = options.frameworkFields ?? [];
  const isOwn = (name: string): boolean => name.startsWith(ownPrefix);
  const isIssued = (name: string): boolean => issued.some(d => fieldSetCovers(d, name));
  const isFramework = (name: string): boolean => framework.some(d => fieldSetCovers(d, name));

  if (!options.tolerateUnexpected) {
    for (const name of submittedNames) {
      if (isOwn(name)) continue;
      if (isIssued(name)) continue;
      if (isFramework(name)) continue;
      return { verdict: "unexpected_field", reason: `unexpected:${name}` };
    }
  }
  if (options.requireComplete ?? true) {
    for (const declared of issued) {
      if (isOwn(declared)) continue; // own params exempt - the frozen honeypot blind spot
      const present = submittedNames.some(n => fieldSetCovers(declared, n));
      if (!present) return { verdict: "missing_field", reason: `missing:${declared}` };
    }
  }
  return { verdict: "pass", reason: "ok" };
}
