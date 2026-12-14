/**
 * Decode-first content inspection (candidate PHS-02, PASS-lab at
 * cycle C1683).
 *
 * MECHANISM. Pattern matching on raw input is trivially evaded by
 * encoding: the pattern is still there, just wrapped. This module
 * decodes FIRST, then matches host-supplied patterns against the
 * decoded text. Decoding runs at most 3 rounds; each round tries
 * the decoders in a fixed order - URL (percent), HTML entity,
 * hex, base64, ROT13, unicode lookalike / NFKC, leetspeak,
 * despaced - and each decoder that changes the text records one
 * layer. Input and every intermediate output are capped at 8192
 * bytes, so decode bombs truncate instead of expanding.
 *
 * EFFORT SIGNAL. Wrapping content in layers nobody asked for is
 * itself a weak signal of evasion effort, separate from whether
 * the decoded content matches a pattern:
 * - a single canonical URL-encoding layer counts 0 effort (it is
 *   how the web normally transports text); further URL layers
 *   count 1 each;
 * - a layer in a format the endpoint DECLARED (host-asserted via
 *   `declaredFormats`, e.g. a base64 upload field) counts 0
 *   effort but is still decoded for content matching;
 * - every other layer counts 1. `effortFlag` is raised at 2 or
 *   more counted layers.
 * This is a T1-only signal: `consequence: "none"` on every
 * result. Effort alone must never cause friction; at most it
 * corroborates a content match or another independent signal.
 * A content match after decoding is likewise only "the pattern
 * is present once unwrapped", not proof of intent.
 *
 * LAB RECORD. PHS-02 passed the lab at cycle C1683 with the
 * effort law above, including the two negative controls pinned
 * in the tests: canonical single URL-encoding counts 0 layers,
 * and base64 at a declared-format endpoint counts 0 effort while
 * still being content-decoded. No real-traffic rates are claimed.
 *
 * SIMPLIFICATIONS VS THE LAB (pragmatic, documented):
 * - ROT13 has no structural marker, so it is applied only when
 *   rotating reveals a pattern match. A ROT13 layer wrapping a
 *   further encoding (rather than the pattern itself) is missed.
 * - Leetspeak requires a token of at least 5 characters with at
 *   least 2 substitutions, or a transform that reveals a pattern
 *   match; short tokens like "mp3" or uuid segments like "41d4"
 *   are left alone, and some real leet is missed.
 * - Base64 is decoded only for standalone tokens that pass a
 *   canonical-encoding and printable-text gate; embedded or
 *   binary payloads are not decoded, and a genuinely base64
 *   token (a JWT header) counts 1 layer unless declared. Hex
 *   covers `\xNN` escapes and standalone even-length hex tokens
 *   that decode to ASCII text (hex-shaped order ids decoding to
 *   latin1 noise are rejected); space-separated hex bytes and
 *   hex-encoded non-ASCII text are not decoded.
 * - The unicode lookalike map is a Cyrillic/Greek subset plus
 *   fullwidth (via NFKC) and zero-width stripping. Genuine
 *   Cyrillic/Greek text containing lookalike letters is lossily
 *   rewritten in `decoded`; match on the original too if the
 *   host serves those scripts. Pure NFKC normalization (e.g.
 *   ligatures) is applied but never counts as effort.
 * - Despaced joins sequences of at least 4 single characters
 *   separated by one space, dot, hyphen or underscore. A benign
 *   "a b c d" list will count as a layer; that is why effort is
 *   signal-only and needs 2 layers to flag.
 * - Declared formats are host-asserted and not verified against
 *   the endpoint; declaring a format the endpoint does not
 *   actually use blinds the effort signal for that format.
 *
 * Zero dependencies, pure and deterministic (no clock needed).
 */

export type DecodeFirstFormat =
  | "url"
  | "html-entity"
  | "hex"
  | "base64"
  | "rot13"
  | "unicode"
  | "leetspeak"
  | "despaced";

export interface CreateDecodeFirstOptions {
  /**
   * Patterns to look for in the DECODED text. Strings match as
   * case-insensitive substrings; RegExps are cloned without the
   * global/sticky flags so `lastIndex` can never leak between
   * inspections.
   */
  patterns: (RegExp | string)[];
  /**
   * Formats the endpoint declares it legitimately receives
   * (e.g. ["base64"] for an upload field). Declared layers are
   * decoded for content but count 0 effort. Aliases such as
   * "b64", "percent-encoding" or "leet" are accepted; unknown
   * names throw so a typo cannot silently blind the signal.
   */
  declaredFormats?: string[];
}

export interface DecodeFirstEndpoint {
  /** Endpoint label, echoed on the result. */
  name?: string;
  /** Extra declared formats for this endpoint, unioned with the factory set. */
  declaredFormats?: string[];
}

export interface DecodeFirstLayer {
  format: DecodeFirstFormat;
  /** 1-based decode round in which the layer was removed. */
  round: number;
  /** Whether this layer counted toward `effortLayers`. */
  counted: boolean;
  /** Why it counted or not. */
  reason: "undeclared" | "declared" | "canonical-url" | "normalization";
}

export interface DecodeFirstResult {
  /** Text after up to 3 decode rounds, capped at 8192 bytes. */
  decoded: string;
  /** True when any pattern matches the decoded text. */
  contentMatch: boolean;
  /** Indexes into the factory `patterns` array that matched. */
  matchedPatternIndexes: number[];
  /** Counted (undeclared, non-canonical) layers removed. */
  effortLayers: number;
  /** True at 2 or more counted layers. T1 signal only. */
  effortFlag: boolean;
  /** Every layer removed, in order, counted or not. */
  layers: DecodeFirstLayer[];
  /** True when the 8192-byte cap cut the input or an output. */
  truncated: boolean;
  /** Decode rounds that changed the text (0 to 3). */
  roundsUsed: number;
  /** Endpoint label when one was supplied. */
  endpoint: string | undefined;
  /** Always "none": effort and content match are signals, not friction. */
  consequence: "none";
}

export interface DecodeFirst {
  inspect(
    input: string,
    endpoint?: string | DecodeFirstEndpoint,
  ): DecodeFirstResult;
}

const MAX_BYTES = 8192;
const MAX_ROUNDS = 3;
const EFFORT_FLAG_AT = 2;

const FORMAT_ALIASES: Record<string, DecodeFirstFormat> = {
  url: "url",
  urlencoding: "url",
  percent: "url",
  percentencoding: "url",
  uri: "url",
  html: "html-entity",
  htmlentity: "html-entity",
  entity: "html-entity",
  hex: "hex",
  hexadecimal: "hex",
  base64: "base64",
  b64: "base64",
  rot13: "rot13",
  unicode: "unicode",
  nfkc: "unicode",
  lookalike: "unicode",
  homoglyph: "unicode",
  leet: "leetspeak",
  leetspeak: "leetspeak",
  despaced: "despaced",
  spacing: "despaced",
  spaced: "despaced",
};

function normalizeDeclaredFormats(
  names: string[] | undefined,
): Set<DecodeFirstFormat> {
  const out = new Set<DecodeFirstFormat>();
  for (const name of names ?? []) {
    if (typeof name !== "string") {
      throw new TypeError("decodeFirst: declaredFormats must be strings");
    }
    const key = name.toLowerCase().replace(/[-_\s]/g, "");
    const format = FORMAT_ALIASES[key];
    if (!format) {
      throw new RangeError(
        `decodeFirst: unknown declared format "${name}"`,
      );
    }
    out.add(format);
  }
  return out;
}

/** Truncate to at most `maxBytes` UTF-8 bytes, on a code-point boundary. */
function capBytes(
  text: string,
  maxBytes: number,
): { text: string; truncated: boolean } {
  let bytes = 0;
  let index = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    const size = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    if (bytes + size > maxBytes) {
      return { text: text.slice(0, index), truncated: true };
    }
    bytes += size;
    index += ch.length;
  }
  return { text, truncated: false };
}

type CompiledPattern =
  | { kind: "string"; needle: string }
  | { kind: "regexp"; re: RegExp };

function compilePatterns(patterns: (RegExp | string)[]): CompiledPattern[] {
  if (!Array.isArray(patterns)) {
    throw new TypeError("createDecodeFirst: patterns must be an array");
  }
  return patterns.map((pattern) => {
    if (typeof pattern === "string") {
      return { kind: "string", needle: pattern.toLowerCase() };
    }
    if (pattern instanceof RegExp) {
      const flags = pattern.flags.replace(/[gy]/g, "");
      return { kind: "regexp", re: new RegExp(pattern.source, flags) };
    }
    throw new TypeError(
      "createDecodeFirst: patterns must be strings or RegExps",
    );
  });
}

function matchIndexes(
  compiled: CompiledPattern[],
  text: string,
  allowCompact: boolean,
): number[] {
  const lower = text.toLowerCase();
  const compact = allowCompact ? lower.replace(/\s+/g, "") : "";
  const hits: number[] = [];
  compiled.forEach((pattern, i) => {
    if (pattern.kind === "string") {
      if (pattern.needle.length === 0) return;
      if (lower.includes(pattern.needle)) {
        hits.push(i);
      } else if (
        allowCompact &&
        compact.includes(pattern.needle.replace(/\s+/g, ""))
      ) {
        // Only after a despaced layer: "u.n.i.o.n" joins without
        // the word gap, so compare whitespace-insensitively.
        hits.push(i);
      }
    } else if (pattern.re.test(text)) {
      hits.push(i);
    }
  });
  return hits;
}

// --- Individual decoders. Each returns null for "not applicable /
// --- no change", else the transformed text. `countsAsLayer` is
// --- false only for pure NFKC normalization.

interface DecoderOutput {
  text: string;
  countsAsLayer: boolean;
}

function decodeUrl(text: string): DecoderOutput | null {
  if (!/%[0-9a-fA-F]{2}/.test(text)) return null;
  const out = text.replace(/(?:%[0-9a-fA-F]{2})+/g, (run) => {
    try {
      return decodeURIComponent(run);
    } catch {
      // Malformed UTF-8 run: fall back to bytewise latin1.
      return run.replace(/%([0-9a-fA-F]{2})/g, (_m, hex: string) =>
        String.fromCharCode(parseInt(hex, 16)),
      );
    }
  });
  return out === text ? null : { text: out, countsAsLayer: true };
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  colon: ":",
  sol: "/",
  bsol: "\\",
  equals: "=",
  semi: ";",
  lpar: "(",
  rpar: ")",
  period: ".",
  comma: ",",
  excl: "!",
  quest: "?",
  commat: "@",
  dollar: "$",
  percnt: "%",
  plus: "+",
  hyphen: "-",
  lowbar: "_",
  grave: "`",
  lcub: "{",
  rcub: "}",
  lsqb: "[",
  rsqb: "]",
  verbar: "|",
  Hat: "^",
  tilde: "~",
  ast: "*",
  num: "#",
};

function decodeHtmlEntity(text: string): DecoderOutput | null {
  if (!text.includes("&")) return null;
  let changed = false;
  const out = text.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]+);/g,
    (whole, body: string) => {
      if (body.startsWith("#x") || body.startsWith("#X")) {
        const cp = parseInt(body.slice(2), 16);
        if (cp > 0 && cp <= 0x10ffff) {
          changed = true;
          return String.fromCodePoint(cp);
        }
        return whole;
      }
      if (body.startsWith("#")) {
        const cp = parseInt(body.slice(1), 10);
        if (cp > 0 && cp <= 0x10ffff) {
          changed = true;
          return String.fromCodePoint(cp);
        }
        return whole;
      }
      const named = NAMED_ENTITIES[body];
      if (named !== undefined) {
        changed = true;
        return named;
      }
      return whole;
    },
  );
  return changed && out !== text ? { text: out, countsAsLayer: true } : null;
}

function hexBytesToLatin1(hex: string): string {
  let out = "";
  for (let i = 0; i + 1 < hex.length; i += 2) {
    out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
  }
  return out;
}

function isMostlyPrintable(text: string): boolean {
  if (text.length === 0) return false;
  let printable = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 9 || cp === 10 || cp === 13 || (cp >= 32 && cp !== 127)) {
      printable += 1;
    }
  }
  return printable / text.length >= 0.95;
}

function decodeHex(text: string): DecoderOutput | null {
  // Form 1: \xNN escape sequences.
  if (/\\x[0-9a-fA-F]{2}/.test(text)) {
    const out = text.replace(/(?:\\x[0-9a-fA-F]{2})+/g, (run) =>
      hexBytesToLatin1(run.replace(/\\x/g, "")),
    );
    return out === text ? null : { text: out, countsAsLayer: true };
  }
  // Form 2: standalone even-length hex tokens decoding to ASCII
  // text. The ASCII gate matters: order ids like "A1B2C3D4" are
  // hex-shaped but decode to latin1 noise, not text.
  let changed = false;
  const out = text.replace(/\b[0-9a-fA-F]{8,}\b/g, (token) => {
    if (token.length % 2 !== 0) return token;
    const decoded = hexBytesToLatin1(token);
    const asciiText = [...decoded].every((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp === 9 || cp === 10 || cp === 13 || (cp >= 32 && cp <= 126);
    });
    if (!asciiText) return token;
    changed = true;
    return decoded;
  });
  return changed && out !== text ? { text: out, countsAsLayer: true } : null;
}

const B64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function base64DecodeToken(token: string): string | null {
  const urlSafe = token.includes("-") || token.includes("_");
  if (urlSafe && (token.includes("+") || token.includes("/"))) return null;
  const padding = token.endsWith("==") ? 2 : token.endsWith("=") ? 1 : 0;
  const core = padding > 0 ? token.slice(0, -padding) : token;
  if (core.length < 4 || core.length % 4 === 1) return null;
  // Structural gate: plain words and identifiers must not decode.
  const hasDigit = /[0-9]/.test(core);
  const hasUpper = /[A-Z]/.test(core);
  const hasLower = /[a-z]/.test(core);
  const hasSymbol = /[+/]/.test(core) || urlSafe;
  const strong =
    padding > 0 ||
    (hasDigit && hasUpper && hasLower) ||
    (hasSymbol && (hasDigit || hasUpper));
  if (!strong) return null;

  const normalized = core.replace(/-/g, "+").replace(/_/g, "/");
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of normalized) {
    const value = B64_ALPHABET.indexOf(ch);
    if (value < 0) return null;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  // Canonical trailing bits: leftover bits must be zero.
  if (bits > 0 && (buffer & ((1 << bits) - 1)) !== 0) return null;
  if (bytes.length < 3) return null;

  // Re-encode and compare: only canonical encodings decode.
  let reencoded = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] ?? 0;
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    reencoded += B64_ALPHABET[b0 >> 2];
    reencoded += B64_ALPHABET[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    reencoded +=
      b1 === undefined
        ? "="
        : B64_ALPHABET[(((b1 & 15) << 2) | ((b2 ?? 0) >> 6)) & 63];
    reencoded += b2 === undefined ? "=" : B64_ALPHABET[b2 & 63];
  }
  const canonicalCore = reencoded.replace(/=+$/, "");
  const expectedCore = urlSafe
    ? canonicalCore.replace(/\+/g, "-").replace(/\//g, "_")
    : canonicalCore;
  if (expectedCore !== core) return null;

  let decoded: string;
  try {
    decoded = new TextDecoder("utf-8", { fatal: true }).decode(
      new Uint8Array(bytes),
    );
  } catch {
    return null; // Not valid UTF-8 text: not a text payload.
  }
  if (!isMostlyPrintable(decoded) || decoded === token) return null;
  return decoded;
}

function decodeBase64(text: string): DecoderOutput | null {
  let changed = false;
  const out = text.replace(/[A-Za-z0-9+/=_-]{8,}/g, (token) => {
    // A token that is all hex was already considered by the hex
    // decoder this round; do not reinterpret it as base64.
    if (/^[0-9a-fA-F]+$/.test(token)) return token;
    const decoded = base64DecodeToken(token);
    if (decoded === null) return token;
    changed = true;
    return decoded;
  });
  return changed && out !== text ? { text: out, countsAsLayer: true } : null;
}

function rot13(text: string): string {
  return text.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    return String.fromCharCode(
      base + ((ch.charCodeAt(0) - base + 13) % 26),
    );
  });
}

const LOOKALIKES: Record<string, string> = {
  // Cyrillic
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y",
  "х": "x", "і": "i", "ј": "j", "ѕ": "s", "һ": "h", "к": "k",
  "м": "m", "н": "h", "т": "t", "в": "b", "А": "A", "В": "B",
  "Е": "E", "К": "K", "М": "M", "Н": "H", "О": "O", "Р": "P",
  "С": "C", "Т": "T", "Х": "X", "І": "I", "Ј": "J", "Ѕ": "S",
  // Greek
  "α": "a", "ε": "e", "ι": "i", "ο": "o", "ρ": "p", "τ": "t",
  "υ": "u", "χ": "x", "κ": "k", "ν": "v", "Α": "A", "Β": "B",
  "Ε": "E", "Η": "H", "Ι": "I", "Κ": "K", "Μ": "M", "Ν": "N",
  "Ο": "O", "Ρ": "P", "Τ": "T", "Χ": "X", "Ζ": "Z",
};

function decodeUnicode(text: string): DecoderOutput | null {
  const hasLookalike = [...text].some((ch) => ch in LOOKALIKES);
  const hasFullwidth = /[\uFF01-\uFF5E\u3000]/.test(text);
  const hasZeroWidth = /[\u200B\u200C\u200D\uFEFF]/.test(text);
  let out = text.replace(/[\u200B\u200C\u200D\uFEFF]/g, "");
  out = [...out].map((ch) => LOOKALIKES[ch] ?? ch).join("");
  out = out.normalize("NFKC");
  if (out === text) return null;
  return {
    text: out,
    // Pure NFKC normalization is not evasion effort.
    countsAsLayer: hasLookalike || hasFullwidth || hasZeroWidth,
  };
}

const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

function decodeLeetspeak(
  text: string,
  revealsMatch: (candidate: string) => boolean,
): DecoderOutput | null {
  let maxSubs = 0;
  let changed = false;
  const out = text.replace(/[A-Za-z0-9@$]+/g, (token) => {
    // Length floor: short hex/uuid segments like "41d4" are
    // leet-shaped by accident and must not transform.
    if (token.length < 5 || !/[A-Za-z]/.test(token)) return token;
    // Require a leet digit: "@" alone is an email, "$" alone a price.
    if (!/[013457]/.test(token)) return token;
    let subs = 0;
    let decoded = "";
    for (const ch of token) {
      const mapped = LEET_MAP[ch];
      if (mapped !== undefined) {
        subs += 1;
        decoded += mapped;
      } else {
        decoded += ch;
      }
    }
    // Every character must resolve to a letter ("b2b", ids with
    // other digits stay untouched).
    if (subs === 0 || !/^[A-Za-z]+$/.test(decoded)) return token;
    if (subs > maxSubs) maxSubs = subs;
    changed = true;
    return decoded;
  });
  if (!changed || out === text) return null;
  // Single-substitution tokens are common in benign text ("mp3");
  // require 2+ substitutions in one token, or a revealed match.
  if (maxSubs < 2 && !revealsMatch(out)) return null;
  return { text: out, countsAsLayer: true };
}

function decodeDespaced(text: string): DecoderOutput | null {
  let changed = false;
  const out = text.replace(
    /(?<![A-Za-z0-9])[A-Za-z0-9](?:[ .\-_][A-Za-z0-9]){3,}(?![A-Za-z0-9])/g,
    (run) => {
      changed = true;
      return run.replace(/[ .\-_]/g, "");
    },
  );
  if (!changed || out === text) return null;
  // A double space was the word gap between two spaced words.
  return { text: out.replace(/ {2,}/g, " "), countsAsLayer: true };
}

export function createDecodeFirst(
  options: CreateDecodeFirstOptions,
): DecodeFirst {
  if (!options || typeof options !== "object") {
    throw new TypeError("createDecodeFirst: options are required");
  }
  const compiled = compilePatterns(options.patterns);
  const factoryDeclared = normalizeDeclaredFormats(options.declaredFormats);

  const matches = (text: string): boolean =>
    matchIndexes(compiled, text, false).length > 0;

  return {
    inspect(
      input: string,
      endpoint?: string | DecodeFirstEndpoint,
    ): DecodeFirstResult {
      if (typeof input !== "string") {
        throw new TypeError("decodeFirst.inspect: input must be a string");
      }
      let endpointName: string | undefined;
      const declared = new Set(factoryDeclared);
      if (typeof endpoint === "string") {
        endpointName = endpoint;
      } else if (endpoint !== undefined) {
        endpointName = endpoint.name;
        for (const format of normalizeDeclaredFormats(
          endpoint.declaredFormats,
        )) {
          declared.add(format);
        }
      }

      const cappedInput = capBytes(input, MAX_BYTES);
      let current = cappedInput.text;
      let truncated = cappedInput.truncated;
      const layers: DecodeFirstLayer[] = [];
      let effortLayers = 0;
      let urlLayersSeen = 0;
      let roundsUsed = 0;
      let despacedApplied = false;

      const decoders: {
        format: DecodeFirstFormat;
        run: (text: string) => DecoderOutput | null;
      }[] = [
        { format: "url", run: decodeUrl },
        { format: "html-entity", run: decodeHtmlEntity },
        { format: "hex", run: decodeHex },
        { format: "base64", run: decodeBase64 },
        {
          format: "rot13",
          // No structural marker: only when rotation reveals a
          // pattern that is not already present.
          run: (text) => {
            if (matches(text)) return null;
            const rotated = rot13(text);
            return rotated !== text && matches(rotated)
              ? { text: rotated, countsAsLayer: true }
              : null;
          },
        },
        { format: "unicode", run: decodeUnicode },
        {
          format: "leetspeak",
          run: (text) =>
            decodeLeetspeak(
              text,
              (candidate) => !matches(text) && matches(candidate),
            ),
        },
        { format: "despaced", run: decodeDespaced },
      ];

      for (let round = 1; round <= MAX_ROUNDS; round += 1) {
        let changedThisRound = false;
        for (const decoder of decoders) {
          const output = decoder.run(current);
          if (!output || output.text === current) continue;
          const capped = capBytes(output.text, MAX_BYTES);
          if (capped.truncated) truncated = true;

          let counted: boolean;
          let reason: DecodeFirstLayer["reason"];
          if (declared.has(decoder.format)) {
            counted = false;
            reason = "declared";
          } else if (decoder.format === "url" && urlLayersSeen === 0) {
            counted = false;
            reason = "canonical-url";
          } else if (!output.countsAsLayer) {
            counted = false;
            reason = "normalization";
          } else {
            counted = true;
            reason = "undeclared";
          }
          if (decoder.format === "url") urlLayersSeen += 1;
          if (decoder.format === "despaced") despacedApplied = true;
          if (counted) effortLayers += 1;
          layers.push({ format: decoder.format, round, counted, reason });
          current = capped.text;
          changedThisRound = true;
        }
        if (!changedThisRound) break;
        roundsUsed = round;
      }

      const matchedPatternIndexes = matchIndexes(
        compiled,
        current,
        despacedApplied,
      );
      return {
        decoded: current,
        contentMatch: matchedPatternIndexes.length > 0,
        matchedPatternIndexes,
        effortLayers,
        effortFlag: effortLayers >= EFFORT_FLAG_AT,
        layers,
        truncated,
        roundsUsed,
        endpoint: endpointName,
        consequence: "none",
      };
    },
  };
}
