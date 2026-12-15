// Generate the JSR shim (jsr/mod.ts + jsr/jsr.json) from the built dist.
// Explicit `typeof api.X` annotations keep JSR fast-check (no slow types),
// unlike the old `export * from "npm:..."` shim. Run after `npm run build`.
//
// Every export gets a JSDoc block (JSR score: "Has docs for most symbols"):
// the real JSDoc from the dist .d.ts when the source has one, otherwise a
// synthesized one-liner derived from the symbol's kind, name, declaring
// module and (for constants) its runtime value. Synthesized docs state only
// what the name/signature already proves; they never invent behavior.
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const api = require(path.join(root, "dist", "index.js"));
const values = Object.keys(api).sort();

// --- Collect declarations from every .d.ts: kind, file, JSDoc, signature. ---
const decl = new Map(); // name -> {kind, file, doc, sig}
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".d.ts")) {
      const lines = fs.readFileSync(p, "utf8").split("\n");
      let block = null, inBlock = false, buf = [];
      for (const line of lines) {
        const t = line.trim();
        if (inBlock) {
          buf.push(line);
          if (t.includes("*/")) { inBlock = false; block = buf.join("\n"); }
          continue;
        }
        if (t.startsWith("/**")) {
          if (t.includes("*/") && t.length > 4) block = line;
          else { inBlock = true; buf = [line]; }
          continue;
        }
        const m = line.match(
          /^export (?:declare )?(?:abstract )?(const|let|var|function|class|interface|type|enum|namespace) ([A-Za-z_$][\w$]*)/,
        );
        if (m) {
          const prev = decl.get(m[2]);
          if (!prev) decl.set(m[2], { kind: m[1], file: p, doc: block, sig: line.trim() });
          else if (!prev.doc && block) prev.doc = block;
        }
        if (t !== "") block = null;
      }
    }
  }
}
walk(path.join(root, "dist"));

// Type-only exports: declared types that are not runtime values.
const typeNames = [...decl.keys()]
  .filter((n) => !values.includes(n) && ["interface", "type", "enum", "namespace"].includes(decl.get(n).kind))
  .sort();

// --- Humanize identifiers for synthesized docs. ---
const ACRONYMS = new Set([
  "API", "HTTP", "HTTPS", "URL", "URI", "TTL", "ID", "IP", "JWT", "CORS", "CSP",
  "POW", "RSP", "SVG", "DOM", "CDP", "DNS", "TLS", "JSON", "HTML", "XML", "SQL",
  "AI", "ML", "UA", "OS", "CPU", "GPU", "UUID", "SHA", "HMAC", "AES", "GCM",
  "AC", "ABG", "CUSUM", "FCrDNS", "YDCT", "MS", "SEC", "V2", "V3",
]);
function words(name) {
  if (/^[A-Z0-9_]+$/.test(name)) return name.split("_").filter(Boolean);
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_-]+/)
    .filter(Boolean);
}
function humanize(name) {
  return words(name)
    .map((w) => {
      const up = w.toUpperCase();
      if (ACRONYMS.has(up) || /^(AC|ABG)\d+$/.test(up)) return up === "MS" ? "ms" : up === "SEC" ? "seconds" : up;
      return w.toLowerCase();
    })
    .join(" ");
}
function moduleName(file) {
  if (!file) return "antiRea";
  return humanize(path.basename(file, ".d.ts"));
}
function article(phrase) {
  return /^[aeiou]/i.test(phrase) ? "an" : "a";
}
function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Hand-written docs for exports whose name alone does not prove behavior.
const HAND_DOCS = {
  BehaviorShield:
    "Opt-in, client-side anomaly hints (rapid route changes / rapid clicks). Reports scores via `onAnomaly`; never auto-bans, slows down, or fabricates responses.",
  BotPolicy:
    "Resolved bot policy over the bundled bot registry: the matched agent set (allow-listed agents excluded) that both publishing and enforcement read.",
  assertUsableSecret:
    "Throws when a secret is missing, too short, or degenerate for the named surface; returns nothing when the secret is usable.",
  auditStealthSurface:
    "Audits each surface target and returns one audit row per target.",
  auditSurfaceTarget: "Audits a single surface target and returns its audit row.",
  clampEnforcement:
    "Clamps a requested enforcement action to what the context allows: behavior-inferred cohorts are capped at the friction tier, never a hard ceiling on uncalibrated evidence.",
  createTransportEnvelope:
    "Creates a signed transport envelope for a payload; verify it with {@link verifyTransportEnvelope}.",
  verifyTransportEnvelope:
    "Verifies a transport envelope created by {@link createTransportEnvelope} and returns the verification result.",
  decodeZeroWidthSignature:
    "Decodes a zero-width-character signature embedded in a string, or returns null when none is present.",
  decryptPayload: "Decrypts a payload produced by {@link encryptPayload}.",
  encryptPayload: "Encrypts a payload for transport; decrypt it with {@link decryptPayload}.",
  emitConsoleNotice: "Emits the configured notice to the browser console.",
  enforcementActionRank:
    "Returns the numeric severity rank of an enforcement action, for ordering and comparison.",
  fcrdnsFactForState:
    "Maps a forward-confirmed reverse-DNS lookup state to a verification fact.",
  handleCanaryTrapRequest:
    "Handles a request that hit a canary trap path and resolves with the canary result.",
  injectAgentNotice:
    "Injects the configured agent notice into the page and returns a function that removes it.",
  isRspHoneypotPack:
    "Type guard: true when the value is an RSP honeypot pack.",
  mountForensicWatermark:
    "Mounts the forensic watermark and returns a function that unmounts it.",
  readSvgPathSignature:
    "Reads the numeric signature encoded in an SVG path `d` attribute, or returns null when absent.",
  resolveRoute: "Resolves an obfuscated route back to its plain form.",
  robotsTxtSnippet:
    "Returns the robots.txt snippet that advertises the canary trap paths.",
  rspCrawlerImpersonation:
    "Flags whether a user agent / path pair looks like a crawler impersonation attempt.",
  rspDecideGrant:
    "Decides whether an RSP request is granted, from credentials, origin, and threshold state.",
  rspExtractFormField:
    "Extracts one field value from a form-encoded body, or returns null when absent.",
  rspFingerprintBait:
    "Returns the fingerprint bait response for a path, or null when the path is not a bait path.",
  rspIsPrivilegeEscalation:
    "True when a form body looks like a privilege-escalation attempt.",
  rspIsSecretPath: "True when a path targets a known secret location.",
  rspIsSqliShaped: "True when a body is shaped like a SQL injection attempt.",
  rspParseCreatedAccount:
    "Parses the created-account details out of a form body.",
  rspProcessBatch: "Processes a batch of RSP sub-requests and returns the batch result.",
  rspReconDelayForHits:
    "Returns the recon-ladder delay in milliseconds for a given hit count.",
  rspRoleGate: "Runs the RSP role gate over a form body and returns the gate result.",
  rspSqliErrorPage: "Builds the RSP SQLi error page for a probing request.",
  rspSqliPairs: "Returns the RSP SQLi bait pairs for a client IP.",
  sanitizeBody:
    "Sanitizes a trace body for storage, redacting secrets according to its content type.",
  sanitizeHeader: "Sanitizes one trace header, redacting sensitive values.",
  sanitizeTrace: "Sanitizes a list of trace entries, redacting secrets from each.",
};

const TYPE_SUFFIX_DOCS = [
  ["Options", (base) => `Options for ${article(base)} ${base}.`],
  ["Result", (base) => `Result returned by the ${base}.`],
  ["Snapshot", (base) => `Point-in-time snapshot of the ${base} state.`],
  ["Event", (base) => `Event emitted by the ${base}.`],
  ["Entry", (base) => `One entry in the ${base}.`],
  ["Signal", (base) => `Signal produced by the ${base}.`],
  ["Verdict", (base) => `Verdict produced by the ${base}.`],
  ["Request", (base) => `Request accepted by the ${base}.`],
  ["Response", (base) => `Response returned by the ${base}.`],
  ["Input", (base) => `Input accepted by the ${base}.`],
  ["State", (base) => `State held by the ${base}.`],
  ["Context", (base) => `Context passed to the ${base}.`],
  ["Config", (base) => `Configuration for the ${base}.`],
  ["Decision", (base) => `Decision returned by the ${base}.`],
  ["Outcome", (base) => `Outcome reported by the ${base}.`],
  ["Reason", (base) => `Reason code reported by the ${base}.`],
  ["Status", (base) => `Status reported by the ${base}.`],
  ["Mode", (base) => `Operating mode of the ${base}.`],
  ["Kind", (base) => `Kind discriminator for the ${base}.`],
  ["Stats", (base) => `Statistics reported by the ${base}.`],
  ["Record", (base) => `One record held by the ${base}.`],
  ["Guard", (base) => `Guard returned by the ${base} factory.`],
  ["Store", (base) => `Store interface used by the ${base}.`],
  ["Proof", (base) => `Proof produced by the ${base}.`],
  ["Fact", (base) => `Verification fact produced by the ${base}.`],
  ["Claim", (base) => `Claim evaluated by the ${base}.`],
  ["Plan", (base) => `Plan produced by the ${base}.`],
  ["Window", (base) => `Time window used by the ${base}.`],
  ["Budget", (base) => `Budget tracked by the ${base}.`],
  ["Tier", (base) => `Tier definition for the ${base}.`],
  ["Level", (base) => `Level reported by the ${base}.`],
  ["Source", (base) => `Source descriptor for the ${base}.`],
  ["Target", (base) => `Target descriptor for the ${base}.`],
  ["Profile", (base) => `Profile produced by the ${base}.`],
  ["Policy", (base) => `Policy evaluated by the ${base}.`],
  ["Report", (base) => `Report produced by the ${base}.`],
  ["Summary", (base) => `Summary reported by the ${base}.`],
  ["Sample", (base) => `One sample collected by the ${base}.`],
  ["Metrics", (base) => `Metrics reported by the ${base}.`],
];

function synthesize(name) {
  if (HAND_DOCS[name]) return HAND_DOCS[name];
  const d = decl.get(name) || {};
  const mod = moduleName(d.file);
  if (d.kind === "class") {
    if (name.endsWith("Error")) {
      return `Error thrown by the ${mod} module when its inputs or state are invalid.`;
    }
    return `${cap(humanize(name))} class from the ${mod} module.`;
  }
  if (d.kind === "function") {
    if (name.startsWith("create")) {
      const base = humanize(name.slice(6));
      const ret = (d.sig || "").match(/\):\s*(?:Promise<)?([A-Za-z_$][\w$]*)/);
      const link = ret && decl.has(ret[1]) ? ` See {@link ${ret[1]}} for the returned surface.` : "";
      return `Creates ${article(base)} ${base}.${link}`;
    }
    return `\`${name}\` from the ${mod} module; see its signature for inputs and result.`;
  }
  if (d.kind === "interface" || d.kind === "type" || d.kind === "enum" || d.kind === "namespace") {
    for (const [suffix, make] of TYPE_SUFFIX_DOCS) {
      if (name.endsWith(suffix) && name.length > suffix.length) {
        return make(humanize(name.slice(0, -suffix.length)));
      }
    }
    return `${cap(humanize(name))} type from the ${mod} module.`;
  }
  // Constants (and anything else): name + runtime value when primitive.
  const v = api[name];
  const label = cap(humanize(name));
  if (typeof v === "number" || typeof v === "boolean") {
    return `${label} used by the ${mod} module (value: ${v}).`;
  }
  if (typeof v === "string") {
    return `${label} used by the ${mod} module (value: ${JSON.stringify(v)}).`;
  }
  if (Array.isArray(v)) {
    return `${label} used by the ${mod} module (${v.length} entries).`;
  }
  return `${label} used by the ${mod} module.`;
}

function docFor(name) {
  const d = decl.get(name);
  if (d && d.doc) return d.doc;
  return `/** ${synthesize(name)} */`;
}

const header = `/**
 * antiRea - evidence-led, server-side anti-cloning and anti-abuse toolkit.
 *
 * Thin ES module shim over the npm package \`@dannyphan190/anti-rea\`
 * (CommonJS), re-exporting its complete public API with explicit types
 * so JSR fast-check passes (no slow types):
 *
 * \`\`\`ts
 * import { createUnifiedGuard } from "jsr:@dannyphan190/anti-rea";
 * \`\`\`
 *
 * The unified guard defaults to shadow mode (observe only); enforce is
 * explicit host opt-in. Budgets refill: this is a rate bound, not a
 * lifetime bound, and no absolute REA/Scrapling blocking is claimed.
 *
 * - npm: https://www.npmjs.com/package/@dannyphan190/anti-rea
 * - Source: https://github.com/dankezo/antiRea
 * - License: MIT
 *
 * @module
 */

import * as api from "npm:@dannyphan190/anti-rea@${pkg.version}";
`;

const lines = [header];
let realDocs = 0, synthDocs = 0;
for (const v of values) {
  const d = decl.get(v);
  if (d && d.doc) realDocs++; else synthDocs++;
  lines.push(docFor(v));
  lines.push(`export const ${v}: typeof api.${v} = api.${v};`);
}
for (const t of typeNames) {
  const d = decl.get(t);
  if (d && d.doc) realDocs++; else synthDocs++;
  lines.push(docFor(t));
  lines.push(`export type ${t} = api.${t};`);
}

// Hard gate: every export must carry a JSDoc block, and the emitted file
// must contain at least one JSDoc block per export plus the module doc.
// 3.5.1 failed exactly here in CI (old generator overwrote the documented
// shim), so a shortfall is a build failure, never a silent publish.
const totalExports = values.length + typeNames.length;
const emitted = lines.join("\n");
const jsdocBlocks = (emitted.match(/^\/\*\*/gm) || []).length;
if (realDocs + synthDocs !== totalExports || jsdocBlocks < totalExports + 1) {
  console.error(
    `jsr shim: documented ${realDocs + synthDocs}/${totalExports}, ` +
    `${jsdocBlocks} JSDoc blocks in output; refusing to write an undocumented shim`,
  );
  process.exit(1);
}

const jsrDir = path.join(root, "jsr");
fs.mkdirSync(jsrDir, { recursive: true });
fs.writeFileSync(path.join(jsrDir, "mod.ts"), lines.join("\n") + "\n");
fs.writeFileSync(
  path.join(jsrDir, "jsr.json"),
  JSON.stringify(
    {
      name: "@dannyphan190/anti-rea",
      version: pkg.version,
      license: "MIT",
      exports: { ".": "./mod.ts" },
      publish: { include: ["jsr.json", "mod.ts", "README.md", "LICENSE"] },
    },
    null,
    2,
  ) + "\n",
);
fs.copyFileSync(path.join(root, "LICENSE"), path.join(jsrDir, "LICENSE"));
console.log(
  `jsr shim: ${values.length} values, ${typeNames.length} types, version ${pkg.version}; ` +
  `docs: ${realDocs} from source JSDoc, ${synthDocs} synthesized, ` +
  `${realDocs + synthDocs}/${values.length + typeNames.length} documented`,
);
