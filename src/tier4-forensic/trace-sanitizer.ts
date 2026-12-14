/**
 * Trace sanitizer - candidate C-HS01 (ADVISORY hygiene control,
 * 2026-12-01; REGISTRATION-C-HS01-STEP0-2026-12-01.md in the
 * research tree). Sanitizing is HYGIENE, not a detection signal: it
 * protects stored evidence (HAR files, request logs, shared traces)
 * from leaking the secrets that passed through them, while keeping
 * the trace analysable. No blocking decision may ever rest on it.
 *
 * THE FROZEN RULE SET, translated without re-invention:
 * - R1: sensitive header names (authorization, cookie, set-cookie,
 *   x-api-key, x-auth-token, x-csrf-token, x-xsrf-token and kin) -
 *   value replaced with "[REDACTED]".
 * - R2: any header whose lowercase name CONTAINS a sensitive keyword
 *   (token, auth, secret, session, csrf, xsrf, key, cookie,
 *   signature, credential, password, jwt) - value "[REDACTED]".
 * - R3: URL-bearing headers (referer, location, content-location,
 *   refresh, :path) - keep scheme / host / path and parameter NAMES,
 *   redact parameter VALUES and the fragment.
 * - R4: every cookie value - "[REDACTED]" (cookie names kept).
 * - R5: bodies - JSON: redact every scalar recursively, preserving
 *   keys and structure; urlencoded: keep field names, redact
 *   values; multipart: keep field names only.
 * URL headers are governed by R3 only (never R1 / R2).
 *
 * WHAT THE LAB MEASURED (synthetic corpus, 48 entries, 96 planted
 * secrets, two passes byte-identical): leakage 0 / 96; the five
 * analysis sets computed on raw vs sanitized traces (entry points,
 * field names, header names, login pages, validated URIs) were
 * IDENTICAL - redaction removed the secrets and none of the
 * analysable shape. Not measured at Step 0 (recorded, not hidden):
 * operational cost on real traces, and any effect on real traffic -
 * there is none by construction, this runs on stored copies.
 *
 * Complementary layer (lab design note): salted-HMAC hashing
 * (the C-AX04 direction) protects identifiers at storage time;
 * scrubbing protects evidence content. They are not substitutes.
 */

export interface TraceHeader {
  name: string;
  value: string;
}

export interface TraceEntry {
  method?: string;
  url?: string;
  requestHeaders?: TraceHeader[];
  responseHeaders?: TraceHeader[];
  /** Raw body text (JSON, urlencoded, multipart or plain). */
  requestBody?: string;
  responseBody?: string;
  [key: string]: unknown;
}

export const REDACTED = "[REDACTED]";

const SENSITIVE_NAMES = new Set([
  "authorization", "cookie", "set-cookie", "x-api-key", "x-auth-token",
  "x-csrf-token", "x-xsrf-token", "proxy-authorization", "x-session-id",
]);
const SENSITIVE_KEYWORDS = ["token", "auth", "secret", "session", "csrf", "xsrf", "key", "cookie", "signature", "credential", "password", "jwt"];
const URL_HEADERS = new Set(["referer", "location", "content-location", "refresh", ":path"]);

function redactUrl(raw: string): string {
  try {
    const u = new URL(raw);
    for (const key of [...u.searchParams.keys()]) u.searchParams.set(key, REDACTED);
    u.hash = "";
    return u.toString();
  } catch {
    // Not an absolute URL: redact query values by shape.
    return raw.replace(/([?&][^=&#]+)=([^&#]*)/g, `$1=${REDACTED}`).replace(/#.*$/, "");
  }
}

function redactCookieHeader(value: string): string {
  return value
    .split(/;\s*/)
    .map((pair) => {
      const eq = pair.indexOf("=");
      return eq === -1 ? pair : `${pair.slice(0, eq)}=${REDACTED}`;
    })
    .join("; ");
}

export function sanitizeHeader(header: TraceHeader): TraceHeader {
  const name = header.name.toLowerCase();
  if (URL_HEADERS.has(name)) return { name: header.name, value: redactUrl(header.value) };
  if (name === "cookie" || name === "set-cookie") return { name: header.name, value: redactCookieHeader(header.value) };
  if (SENSITIVE_NAMES.has(name)) return { name: header.name, value: REDACTED };
  if (SENSITIVE_KEYWORDS.some((kw) => name.includes(kw))) return { name: header.name, value: REDACTED };
  return { name: header.name, value: header.value };
}

function redactJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactJsonValue);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = redactJsonValue(v);
    return out;
  }
  return REDACTED;
}

export function sanitizeBody(body: string, contentType?: string): string {
  const ct = (contentType ?? "").toLowerCase();
  const trimmed = body.trim();
  if (ct.includes("json") || trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.stringify(redactJsonValue(JSON.parse(trimmed)));
    } catch {
      // Not JSON despite the shape guess: fall through to form rules.
    }
  }
  if (ct.includes("multipart")) {
    // Keep field names only: strip every part's content.
    return body.replace(/(name="[^"]*"\r?\n\r?\n)[\s\S]*?(?=\r?\n--)/g, `$1${REDACTED}`);
  }
  if (ct.includes("urlencoded") || /^[A-Za-z0-9_.-]+=[^&]*(&[A-Za-z0-9_.-]+=[^&]*)*$/.test(trimmed)) {
    return trimmed
      .split("&")
      .map((pair) => {
        const eq = pair.indexOf("=");
        return eq === -1 ? pair : `${pair.slice(0, eq)}=${REDACTED}`;
      })
      .join("&");
  }
  return body;
}

function contentTypeOf(headers: TraceHeader[] | undefined): string | undefined {
  return headers?.find((h) => h.name.toLowerCase() === "content-type")?.value;
}

/** Sanitize one stored trace entry. Returns a NEW entry; the input
 *  is not mutated. Unknown fields pass through untouched. */
export function sanitizeTraceEntry(entry: TraceEntry): TraceEntry {
  const out: TraceEntry = { ...entry };
  if (entry.url) out.url = redactUrl(entry.url);
  if (entry.requestHeaders) out.requestHeaders = entry.requestHeaders.map(sanitizeHeader);
  if (entry.responseHeaders) out.responseHeaders = entry.responseHeaders.map(sanitizeHeader);
  if (entry.requestBody !== undefined) out.requestBody = sanitizeBody(entry.requestBody, contentTypeOf(entry.requestHeaders));
  if (entry.responseBody !== undefined) out.responseBody = sanitizeBody(entry.responseBody, contentTypeOf(entry.responseHeaders));
  return out;
}

export function sanitizeTrace(entries: readonly TraceEntry[]): TraceEntry[] {
  return entries.map(sanitizeTraceEntry);
}
