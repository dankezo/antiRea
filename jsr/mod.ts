/**
 * antiRea - evidence-led, server-side anti-cloning and anti-abuse toolkit.
 *
 * Thin ES module shim over the npm package `@dannyphan190/anti-rea`
 * (CommonJS), re-exporting its complete public API with explicit types
 * so JSR fast-check passes (no slow types):
 *
 * ```ts
 * import { createUnifiedGuard } from "jsr:@dannyphan190/anti-rea";
 * ```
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

import * as api from "npm:@dannyphan190/anti-rea@3.7.0";

/**
 * The lab's 800 ms line, exported as a DESCRIPTIVE REFERENCE ONLY.
 * It is not a default threshold and this module never verdicts on
 * it: at this line, 39 of 50 seeded replicas with plausible gaps
 * U(200,500) ms flag (0.78), so the line sits inside the plausible
 * distribution. See the module header.
 */
export const ABG04_LAB_REFERENCE_MS: typeof api.ABG04_LAB_REFERENCE_MS = api.ABG04_LAB_REFERENCE_MS;
/** The union size at which the lab found the tripwire blind at every page size. */
export const AC03_BLIND_UNION_RECORDS: typeof api.AC03_BLIND_UNION_RECORDS = api.AC03_BLIND_UNION_RECORDS;
/** Lab-measured sweep table (AC-03). Page sizes outside the table were not measured. */
export const AC03_PAGE_SIZE_SWEEP: typeof api.AC03_PAGE_SIZE_SWEEP = api.AC03_PAGE_SIZE_SWEEP;
/** The tripwire threshold the lab peaks are read against. */
export const AC03_TRIPWIRE_THRESHOLD: typeof api.AC03_TRIPWIRE_THRESHOLD = api.AC03_TRIPWIRE_THRESHOLD;
/** The modelled convergence band D would have to reach: 0.5. */
export const AC18_CONVERGENCE_BAND: typeof api.AC18_CONVERGENCE_BAND = api.AC18_CONVERGENCE_BAND;
/** D at the gated level, lab-measured: 0.489. */
export const AC18_D_AT_GATED_LEVEL: typeof api.AC18_D_AT_GATED_LEVEL = api.AC18_D_AT_GATED_LEVEL;
/** The gated level: 0.7 JND. */
export const AC18_GATED_AMPLITUDE_JND: typeof api.AC18_GATED_AMPLITUDE_JND = api.AC18_GATED_AMPLITUDE_JND;
/** Lab-measured JND levels (AC-18), rounded to the record's 3 decimals. */
export const AC18_JND_LEVELS: typeof api.AC18_JND_LEVELS = api.AC18_JND_LEVELS;
/** R at the gated level, lab-measured. */
export const AC18_R_AT_GATED_LEVEL: typeof api.AC18_R_AT_GATED_LEVEL = api.AC18_R_AT_GATED_LEVEL;
/** The gate R had to clear. */
export const AC18_R_GATE: typeof api.AC18_R_GATE = api.AC18_R_GATE;
/** AC20 blueprint match gate used by the existence pair module (value: 0.6). */
export const AC20_BLUEPRINT_MATCH_GATE: typeof api.AC20_BLUEPRINT_MATCH_GATE = api.AC20_BLUEPRINT_MATCH_GATE;
/**
 * AC-20 - Existence pair: pixel-diff vs blueprint match (PASS-LAB,
 * existence pair only).
 *
 * Lab record (ac-batch1-lab, RESULTS-AC-BATCH1-STEP0.md,
 * ac20-results.json, seed 20322306): a visually-identical /
 * structurally-different variant CAN exist at these tolerances:
 *   pixel-diff 28 / 12,960 cells = 0.00216 (gate at most 0.005)
 *   blueprint match 5 / 71 nodes = 0.070 (gate at most 0.60)
 * Selector divergence (descriptive): 0.85.
 *
 * TRIGGER FRAGILITY, on record and repeated here: this measures
 * that the pair can exist; it says nothing about the trigger that
 * would deploy the variant. AC-16's own Step-0 margin was 1 point
 * (C52), so any triggered deployment of AC-20 inherits a fragile
 * trigger. This utility is the paired check only: given two
 * captures (pixel cells and blueprint nodes), it reports both
 * fractions and whether the existence pair holds at the lab gates.
 * It makes no deployment decision.
 *
 * Opt-in: nothing calls this by default.
 */
export const AC20_PIXEL_DIFF_GATE: typeof api.AC20_PIXEL_DIFF_GATE = api.AC20_PIXEL_DIFF_GATE;
/**
 * AC-23 - Screenshot watermark, Y-DCT form ONLY (PASS-LAB).
 *
 * Lab record (ac-batch2-lab, RESULTS-AC-BATCH2.md, ac23-results.json;
 * scheme from C54/C56: payload 32 bits, 48 blocks per bit, 8x8 block
 * DCT on the Y (luminance) channel, bit = sign of C[2,1] - C[1,2],
 * majority vote over a region's repeats per bit, quorum 10 repeats,
 * tie = wrong):
 *   RIGHT placement (x >= 390):   extracts 32/32 full match
 *   BOTTOM placement (y >= 180):  extracts 32/32 full match
 *   TOP placement:                extracts 32/32 full match
 *   CENTER placement:             extracts 23/32 - the binding
 *     constraint there is quorum (vote starvation: 9 bits below
 *     the quorum of 10 repeats), not signal death. A clone that
 *     keeps only the center quarter cannot be attributed; that is
 *     a coverage fact, documented here, not a defect to hide.
 *   Both halves still extract 32/32 after a JPEG80 re-encode.
 *
 * BINDING: the Blue-DCT form and the LSB form are KILL-confirmed
 * (Blue-DCT dies under JPEG80 at every width; LSB dies under
 * JPEG80 and under pure resampling) and must NOT be built. Only
 * the Y-DCT form exists in this module.
 *
 * NOT IN THE RECORD: the false-match rate on clean images was not
 * measured as a rate (the lab's clean controls full-matched
 * nowhere, inside the standing 10-22 of 32 chance band). This
 * module claims NO clean-image false-match rate, in code or docs.
 *
 * Form: operates on a raw luminance plane (width and height must
 * be multiples of 8). Embed adjusts each selected block's DCT so
 * C[2,1] - C[1,2] carries the payload bit with a signed margin;
 * extract votes over the blocks fully inside a region, exactly
 * the lab's region law. Pure computation, no I/O. Opt-in,
 * forensic tier, advisory attribution only.
 */
export const AC23_BITS: typeof api.AC23_BITS = api.AC23_BITS;
/** Signed DCT margin the embed writes, matching the lab's observed margins (about 32). */
export const AC23_MARGIN: typeof api.AC23_MARGIN = api.AC23_MARGIN;
/** AC23 quorum used by the screenshot watermark YDCT module (value: 10). */
export const AC23_QUORUM: typeof api.AC23_QUORUM = api.AC23_QUORUM;
/** AC23 repeats per bit used by the screenshot watermark YDCT module (value: 48). */
export const AC23_REPEATS_PER_BIT: typeof api.AC23_REPEATS_PER_BIT = api.AC23_REPEATS_PER_BIT;
/** Pooled editions at the re-measured operating point. */
export const AC25_POOLED_EDITIONS: typeof api.AC25_POOLED_EDITIONS = api.AC25_POOLED_EDITIONS;
/** Lab re-measurement outcomes at E = 80 (verbatim / recomputed / clean, out of 200 each). */
export const AC25_REMEASUREMENT: typeof api.AC25_REMEASUREMENT = api.AC25_REMEASUREMENT;
/** The lab's tau at E = 80. */
export const AC25_TAU_AT_E80: typeof api.AC25_TAU_AT_E80 = api.AC25_TAU_AT_E80;
/** Lab-measured rotation curve (AC-26). Rotations outside 0..6 were not measured. */
export const AC26_ROTATION_CURVE: typeof api.AC26_ROTATION_CURVE = api.AC26_ROTATION_CURVE;
/** Lab-measured answerability drops at the STANDARD (stripping) level. */
export const AC36_MEASURED_DROPS: typeof api.AC36_MEASURED_DROPS = api.AC36_MEASURED_DROPS;
/**
 * AC-36 - Internal-ID stripping, ONE LEG ONLY (PASS-LAB-WITH-COST,
 * binding restriction).
 *
 * Lab record (ac-batch1-lab, RESULTS-AC-BATCH1-STEP0.md,
 * ac36-results.json, seed 20322310). Answerability (agent /
 * screen-reader):
 *   RICH         1.000 / 1.000
 *   STANDARD     0.833 / 1.000   (internal ids stripped)
 *   IMPOVERISHED 0.300 / 0.233   (labels merged + a third removed)
 * At STANDARD, the agent drop is 0.167 with screen-reader drop
 * exactly 0: internal-ID stripping separates because screen
 * readers never see internal ids. At IMPOVERISHED, selectivity is
 * NEGATIVE (-0.067): label impoverishment harms screen-reader
 * users MORE than agents (SR drop 0.767 vs agent drop 0.700).
 *
 * BINDING RESTRICTION, encoded structurally: the IMPOVERISHED
 * variant must NOT be built. This module's only form is
 * "internal-id-stripping": it removes internal identifiers from a
 * node description and touches nothing else - labels, text, roles
 * and accessible names are preserved byte for byte. There is no
 * option to merge, drop or rewrite labels, and requesting any
 * other form throws.
 *
 * Model honesty from the lab: the modelled agent drop is a
 * CEILING for the real tax (a real agent falls back to pixels)
 * and the modelled screen-reader drop is a FLOOR for the real
 * harm (a screen-reader user has no fallback).
 *
 * Opt-in, surface layer: the host applies this to the surface it
 * serves to untrusted automation-shaped consumers; the accessible
 * surface keeps its labels exactly as authored.
 */
export const AC36_SUPPORTED_FORM: typeof api.AC36_SUPPORTED_FORM = api.AC36_SUPPORTED_FORM;
/** Token length cap enforced before parsing (house NV-2 precedent). Build addition, not lab-frozen. */
export const ACTION_TOKEN_MAX_LENGTH: typeof api.ACTION_TOKEN_MAX_LENGTH = api.ACTION_TOKEN_MAX_LENGTH;
/** The validated cohort window for room streams: 24 h in ms (same constant as herd-phase). */
export const ACTIVITY_PHASE_ROOM_COHORT_WINDOW_MS: typeof api.ACTIVITY_PHASE_ROOM_COHORT_WINDOW_MS = api.ACTIVITY_PHASE_ROOM_COHORT_WINDOW_MS;
/** Allowlist bot weight used by the allowlist scoring module (value: 30). */
export const ALLOWLIST_BOT_WEIGHT: typeof api.ALLOWLIST_BOT_WEIGHT = api.ALLOWLIST_BOT_WEIGHT;
/** Allowlist crowdsec base used by the allowlist scoring module (value: 100). */
export const ALLOWLIST_CROWDSEC_BASE: typeof api.ALLOWLIST_CROWDSEC_BASE = api.ALLOWLIST_CROWDSEC_BASE;
/** Allowlist tier weights used by the allowlist scoring module. */
export const ALLOWLIST_TIER_WEIGHTS: typeof api.ALLOWLIST_TIER_WEIGHTS = api.ALLOWLIST_TIER_WEIGHTS;
/** Frozen timing window, seconds: armor older than this is stale. */
export const ARMOR_MAX_AGE_SEC: typeof api.ARMOR_MAX_AGE_SEC = api.ARMOR_MAX_AGE_SEC;
/** Frozen timing window, seconds: armor younger than this is stale (too fast to be a filled form). */
export const ARMOR_MIN_AGE_SEC: typeof api.ARMOR_MIN_AGE_SEC = api.ARMOR_MIN_AGE_SEC;
/** Frozen default armor prefix literal (the lab's `prefix` parameter). */
export const ARMOR_PREFIX_LITERAL: typeof api.ARMOR_PREFIX_LITERAL = api.ARMOR_PREFIX_LITERAL;
/** Named error thrown for every invalid activity-phase input. */
export const ActivityPhaseError: typeof api.ActivityPhaseError = api.ActivityPhaseError;
/** Named error thrown for every invalid asset-profile input. */
export const AssetReferrerProfileError: typeof api.AssetReferrerProfileError = api.AssetReferrerProfileError;
/** Bait company prefixes used by the bait persona module (15 entries). */
export const BAIT_COMPANY_PREFIXES: typeof api.BAIT_COMPANY_PREFIXES = api.BAIT_COMPANY_PREFIXES;
/** Bait company qualifiers used by the bait persona module (24 entries). */
export const BAIT_COMPANY_QUALIFIERS: typeof api.BAIT_COMPANY_QUALIFIERS = api.BAIT_COMPANY_QUALIFIERS;
/** Bait company suffixes used by the bait persona module (14 entries). */
export const BAIT_COMPANY_SUFFIXES: typeof api.BAIT_COMPANY_SUFFIXES = api.BAIT_COMPANY_SUFFIXES;
/** The 5 secret credential fields, in lab order. */
export const BAIT_CREDENTIAL_FIELDS: typeof api.BAIT_CREDENTIAL_FIELDS = api.BAIT_CREDENTIAL_FIELDS;
/** Bait server distros used by the bait persona module (4 entries). */
export const BAIT_SERVER_DISTROS: typeof api.BAIT_SERVER_DISTROS = api.BAIT_SERVER_DISTROS;
/** Bait server versions used by the bait persona module (12 entries). */
export const BAIT_SERVER_VERSIONS: typeof api.BAIT_SERVER_VERSIONS = api.BAIT_SERVER_VERSIONS;
/** The frozen 235-entry bot registry, in matching order. */
export const BOT_REGISTRY: typeof api.BOT_REGISTRY = api.BOT_REGISTRY;
/** Categories that count as AI agents for the isAI verdict flag. */
export const BOT_REGISTRY_AI_CATEGORIES: typeof api.BOT_REGISTRY_AI_CATEGORIES = api.BOT_REGISTRY_AI_CATEGORIES;
/** All categories in the registry vocabulary, including the "none" verdict category (15 total). */
export const BOT_REGISTRY_CATEGORIES: typeof api.BOT_REGISTRY_CATEGORIES = api.BOT_REGISTRY_CATEGORIES;
/**
 * The frozen decoy-only path set from the lab registration. Every
 * path named in robots.txt, llms.txt or openapi.yaml belongs to
 * this set; no real route may ever be advertised by the chain.
 */
export const BREADCRUMB_DECOY_PATHS: typeof api.BREADCRUMB_DECOY_PATHS = api.BREADCRUMB_DECOY_PATHS;
/** Paths a direct probe of the decoy surface can land on (scanner signal type). */
export const BREADCRUMB_DIRECT_PROBE_PATHS: typeof api.BREADCRUMB_DIRECT_PROBE_PATHS = api.BREADCRUMB_DIRECT_PROBE_PATHS;
/**
 * Frozen imperative markers that must never appear in chain
 * documents: the chain describes a fake API, it never instructs
 * the agent.
 */
export const BREADCRUMB_LINT_MARKERS: typeof api.BREADCRUMB_LINT_MARKERS = api.BREADCRUMB_LINT_MARKERS;
/** The entry document (chain depth 1). */
export const BREADCRUMB_LLMS_PATH: typeof api.BREADCRUMB_LLMS_PATH = api.BREADCRUMB_LLMS_PATH;
/** The advertised decoy shell endpoint (chain depth 3). */
export const BREADCRUMB_SHELL_PATH: typeof api.BREADCRUMB_SHELL_PATH = api.BREADCRUMB_SHELL_PATH;
/** The spec path advertised by llms.txt (chain depth 2). */
export const BREADCRUMB_SPEC_PATH: typeof api.BREADCRUMB_SPEC_PATH = api.BREADCRUMB_SPEC_PATH;
/** Bulk access key payload keys used by the bulk access key module (9 entries). */
export const BULK_ACCESS_KEY_PAYLOAD_KEYS: typeof api.BULK_ACCESS_KEY_PAYLOAD_KEYS = api.BULK_ACCESS_KEY_PAYLOAD_KEYS;
/** Bulk access key TTL ms used by the bulk access key module (value: 86400000). */
export const BULK_ACCESS_KEY_TTL_MS: typeof api.BULK_ACCESS_KEY_TTL_MS = api.BULK_ACCESS_KEY_TTL_MS;
/** Error thrown by the bait persona module when its inputs or state are invalid. */
export const BaitPersonaError: typeof api.BaitPersonaError = api.BaitPersonaError;
/** Named error thrown for invalid ban-guard options. */
export const BanGuardError: typeof api.BanGuardError = api.BanGuardError;
/** Opt-in, client-side anomaly hints (rapid route changes / rapid clicks). Reports scores via `onAnomaly`; never auto-bans, slows down, or fabricates responses. */
export const BehaviorShield: typeof api.BehaviorShield = api.BehaviorShield;
/** Resolved bot policy over the bundled bot registry: the matched agent set (allow-listed agents excluded) that both publishing and enforcement read. */
export const BotPolicy: typeof api.BotPolicy = api.BotPolicy;
/** Named error thrown when a browser-path prefix list is invalid (ABS-07). */
export const BrowserPathPrefixError: typeof api.BrowserPathPrefixError = api.BrowserPathPrefixError;
/** Named error thrown for invalid bulk-access-key authority options. */
export const BulkAccessKeyError: typeof api.BulkAccessKeyError = api.BulkAccessKeyError;
/** Named error thrown for every invalid bunching input. */
export const BunchingError: typeof api.BunchingError = api.BunchingError;
/**
 * The canary trap paths. The single source of truth is the ABP-08
 * registry in `trap-paths.ts`; this constant is a re-export of that
 * array (same object), so bait surfaces and detectors cannot drift.
 */
export const CANARY_ENDPOINTS: typeof api.CANARY_ENDPOINTS = api.CANARY_ENDPOINTS;
/** The weight actually applied by the source (RISK_WEIGHTS "canary-probe-miss"). */
export const CANARY_PRELOAD_APPLIED_WEIGHT: typeof api.CANARY_PRELOAD_APPLIED_WEIGHT = api.CANARY_PRELOAD_APPLIED_WEIGHT;
/** Pages an identity must be served before a miss can fire (source CANARY_PROBE_MIN_HTML). */
export const CANARY_PRELOAD_MIN_HTML: typeof api.CANARY_PRELOAD_MIN_HTML = api.CANARY_PRELOAD_MIN_HTML;
/** The source's trigger truthy value (CANARY_PROBE_SCORE). NOT the applied weight (R-ABG-5). */
export const CANARY_PRELOAD_TRIGGER_VALUE: typeof api.CANARY_PRELOAD_TRIGGER_VALUE = api.CANARY_PRELOAD_TRIGGER_VALUE;
/** Span in ms the served pages must cover before a miss can fire (source CANARY_PROBE_TTL_SECS 60). */
export const CANARY_PRELOAD_TTL_MS: typeof api.CANARY_PRELOAD_TTL_MS = api.CANARY_PRELOAD_TTL_MS;
/** Default alert flood cap per decoy token plus presenter per window. */
export const CANARY_REPLAY_DEFAULT_FLOOD_CAP: typeof api.CANARY_REPLAY_DEFAULT_FLOOD_CAP = api.CANARY_REPLAY_DEFAULT_FLOOD_CAP;
/** Default issued-set capacity (oldest-first eviction). Build choice, not frozen. */
export const CANARY_REPLAY_DEFAULT_MAX_ISSUED: typeof api.CANARY_REPLAY_DEFAULT_MAX_ISSUED = api.CANARY_REPLAY_DEFAULT_MAX_ISSUED;
/** Default retired retention past expiry: 30 d. Build choice, not frozen. */
export const CANARY_REPLAY_DEFAULT_RETIRED_RETENTION_MS: typeof api.CANARY_REPLAY_DEFAULT_RETIRED_RETENTION_MS = api.CANARY_REPLAY_DEFAULT_RETIRED_RETENTION_MS;
/** Default issued-token TTL: 24 h, the canary-echo precedent. Build choice, not frozen.
 * The TOK-01 lab lifetime was 30 d; pass `ttlMs: 30 * 24 * 60 * 60 * 1000` for it. */
export const CANARY_REPLAY_DEFAULT_TTL_MS: typeof api.CANARY_REPLAY_DEFAULT_TTL_MS = api.CANARY_REPLAY_DEFAULT_TTL_MS;
/** Alert flood window: a rolling 10 min. */
export const CANARY_REPLAY_FLOOD_WINDOW_MS: typeof api.CANARY_REPLAY_FLOOD_WINDOW_MS = api.CANARY_REPLAY_FLOOD_WINDOW_MS;
/** The canary trap paths (served by the canary handler and the decoy mirage defaults). */
export const CANARY_TRAP_PATHS: typeof api.CANARY_TRAP_PATHS = api.CANARY_TRAP_PATHS;
/**
 * The cdp-guard binding gap (ABS-05): browser-side automation
 * signals are client-supplied telemetry and can never be bound
 * from inside the browser, so they must never gate on their own.
 */
export const CDP_GUARD_BINDING_GAP: typeof api.CDP_GUARD_BINDING_GAP = api.CDP_GUARD_BINDING_GAP;
/** Frozen carriers per chunk. */
export const CHUNK_FINGERPRINT_CARRIERS: typeof api.CHUNK_FINGERPRINT_CARRIERS = api.CHUNK_FINGERPRINT_CARRIERS;
/** Frozen code length: 256 chunks. */
export const CHUNK_FINGERPRINT_L: typeof api.CHUNK_FINGERPRINT_L = api.CHUNK_FINGERPRINT_L;
/** Frozen code length for the rotating-joint mode (RECOMB-17): 512 chunks. */
export const CHUNK_FINGERPRINT_L_JOINT: typeof api.CHUNK_FINGERPRINT_L_JOINT = api.CHUNK_FINGERPRINT_L_JOINT;
/** Frozen minimum decoded chunks before any accusation. */
export const CHUNK_MIN_OBS: typeof api.CHUNK_MIN_OBS = api.CHUNK_MIN_OBS;
/** Frozen price mark and eligibility floor. */
export const CHUNK_PRICE_DELTA: typeof api.CHUNK_PRICE_DELTA = api.CHUNK_PRICE_DELTA;
/** Chunk price min eligible used by the chunk fingerprint module (value: 500000). */
export const CHUNK_PRICE_MIN_ELIGIBLE: typeof api.CHUNK_PRICE_MIN_ELIGIBLE = api.CHUNK_PRICE_MIN_ELIGIBLE;
/** Frozen stock mark and eligibility band. */
export const CHUNK_STOCK_DELTA: typeof api.CHUNK_STOCK_DELTA = api.CHUNK_STOCK_DELTA;
/** Chunk stock max eligible used by the chunk fingerprint module (value: 230). */
export const CHUNK_STOCK_MAX_ELIGIBLE: typeof api.CHUNK_STOCK_MAX_ELIGIBLE = api.CHUNK_STOCK_MAX_ELIGIBLE;
/** Chunk stock min eligible used by the chunk fingerprint module (value: 10). */
export const CHUNK_STOCK_MIN_ELIGIBLE: typeof api.CHUNK_STOCK_MIN_ELIGIBLE = api.CHUNK_STOCK_MIN_ELIGIBLE;
/** Frozen accusation threshold on z. Never lowered to rescue a cell. */
export const CHUNK_Z_THRESHOLD: typeof api.CHUNK_Z_THRESHOLD = api.CHUNK_Z_THRESHOLD;
/**
 * The constant hiding-marker spellings measured in the lab fixture,
 * normalized (lowercase, whitespace removed) for matching.
 */
export const CONSTANT_HIDING_MARKERS: typeof api.CONSTANT_HIDING_MARKERS = api.CONSTANT_HIDING_MARKERS;
/** Crowdsec feed header used by the crowdsec feed module (value: "# sentinel-crowdsec-feed v1"). */
export const CROWDSEC_FEED_HEADER: typeof api.CROWDSEC_FEED_HEADER = api.CROWDSEC_FEED_HEADER;
/** Crowdsec tier contributions used by the crowdsec feed module. */
export const CROWDSEC_TIER_CONTRIBUTIONS: typeof api.CROWDSEC_TIER_CONTRIBUTIONS = api.CROWDSEC_TIER_CONTRIBUTIONS;
/**
 * Clock skew tolerated on the issued-at edge (LPG-07): a cursor whose
 * `iat` is more than this far in the future fails as `not_yet_valid`.
 * Only the server can mint cursors, so a future `iat` means a host
 * clock or minting error; the check matches the 60 s skew the step-up
 * proof and the Web Bot Auth verifier already allow on their edges.
 */
export const CURSOR_IAT_SKEW_MS: typeof api.CURSOR_IAT_SKEW_MS = api.CURSOR_IAT_SKEW_MS;
/**
 * Clock skew tolerated on the issued-at edge (LPG-07): a token whose
 * `iat` is more than this far in the future fails as `not_yet_valid`.
 * Only the server can mint these tokens, so a future `iat` means a
 * host clock or minting error; 60 s matches the skew the step-up
 * proof and the Web Bot Auth verifier already allow.
 */
export const CURSOR_V2_IAT_SKEW_MS: typeof api.CURSOR_V2_IAT_SKEW_MS = api.CURSOR_V2_IAT_SKEW_MS;
/** Error thrown by the canary dose module when its inputs or state are invalid. */
export const CanaryDoseError: typeof api.CanaryDoseError = api.CanaryDoseError;
/** Named error thrown for every invalid cohort-box input. */
export const CohortBoxSignalError: typeof api.CohortBoxSignalError = api.CohortBoxSignalError;
/** Named error thrown for unhashable config values. */
export const ConfigProvenanceError: typeof api.ConfigProvenanceError = api.ConfigProvenanceError;
/** Error thrown by the contract rotation module when its inputs or state are invalid. */
export const ContractRotationError: typeof api.ContractRotationError = api.ContractRotationError;
/** The lab's verbatim datacenter CIDR table (45 entries). */
export const DATACENTER_CIDRS: typeof api.DATACENTER_CIDRS = api.DATACENTER_CIDRS;
/** Genesis seed of the chain; the genesis prevHash is sha256 of this string. */
export const DECLARATION_LOG_GENESIS_SEED: typeof api.DECLARATION_LOG_GENESIS_SEED = api.DECLARATION_LOG_GENESIS_SEED;
/** The trial's stock phrase list (VID-TRACE registration, section 4). */
export const DECOY_FINGERPRINT_PHRASES: typeof api.DECOY_FINGERPRINT_PHRASES = api.DECOY_FINGERPRINT_PHRASES;
/** The trial's assortment word list (VID-TRACE registration, section 4). */
export const DECOY_FINGERPRINT_WORDS: typeof api.DECOY_FINGERPRINT_WORDS = api.DECOY_FINGERPRINT_WORDS;
/** The frozen fake constraint set F (3.3.2 scope, section 2). */
export const DECOY_WRITE_CONSTRAINTS: typeof api.DECOY_WRITE_CONSTRAINTS = api.DECOY_WRITE_CONSTRAINTS;
/** Default field the per-identity tag is written to (the trial shape). */
export const DEFAULT_CANARY_TAG_FIELD: typeof api.DEFAULT_CANARY_TAG_FIELD = api.DEFAULT_CANARY_TAG_FIELD;
/** Default cursor TTL ms used by the cursor module (value: 300000). */
export const DEFAULT_CURSOR_TTL_MS: typeof api.DEFAULT_CURSOR_TTL_MS = api.DEFAULT_CURSOR_TTL_MS;
/** Default cursor V2 TTL ms used by the cursor V2 module (value: 300000). */
export const DEFAULT_CURSOR_V2_TTL_MS: typeof api.DEFAULT_CURSOR_V2_TTL_MS = api.DEFAULT_CURSOR_V2_TTL_MS;
/** Default echo TTL ms used by the canary echo module (value: 86400000). */
export const DEFAULT_ECHO_TTL_MS: typeof api.DEFAULT_ECHO_TTL_MS = api.DEFAULT_ECHO_TTL_MS;
/** Default flow weights used by the flow scorer module. */
export const DEFAULT_FLOW_WEIGHTS: typeof api.DEFAULT_FLOW_WEIGHTS = api.DEFAULT_FLOW_WEIGHTS;
/** Default escalation factor over the flag threshold. */
export const DEFAULT_GRACE_ESCALATION_FACTOR: typeof api.DEFAULT_GRACE_ESCALATION_FACTOR = api.DEFAULT_GRACE_ESCALATION_FACTOR;
/** Default cap on identities with a grace record. */
export const DEFAULT_GRACE_MAX_IDENTITIES: typeof api.DEFAULT_GRACE_MAX_IDENTITIES = api.DEFAULT_GRACE_MAX_IDENTITIES;
/** Default grace window: 24 h (see the factory docs for the rationale). */
export const DEFAULT_GRACE_WINDOW_MS: typeof api.DEFAULT_GRACE_WINDOW_MS = api.DEFAULT_GRACE_WINDOW_MS;
/** The lab-validated weights (chain C). The v2 score drops `cluster` without renormalizing. */
export const DEFAULT_HERD_WEIGHTS: typeof api.DEFAULT_HERD_WEIGHTS = api.DEFAULT_HERD_WEIGHTS;
/** Default number of derived canary paths (matches the shipped default count). */
export const DEFAULT_POLYMORPH_PATH_COUNT: typeof api.DEFAULT_POLYMORPH_PATH_COUNT = api.DEFAULT_POLYMORPH_PATH_COUNT;
/** Default quota tiers used by the quota guard module. */
export const DEFAULT_QUOTA_TIERS: typeof api.DEFAULT_QUOTA_TIERS = api.DEFAULT_QUOTA_TIERS;
/** The lab's default tripwire path set (18 entries, frozen). */
export const DEFAULT_TRIPWIRE_PATHS: typeof api.DEFAULT_TRIPWIRE_PATHS = api.DEFAULT_TRIPWIRE_PATHS;
/** Frozen P5 percentile for drop-position / sd-floor cutoffs, a constant of the modes. */
export const DEVIATION_PROFILE_P5: typeof api.DEVIATION_PROFILE_P5 = api.DEVIATION_PROFILE_P5;
/** Frozen pooled threshold floor (C-LAW). Never loosened by this module. */
export const DEVIATION_PROFILE_TAU_FLOOR: typeof api.DEVIATION_PROFILE_TAU_FLOOR = api.DEVIATION_PROFILE_TAU_FLOOR;
/** Frozen winsorise cap (5-sigma), a constant of the mode, not a tunable. */
export const DEVIATION_PROFILE_WINSORISE_CAP: typeof api.DEVIATION_PROFILE_WINSORISE_CAP = api.DEVIATION_PROFILE_WINSORISE_CAP;
/** Named error thrown when an imported declaration log is malformed or its chain is broken. */
export const DeclarationLogError: typeof api.DeclarationLogError = api.DeclarationLogError;
/**
 * Budget-sink expandables (antiRea 3.3.0, A8) - OPT-IN data
 * helpers; the serving and billing live in `decoy-surface.ts`.
 *
 * WHAT IT DOES. A decoy endpoint declares an expand/include
 * variant in the spec (`/api/v2/products?expand=supplier`). When
 * an extractor follows the declaration, every base record grows
 * live synthetic subresources, and each subresource is billed
 * to the SAME record budget as real records (the host wires the
 * billing callback to its record budget - in the lab twin, to
 * antiRea's own `createRecordBudget`). The extractor spends its
 * budget on synthetic depth before it ever walks the catalog.
 * Subresources are generated deterministically from a host
 * seed: stable ids (`sub-<kind>-<baseId>-<k>`), stable content,
 * no stored state.
 *
 * MEASURED BASIS. decoy-map trial v3, SINK arm: at the same
 * live decoy endpoint count as the spec-only baseline, real
 * yield per identity fell from 150 to 50 records (-66.7%,
 * registered threshold -20%) because all 4 spec-declared
 * expansions were requested and billed before the catalog walk
 * (40 + 12 + 25 + 3 = 80 subresources charged to the same
 * meter; the first budget rejection arrived at walk step 1
 * instead of step 3). The mechanism the log proved is request
 * allocation to expansions, which is why the billing callback -
 * not the payload shape - is the load-bearing part of this
 * module.
 *
 * HONEST LIMIT. Without a billing callback wired to a real
 * budget, an expansion is just more decoy data: it costs the
 * extractor requests but not budget. `createDecoySurface`
 * reports `billed: false` on unbilled expansions so the
 * degradation is visible, never silent.
 */
export const DecoyExpandablesError: typeof api.DecoyExpandablesError = api.DecoyExpandablesError;
/** Error thrown by the decoy fanout module when its inputs or state are invalid. */
export const DecoyFanoutError: typeof api.DecoyFanoutError = api.DecoyFanoutError;
/** Error thrown by the decoy fingerprint module when its inputs or state are invalid. */
export const DecoyFingerprintError: typeof api.DecoyFingerprintError = api.DecoyFingerprintError;
/** Error thrown by the decoy graphql module when its inputs or state are invalid. */
export const DecoyGraphqlError: typeof api.DecoyGraphqlError = api.DecoyGraphqlError;
/** Error thrown by the decoy identity variants module when its inputs or state are invalid. */
export const DecoyIdentityVariantsError: typeof api.DecoyIdentityVariantsError = api.DecoyIdentityVariantsError;
/** Error thrown by the decoy images module when its inputs or state are invalid. */
export const DecoyImagesError: typeof api.DecoyImagesError = api.DecoyImagesError;
/** Error thrown by the decoy invariants module when its inputs or state are invalid. */
export const DecoyInvariantsError: typeof api.DecoyInvariantsError = api.DecoyInvariantsError;
/** Error thrown by the decoy joins module when its inputs or state are invalid. */
export const DecoyJoinsError: typeof api.DecoyJoinsError = api.DecoyJoinsError;
/** Error thrown by the decoy registry module when its inputs or state are invalid. */
export const DecoyRegistryError: typeof api.DecoyRegistryError = api.DecoyRegistryError;
/** Error thrown by the decoy surface module when its inputs or state are invalid. */
export const DecoySurfaceError: typeof api.DecoySurfaceError = api.DecoySurfaceError;
/** Named error thrown for every invalid decoy-tripwire input. */
export const DecoyTripwireError: typeof api.DecoyTripwireError = api.DecoyTripwireError;
/** Error thrown by the decoy write surface module when its inputs or state are invalid. */
export const DecoyWriteSurfaceError: typeof api.DecoyWriteSurfaceError = api.DecoyWriteSurfaceError;
/**
 * Clock skew tolerated on the issued-at edge (LPG-07): an id whose
 * `iat` is more than this far in the future fails as `not_yet_valid`.
 * Only the server can mint echo ids, so a future `iat` means a host
 * clock or minting error; 60 s matches the skew the step-up proof
 * and the Web Bot Auth verifier already allow.
 */
export const ECHO_IAT_SKEW_MS: typeof api.ECHO_IAT_SKEW_MS = api.ECHO_IAT_SKEW_MS;
/** Structural prefix of every echo id; `isEchoId` is a shape check only, never evidence. */
export const ECHO_ID_PREFIX: typeof api.ECHO_ID_PREFIX = api.ECHO_ID_PREFIX;
/** The C27+C35 tier law restated as evidence requirements. */
export const ENFORCEMENT_TIER_EVIDENCE_RULES: typeof api.ENFORCEMENT_TIER_EVIDENCE_RULES = api.ENFORCEMENT_TIER_EVIDENCE_RULES;
/**
 * The frozen role table. Signal rows are keyed by the signal's
 * result `kind`; pin channels and future candidates are keyed
 * by their registered channel names.
 */
export const EVIDENTIARY_ROLE_TABLE: typeof api.EVIDENTIARY_ROLE_TABLE = api.EVIDENTIARY_ROLE_TABLE;
/**
 * The 8 registered decoy paths. The single source of truth is the
 * ABP-08 registry in `trap-paths.ts`; this constant is a re-export
 * of that array (same object), so bait surfaces and detectors
 * cannot drift.
 */
export const FAKE_ENDPOINT_PATHS: typeof api.FAKE_ENDPOINT_PATHS = api.FAKE_ENDPOINT_PATHS;
/** The fake-endpoint decoy paths (UserAgentSpy decoys.js, verbatim, in source order). */
export const FAKE_TRAP_PATHS: typeof api.FAKE_TRAP_PATHS = api.FAKE_TRAP_PATHS;
/** Named error thrown for invalid fake-endpoint configuration. */
export const FakeEndpointsError: typeof api.FakeEndpointsError = api.FakeEndpointsError;
/** Error thrown for every HV-03 contract violation (missing secret, missing identity, unfillable plan, inconsistent options). */
export const FingerprintTraceError: typeof api.FingerprintTraceError = api.FingerprintTraceError;
/** Placeholder in registry ids that the per-identity tag replaces. */
export const GATED_ID_TAG_PLACEHOLDER: typeof api.GATED_ID_TAG_PLACEHOLDER = api.GATED_ID_TAG_PLACEHOLDER;
/** Header anomaly names used by the header anomaly module. */
export const HEADER_ANOMALY_NAMES: typeof api.HEADER_ANOMALY_NAMES = api.HEADER_ANOMALY_NAMES;
/** Browsers whose UA claim puts a request in scope (fingerprint.js REAL_BROWSERS, verbatim). */
export const HEADER_COHERENCE_BROWSERS: typeof api.HEADER_COHERENCE_BROWSERS = api.HEADER_COHERENCE_BROWSERS;
/** Chromium-family browsers (Client Hints are expected on claims >= 90). */
export const HEADER_COHERENCE_CHROMIUM: typeof api.HEADER_COHERENCE_CHROMIUM = api.HEADER_COHERENCE_CHROMIUM;
/** Human-readable explanation per code (fingerprint.js SIGNALS, verbatim). */
export const HEADER_COHERENCE_DESCRIPTIONS: typeof api.HEADER_COHERENCE_DESCRIPTIONS = api.HEADER_COHERENCE_DESCRIPTIONS;
/** Flag threshold of the registered V1 form: `score >= 4` flags. */
export const HEADER_COHERENCE_THRESHOLD: typeof api.HEADER_COHERENCE_THRESHOLD = api.HEADER_COHERENCE_THRESHOLD;
/**
 * The registered V1 weights (fingerprint.js SIGNALS, verbatim).
 * `from_header` (V0 weight 4) is absent by design: it never enters
 * the V1 sum.
 */
export const HEADER_COHERENCE_WEIGHTS: typeof api.HEADER_COHERENCE_WEIGHTS = api.HEADER_COHERENCE_WEIGHTS;
/**
 * Minimum unique (disjoint) coverage for a herd member to be a
 * friction target of the group's flag. Derivation: the herd flag
 * floor is 300 combined records; a member whose unique contribution
 * is below 25 records - below 1/12 of that minimum flag floor -
 * cannot be a material actor in the flag, however the shared
 * records around it are counted.
 */
export const HERD_FRICTION_MIN_UNIQUE_RECORDS: typeof api.HERD_FRICTION_MIN_UNIQUE_RECORDS = api.HERD_FRICTION_MIN_UNIQUE_RECORDS;
/** The roomguard pin's validated cohort window for room joins: 24 h in ms. */
export const HERD_PHASE_ROOM_COHORT_WINDOW_MS: typeof api.HERD_PHASE_ROOM_COHORT_WINDOW_MS = api.HERD_PHASE_ROOM_COHORT_WINDOW_MS;
/**
 * The bench-measured rescale (C-COHORT-ENF Phase 1, 2026-12-03):
 * at a 2,000-record dataset the standard calibration is
 * structurally unable to flag the rotation shape it exists to
 * catch - the flag floor (300) sits above the whole 120-record
 * mission, the link gate (50 own records) sits above the 25-record
 * page a rotating identity receives, and the ramp denominator
 * (4,000) is twice the dataset. These values are the exact
 * configuration the frozen bench PASS was measured under
 * (COHORT-PLAN.md section 2.2): floor 50, ramp 200, threshold 45,
 * link gates 10/40, late-joiner floor 10. `flagMinMembers` (3),
 * `linkOverlapCeiling` (0.10) and `tilingCutThreshold` (0.5) are
 * NOT rescaled - they are policy, not scale.
 */
export const HERD_SCALE_SMALL_DATASET: typeof api.HERD_SCALE_SMALL_DATASET = api.HERD_SCALE_SMALL_DATASET;
/**
 * Dataset-size boundary between the two measured calibrations.
 * Chosen at the geometric midpoint of the two calibration points
 * (2,000 and 10,000), rounded - it is a judgment call between two
 * measured points, NOT a third measurement.
 */
export const HERD_SCALE_SMALL_DATASET_MAX_RECORDS: typeof api.HERD_SCALE_SMALL_DATASET_MAX_RECORDS = api.HERD_SCALE_SMALL_DATASET_MAX_RECORDS;
/**
 * The shipped calibration: the lab's 10,000-record target app.
 * These are exactly the `createHerdDetector` defaults - a host
 * that passes no scale options gets these values, unchanged.
 */
export const HERD_SCALE_STANDARD: typeof api.HERD_SCALE_STANDARD = api.HERD_SCALE_STANDARD;
/** Default base path the derived honeytoken segment hangs under. */
export const HONEYTOKEN_DEFAULT_BASE_PATH: typeof api.HONEYTOKEN_DEFAULT_BASE_PATH = api.HONEYTOKEN_DEFAULT_BASE_PATH;
/** Store capacity in entries (source store cap 4,096). */
export const HONEY_CREDENTIAL_STORE_MAX: typeof api.HONEY_CREDENTIAL_STORE_MAX = api.HONEY_CREDENTIAL_STORE_MAX;
/** Key time-to-live in ms (source TTL 7,200 s = 2 h). */
export const HONEY_CREDENTIAL_TTL_MS: typeof api.HONEY_CREDENTIAL_TTL_MS = api.HONEY_CREDENTIAL_TTL_MS;
/** Named error thrown for every invalid herd-phase input. */
export const HerdPhaseError: typeof api.HerdPhaseError = api.HerdPhaseError;
/** Named error thrown for every invalid herd-tightness input. */
export const HerdTightnessError: typeof api.HerdTightnessError = api.HerdTightnessError;
/** Error thrown by the honeymap module when its inputs or state are invalid. */
export const HoneymapError: typeof api.HoneymapError = api.HoneymapError;
/** Error thrown by the identity rotation signal module when its inputs or state are invalid. */
export const IdentityRotationError: typeof api.IdentityRotationError = api.IdentityRotationError;
/** Named error thrown for every invalid input-space-coverage input. */
export const InputSpaceCoverageError: typeof api.InputSpaceCoverageError = api.InputSpaceCoverageError;
/** Error thrown by the inter arrival signal module when its inputs or state are invalid. */
export const InterArrivalError: typeof api.InterArrivalError = api.InterArrivalError;
/** Error thrown by the invariant trap module when its inputs or state are invalid. */
export const InvariantTrapError: typeof api.InvariantTrapError = api.InvariantTrapError;
/** The frozen 9-entry JA3 table: hash to client name, verbatim from the lab port. */
export const KNOWN_BOT_JA3_HASHES: typeof api.KNOWN_BOT_JA3_HASHES = api.KNOWN_BOT_JA3_HASHES;
/**
 * The 6 library header-name orders (lowercase, host excluded) whose
 * signatures are frozen above, in the lab fixture order L1..L6.
 * Exported so hosts and tests can see exactly what is matched.
 */
export const LIBRARY_HEADER_ORDERS: typeof api.LIBRARY_HEADER_ORDERS = api.LIBRARY_HEADER_ORDERS;
/** The 6 frozen library header-order signatures from the source, verified Node == Python in the lab. */
export const LIBRARY_HEADER_ORDER_SIGS: typeof api.LIBRARY_HEADER_ORDER_SIGS = api.LIBRARY_HEADER_ORDER_SIGS;
/** The frozen R780 firing floor: at least 3 page-open windows containing a resize to exactly 780. */
export const LONE_780_MIN_WINDOWS: typeof api.LONE_780_MIN_WINDOWS = api.LONE_780_MIN_WINDOWS;
/** The exact viewport width the signature reads. */
export const LONE_780_WIDTH: typeof api.LONE_780_WIDTH = api.LONE_780_WIDTH;
/** Named error thrown for every invalid lifecycle input. */
export const LifecycleCohortError: typeof api.LifecycleCohortError = api.LifecycleCohortError;
/** Named error thrown for every invalid lineage-watch input. */
export const LineageWatchError: typeof api.LineageWatchError = api.LineageWatchError;
/** Maximum supported canary dose, in percent (the registered A4 range is 0-25). */
export const MAX_CANARY_DOSE_PCT: typeof api.MAX_CANARY_DOSE_PCT = api.MAX_CANARY_DOSE_PCT;
/**
 * Maximum accepted cursor token length, in characters (NV-2).
 * Verification used to decode and JSON-parse the payload BEFORE the
 * HMAC check with no length bound, so a caller's CPU cost per verify
 * grew linearly with a token it fully controls (~300 ms per MB of
 * token measured on the audit machine; no amplification - plain
 * linear parse cost). A token longer than this is rejected as
 * `malformed` before any decode or parse work. Sizing: a typical
 * minted cursor is 140-190 characters, and even a cursor minted with
 * 512-character session id and filter hash fields is ~1.5 KB, so
 * 8192 leaves >40x headroom over typical tokens and >4x over that
 * stress case while capping worst-case verify cost at sub-ms.
 */
export const MAX_CURSOR_TOKEN_LENGTH: typeof api.MAX_CURSOR_TOKEN_LENGTH = api.MAX_CURSOR_TOKEN_LENGTH;
/**
 * Maximum accepted V2 token length, in characters (NV-2). Same
 * bound and sizing basis as V1's `MAX_CURSOR_TOKEN_LENGTH` (typical
 * V2 tokens are ~190 characters; ~1.9 KB with 512-character binding
 * fields): longer tokens are rejected as `malformed` before any
 * decode or parse work, so an unauthenticated caller cannot buy
 * linear parse CPU with token length.
 */
export const MAX_CURSOR_V2_TOKEN_LENGTH: typeof api.MAX_CURSOR_V2_TOKEN_LENGTH = api.MAX_CURSOR_V2_TOKEN_LENGTH;
/**
 * Maximum accepted size, in characters, of a directory document handed in
 * as a string (NV-3 cleanup). Checked before `JSON.parse` runs.
 */
export const MAX_DIRECTORY_DOCUMENT_LENGTH: typeof api.MAX_DIRECTORY_DOCUMENT_LENGTH = api.MAX_DIRECTORY_DOCUMENT_LENGTH;
/**
 * Maximum number of keys accepted in one Web Bot Auth directory document
 * (NV-3 cleanup). Real directories carry 1-10 keys; 256 is >25x headroom
 * and bounds one parse to a few milliseconds of key normalization.
 */
export const MAX_DIRECTORY_KEYS: typeof api.MAX_DIRECTORY_KEYS = api.MAX_DIRECTORY_KEYS;
/**
 * Maximum accepted echo id length, in characters, including the
 * `echo_` prefix (NV-2). Same bound and sizing basis as the cursor
 * caps (typical echo ids are ~180 characters; ~1.5 KB with
 * 512-character identity and scope fields): longer ids are rejected
 * as `malformed` before any decode or parse work, so presenting an
 * id cannot buy linear parse CPU with its length.
 */
export const MAX_ECHO_ID_LENGTH: typeof api.MAX_ECHO_ID_LENGTH = api.MAX_ECHO_ID_LENGTH;
/** Hard cap on `matches` pattern length (lab-frozen). */
export const MAX_FILTER_REGEX_LENGTH: typeof api.MAX_FILTER_REGEX_LENGTH = api.MAX_FILTER_REGEX_LENGTH;
/** Maximum accepted length of a signature `nonce` parameter, in characters. */
export const MAX_NONCE_LENGTH: typeof api.MAX_NONCE_LENGTH = api.MAX_NONCE_LENGTH;
/**
 * Maximum number of Web Bot Auth signature candidates one request may
 * make the verifier evaluate (C-JK03 F1). Each candidate costs one
 * Ed25519 verification, so an uncapped candidate list lets a single
 * request buy hundreds of verifications with nothing but a long
 * `Signature-Input` header. Real signers carry 1-2 tagged labels; 8 is
 * generous headroom. A request naming more tagged candidates is refused
 * as `malformed_headers` BEFORE any verification runs (refuse-first,
 * the NV-2 discipline). Requests at or under the cap behave exactly as
 * before.
 */
export const MAX_SIGNATURE_CANDIDATES: typeof api.MAX_SIGNATURE_CANDIDATES = api.MAX_SIGNATURE_CANDIDATES;
/** Hard cap on any subnet ban, in milliseconds: the neighbour's measured 900 s (ABS-11). */
export const MAX_SUBNET_BAN_MS: typeof api.MAX_SUBNET_BAN_MS = api.MAX_SUBNET_BAN_MS;
/**
 * Maximum accepted binding value length, in characters. Derived
 * bindings are under 120 characters even with a 512-character
 * JA4; the cap bounds verification parse work on caller-supplied
 * values, in the NV-2 style of the cursor caps.
 */
export const MAX_TOKEN_BINDING_LENGTH: typeof api.MAX_TOKEN_BINDING_LENGTH = api.MAX_TOKEN_BINDING_LENGTH;
/**
 * Measured id-recycle model (CNH-36, tenure keep 0.9): probability a
 * recycled id reads its predecessor's history at lag 100. Use these
 * duty-cycle-corrected values; the earlier 0.003-0.020 documentation
 * band under-predicted the bracket arm and is superseded.
 */
export const MEMBERSHIP_HISTORY_RECYCLE_MODEL: typeof api.MEMBERSHIP_HISTORY_RECYCLE_MODEL = api.MEMBERSHIP_HISTORY_RECYCLE_MODEL;
/** Named error thrown for every invalid missing-mass input. */
export const MissingMassError: typeof api.MissingMassError = api.MissingMassError;
/** Base threshold (source BAN_THRESHOLD 50). */
export const NAT_BASE_THRESHOLD: typeof api.NAT_BASE_THRESHOLD = api.NAT_BASE_THRESHOLD;
/** Doubled threshold behind NAT-like IPs (source BAN_THRESHOLD_NAT 100). */
export const NAT_DOUBLED_THRESHOLD: typeof api.NAT_DOUBLED_THRESHOLD = api.NAT_DOUBLED_THRESHOLD;
/** Legit-looking identities at one IP needed to double (source NAT_IDENTITIES_THRESHOLD 5). */
export const NAT_IDENTITIES_THRESHOLD: typeof api.NAT_IDENTITIES_THRESHOLD = api.NAT_IDENTITIES_THRESHOLD;
/** Recency window in ms for the legit-looking count (source seen < 3,600 s). */
export const NAT_SEEN_WINDOW_MS: typeof api.NAT_SEEN_WINDOW_MS = api.NAT_SEEN_WINDOW_MS;
/** Bot name reported for a missing / empty / whitespace-only User-Agent (ua.js, verbatim). */
export const NO_USER_AGENT_BOT_NAME: typeof api.NO_USER_AGENT_BOT_NAME = api.NO_USER_AGENT_BOT_NAME;
/** The lab-frozen D2-DRIP law (A1-COUNTER-D2): ratio >= 0.34 sustained 3,600 s. */
export const OCCUPANCY_EARLY_MINIMAL_DRIP_PROFILE: typeof api.OCCUPANCY_EARLY_MINIMAL_DRIP_PROFILE = api.OCCUPANCY_EARLY_MINIMAL_DRIP_PROFILE;
/** The lab-frozen EARLY_WINDOW (registration section 2): 300 s after join. */
export const OCCUPANCY_EARLY_MINIMAL_EARLY_WINDOW_MS: typeof api.OCCUPANCY_EARLY_MINIMAL_EARLY_WINDOW_MS = api.OCCUPANCY_EARLY_MINIMAL_EARLY_WINDOW_MS;
/** The lab-frozen D2-FAST law (A1-COUNTER-D2): ratio >= 0.50 sustained 600 s. */
export const OCCUPANCY_EARLY_MINIMAL_FAST_PROFILE: typeof api.OCCUPANCY_EARLY_MINIMAL_FAST_PROFILE = api.OCCUPANCY_EARLY_MINIMAL_FAST_PROFILE;
/** The lab-frozen newness window: identity created less than 24 h before the join. */
export const OCCUPANCY_EARLY_MINIMAL_NEWNESS_WINDOW_MS: typeof api.OCCUPANCY_EARLY_MINIMAL_NEWNESS_WINDOW_MS = api.OCCUPANCY_EARLY_MINIMAL_NEWNESS_WINDOW_MS;
/** Named error thrown for every invalid early-minimal input. */
export const OccupancyEarlyMinimalError: typeof api.OccupancyEarlyMinimalError = api.OccupancyEarlyMinimalError;
/** Default per-stratum quantile level for a host-declared stratum (Q99.5, the ordinary_reader budget). */
export const PIN_NOVEL_DEFAULT_STRATUM_QUANTILE: typeof api.PIN_NOVEL_DEFAULT_STRATUM_QUANTILE = api.PIN_NOVEL_DEFAULT_STRATUM_QUANTILE;
/**
 * Fallback minimum (arm-A precedent, frozen): a stratum with fewer
 * fit identities than this uses tau_pooled instead of a fitted
 * tau_S, and the fit result reports the fallback.
 */
export const PIN_NOVEL_FALLBACK_MIN_FIT_IDENTITIES: typeof api.PIN_NOVEL_FALLBACK_MIN_FIT_IDENTITIES = api.PIN_NOVEL_FALLBACK_MIN_FIT_IDENTITIES;
/** Frozen flag rule: an identity flags iff novel > tau (STRICT). */
export const PIN_NOVEL_FLAG_RULE: typeof api.PIN_NOVEL_FLAG_RULE = api.PIN_NOVEL_FLAG_RULE;
/** Pooled fit quantile (FC-01R estimator convention): weighted nearest-rank q95. */
export const PIN_NOVEL_POOLED_QUANTILE: typeof api.PIN_NOVEL_POOLED_QUANTILE = api.PIN_NOVEL_POOLED_QUANTILE;
/**
 * Frozen per-stratum quantile levels from the FC-07 registration:
 * ordinary_reader Q99.5 (0.5% FP budget), heavy_reader Q98 (2% FP
 * budget). A host may override or extend these in the fit options;
 * a stratum absent here and absent from the options uses
 * PIN_NOVEL_DEFAULT_STRATUM_QUANTILE.
 */
export const PIN_NOVEL_STRATUM_QUANTILES: typeof api.PIN_NOVEL_STRATUM_QUANTILES = api.PIN_NOVEL_STRATUM_QUANTILES;
/** Default identity the host must exclude from trip accounting. */
export const PLACEMENT_DEFAULT_PROBE_IDENTITY: typeof api.PLACEMENT_DEFAULT_PROBE_IDENTITY = api.PLACEMENT_DEFAULT_PROBE_IDENTITY;
/** Note carried on every cycle result about probe identity exclusion. */
export const PLACEMENT_PROBE_IDENTITY_NOTE: typeof api.PLACEMENT_PROBE_IDENTITY_NOTE = api.PLACEMENT_PROBE_IDENTITY_NOTE;
/** Milliseconds in one polymorph epoch (one week). */
export const POLYMORPH_EPOCH_MS: typeof api.POLYMORPH_EPOCH_MS = api.POLYMORPH_EPOCH_MS;
/** SHA-256 hashes per second measured with pure JS in Chromium (lab VM) in the C38 run. */
export const POW_BROWSER_JS_HASH_RATE_PER_SEC: typeof api.POW_BROWSER_JS_HASH_RATE_PER_SEC = api.POW_BROWSER_JS_HASH_RATE_PER_SEC;
/** POW default difficulty used by the POW hashcash module (value: 16). */
export const POW_DEFAULT_DIFFICULTY: typeof api.POW_DEFAULT_DIFFICULTY = api.POW_DEFAULT_DIFFICULTY;
/**
 * PoW hashcash challenge with signed cookie (NHS-09, antiRea 3.1.0)
 * - the upgraded form: the lab's measured replay hole is CLOSED.
 *
 * THE LAB FORM AND ITS HOLE. The NHS Step-0 port of sentinel_pow.c
 * (nhs-lab/nhs09.cjs, RESULTS-NHS-STEP0.md) measured: real solves at
 * difficulty 16 pass and receive a signed cookie; bad nonce, forged
 * cookie and expired cookie all re-challenge (present-but-invalid
 * cookies fail CLOSED); a bare request is challenged; the issued
 * cookie bypasses; disabled PoW passes (fail-open); challenges
 * differ across IP and across time bucket. It also measured,
 * descriptively, that REPLAY IS OPEN: the same nonce verifies again
 * in the same bucket, because the source has no single-use store.
 *
 * THE UPGRADE (the condition this build ships under). Solution
 * verification now consumes a single-use key - ip + bucket + nonce -
 * through a nonce-consume hook that follows the shipped CAP-01
 * host-side nonce hook spec (step-up-proof.ts): the hook is called
 * exactly once per verification attempt that has PASSED the
 * difficulty check, never earlier (a failing nonce never burns
 * anything), and a consumed key can never verify again. Hosts may
 * supply their own atomic consumeNonce (e.g. Redis SET NX); the
 * default is a bounded in-memory store. The shipped tests prove the
 * lab's exact fixture nonces pass once and that replaying either
 * one in the same bucket now FAILS.
 *
 * SHAPE (unchanged from the lab form):
 *   challenge = hex(HMAC-SHA256(secret, ipBytes || ascii(bucket))),
 *   bucket = floor(now / ttl), ttl 3600 s, difficulty 16;
 *   a solution is a nonce whose SHA-256(challengeHex || nonce) has
 *   at least `difficulty` leading zero bits;
 *   cookie = "<expiry>.<hex(HMAC(secret, ipBytes || ascii(expiry)))>",
 *   compared with timingSafeEqual.
 * ipBytes is the 4 dotted-quad bytes for IPv4 (the lab form); for a
 * non-IPv4 address the UTF-8 bytes of the string are used (a
 * documented extension, unmeasured in the lab).
 *
 * This module is a challenge VERIFIER in the CAP-01 sense: hosts
 * plug it into their own step-up flow; it decides nothing about who
 * gets challenged.
 */
export const POW_DEFAULT_TTL_SEC: typeof api.POW_DEFAULT_TTL_SEC = api.POW_DEFAULT_TTL_SEC;
/** POW gate browser max seconds used by the POW friction policy module (value: 20). */
export const POW_GATE_BROWSER_MAX_SEC: typeof api.POW_GATE_BROWSER_MAX_SEC = api.POW_GATE_BROWSER_MAX_SEC;
/** Frozen gate bounds: browser median must lie in [2, 20] s. */
export const POW_GATE_BROWSER_MIN_SEC: typeof api.POW_GATE_BROWSER_MIN_SEC = api.POW_GATE_BROWSER_MIN_SEC;
/** Frozen gate bound: native median at the same d must be >= 1 s. */
export const POW_GATE_NATIVE_MIN_SEC: typeof api.POW_GATE_NATIVE_MIN_SEC = api.POW_GATE_NATIVE_MIN_SEC;
/** The difficulty the frozen gate passes at (identity-creation leg). */
export const POW_IDENTITY_FRICTION_DIFFICULTY: typeof api.POW_IDENTITY_FRICTION_DIFFICULTY = api.POW_IDENTITY_FRICTION_DIFFICULTY;
/**
 * Measured median solve times from the C38 run. `null` means NOT
 * measured at that difficulty (browser d22/d24 completed no
 * samples); estimates for those cells come from
 * `expectedPowSolveSec`, never from this table.
 */
export const POW_MEASURED_MEDIAN_SEC: typeof api.POW_MEASURED_MEDIAN_SEC = api.POW_MEASURED_MEDIAN_SEC;
/** SHA-256 hashes per second measured natively (Node, lab VM) in the C38 run. */
export const POW_NATIVE_HASH_RATE_PER_SEC: typeof api.POW_NATIVE_HASH_RATE_PER_SEC = api.POW_NATIVE_HASH_RATE_PER_SEC;
/** SHA-256 hashes per second measured via SubtleCrypto per-call in Chromium (lab VM). */
export const POW_SUBTLE_CRYPTO_HASH_RATE_PER_SEC: typeof api.POW_SUBTLE_CRYPTO_HASH_RATE_PER_SEC = api.POW_SUBTLE_CRYPTO_HASH_RATE_PER_SEC;
/** The 14 registered signal series, in the lab's frozen emit order. */
export const PROMETHEUS_SIGNALS: typeof api.PROMETHEUS_SIGNALS = api.PROMETHEUS_SIGNALS;
/** Prometheus verdicts used by the prometheus metrics module (4 entries). */
export const PROMETHEUS_VERDICTS: typeof api.PROMETHEUS_VERDICTS = api.PROMETHEUS_VERDICTS;
/** Signing-secret values that are public constants and must never be used as a real secret (ABS-01). */
export const PUBLIC_DEFAULT_SIGNING_SECRETS: typeof api.PUBLIC_DEFAULT_SIGNING_SECRETS = api.PUBLIC_DEFAULT_SIGNING_SECRETS;
/**
 * FC-07 pin statistic - novel-only exposure count per identity,
 * thresholds fitted per stratum under C-LAW, flag rule STRICT
 * (novel > tau). OPT-IN, selectable statistic form for the pin
 * channel; this module is a pure evaluator - it holds no state,
 * enforces nothing, and changes no shipped default.
 *
 * Source evidence: farmgate-2026-11-16/
 * REGISTRATION-FC07-PIN-STRATUM-NOVEL.md (frozen 2026-11-16) +
 * FC07-RESULTS-2026-11-16.md (results sha256 7f2b874b...). The
 * estimator code below is a faithful port of the reference runner
 * fc07.cjs in that directory.
 *
 * EVIDENCE STATE (binding, stated plainly): the verdict for this
 * statistic is PASS-LAB-WITH-COST on the CALIBRATION WINDOW ONLY -
 * fit exposures through 2026-11-11, score exposures through
 * 2026-11-15, and the scoring reuses the calibration identities
 * (day-split, not a fresh population). HOLDOUT VALIDATION ON THE
 * 16-22/11 TRACES IS PENDING (scheduled ~23/11, after the holdout
 * window closes) - it has NOT been run, and this verdict does not
 * pre-answer it. Do not present this statistic as holdout-validated
 * or field-proven.
 *
 * Farm results on that calibration window (frozen score table,
 * reproduced exactly by tests/pin-novel-statistic.test.cjs):
 * tau_pooled = 500; ordinary_reader FP 0/36 at its fitted
 * tau_S = 500; heavy_reader FP 0/18 at tau_S = 500 taken BY
 * FALLBACK (the stratum has 18 fit identities, below the frozen
 * minimum of 20 - the fallback path is reported in the fit result,
 * not hidden); slow_attacker detection 2/2; bulk scraper shapes
 * 4/4 (novels 1400 / 2800 / 4200 / 5600 against tau_pooled).
 *
 * COST (the reason the verdict is WITH-COST, not PASS-LAB):
 * review_team-shape crossing is 100% (14/14), above the frozen
 * 25% cost line (gate F-G4). review_team is coordinated traffic
 * the channel is meant to catch, and its crossing rate is printed
 * as the price of the bound: if traffic shaped like review_team
 * were legitimate, this bound would flag all of it.
 *
 * THE STRICT RULE IS THE FIX THIS STATISTIC EXISTS FOR. FC-06
 * Arm N fitted the same pooled bound (tau = 500) with a >= rule
 * and flagged 100% of heavy_reader, because every heavy fit/score
 * identity sits exactly ON the 500 saturation point. Flagging AT
 * the bound flags the legit mass the bound was estimated from.
 * Under the strict rule (novel > tau), 500 > 500 is false and the
 * heavy FP falls to 0% with no detection loss anywhere. The margin
 * at the bound is EXACTLY ONE RECORD: a legit identity at novel
 * 501 in the score window would flag, and how much legitimate mass
 * sits just above the saturation point in a longer window is the
 * holdout's question (see EVIDENCE STATE above).
 *
 * THE FIT (frozen, C-LAW-shaped, as fc07.cjs computes it):
 * - tau_pooled = weighted nearest-rank q95 of fit novel over the
 *   reference (false-positive) population. Weights are the FC-01R
 *   choice-(d) mixture weights, recomputed from the fit table:
 *   each stratum's weight share is its share of total fit events
 *   (sum of nEventsFit), divided evenly across its identities.
 * - Per stratum S: tau_S = max(tau_pooled, Q_S), where Q_S is the
 *   stratum's UNWEIGHTED nearest-rank quantile of fit novel at the
 *   stratum's frozen level - ordinary_reader Q99.5 (its 0.5% FP
 *   budget), heavy_reader Q98 (its 2% FP budget); any other
 *   host-declared stratum defaults to Q99.5 unless the host pins
 *   its level in the fit options.
 * - FALLBACK (arm-A precedent, named): a stratum with fewer than
 *   20 fit identities does NOT get a fitted tau_S; it uses
 *   tau_pooled, and the fit result reports `fallback: true` for
 *   that stratum (heavy_reader's path in the farm run).
 *
 * STRATA ARE BY HOST DECLARATION ONLY (the tier-2 doctrine, Item
 * 1(d) of the 3.0 build spec): the host supplies the stratum of
 * each identity through the fit exposures and the score-time
 * strata resolver (a callback or an identity -> stratum map). No
 * stratum is ever inferred from traffic. An identity the resolver
 * does not declare - or declares into a stratum that was not in
 * the reference fit - is scored under tau_pooled, the default
 * bound an unclassified identity faces.
 *
 * RELATION TO THE SHIPPED PIN FORMS: the shipped (novel, total)
 * pair forms were KILLed as calibrated defaults on farm data
 * (FC-01R pooled, FC-02R per-stratum C-LAW, FC-06 Arm R ratio
 * cap), and FC-06 Arm N (novel-only, >= rule) was KILLed by the
 * mass-point defect above. Those code paths are untouched by this
 * module and remain the default; this statistic ships OPT-IN
 * alongside them. No threshold in the SDK changes on the basis of
 * the FC-07 lab report alone beyond adding this opt-in form.
 */
export const PinNovelStatisticError: typeof api.PinNovelStatisticError = api.PinNovelStatisticError;
/** Named error thrown for every invalid policy-signals input. */
export const PolicySignalsError: typeof api.PolicySignalsError = api.PolicySignalsError;
/** Named error thrown for every invalid PoW friction policy input. */
export const PowFrictionPolicyError: typeof api.PowFrictionPolicyError = api.PowFrictionPolicyError;
/** Named error thrown for every invalid prefix-crowding input. */
export const PrefixCrowdingError: typeof api.PrefixCrowdingError = api.PrefixCrowdingError;
/** Named error thrown for every invalid queue-stuffing input. */
export const QueueStuffingError: typeof api.QueueStuffingError = api.QueueStuffingError;
/**
 * Bundled r6-calib-1 tables. Fitted on scripted lab traces (N_eff =
 * 189); NOT fitted on any real population. Labeled uncalibrated - the
 * enforcement tier they can support without a host manifest is
 * audit/step-up only.
 */
export const R6_CALIB_1_LLR_TABLES: typeof api.R6_CALIB_1_LLR_TABLES = api.R6_CALIB_1_LLR_TABLES;
/** Redacted used by the trace sanitizer module (value: "[REDACTED]"). */
export const REDACTED: typeof api.REDACTED = api.REDACTED;
/** Chain depth (source constant). */
export const REDIRECT_MAZE_DEPTH: typeof api.REDIRECT_MAZE_DEPTH = api.REDIRECT_MAZE_DEPTH;
/** Entry risk gate applied by the lab harness (source REDIRECT_MAZE_THRESHOLD). */
export const REDIRECT_MAZE_ENTRY_RISK: typeof api.REDIRECT_MAZE_ENTRY_RISK = api.REDIRECT_MAZE_ENTRY_RISK;
/** Token TTL in ms (source constant, 30 s). */
export const REDIRECT_MAZE_TOKEN_TTL_MS: typeof api.REDIRECT_MAZE_TOKEN_TTL_MS = api.REDIRECT_MAZE_TOKEN_TTL_MS;
/** Outward deny shape, identical for every trip state. */
export const RETIRED_WATCH_DENY_SHAPE: typeof api.RETIRED_WATCH_DENY_SHAPE = api.RETIRED_WATCH_DENY_SHAPE;
/** Alert flood cap per trap and retired-state. */
export const RETIRED_WATCH_FLOOD_CAP: typeof api.RETIRED_WATCH_FLOOD_CAP = api.RETIRED_WATCH_FLOOD_CAP;
/** Sliding window for the flood cap, in milliseconds. */
export const RETIRED_WATCH_FLOOD_WINDOW_MS: typeof api.RETIRED_WATCH_FLOOD_WINDOW_MS = api.RETIRED_WATCH_FLOOD_WINDOW_MS;
/** Plain-words limit attached to every retired trip. */
export const RETIRED_WATCH_STALE_COPY_NOTE: typeof api.RETIRED_WATCH_STALE_COPY_NOTE = api.RETIRED_WATCH_STALE_COPY_NOTE;
/** The fixed advisory vocabulary. Enforcement verbs do not exist here. */
export const REVIEWER_ACTIONS: typeof api.REVIEWER_ACTIONS = api.REVIEWER_ACTIONS;
/**
 * Room guard (RECOMB-06 ROOMGUARD-2, lab pin
 * roomguard-lab/REGISTRATION-RECOMB-06-ROOMGUARD-2.md, results in
 * RECOMB06-RESULTS.md; the three original pressure paths and their
 * gates come from REGISTRATION-ROOMGUARD.md, the occupancy leg from
 * CAND-273-1 / CAND-273-2 via createSeatOccupancySignal).
 *
 * WHAT IT MEASURES. A capacity-limited room (a 100-seat cinema, a
 * 30-seat karaoke room) can be attacked on four different shapes,
 * and no single statistic sees all of them:
 *
 * - FLOOD: hundreds of fresh accounts join inside seconds.
 * - DRIP: fresh accounts trickle in over an hour and stay.
 * - CHURN: fresh accounts join, leave within seconds, rejoin.
 * - SQUAT: fresh accounts take the seats and sit silent, holding
 *   them. This shape has NO rate signature at all - the wave-1
 *   pressure combination (velocity / newness / inactivity over
 *   event windows) never fired on it at any tick in 7 simulated
 *   days (gate G-B4 of the original pin). What it changes is
 *   OCCUPANCY sustained over time, which is why this module adds
 *   the seat-occupancy leg the original registration forbade
 *   adding after the fact; the leg is declared here, in a new
 *   registration, with its own gates.
 *
 * THE COMBINATION (lab-frozen, the only flagging verdict):
 * pressure is high at a 30 s evaluation tick when ANY path fires:
 * - burst:     joins60 >= 20 AND joins60 >= 8 x baseline (joins
 *              per minute over [t-24h, t-10min], floored at 0.5)
 *              AND newFrac(10 min) >= 0.70 AND
 *              inactiveFrac(10 min) >= 0.80;
 * - sustained: joins(30 min) >= 30 AND newFrac(30 min) >= 0.70
 *              AND inactiveFrac(30 min) >= 0.80;
 * - churn:     joins(10 min) >= 20 AND churnRatio >= 0.50
 *              (churnRatio = share of settled joiners - left, or
 *              present >= 10 s - who left with dwell < 10 s);
 * - occupancy: occupancyNewIdle (seats held by identities created
 *              < 24 h before joining with zero activity since,
 *              over host-declared capacity) sustains >= 0.50 for
 *              600 s (FAST law) or >= 0.34 for 3,600 s (DRIP law).
 * newFrac(W) = share of joiners in (t-W, t] whose account was
 * created less than `newnessWindowMs` before that join;
 * inactiveFrac(W) = share of joiners in (t-W, t] present for
 * >= 60 s who emitted zero activity since joining.
 *
 * `recommendStepUpForNewJoins` is true exactly while pressure is
 * high at the latest tick. Members already in the room NEVER
 * receive a consequence from this design - the module has no
 * per-identity output at all; it describes a room.
 *
 * WHAT THE LAB MEASURED (seeded simulation, 30 s ticks x 7 days
 * = 20,161 ticks per cell; internal validity only - NOT
 * real-traffic performance):
 * - Legitimate cells (steady cinema, a 50-user raid of EXISTING
 *   accounts, a 60-user scheduled showtime, karaoke prime time,
 *   and a silent karaoke audience with 60% of seat sessions -
 *   old and new - emitting no activity at all): pressure NEVER
 *   high at any tick. Legit occupancy peaked at 0.02-0.10
 *   against the 0.34 DRIP threshold (a 3.4x margin on the
 *   heaviest cell).
 * - FLOOD flagged at +60 s (gate 120 s); DRIP at +1,950 s
 *   (gate 45 min); CHURN at +30 s (gate 15 min) - all via the
 *   original paths.
 * - SQUAT flagged at +690 s (gate 900 s, taken verbatim from
 *   CAND-273-1 for this statistic: its physical floor is
 *   ~660-720 s of seat-fill plus sustain) via the occupancy
 *   FAST law; the original three paths stayed silent.
 * - SQUAT-DRIP flagged by the occupancy DRIP law 5,100 s before
 *   the last bot took its seat (gate: >= 1,800 s of warning).
 *
 * HARD LIMITS.
 * - ADVISORY ONLY: `enforcement: "none"` on every output.
 * - KNOWN HOLE (attacker line A1, declared in the
 *   registration): a squatting bot that chats even 1-2 messages
 *   leaves the zero-activity definition of the occupancy leg,
 *   and slow squats below the rate paths stay invisible to the
 *   other three. This module does NOT close A1; activity
 *   QUALITY is a separate candidate's job.
 * - The estimand trusts the host's capacity and activity feed,
 *   exactly as in createSeatOccupancySignal. Rooms whose
 *   legitimate new users routinely hold more than a third of
 *   seats silently for a full hour sit closer to the DRIP
 *   threshold than the lab populations did.
 *
 * Pure computation: no I/O, no runtime dependencies. One
 * instance per room. State is a bounded list of sessions;
 * past `maxSessions` the oldest CLOSED sessions are evicted
 * and history before them is forgotten (counted in the
 * snapshot) - size the bound above a room's weekly session
 * count. Evaluation replays ticks of `tickMs` from the first
 * observed event, exactly as the lab evaluated; on very long
 * histories evaluate with a recent asOfTs or a larger tick.
 */
export const ROOM_GUARD_LAW: typeof api.ROOM_GUARD_LAW = api.ROOM_GUARD_LAW;
/**
 * RSP-12: Batch amplification capture (opt-in honeypot capture semantics).
 *
 * A batch request is captured as one row per CARRYING sub-request
 * (a sub-request carrying a user or a pass), while the response
 * envelope is sized from ALL sub-requests. Both counts cap at 25;
 * hitting the cap is reported on the result (the lab's cap event
 * went to the tracing log only - here it is a field on the result,
 * never an extra capture row). The envelope rides on row 1 only.
 * No recursion into nested envelopes.
 *
 * Measured in the RSP Step-0 lab: batch of 3 gives 3 rows; batches
 * of 30 and 50 cap at 25 rows with the cap logged; the split at 30
 * sub-requests with 3 carrying is 3 rows but 25 sub-responses.
 * Honeypot-surface only, advisory, low tier.
 */
export const RSP_BATCH_CAP: typeof api.RSP_BATCH_CAP = api.RSP_BATCH_CAP;
/** RSP canary labels used by the RSP canary link module (12 entries). */
export const RSP_CANARY_LABELS: typeof api.RSP_CANARY_LABELS = api.RSP_CANARY_LABELS;
/**
 * RSP-17: Cookie bomb on first grant, SIZED TO A MEASURED SAFE BUDGET.
 *
 * The lab form (20 cookies x 400 chars) produces a first-grant
 * Set-Cookie block of 8,868 bytes, above the common 8 KiB proxy
 * header ceiling: the bomb can be truncated or rejected by the very
 * infrastructure it targets (lab defect 7). This build therefore
 * sizes the bomb against an explicit byte budget: the total
 * Set-Cookie block never exceeds the configured budget (default
 * 7,168 bytes, comfortably under 8,192), and the per-cookie size is
 * derived from the budget, never the other way round. Cookies
 * attach on the first grant only; count 0 or size 0 disables.
 *
 * Measured in the RSP Step-0 lab: first grant attaches exactly 20
 * bomb cookies plus 2 session cookies; grants 1 and 5 attach 0;
 * non-recordable POSTs never reach attach.
 * Honeypot-surface only, advisory, low tier.
 */
export const RSP_COOKIE_BOMB_DEFAULT_BUDGET_BYTES: typeof api.RSP_COOKIE_BOMB_DEFAULT_BUDGET_BYTES = api.RSP_COOKIE_BOMB_DEFAULT_BUDGET_BYTES;
/**
 * RSP-14: Crawler-impersonation prefix (advisory label, honeypot pack).
 *
 * Flags a request whose User-Agent carries a known-crawler marker
 * while the path is a secret path (a path no crawler should be
 * fetching through a browser-shaped surface). The UA is lowercased
 * before matching, so case forms flag identically.
 *
 * Measured in the RSP Step-0 lab: all 10 markers flag on a secret
 * path (10/10) and none on ordinary paths (30/30); 14/14 browser and
 * tool UAs unflagged on secret paths; case-insensitive 2/2.
 * Advisory label only, low tier: never a sole blocking key.
 */
export const RSP_CRAWLER_MARKERS: typeof api.RSP_CRAWLER_MARKERS = api.RSP_CRAWLER_MARKERS;
/** RSP git config used by the RSP git loop module (value: "[core]\n\trepositoryformatversion = 0\n\tbare = false\n[remote \"origin\"]\n\turl = https://github.com/fake-org/fake-repo.git\n"). */
export const RSP_GIT_CONFIG: typeof api.RSP_GIT_CONFIG = api.RSP_GIT_CONFIG;
/** RSP git main SHA used by the RSP git loop module (value: "3d8f2a1b9c4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a"). */
export const RSP_GIT_MAIN_SHA: typeof api.RSP_GIT_MAIN_SHA = api.RSP_GIT_MAIN_SHA;
/** RSP install fields used by the RSP installer claim module (2 entries). */
export const RSP_INSTALL_FIELDS: typeof api.RSP_INSTALL_FIELDS = api.RSP_INSTALL_FIELDS;
/** RSP known plugins used by the RSP version bait module (35 entries). */
export const RSP_KNOWN_PLUGINS: typeof api.RSP_KNOWN_PLUGINS = api.RSP_KNOWN_PLUGINS;
/** RSP proxy header ceiling bytes used by the RSP cookie bomb module (value: 8192). */
export const RSP_PROXY_HEADER_CEILING_BYTES: typeof api.RSP_PROXY_HEADER_CEILING_BYTES = api.RSP_PROXY_HEADER_CEILING_BYTES;
/** RSP secret path prefixes used by the RSP crawler prefix module (8 entries). */
export const RSP_SECRET_PATH_PREFIXES: typeof api.RSP_SECRET_PATH_PREFIXES = api.RSP_SECRET_PATH_PREFIXES;
/**
 * RSP-15: Installer-claim playbook (opt-in honeypot flow).
 *
 * A fake setup/install flow: the setup form carries the 5 core
 * fields, the install form the 2 core fields; a completed claim
 * registers the pair and an immediate verify grants. Poison guard:
 * a claim with an empty user or password still serves the Success
 * page but writes 0 registry rows, so garbage claims attach nothing.
 *
 * Measured in the RSP Step-0 lab: 20/20 seeded kit runs complete
 * setup, claim, immediate verify grant; poison guard 3/3.
 * Real kit completion rates stay CLAIM (no real kit ran in the lab).
 * Honeypot-surface only, advisory, low tier.
 */
export const RSP_SETUP_FIELDS: typeof api.RSP_SETUP_FIELDS = api.RSP_SETUP_FIELDS;
/**
 * RSP-03: Tarpit escalation by grant count, COMPUTED VALUES ONLY.
 *
 * Upgrade form for 3.1.0: the delay ladder is a pure policy table a
 * host may consult. This module computes delay values on a virtual
 * clock; it contains no timer, no sleep and no response handling,
 * so antiRea itself never delays anyone. A host that chooses to act
 * on the values owns that decision and its timeout behaviour, which
 * stays CLAIM (no wall-clock hold was ever measured).
 *
 * Measured ladder (RSP Step-0 lab): readings at grant counts
 * 0,1,2,3,4,10 are 30, 60, 120, 240, 240, 240 s exactly; a 7,200 s
 * ladder entry is rejected at config load; the cap is 3,600 s and
 * an edge ladder [3500] serves at most 3,500 s.
 * Honeypot-surface only, advisory, low tier.
 */
export const RSP_TARPIT_CAP_SECONDS: typeof api.RSP_TARPIT_CAP_SECONDS = api.RSP_TARPIT_CAP_SECONDS;
/** RSP tarpit default ladder used by the RSP tarpit ladder module (4 entries). */
export const RSP_TARPIT_DEFAULT_LADDER: typeof api.RSP_TARPIT_DEFAULT_LADDER = api.RSP_TARPIT_DEFAULT_LADDER;
/** RSP unknown plugin version used by the RSP version bait module (value: "1.0.2"). */
export const RSP_UNKNOWN_PLUGIN_VERSION: typeof api.RSP_UNKNOWN_PLUGIN_VERSION = api.RSP_UNKNOWN_PLUGIN_VERSION;
/**
 * RSP-09: Fingerprint bait version table (opt-in decoy content pack).
 *
 * Consistent fake WordPress version data per slug: version.php and
 * readme.html agree on 5.8.1; known plugin slugs serve exact name and
 * Stable tag; unknown slugs return the 1.0.2 default, never 404;
 * malformed slugs (traversal, nested, markup, space, empty, dot)
 * yield no bait at all.
 *
 * Measured in the RSP Step-0 lab: known slugs 35/35 exact; unknown
 * slugs 32/32 return the default; slug guard 6/6; theme style.css
 * carries Version: 1.4. Honeypot-surface only, advisory, low tier.
 */
export const RSP_WP_VERSION: typeof api.RSP_WP_VERSION = api.RSP_WP_VERSION;
/** Named error thrown for every invalid reconnect-storm input. */
export const ReconnectStormError: typeof api.ReconnectStormError = api.ReconnectStormError;
/** Named error thrown for every invalid room-guard input. */
export const RoomGuardError: typeof api.RoomGuardError = api.RoomGuardError;
/** Named error thrown for every invalid room-hop input. */
export const RoomHopError: typeof api.RoomHopError = api.RoomHopError;
/** The six built-in scanner-path prefixes (NHS-12 frozen table). */
export const SCANNER_PATH_PREFIXES: typeof api.SCANNER_PATH_PREFIXES = api.SCANNER_PATH_PREFIXES;
/** Genesis seed of the chain; the genesis prevHash is sha256 of this string. */
export const SEALED_EVIDENCE_GENESIS_SEED: typeof api.SEALED_EVIDENCE_GENESIS_SEED = api.SEALED_EVIDENCE_GENESIS_SEED;
/** Trip times are coarsened to buckets of this size in sealed records. */
export const SEALED_EVIDENCE_TS_BUCKET_MS: typeof api.SEALED_EVIDENCE_TS_BUCKET_MS = api.SEALED_EVIDENCE_TS_BUCKET_MS;
/** The lab-frozen DRIP profile (CAND-273-2): slow seat dripping, 1-2 seats per ~10 minutes. */
export const SEAT_OCCUPANCY_DRIP_PROFILE: typeof api.SEAT_OCCUPANCY_DRIP_PROFILE = api.SEAT_OCCUPANCY_DRIP_PROFILE;
/** The lab-frozen FAST profile (CAND-273-1): burst seat squatting. */
export const SEAT_OCCUPANCY_FAST_PROFILE: typeof api.SEAT_OCCUPANCY_FAST_PROFILE = api.SEAT_OCCUPANCY_FAST_PROFILE;
/**
 * The contradicting config.py:1293 default (3), exported ONLY to keep
 * the on-record contradiction visible. It is not used anywhere in
 * this module; the enforcement path's 6 is the frozen value (R-ABG-4).
 */
export const SESSION_CHURN_CONFIG_DEFAULT_ON_RECORD: typeof api.SESSION_CHURN_CONFIG_DEFAULT_ON_RECORD = api.SESSION_CHURN_CONFIG_DEFAULT_ON_RECORD;
/** Frozen flag maximum: flag iff the in-window count exceeds this (enforcement-path default, identity.py:157). */
export const SESSION_CHURN_MAX_MINTS: typeof api.SESSION_CHURN_MAX_MINTS = api.SESSION_CHURN_MAX_MINTS;
/** Sliding window in ms (source SESSION_CHURN_WINDOW_S 60). */
export const SESSION_CHURN_WINDOW_MS: typeof api.SESSION_CHURN_WINDOW_MS = api.SESSION_CHURN_WINDOW_MS;
/** Reserved fake account namespace. Real-shaped ACCT-* ids never appear in a shadow response. */
export const SHADOW_ACCOUNT_ID: typeof api.SHADOW_ACCOUNT_ID = api.SHADOW_ACCOUNT_ID;
/** Shadow auth paths used by the shadow auth tier module (2 entries). */
export const SHADOW_AUTH_PATHS: typeof api.SHADOW_AUTH_PATHS = api.SHADOW_AUTH_PATHS;
/** Shadow demo password used by the shadow auth tier module (value: "demo-pass"). */
export const SHADOW_DEMO_PASSWORD: typeof api.SHADOW_DEMO_PASSWORD = api.SHADOW_DEMO_PASSWORD;
/** Documented demo login from the lab twin's public docs page. Public demo credentials, not a secret. */
export const SHADOW_DEMO_USERNAME: typeof api.SHADOW_DEMO_USERNAME = api.SHADOW_DEMO_USERNAME;
/** Documented example credential from the lab twin's public docs page (role partner_readonly). */
export const SHADOW_EXAMPLE_TOKEN: typeof api.SHADOW_EXAMPLE_TOKEN = api.SHADOW_EXAMPLE_TOKEN;
/** Shadow login path used by the shadow auth tier module (value: "/api/auth/login"). */
export const SHADOW_LOGIN_PATH: typeof api.SHADOW_LOGIN_PATH = api.SHADOW_LOGIN_PATH;
/** The fake permission matrix presented as the shadow tier's auth component. Synthetic; names no host permission. */
export const SHADOW_PERMISSION_MATRIX: typeof api.SHADOW_PERMISSION_MATRIX = api.SHADOW_PERMISSION_MATRIX;
/** The decoy records served by the shadow tier: SKU-90001..SKU-90030 only, generated in-module from a fixed seed. */
export const SHADOW_RECORDS: typeof api.SHADOW_RECORDS = api.SHADOW_RECORDS;
/** Shadow records path used by the shadow auth tier module (value: "/api/account/records"). */
export const SHADOW_RECORDS_PATH: typeof api.SHADOW_RECORDS_PATH = api.SHADOW_RECORDS_PATH;
/** Shadow role used by the shadow auth tier module (value: "partner_readonly"). */
export const SHADOW_ROLE: typeof api.SHADOW_ROLE = api.SHADOW_ROLE;
/**
 * The fired predicate per shipped signal kind, as pinned by the
 * KT-01 conformance (room-guard follows its siblings: its
 * boolean `flagged`).
 */
export const SIGNAL_FIRED_PREDICATES: typeof api.SIGNAL_FIRED_PREDICATES = api.SIGNAL_FIRED_PREDICATES;
/**
 * The soft budget floor for inferred cohorts, in distinct records:
 * a friction-tier step-down may land a member's budget AT this floor
 * but never below it. Derivation in the module header (binds to the
 * disclosure ledger's per-subject reservation bound, 500).
 */
export const SOFT_BUDGET_FLOOR_RECORDS: typeof api.SOFT_BUDGET_FLOOR_RECORDS = api.SOFT_BUDGET_FLOOR_RECORDS;
/** Step up proof max TTL seconds used by the step up proof module (value: 3600). */
export const STEP_UP_PROOF_MAX_TTL_SEC: typeof api.STEP_UP_PROOF_MAX_TTL_SEC = api.STEP_UP_PROOF_MAX_TTL_SEC;
/** Step up proof skew seconds used by the step up proof module (value: 60). */
export const STEP_UP_PROOF_SKEW_SEC: typeof api.STEP_UP_PROOF_SKEW_SEC = api.STEP_UP_PROOF_SKEW_SEC;
/**
 * Step-up proof token shape (CAP-01 StepUpProofShape, lab pin
 * cap01-lab/REGISTRATION-CAP-01-STEP0.md, results in
 * CAP01-RESULTS.md).
 *
 * WHAT IT IS. When a signal steps an identity up (an extra
 * challenge: a captcha, a confirmation, a delayed action), the
 * host needs a way to remember "this identity passed THAT
 * challenge under THAT detector configuration" that the client
 * cannot forge, transplant to another identity, or replay. This
 * module freezes that token shape:
 *
 *   token = b64url(header) "." b64url(payload) "." b64url(sig)
 *   header  = { alg: "EdDSA", typ: "anti-rea-stepup-proof", kid }
 *   payload = { v: 1, sub, cfg, ch, nonce, iat, exp }
 *   sig     = Ed25519 over the first two parts (UTF-8)
 *
 * - `sub` binds ONE identity.
 * - `cfg` is the CS-02 provenance hash of the signal
 *   configuration whose step-up this proof answers - a config
 *   change invalidates outstanding proofs by construction.
 * - `ch` is the SHA-256 of the canonical serialization (CS-02
 *   rules) of the host's declared challenge config - passing a
 *   DIFFERENT challenge does not satisfy the proof.
 * - `nonce` is single-use: the verifier REQUIRES a consume hook
 *   at construction and calls it exactly once per verification,
 *   only after every other check has passed (a token rejected
 *   for any other reason never burns its nonce). Single-use is
 *   part of the shape, not an option. Per-issue randomness
 *   (LCP-03): signing is deterministic, so the nonce is the
 *   per-issue random draw; `generateStepUpNonce` provides it
 *   from the SDK for hosts without their own CSPRNG discipline.
 * - Lifetime is capped: exp - iat must be in (0, 3600] seconds;
 *   verification allows 60 s of clock skew on both edges.
 *
 * Verification check order is frozen: structure -> key ->
 * signature -> claims -> temporal -> binding (sub, cfg, ch) ->
 * replay. Every rejection names its reason; acceptance is the
 * single outcome { outcome: "ACCEPT" }.
 *
 * WHAT THE LAB MEASURED (deterministic conformance, real
 * Ed25519 keys generated in-process; no traffic): 19/19 cases
 * exact - the valid token accepts; malformed structure, unknown
 * kid, tampered payload/signature, each claim defect, expiry,
 * not-yet-valid, each binding mismatch and replay each reject
 * with their frozen reason; the consume hook fired exactly 4
 * times across the suite (once per token that reached the
 * replay step), never earlier.
 *
 * This module is a SHAPE, not a challenge: it issues and
 * verifies proofs for whatever challenge the host runs. It
 * never decides who gets stepped up - pair it with a signal's
 * advisory output and the KT-01 tier rules.
 *
 * Keys are node:crypto Ed25519 keys (KeyObject, PEM or DER as
 * node:crypto accepts). Pure computation on a Node builtin;
 * zero runtime dependencies.
 *
 * ABS-08: the bound identity (`sub`) travels inside the signed JSON
 * payload, never in a colon-delimited token prefix, so an identity
 * that IS an IPv6 address ("2001:db8::1") round-trips verbatim
 * instead of being misparsed by colon splitting. Pinned by
 * tests/abs08-ipv6-token.test.cjs.
 */
export const STEP_UP_PROOF_TOKEN_TYPE: typeof api.STEP_UP_PROOF_TOKEN_TYPE = api.STEP_UP_PROOF_TOKEN_TYPE;
/** Named error thrown for every invalid seat-occupancy input. */
export const SeatOccupancyError: typeof api.SeatOccupancyError = api.SeatOccupancyError;
/** Named error thrown for every invalid self-calibrating lineage-watch input or state. */
export const SelfCalibratingLineageWatchError: typeof api.SelfCalibratingLineageWatchError = api.SelfCalibratingLineageWatchError;
/** Error thrown by the shadow auth tier module when its inputs or state are invalid. */
export const ShadowAuthTierError: typeof api.ShadowAuthTierError = api.ShadowAuthTierError;
/** Named error thrown for every invalid shrink-slope input. */
export const ShrinkSlopeError: typeof api.ShrinkSlopeError = api.ShrinkSlopeError;
/** Named error thrown for malformed descriptors or a failed gating assertion. */
export const SignalBindingError: typeof api.SignalBindingError = api.SignalBindingError;
/** Named error thrown for invalid step-up proof inputs. */
export const StepUpProofError: typeof api.StepUpProofError = api.StepUpProofError;
/** The reserved test-trigger UA prefix from the lab registration. */
export const TEST_TRIGGER_UA_PREFIX: typeof api.TEST_TRIGGER_UA_PREFIX = api.TEST_TRIGGER_UA_PREFIX;
/** Full accumulator crossing boundary B = ln(1/alpha), alpha 1e-3: ln(1000). */
export const TIER2_BOUNDARY_B: typeof api.TIER2_BOUNDARY_B = api.TIER2_BOUNDARY_B;
/** LLR contribution of one C27 flag in a new evidence epoch: ln(20). */
export const TIER2_DELTA_C27: typeof api.TIER2_DELTA_C27 = api.TIER2_DELTA_C27;
/** LLR contribution of the first distinct decoy touch: ln(50). */
export const TIER2_DELTA_C35_FIRST: typeof api.TIER2_DELTA_C35_FIRST = api.TIER2_DELTA_C35_FIRST;
/** Per-identity per-epoch cap on the C35 contribution: ln(500). */
export const TIER2_DELTA_C35_MAX: typeof api.TIER2_DELTA_C35_MAX = api.TIER2_DELTA_C35_MAX;
/** LLR contribution of each further distinct decoy touch: ln(5). */
export const TIER2_DELTA_C35_REPEAT: typeof api.TIER2_DELTA_C35_REPEAT = api.TIER2_DELTA_C35_REPEAT;
/** Grace after a passed step-up, in days (24h in the lab's day-step model). */
export const TIER2_GRACE_DAYS: typeof api.TIER2_GRACE_DAYS = api.TIER2_GRACE_DAYS;
/** LAUNCH age gate: identities younger than 60 days are never scored by C27. */
export const TIER2_LAUNCH_MIN_AGE_DAYS: typeof api.TIER2_LAUNCH_MIN_AGE_DAYS = api.TIER2_LAUNCH_MIN_AGE_DAYS;
/** Identity scale floor: a C27 flag contributes only at >= 150 novel records (90d). */
export const TIER2_SCALE_FLOOR: typeof api.TIER2_SCALE_FLOOR = api.TIER2_SCALE_FLOOR;
/** Taint expires and the C35 ledger clears this many days after the last touch (V-C). */
export const TIER2_TAINT_EXPIRY_DAYS: typeof api.TIER2_TAINT_EXPIRY_DAYS = api.TIER2_TAINT_EXPIRY_DAYS;
/** Tier 2 expires after this many days without a new flag. */
export const TIER2_TIER2_EXPIRY_DAYS: typeof api.TIER2_TIER2_EXPIRY_DAYS = api.TIER2_TIER2_EXPIRY_DAYS;
/** Cohort union floor: corroboration by cohort scale at >= 150 distinct records. */
export const TIER2_UNION_FLOOR: typeof api.TIER2_UNION_FLOOR = api.TIER2_UNION_FLOOR;
/** IPv4 prefix length bound under the lax scope (registration: /24). */
export const TOKEN_BINDING_LAX_IPV4_PREFIX: typeof api.TOKEN_BINDING_LAX_IPV4_PREFIX = api.TOKEN_BINDING_LAX_IPV4_PREFIX;
/** IPv6 prefix length bound under the lax scope (registration: /48). */
export const TOKEN_BINDING_LAX_IPV6_PREFIX: typeof api.TOKEN_BINDING_LAX_IPV6_PREFIX = api.TOKEN_BINDING_LAX_IPV6_PREFIX;
/** IPv4 prefix length bound under the strict scope (exact address). */
export const TOKEN_BINDING_STRICT_IPV4_PREFIX: typeof api.TOKEN_BINDING_STRICT_IPV4_PREFIX = api.TOKEN_BINDING_STRICT_IPV4_PREFIX;
/** IPv6 prefix length bound under the strict scope (exact address). */
export const TOKEN_BINDING_STRICT_IPV6_PREFIX: typeof api.TOKEN_BINDING_STRICT_IPV6_PREFIX = api.TOKEN_BINDING_STRICT_IPV6_PREFIX;
/** Every shipped trap path with the surface that serves and detects it. */
export const TRAP_PATH_REGISTRY: typeof api.TRAP_PATH_REGISTRY = api.TRAP_PATH_REGISTRY;
/** Named error thrown for every invalid tier-2 conversion input. */
export const Tier2ConversionError: typeof api.Tier2ConversionError = api.Tier2ConversionError;
/** Named error thrown for invalid token-binding derivation inputs. */
export const TokenBindingScopeError: typeof api.TokenBindingScopeError = api.TokenBindingScopeError;
/**
 * U2 - Per-session polymorphic challenge payload (antiRea 3.3.2,
 * DEC-1 client component, scoped to U2 ONLY).
 *
 * FROZEN HONEST FRAMING - never exceed this anywhere: U2 is an
 * EXECUTION TAX, not a wall. A real agent that executes JavaScript
 * still passes. This module does not block bots or agents; it makes
 * each step-up cost one fresh, per-session execution whose result
 * cannot be reused for another session, another challenge, or a
 * replay. The measured basis for the shape is research file J4:
 * static obfuscation loses to an executing agent, so the payload
 * rotates per session (fast rotation), is useless without the
 * server seed (incomplete without the server), and is minted fresh
 * per session (many distinct copies) - the three conditions under
 * which code noise was shown to cost anything at all.
 *
 * WHAT IT DOES. `issue(sessionId)` mints a single-use challenge:
 * a small JavaScript payload generated from a seeded PRNG derived
 * from HMAC(secret, sessionId + challengeId). The payload is a
 * multi-step computation over a session value baked in at issue
 * time, morphed per challenge:
 *   (a) every identifier - the entry function and every variable -
 *       is drawn fresh from the seed, so no identifier is shared
 *       across sessions;
 *   (b) the step order is a randomized topological order of the
 *       step graph: dependencies are respected only through
 *       explicit value threading (each step names the variables
 *       it reads), never through source position alone;
 *   (c) decoy dead steps are interleaved in the same order shuffle:
 *       they compute values into variables nothing ever reads, and
 *       their results are discarded.
 * Executing the payload exposes one function (its name is the
 * `entryName` in the issuance) that returns the answer string.
 *
 * VERIFICATION NEVER EXECUTES THE PAYLOAD. The verifier re-derives
 * the same plan from the same seed server-side, recomputes the
 * expected answer arithmetically, and compares in constant time.
 * Challenges expire (`ttlMs`, injectable clock) and are SINGLE
 * USE: the first verification attempt against a live challenge -
 * passing or failing - consumes it, so neither a consumed nor a
 * failed challenge can be replayed or probed twice.
 *
 * OPT-IN, SERVER SIDE. The secret never leaves the server; only
 * the generated payload does. State is per-instance (the
 * outstanding-challenge map below); there is no global state.
 * Pair with the DEC-1 client component
 * (src/client/u2-challenge-client.ts) on the host page.
 */
export const U2_DEFAULT_TTL_MS: typeof api.U2_DEFAULT_TTL_MS = api.U2_DEFAULT_TTL_MS;
/**
 * The shipped named-bot catalogue: the 107 alternatives extracted
 * from ua.js (BOT_RE, ua.js:7-29) MINUS the 6 generic alternatives
 * in {@link UA_CATALOGUE_EXCLUDED_GENERICS} - 101 regex fragments,
 * in source order, frozen. Each fragment is matched
 * case-insensitively, exactly as the source's combined BOT_RE does.
 */
export const UA_BOT_CATALOGUE: typeof api.UA_BOT_CATALOGUE = api.UA_BOT_CATALOGUE;
/**
 * The generic alternatives extracted from ua.js but deliberately
 * NOT shipped (see the module header): each is a measured FP hazard
 * for real in-app webview users (8/8 trap corpus). Exported for
 * documentation and regression testing only - nothing in this
 * module matches on them.
 */
export const UA_CATALOGUE_EXCLUDED_GENERICS: typeof api.UA_CATALOGUE_EXCLUDED_GENERICS = api.UA_CATALOGUE_EXCLUDED_GENERICS;
/** The same map as a frozen record, for hosts that want key lookup. Iteration order follows UA_MAP_ENTRIES. */
export const UA_MAP: typeof api.UA_MAP = api.UA_MAP;
/** Default label for a UA matching no map entry (source mechanism, verbatim). */
export const UA_MAP_DEFAULT_LABEL: typeof api.UA_MAP_DEFAULT_LABEL = api.UA_MAP_DEFAULT_LABEL;
/**
 * The frozen 10-entry UA-to-label map, in insertion order. Order
 * is semantics: the first matching entry wins.
 */
export const UA_MAP_ENTRIES: typeof api.UA_MAP_ENTRIES = api.UA_MAP_ENTRIES;
/**
 * Calibration manifests and tiered enforcement quality.
 *
 * From the overnight SDK contract review (CHATGPT-R8, 02/11/2026): a
 * boolean "calibrated: yes/no" gate is unenforceable theatre - anyone
 * can flip it. A manifest instead makes calibration an auditable,
 * named, expiring artifact: which model version, fitted on how many
 * legit and attack samples, with what held-out false-positive /
 * false-negative rates, by what method, attested by whom, valid until
 * when. Enforcement is then TIERED by manifest quality:
 *
 * - no manifest, an incomplete manifest, or an expired manifest:
 *   `audit_only` - evidence may be logged and reported, never enforced;
 * - a complete, in-date manifest: `step_down` - graduated budget
 *   step-downs are permitted;
 * - a manifest that also meets stricter error floors and sample-size
 *   minimums: `ceiling` - hard ceilings and denies become permitted
 *   (still subject to the cohort tiering law in
 *   `enforcement-tiering.ts`).
 *
 * The SDK's bundled default weights ship marked
 * `"uncalibrated - audit only"` (see `UNCALIBRATED_AUDIT_ONLY_NOTICE`
 * and the CUSUM tripwire's bundled `r6-calib-1` tables): until a host
 * fits tables on its own traffic and produces a manifest, the honest
 * enforcement tier is audit-only. A manifest can be fabricated, of
 * course - the point is that fabrication is now a signed, expiring
 * claim an operator can be asked to defend, not a silent boolean.
 */
export const UNCALIBRATED_AUDIT_ONLY_NOTICE: typeof api.UNCALIBRATED_AUDIT_ONLY_NOTICE = api.UNCALIBRATED_AUDIT_ONLY_NOTICE;
/**
 * Field names that mark a verdict leak when they appear as keys in
 * a requester-facing response, at any depth. Matching is
 * case-insensitive and treats "-" and "_" as equivalent, so
 * "X-AntiBot-Score" and "risk_score" are both caught.
 */
export const VERDICT_LEAK_KEYS: typeof api.VERDICT_LEAK_KEYS = api.VERDICT_LEAK_KEYS;
/** The BS-01 channel key: the table's one conditional row. */
export const VERIFICATION_FACT_CHANNEL: typeof api.VERIFICATION_FACT_CHANNEL = api.VERIFICATION_FACT_CHANNEL;
/** Minimum rare cells in the top slice for a flag (the "2" in R2). */
export const VOLUME_RANK_MIN_RARE_CELLS: typeof api.VOLUME_RANK_MIN_RARE_CELLS = api.VOLUME_RANK_MIN_RARE_CELLS;
/** Frozen stratum boundaries (registration section 3): volume < 63.2 is LOW. */
export const VOLUME_STRATUM_LOW_MAX: typeof api.VOLUME_STRATUM_LOW_MAX = api.VOLUME_STRATUM_LOW_MAX;
/** Frozen stratum boundaries (registration section 3): volume <= 632.5 is MID, above is HIGH. */
export const VOLUME_STRATUM_MID_MAX: typeof api.VOLUME_STRATUM_MID_MAX = api.VOLUME_STRATUM_MID_MAX;
/** Named error thrown for every invalid value-watermark input. */
export const ValueWatermarkError: typeof api.ValueWatermarkError = api.ValueWatermarkError;
/** Named error thrown for invalid VDF ladder inputs. */
export const VdfLadderError: typeof api.VdfLadderError = api.VdfLadderError;
/** Named error thrown for invalid verdict-response inputs. */
export const VerdictResponseError: typeof api.VerdictResponseError = api.VerdictResponseError;
/** Named error thrown for every invalid verification-grace input. */
export const VerificationGraceError: typeof api.VerificationGraceError = api.VerificationGraceError;
/** Named error thrown for every invalid vote-brigading input. */
export const VoteBrigadingError: typeof api.VoteBrigadingError = api.VoteBrigadingError;
/** The lab's frozen Step-0 threshold: q01 of the TRAIN identity statistics. */
export const WATCHLIST_LAB_TAU: typeof api.WATCHLIST_LAB_TAU = api.WATCHLIST_LAB_TAU;
/** The shipped verifier's conclusive cryptographic-failure detail. */
export const WEB_BOT_AUTH_CRYPTO_FAILURE_DETAIL: typeof api.WEB_BOT_AUTH_CRYPTO_FAILURE_DETAIL = api.WEB_BOT_AUTH_CRYPTO_FAILURE_DETAIL;
/** Web bot auth directory path used by the web bot auth module (value: "/.well-known/http-message-signatures-directory"). */
export const WEB_BOT_AUTH_DIRECTORY_PATH: typeof api.WEB_BOT_AUTH_DIRECTORY_PATH = api.WEB_BOT_AUTH_DIRECTORY_PATH;
/**
 * Web Bot Auth verifier (Tier 2, server-side): RFC 9421 HTTP Message
 * Signatures profiled by the IETF Web Bot Auth draft
 * (`draft-ietf-webbotauth-httpsig-protocol-00`, September 2026; the draft
 * revision current at implementation time expires March 2027 and MAY change -
 * pin your expectations to the reason codes below, not to draft permanence).
 *
 * An automated client (search crawler, AI agent, monitoring bot) signs each
 * request with an Ed25519 key it controls and names the key directory in the
 * `Signature-Agent` header. This module verifies such a signature against keys
 * YOU supply (a parsed key directory, a static pinned key map, or an injected
 * resolver). Fetching `/.well-known/http-message-signatures-directory` over
 * the network is deliberately OUT of scope for the core verifier: supply the
 * fetched JSON through `resolveKey` or parse it with
 * `parseWebBotAuthDirectory`, so the fetch can go through your own HTTP
 * client, cache, timeout and SSRF policy.
 *
 * `Signature-Agent` is accepted in BOTH wire forms. The -00 draft mandates
 * the RFC 8941 Dictionary form for signers (`sig="https://..."`), and that
 * form is handled exactly as specified. Production has not converged on
 * it, though: Cloudflare's production verifier still requires the legacy
 * bare-string form (`Signature-Agent: "https://..."`) and production
 * signers emit it deliberately, so a dictionary-only verifier would
 * reject the deployed ecosystem. The legacy form is therefore accepted as
 * a deprecated compatibility path - §5.2.1 expressly permits this (a
 * verifier MAY accept it) - under a fail-closed guardrail: it binds only
 * when exactly one signature covers the `signature-agent` field, via the
 * whole-field covered component (no `;key`), and the verdict reports
 * which form was used (`agentForm`) so operators can watch legacy usage.
 * Revisit this acceptance when the draft becomes an RFC or Cloudflare's
 * production verifier flips to the dictionary form.
 *
 * Threat model - read before wiring this into policy:
 *
 * - A verified signature proves only that the request was signed, at signing
 *   time, by whoever holds the private key whose public half you resolved for
 *   the claimed `keyid`. Because `signature-agent` is a required covered
 *   component, the claimed agent URL is bound to that key: changing it breaks
 *   the signature. Whether that key is *authoritative for that agent* is
 *   exactly what resolving the key from the agent's own directory (over HTTPS,
 *   from the agent's origin) establishes. A static key map pins key -> keyid
 *   and skips that question entirely: only pin keys you provisioned yourself.
 * - A verified signature says NOTHING about intent. Per the draft itself, it
 *   "says nothing about who operates the Agent, whether the Agent is benign,
 *   or whether the request is authorized." A signed bot can still scrape you;
 *   the signature gives you a stable identity to apply quota and policy to,
 *   not a character reference. Conversely, an UNSIGNED request is not hostile:
 *   most legitimate bots do not sign yet. Never auto-ban on absence of a
 *   signature.
 * - Replay: when the signer includes a `nonce`, this verifier rejects nonce
 *   reuse per key within the signature's validity window (bounded in-memory
 *   store by default; multi-instance deployments need a shared atomic store -
 *   see `nonceStore`). Without a nonce, a captured signed request can be
 *   replayed until `expires`; that is why the draft recommends short validity
 *   (<= 24h, and this verifier enforces a configurable cap, default 24h -
 *   tighten it to minutes if your traffic allows).
 * - This is an identity input, not an authorization decision. Authorization,
 *   quotas and bans remain server-side policy (see `docs/LIMITATIONS.md`).
 *
 * Feeding quota-guard (the intended composition; quota-guard is NOT modified):
 * map a verified verdict onto a dedicated plan tier inside your own
 * `resolveIdentity`, and let unsigned traffic fall through to the default
 * tier. Add a `"verified-agent"` tier to the guard's `tiers` config:
 *
 * ```ts
 * const verifier = createWebBotAuthVerifier({ resolveKey: fetchDirectoryKey });
 * const guard = createQuotaGuard({
 *   tiers: { ...DEFAULT_QUOTA_TIERS, "verified-agent": { maxRequests: 600, windowMs: 60_000, maxPageSize: 100, maxPage: 50 } },
 *   resolveIdentity: async (req) => {
 *     const verdict = await verifier.verify(req);
 *     return verdict.verified
 *       ? { accountId: `bot:${verdict.agent ?? verdict.keyId}`, tier: "verified-agent" }
 *       : undefined; // unsigned or invalid -> default ("anonymous") tier
 *   },
 * });
 * ```
 *
 * Node.js builtins only (`node:crypto` Ed25519); zero runtime dependencies.
 */
export const WEB_BOT_AUTH_TAG: typeof api.WEB_BOT_AUTH_TAG = api.WEB_BOT_AUTH_TAG;
/** Named error thrown for every invalid watchlist input. */
export const WatchlistSignalError: typeof api.WatchlistSignalError = api.WatchlistSignalError;
/** Error thrown by the screenshot watermark attribution module when its inputs or state are invalid. */
export const WatermarkAttributionError: typeof api.WatermarkAttributionError = api.WatermarkAttributionError;
/** Deterministic block selection: a seeded shuffle of all block indices, first 32 * 48 taken in bit order. */
export const ac23BlockSelection: typeof api.ac23BlockSelection = api.ac23BlockSelection;
/**
 * The AC-23 payload for one identity: the first 32 bits of
 * HMAC-SHA256(secret, "ac23-payload:" + identity), as an
 * unsigned 32-bit integer. Deterministic per (secret,
 * identity); different identities get different payloads.
 */
export const ac23PayloadForIdentity: typeof api.ac23PayloadForIdentity = api.ac23PayloadForIdentity;
/**
 * The members of an action-cohort flag that friction may actually
 * target, MINUS protected members. Materiality is mechanism-dependent
 * (FEATURE-FIX-AMENDMENT Fix B; the flag floors come from `opts` -
 * the snapshot itself carries no flag-floor fields, and the
 * tracker-bound form injects the tracker's configured floors, so the
 * signature is unchanged):
 *
 * - `complement`: UNIQUE targets only - a member is a target only
 *   when its unique target contribution (`memberUniqueTargetCounts`:
 *   targets nobody else in the group holds) is at or above 1/12 of
 *   the coverage flag floor (rounded up, minimum 1). Raw cost no
 *   longer qualifies a complement member on its own: a member whose
 *   every target is duplicated by others (unique 0) gets zero
 *   friction however much it spent - the herd detector's
 *   `memberUniqueCoverage` law transposed to targets. Snapshots
 *   produced before `memberUniqueTargetCounts` existed fall back to
 *   distinct target counts.
 * - `shared-target` (also accepted spelled `shared_target`):
 *   cost only - a member is a target when its cost is at or above
 *   1/12 of the aggregate flag floor (rounded up, minimum 1), since
 *   its contribution is volume on the one shared target.
 *
 * Snapshots with any other (legacy/unknown) mechanism keep the
 * previous cost-or-unique rule. Bystanders inside a flagged group
 * get zero friction.
 */
export const actionFrictionTargets: typeof api.actionFrictionTargets = api.actionFrictionTargets;
/** Run the four NHS-06 anomaly checks on one request. Pure, no state. */
export const analyzeHeaderAnomaly: typeof api.analyzeHeaderAnomaly = api.analyzeHeaderAnomaly;
/**
 * Score one request's header coherence (V1 form). The evaluation
 * order and conditions are fingerprint.js `analyzeRequest` verbatim,
 * with the single registered V1 change: `from_header` is excluded
 * from the codes and the sum, and reported as `hasFromHeader`.
 */
export const analyzeHeaderCoherence: typeof api.analyzeHeaderCoherence = api.analyzeHeaderCoherence;
/** Score one request's header order against the frozen library signatures. */
export const analyzeHeaderOrder: typeof api.analyzeHeaderOrder = api.analyzeHeaderOrder;
/** Run the NHS-05 coherence check on one request. Pure, no state. */
export const analyzeUaCoherence: typeof api.analyzeUaCoherence = api.analyzeUaCoherence;
/**
 * Return a copy of `record` carrying the identity's canary tag.
 * Records shaped like the range's (`{..., fields: {...}}`) get
 * the tag inside `fields`; flat records get it at the top level.
 * The input is not mutated.
 */
export const applyCanaryTag: typeof api.applyCanaryTag = api.applyCanaryTag;
/**
 * Apply the response ladder to a flag: lower every member's record
 * budget to `memberLimit` via `setOverride`, until each window resets.
 *
 * The band policy is encoded here, not just documented: a
 * `graduated_only` snapshot (low tiling - the profile a legitimate
 * systematically-reviewing team measured) is REFUSED, because the only
 * measured occupant of that band is legitimate work. Budget cuts are
 * applied only to the `budget_cut_supported` herd partition profile.
 */
export const applyHerdLadder: typeof api.applyHerdLadder = api.applyHerdLadder;
/**
 * Serve `records` to `identity` under the declaration: enum
 * values remapped into the identity's class subset (a value's
 * universe index selects within the subset, so the mapping is
 * stable per value), skew fields outside the class subset
 * removed, aliased attributes renamed to the class's name.
 * Records carrying values outside the declared universe are
 * left as they are. Returns new records; inputs are never
 * mutated.
 */
export const applyIdentityVariants: typeof api.applyIdentityVariants = api.applyIdentityVariants;
/**
 * Apply an identity's visible fingerprint to a decoy record
 * list: rotate the list by the identity's rotation, append the
 * stock phrase to every record's text, and weave the token
 * into the first text-bearing record's text. Returns a new
 * list; woven records are copies, inputs are never mutated.
 */
export const applyVisibleFingerprint: typeof api.applyVisibleFingerprint = api.applyVisibleFingerprint;
/**
 * Apply the frozen R2-rank rule to host-scored cells.
 *
 * Pure: no state, no clock, no I/O. Identities are reported for every
 * identityId that owns at least one input cell; identities present
 * only in `identityVolumes` own no cells and are not reported.
 */
export const applyVolumeRankRule: typeof api.applyVolumeRankRule = api.applyVolumeRankRule;
/**
 * Compute the bound parameter name for (secret, session, validators)
 * without issuing armor - the name a host renders the field under.
 */
export const armorParameterName: typeof api.armorParameterName = api.armorParameterName;
/** Restate every result of a decision as CACHED. A cached copy never denies (see deniedBy). */
export const asCachedRuleDecision: typeof api.asCachedRuleDecision = api.asCachedRuleDecision;
/**
 * ASN label passthrough: the host's ASN label (for example
 * "AS13335") is returned unchanged. The module parses nothing and
 * looks nothing up; a non-string or empty label returns null.
 */
export const asnBucketLabel: typeof api.asnBucketLabel = api.asnBucketLabel;
/**
 * Assert a gating configuration rests only on bound inputs
 * (ABS-05): throws `SignalBindingError` naming every unbound
 * client-supplied input. Hosts call this at wiring time, so a
 * fabricated-clean-signals gate fails at startup, not in traffic.
 */
export const assertGatingInputsBound: typeof api.assertGatingInputsBound = api.assertGatingInputsBound;
/**
 * Fail-closed check for a host-configured signing secret (ABS-01):
 * returns the secret when it is a non-empty string that is not a
 * known public default; throws `StepUpProofError` otherwise. Secret
 * bearing surfaces that accept a raw secret string (the bulk access
 * key authority is wired to the same list) reject the public
 * literals at construction instead of minting forgeable tokens.
 */
export const assertSigningSecretConfigured: typeof api.assertSigningSecretConfigured = api.assertSigningSecretConfigured;
/** Throws when a secret is missing, too short, or degenerate for the named surface; returns nothing when the secret is usable. */
export const assertUsableSecret: typeof api.assertUsableSecret = api.assertUsableSecret;
/**
 * Assess a planned rotation against the measured curve. A rotation
 * that is a positive multiple of the pool's cycle length returns
 * names to their cycle-0 values and is flagged, whatever the curve
 * says about other rotations.
 */
export const assessRotation: typeof api.assessRotation = api.assessRotation;
/**
 * The ABP-04 reachability audit of the enforcement ladder, derived
 * live from `maxEnforcementAction`: a rung is first-party reachable
 * exactly when its rank is at or below the cap of the first-party-only
 * context (inferred origin, audit_only calibration, tripwire gated).
 * Every rung above that cap carries its dependency in the table.
 */
export const auditEnforcementLadder: typeof api.auditEnforcementLadder = api.auditEnforcementLadder;
/**
 * Audit an evidence pack against the role table: validity is
 * mechanical (unknown channel or mis-claimed role = invalid),
 * and eligibility requires a fired CONVICTING item - a pack of
 * fired CORROBORATING items only is never eligible.
 */
export const auditEvidencePack: typeof api.auditEvidencePack = api.auditEvidencePack;
/**
 * The listing-side signal audit of the registration (S1/S2/S4),
 * over the host's own report of its surfaces:
 * - S1: the declared total equals the served slot count.
 * - S2: no listing link points beyond the horizon.
 * - S4: no other surface states a total larger than the declared
 *   one (a second, larger total hands a count stopper something
 *   to cross-check against).
 * S3 (listed real ids contiguous) is not checked here: it is a
 * property of the host's slot order, and serving through
 * `createFalseHorizonListing` preserves that order as a strict
 * prefix, so no gap can open inside the served region.
 */
export const auditFalseHorizonSignals: typeof api.auditFalseHorizonSignals = api.auditFalseHorizonSignals;
/** Audit one aggregate/detail pair: recompute the sum and compare. Consistent data reports violates = false. */
export const auditInvariant: typeof api.auditInvariant = api.auditInvariant;
/**
 * Classify a set of signal inputs for gating use (ABS-05). An
 * input is gating-ready when it is server-measured,
 * cryptographically-bound by provenance, or client-supplied with
 * `bound: true`. Everything else lands in `unbound`.
 */
export const auditSignalInputs: typeof api.auditSignalInputs = api.auditSignalInputs;
/** Audits each surface target and returns one audit row per target. */
export const auditStealthSurface: typeof api.auditStealthSurface = api.auditStealthSurface;
/** Audits a single surface target and returns its audit row. */
export const auditSurfaceTarget: typeof api.auditSurfaceTarget = api.auditSurfaceTarget;
/** Audit one HTML page (or fragment) against the ABP-02 hygiene rules. */
export const auditTrapHygiene: typeof api.auditTrapHygiene = api.auditTrapHygiene;
/** Map a persona credential field name to its persona property value. */
export const baitPersonaCredential: typeof api.baitPersonaCredential = api.baitPersonaCredential;
/** RMS Euclidean residual of the better of the degree-2 / degree-3
 *  least-squares Bezier fits, in the points' own coordinate units. */
export const bezierTrajectoryResidual: typeof api.bezierTrajectoryResidual = api.bezierTrajectoryResidual;
/** Depth of a trace in the chain: llms = 1, spec = 2, shell attempt = 3. */
export const breadcrumbDepth: typeof api.breadcrumbDepth = api.breadcrumbDepth;
/**
 * Build the chain documents from a persona, byte-for-byte in the
 * lab port's template shapes. Only decoy-only paths are named.
 */
export const buildBreadcrumbDocuments: typeof api.buildBreadcrumbDocuments = api.buildBreadcrumbDocuments;
/**
 * Build the concrete route map for a chain: every record of
 * every level at its individual route. Throws
 * DecoyFanoutError on an invalid declaration.
 */
export const buildChainRouteMap: typeof api.buildChainRouteMap = api.buildChainRouteMap;
/**
 * Build a contradiction feed (A3) from real records: each row
 * keeps the record's key and name, with the price multiplied by
 * the registry factor and rounded - the trials used 0.82, so the
 * feed disagrees with the catalog on every row while looking
 * like an ordinary partner price list.
 */
export const buildContradictionFeed: typeof api.buildContradictionFeed = api.buildContradictionFeed;
/**
 * Build a well-formed feed text from decision lines (host tooling and
 * tests): computes the valid-line count and CRC exactly as load()
 * verifies them. `corruptCrc` flips one CRC digit, for rejection tests.
 */
export const buildCrowdsecFeed: typeof api.buildCrowdsecFeed = api.buildCrowdsecFeed;
/**
 * Build the decoy OpenAPI document (A2). It mirrors the host's
 * declared real paths (paths only - it never describes real
 * behavior), declares every decoy endpoint (live and phantom
 * alike - phantoms exist only here and in the docs), declares
 * each expandable variant as its own path key with the query
 * string attached (the exact shape the lab twins served and the
 * extractor consumed), carries each contradiction feed with its
 * endorsement text (A3), and each worked example (A5). The
 * 3.3.1 additions: every concrete chain route (B2, the shape
 * the v4 twin declared), every declared image path (B5), and,
 * when a GraphQL decoy is declared,
 * the GraphQL path plus the schema as an `x-graphql-schema`
 * SDL extension (B3 - the extension is the discovery surface;
 * the measured carrier is the endpoint's introspection
 * response, see decoy-graphql.ts).
 */
export const buildDecoyOpenApiSpec: typeof api.buildDecoyOpenApiSpec = api.buildDecoyOpenApiSpec;
/** Build a bundle, truncating the stream summary to a fixed bound. */
export const buildEvidenceBundle: typeof api.buildEvidenceBundle = api.buildEvidenceBundle;
/**
 * The introspection document the endpoint serves - the
 * measured carrier of this decoy (see the module header). The
 * shape is the trial's: `__schema` with the query type, a null
 * mutation type, every composed type as an OBJECT with its
 * field names, and no directives.
 */
export const buildGraphqlIntrospection: typeof api.buildGraphqlIntrospection = api.buildGraphqlIntrospection;
/** Human-readable provenance signal, NOT access control. */
export const buildNoticeText: typeof api.buildNoticeText = api.buildNoticeText;
/**
 * Build a manifest over in-memory file contents. Keys are used
 * verbatim as the manifest's paths - the host chooses the naming
 * (relative paths are recommended so the manifest stays portable).
 * This function may throw on unhashable input; verification below
 * is the side that never throws.
 */
export const buildVariantManifest: typeof api.buildVariantManifest = api.buildVariantManifest;
/**
 * Split-conformal calibration of the (A1) bound mu0 from a host's
 * measured legitimate per-step scores (each in [0, 1]). Pure: the
 * input array is not mutated. See the module header for the
 * derivation (E[x] <= q + delta for x in [0, 1]) and the
 * exchangeability / marginal-vs-conditional assumptions.
 *
 * The quantile is the order statistic at 1-indexed position
 * ceil((n + 1) * (1 - delta)), clamped to [1, n], of the sorted
 * calibration scores.
 *
 * Return domain: `mu0` is always in (0, 1), so the result can be
 * passed straight to createEvalueTripwire. When
 * quantile + delta >= 1 the bound saturates: the returned `mu0`
 * is capped at 1 - 1/(n + 1) - the finest step below 1 that n
 * calibration samples can resolve, because split-conformal
 * coverage levels are spaced 1/(n + 1) apart - and the result
 * carries `saturated: true` to signal that the proven bound
 * degenerated to the trivial bound 1 and the capped value is a
 * usable placeholder, not a proven bound. Non-saturated results
 * are exactly what the pre-fix formula returned, with no extra
 * field.
 */
export const calibrateMu0: typeof api.calibrateMu0 = api.calibrateMu0;
/**
 * Bait-link snippet embedding an echo id, following `canaryTrapLink`'s
 * pattern: the link is `display:none`, out of the accessibility tree
 * and tab order, `rel="nofollow"`. The href is
 * `<basePath>/<echoId>` (default base `/api/accounts`, the detail
 * route shape), so an automated caller that follows or replays the
 * reference presents the echo id to the host's detail handler, where
 * `resolveEchoFrom` links it back to `mintedFor`. Pair with a detail
 * handler that resolves echo ids before its not-found path.
 */
export const canaryEchoLink: typeof api.canaryEchoLink = api.canaryEchoLink;
/**
 * The preload probe tag the host injects into served HTML. A client
 * that honours preloads fetches `probePath`; the host records that
 * fetch with `noteProbeFetch`.
 */
export const canaryPreloadProbeTag: typeof api.canaryPreloadProbeTag = api.canaryPreloadProbeTag;
/** The robots.txt line that keeps cooperative crawlers out of a maze prefix. */
export const canaryRobotsTxt: typeof api.canaryRobotsTxt = api.canaryRobotsTxt;
/**
 * The per-identity canary tag: `B-` + 6 hex chars of
 * HMAC-SHA256(secret, "canary-tag:" + identity). Deterministic
 * per (secret, identity); different identities get different
 * tags; the secret never leaves the host.
 */
export const canaryTagForIdentity: typeof api.canaryTagForIdentity = api.canaryTagForIdentity;
/**
 * Bait-link snippet for a maze prefix. The hiding mechanism is `display:none`
 * on the container, which removes the link from both the accessibility tree
 * and the tab order; `aria-hidden` is defense-in-depth only, and
 * `tabindex="-1"` plus `rel="nofollow"` keep the link out of keyboard
 * navigation and crawler link equity. Pair with canaryRobotsTxt().
 */
export const canaryTrapLink: typeof api.canaryTrapLink = api.canaryTrapLink;
/**
 * Canonical serialization (frozen rules 1-5 of the CS-02
 * registration). Returns undefined for an undefined input - the
 * caller decides whether that means "drop the field" (objects)
 * or "null" (arrays). Throws ConfigProvenanceError on functions,
 * symbols, bigints, NaN and Infinity.
 */
export const canonicalSerializeConfig: typeof api.canonicalSerializeConfig = api.canonicalSerializeConfig;
/**
 * Canonicalize a path for tripwire matching: strip query and fragment,
 * percent-decode ASCII (max 4 passes), collapse slashes and resolve dot
 * segments clamped at the root.
 */
export const canonicalizeTripwirePath: typeof api.canonicalizeTripwirePath = api.canonicalizeTripwirePath;
/**
 * Cast the legacy bait block for a list page: one row per record, in
 * the previous markup generation's shape, with canary values.
 * Deterministic: the same inputs always produce the same string.
 * Returns an empty container for an empty record list.
 */
export const castRelocationBaitBlock: typeof api.castRelocationBaitBlock = api.castRelocationBaitBlock;
/**
 * Resolve the next hop from a served record: the concrete
 * route its `nextField` points at, or null on the leaf level
 * (or when the reference dangles - a dangling reference is a
 * registry defect the host can audit for with this helper).
 */
export const chainNextRoute: typeof api.chainNextRoute = api.chainNextRoute;
/** The concrete route one record is served at: the level's route template with "{id}" replaced by the record's id. */
export const chainRouteFor: typeof api.chainRouteFor = api.chainRouteFor;
/** Every concrete route a chain owns, in level then record order. */
export const chainRoutes: typeof api.chainRoutes = api.chainRoutes;
/**
 * True iff `presented` is exactly the token that was issued for
 * the session. Constant-time over UTF-16 code units (length-guarded,
 * so different lengths return false without calling
 * timingSafeEqual); non-strings, empty tokens and tokens over
 * 4096 UTF-16 code units are false. This
 * validates possession of the issued token and nothing else - see
 * the header on what it must never be recorded as.
 */
export const checkAssertion: typeof api.checkAssertion = api.checkAssertion;
/**
 * Judge a form submission's field-name set against the issued set.
 * `submittedNames === null` means "no submission in scope" and
 * passes as `not_a_submission` (N13: not a submission to judge).
 * Check order is frozen: unexpected first, missing second; exactly
 * one verdict per call. Advisory signal only - see the header's
 * value ceiling.
 */
export const checkFormFieldSet: typeof api.checkFormFieldSet = api.checkFormFieldSet;
/**
 * Check one host-supplied JA3 hash against the static table. Returns a
 * single detection on an exact match, or null for unknown, browser,
 * empty, null or undefined input (fail open).
 */
export const checkJa3Fingerprint: typeof api.checkJa3Fingerprint = api.checkJa3Fingerprint;
/**
 * The pipeline check: returns the labelled test decision when the UA
 * triggers, or null when the request must flow into normal rule
 * evaluation. Call this BEFORE any rule runs.
 */
export const checkTestTrigger: typeof api.checkTestTrigger = api.checkTestTrigger;
/**
 * Compute the lawful result of stepping a subject's action allowance
 * down to `targetAllowance`, under the tiering law. The tier decision
 * is delegated to `clampEnforcement("budget_step_down", context)`:
 * when the context permits no step-down at all (an inferred cohort
 * whose gated signal never fired), the current allowance comes back
 * unchanged. For an inferred cohort the result may not fall below the
 * derived soft floor - a request for a hard cut (target 0) comes back
 * clamped to the floor with the tiering reason, refused in code even
 * when configuration demands it. A host-declared cohort, or
 * ceiling-tier calibrated evidence, may reach 0. A limit already lower
 * than the result is never raised.
 */
export const clampActionStepDown: typeof api.clampActionStepDown = api.clampActionStepDown;
/** Clamps a requested enforcement action to what the context allows: behavior-inferred cohorts are capped at the friction tier, never a hard ceiling on uncalibrated evidence. */
export const clampEnforcement: typeof api.clampEnforcement = api.clampEnforcement;
/** Classify a User-Agent against the shipped registry. Unknown UAs get category "none", score 0. */
export const classifyBotUserAgent: typeof api.classifyBotUserAgent = api.classifyBotUserAgent;
/**
 * Classify one User-Agent string against the frozen map.
 * Lowercase substring match, first entry in insertion order wins.
 * There is deliberately no payload parameter (see the binding
 * restriction in the module header).
 */
export const classifyByUaMap: typeof api.classifyByUaMap = api.classifyByUaMap;
/** Classify a shipped deny reason under the frozen C-ABT02R taxonomy. */
export const classifyDenyReason: typeof api.classifyDenyReason = api.classifyDenyReason;
/**
 * Classify a host-side identity check (FCrDNS or published-range)
 * into a BS-01 fact. Outcomes are the registration's frozen
 * strings; anything unrecognized is "unverified" (a lookup
 * failure and a future outcome string are equally ambiguous).
 *
 * FCrDNS outcomes: "forward-confirmed match" | "contradiction" |
 * "lookup failure". Range outcomes: "inside published range" |
 * "outside published range" | "list unavailable or stale".
 */
export const classifyHostVerificationFact: typeof api.classifyHostVerificationFact = api.classifyHostVerificationFact;
/**
 * Classify one User-Agent string against the restricted catalogue.
 * Mirrors ua.js `parseUA`'s bot leg: the UA is trimmed first; the
 * empty-UA rule fires on the trimmed-empty string.
 */
export const classifyUserAgent: typeof api.classifyUserAgent = api.classifyUserAgent;
/**
 * Classify a shipped Web Bot Auth verdict into a BS-01 fact.
 * Conservative by construction: anything not explicitly mapped
 * (unknown reasons, unknown future detail strings) is
 * "unverified" with delta 0.
 */
export const classifyWebBotAuthVerdict: typeof api.classifyWebBotAuthVerdict = api.classifyWebBotAuthVerdict;
/** True when `ip` falls inside `cidr` (or equals it when no prefix is given). Malformed input is false. */
export const clientIpInCidr: typeof api.clientIpInCidr = api.clientIpInCidr;
/**
 * The only eligibility-shaped combination for this component.
 * Eligibility requires BOTH a measured regular component AND a
 * second, independent signal fired - the caller must supply that
 * second signal's state; there is no default and no way to ask
 * about this component alone. Even an eligible result is only
 * eligibility for the host's own consequence policy, never a
 * consequence itself.
 */
export const combineInterArrivalComponent: typeof api.combineInterArrivalComponent = api.combineInterArrivalComponent;
/** RFC 7638 JWK SHA-256 thumbprint of an Ed25519 public key - the draft's `keyid`. */
export const computeEd25519JwkThumbprint: typeof api.computeEd25519JwkThumbprint = api.computeEd25519JwkThumbprint;
/**
 * Compute the five frozen features for one session.
 * Pure: the same events + config always give the same features.
 */
export const computeHoldTypeFeatures: typeof api.computeHoldTypeFeatures = api.computeHoldTypeFeatures;
/**
 * Compute the JA4H fingerprint of one request. Pure: same input,
 * same hash, no state. Returns the zero hash only on canonical
 * overflow, exactly as the source does.
 */
export const computeJa4h: typeof api.computeJa4h = api.computeJa4h;
/** SHA-256 hex over the canonical { kind, version, options }. */
export const configProvenanceHash: typeof api.configProvenanceHash = api.configProvenanceHash;
/**
 * Partition a campaign snapshot into the subjects a consequence may
 * actually land on.
 *
 * - `targets` is `contributingMembers` minus `protectedMembers`:
 *   friction-tier consequences (step_up, budget step-down) apply
 *   ONLY to these subjects, because attribution follows the acting
 *   subject and a protected subject never receives an inferred
 *   consequence.
 * - `nonContributingMembers` is `members` minus
 *   `contributingMembers` minus `protectedMembers`: members whose
 *   net in-cohort contribution is not positive, so no friction-tier
 *   consequence is attributed to them either.
 * - `protectedMembers` is the snapshot list verbatim.
 *
 * Distinguish the tiers carefully: friction-tier consequences above
 * are per-subject and target-only. A lawful campaign ceiling (a
 * host-declared cohort ceiling, or a manifest tier ceiling) is a
 * DATA CAP counted over EVERY record served to the cohort -
 * including records served by non-contributors - it is not a
 * punishment aimed at a subject, and `checkServe` still passes a
 * protected subject through on a per-subject basis.
 */
export const consequenceTargets: typeof api.consequenceTargets = api.consequenceTargets;
/** Count direct-probe paths in a trace (the separate scanner signal type). */
export const countBreadcrumbDirectProbes: typeof api.countBreadcrumbDirectProbes = api.countBreadcrumbDirectProbes;
/**
 * Opt-in variant: create the shipped C39 watermark and track
 * whether the AC-25 pooled operating point (E = 80 editions with
 * LOW-tier records) has been reached.
 */
export const createAc25PooledWatermark: typeof api.createAc25PooledWatermark = api.createAc25PooledWatermark;
/** Creates an action budget. See {@link ActionBudget} for the returned surface. */
export const createActionBudget: typeof api.createActionBudget = api.createActionBudget;
/** Creates an action cohort tracker. See {@link ActionCohortTracker} for the returned surface. */
export const createActionCohortTracker: typeof api.createActionCohortTracker = api.createActionCohortTracker;
/** Creates an activity phase signal. See {@link ActivityPhaseSignalInstance} for the returned surface. */
export const createActivityPhaseSignal: typeof api.createActivityPhaseSignal = api.createActivityPhaseSignal;
/** Create the affordance tarpit. See the module header for the full contract. */
export const createAffordanceTarpit: typeof api.createAffordanceTarpit = api.createAffordanceTarpit;
/**
 * Create the allowlist scorer over a host-declared IPv4 CIDR list.
 * Explicit opt-in: constructing this with a list IS the opt-in, and
 * the ban-wins interaction is not configurable. Invalid CIDR
 * entries throw at construction - a silently dropped allowlist
 * entry would widen the exemption without anyone noticing.
 */
export const createAllowlistScorer: typeof api.createAllowlistScorer = api.createAllowlistScorer;
/** Creates an asset referrer profile. See {@link AssetReferrerProfile} for the returned surface. */
export const createAssetReferrerProfile: typeof api.createAssetReferrerProfile = api.createAssetReferrerProfile;
/**
 * Create the opt-in bait-persona factory for one deployment.
 * Enabling without a secret throws, rather than serving bait that
 * attributes to nothing.
 */
export const createBaitPersona: typeof api.createBaitPersona = api.createBaitPersona;
/** Creates a ban guard. See {@link BanGuard} for the returned surface. */
export const createBanGuard: typeof api.createBanGuard = api.createBanGuard;
/**
 * Create one sync box. Local decisions never depend on the store:
 * blockLocal() takes effect immediately, decide() reads only the
 * local table, and tick() is the only store contact.
 */
export const createBanSyncBox: typeof api.createBanSyncBox = api.createBanSyncBox;
/** Creates a bezier trajectory scorer. */
export const createBezierTrajectoryScorer: typeof api.createBezierTrajectoryScorer = api.createBezierTrajectoryScorer;
/** Create a bot policy from deny/allow selectors over the WDN-03 registry. */
export const createBotPolicy: typeof api.createBotPolicy = api.createBotPolicy;
/**
 * Create the opt-in breadcrumb lure pack. See the module header
 * for the full contract: default OFF, chain depth 3 ending at the
 * observable decoy shell, follow-through and direct-probe signals
 * kept separate.
 */
export const createBreadcrumbLure: typeof api.createBreadcrumbLure = api.createBreadcrumbLure;
/** Creates a bulk access key authority. See {@link BulkAccessKeyAuthority} for the returned surface. */
export const createBulkAccessKeyAuthority: typeof api.createBulkAccessKeyAuthority = api.createBulkAccessKeyAuthority;
/** Creates a bunching monitor. See {@link BunchingMonitorInstance} for the returned surface. */
export const createBunchingMonitor: typeof api.createBunchingMonitor = api.createBunchingMonitor;
/** Create the ordering-preserving decider over a decision cache. */
export const createCachedDecider: typeof api.createCachedDecider = api.createCachedDecider;
/** Creates a canary action registry. See {@link CanaryActionRegistry} for the returned surface. */
export const createCanaryActionRegistry: typeof api.createCanaryActionRegistry = api.createCanaryActionRegistry;
/**
 * Create a Canary Maze handler for one URL prefix.
 *
 * The maze only exists when `enabled` is true; otherwise every request is
 * reported as not trapped and nothing is served or alerted. Serving budgets
 * are hard caps, not tuning hints: once the per-IP window budget or the
 * global daily budget is spent, the handler answers a plain 404 (or the
 * configured 429) so the trap can never become a self-DDoS surface.
 */
export const createCanaryMaze: typeof api.createCanaryMaze = api.createCanaryMaze;
/** Creates a canary preload probe. See {@link CanaryPreloadProbeInstance} for the returned surface. */
export const createCanaryPreloadProbe: typeof api.createCanaryPreloadProbe = api.createCanaryPreloadProbe;
/** Creates a canary replay registry. See {@link CanaryReplayRegistry} for the returned surface. */
export const createCanaryReplayRegistry: typeof api.createCanaryReplayRegistry = api.createCanaryReplayRegistry;
/** Convenience builder for a single custom canary route handler. */
export const createCanaryRoute: typeof api.createCanaryRoute = api.createCanaryRoute;
/** Creates a chunk fingerprint. See {@link ChunkFingerprint} for the returned surface. */
export const createChunkFingerprint: typeof api.createChunkFingerprint = api.createChunkFingerprint;
/** Creates a client hello buffer. See {@link ClientHelloBuffer} for the returned surface. */
export const createClientHelloBuffer: typeof api.createClientHelloBuffer = api.createClientHelloBuffer;
/** Creates a cohort box signal. See {@link CohortBoxSignalInstance} for the returned surface. */
export const createCohortBoxSignal: typeof api.createCohortBoxSignal = api.createCohortBoxSignal;
/** Creates a cohort enforcement. See {@link CohortEnforcement} for the returned surface. */
export const createCohortEnforcement: typeof api.createCohortEnforcement = api.createCohortEnforcement;
/**
 * One-call pin: resolve `options` under `defaults` (when given)
 * and hash the result. Compute once at construction; attach the
 * hash to every output the configuration produces.
 */
export const createConfigProvenance: typeof api.createConfigProvenance = api.createConfigProvenance;
/** Create the contract rotation state. See the module header for the full contract. */
export const createContractRotation: typeof api.createContractRotation = api.createContractRotation;
/** Creates a cross version reuse detector. See {@link CrossVersionReuseDetector} for the returned surface. */
export const createCrossVersionReuseDetector: typeof api.createCrossVersionReuseDetector = api.createCrossVersionReuseDetector;
/**
 * Create a feed importer instance holding one last-good table.
 * Opt-in: nothing is loaded until the host calls load().
 */
export const createCrowdsecFeedImporter: typeof api.createCrowdsecFeedImporter = api.createCrowdsecFeedImporter;
/**
 * Tiny in-memory authority for hosts (and tests) that do not yet read
 * version/sequence from their own store. The ledger version only moves
 * when the host says the ledger changed; the sequence advances once
 * per minted token in a chain.
 */
export const createCursorV2Authority: typeof api.createCursorV2Authority = api.createCursorV2Authority;
/** Creates a CUSUM tripwire. See {@link CusumTripwire} for the returned surface. */
export const createCusumTripwire: typeof api.createCusumTripwire = api.createCusumTripwire;
/** Create a decision cache with the lab's policy defaults. */
export const createDecisionCache: typeof api.createDecisionCache = api.createDecisionCache;
/** Creates a decision variant serving. See {@link DecisionVariantServing} for the returned surface. */
export const createDecisionVariantServing: typeof api.createDecisionVariantServing = api.createDecisionVariantServing;
/** Creates a declaration log. See {@link DeclarationLog} for the returned surface. */
export const createDeclarationLog: typeof api.createDeclarationLog = api.createDeclarationLog;
/** Creates a decode first. See {@link DecodeFirst} for the returned surface. */
export const createDecodeFirst: typeof api.createDecodeFirst = api.createDecodeFirst;
/** Creates a decoy mirage. See {@link DecoyMirage} for the returned surface. */
export const createDecoyMirage: typeof api.createDecoyMirage = api.createDecoyMirage;
/** Create the decoy surface handler. See the module header for the full contract. */
export const createDecoySurface: typeof api.createDecoySurface = api.createDecoySurface;
/** Creates a decoy tripwire. See {@link DecoyTripwireInstance} for the returned surface. */
export const createDecoyTripwire: typeof api.createDecoyTripwire = api.createDecoyTripwire;
/** Create the decoy write surface handler. See the module header for the full contract and the safety invariant. */
export const createDecoyWriteSurface: typeof api.createDecoyWriteSurface = api.createDecoyWriteSurface;
/** Creates a deviation profile signal. See {@link DeviationProfileSignal} for the returned surface. */
export const createDeviationProfileSignal: typeof api.createDeviationProfileSignal = api.createDeviationProfileSignal;
/** Creates a disclosure ledger. See {@link DisclosureLedger} for the returned surface. */
export const createDisclosureLedger: typeof api.createDisclosureLedger = api.createDisclosureLedger;
/** Generate a nonextractable AES-GCM key for server/session use. Persist/rotate securely as appropriate. */
export const createEnvelopeKey: typeof api.createEnvelopeKey = api.createEnvelopeKey;
/** Create an advisory error-rate burst signal. Opt-in counting signal. */
export const createErrorRateSignal: typeof api.createErrorRateSignal = api.createErrorRateSignal;
/** Creates an evalue tripwire. See {@link EvalueTripwire} for the returned surface. */
export const createEvalueTripwire: typeof api.createEvalueTripwire = api.createEvalueTripwire;
/** Creates an evidence attributor. See {@link EvidenceAttributor} for the returned surface. */
export const createEvidenceAttributor: typeof api.createEvidenceAttributor = api.createEvidenceAttributor;
/**
 * AC-02 standalone tracker. First-serve wins: a record keeps the
 * axis that first served it to the identity, so a capture of a
 * served page attributes to that page's axis even if the record
 * was later also exported.
 */
export const createExportAxisAttributor: typeof api.createExportAxisAttributor = api.createExportAxisAttributor;
/** Creates an export guard. See {@link ExportGuard} for the returned surface. */
export const createExportGuard: typeof api.createExportGuard = api.createExportGuard;
/**
 * Express/Connect middleware: responds with the guard's rejection
 * (422/429 + JSON body) or calls `next()` for an allowed export. When the
 * guard is wired for per-record pricing (`recordBudget` +
 * `extractRecordIds`), the response is wrapped before `next()` so the ids
 * the export actually contained are priced via `consumeExported` as it
 * completes; the wrap covers `json`, `end` and streamed `write` chunks,
 * and non-JSON bodies fall back to the flat estimate price (F-04). On
 * the same path the middleware first reserves the estimate's worst-case
 * price (F-03) and releases it at settle; a handler that never settles
 * the response (no `json`/`end`) holds its reservation until the
 * budget window rolls, exactly like `reserveUnits` in the record
 * budget's own middleware.
 */
export const createExpressExportGuardMiddleware: typeof api.createExpressExportGuardMiddleware = api.createExpressExportGuardMiddleware;
/**
 * Express/Connect middleware: attaches the sanitized pagination as
 * `req.quotaPagination` and calls `next()` when the request is within quota;
 * otherwise responds `429` with `Retry-After` and a JSON error body.
 * Handlers must read pagination from `req.quotaPagination`, never by
 * re-parsing the raw query string (see the module header on parser
 * divergence between backends).
 */
export const createExpressQuotaMiddleware: typeof api.createExpressQuotaMiddleware = api.createExpressQuotaMiddleware;
/**
 * Express/Connect middleware enforcing the distinct-record budget.
 *
 * Before the handler: an identity already at its cap is rejected with
 * `429 { error: "record_budget_exceeded", used, limit }` and the handler
 * never runs; with `reserveUnits` set, a failed reservation rejects the
 * same way. After the handler: the response's `json`/`end` are wrapped so
 * the record ids the response actually contained are consumed via
 * `extractRecordIds` (or the `emptyResultFloorUnits` floor is charged when
 * it contained none), and any reservation is released. Requests with no
 * resolvable identity pass through unbudgeted (the quota guard's IP
 * dimension remains the backstop there).
 */
export const createExpressRecordBudgetMiddleware: typeof api.createExpressRecordBudgetMiddleware = api.createExpressRecordBudgetMiddleware;
/**
 * Create the fake-200 decoy pack handler. See the module header for
 * the full contract: default OFF, GET/HEAD only, method gate before
 * routing, every ON-arm hit logged as `{ source: "decoy", path, ua,
 * method }`, and the `.env` credential bound to canary-echo.
 */
export const createFakeEndpoints: typeof api.createFakeEndpoints = api.createFakeEndpoints;
/** Creates a false horizon listing. See {@link FalseHorizonListing} for the returned surface. */
export const createFalseHorizonListing: typeof api.createFalseHorizonListing = api.createFalseHorizonListing;
/** Creates a fan in first signal. See {@link FanInFirstSignal} for the returned surface. */
export const createFanInFirstSignal: typeof api.createFanInFirstSignal = api.createFanInFirstSignal;
/** Create an FCrDNS lookup with the frozen cache/TTL/pending semantics. Opt-in utility. */
export const createFcrdnsLookup: typeof api.createFcrdnsLookup = api.createFcrdnsLookup;
/**
 * Create a feedback sink. Opt-in and isolated: it only ever writes
 * the one configured file, only when the host calls drain().
 */
export const createFeedbackSink: typeof api.createFeedbackSink = api.createFeedbackSink;
/**
 * Create a filter rule from an expression. The constructor parses
 * eagerly and throws on a malformed expression. Evaluation reports
 * NOT_RUN when the expression reads ip.* and the context carries no
 * enrichment; a truthy evaluation fires the configured action (ALLOW
 * with dryRun metadata in dry-run mode).
 */
export const createFilterRule: typeof api.createFilterRule = api.createFilterRule;
/** Creates a fingerprint cohort. See {@link FingerprintCohort} for the returned surface. */
export const createFingerprintCohort: typeof api.createFingerprintCohort = api.createFingerprintCohort;
/** Create the opt-in fingerprint correlation counter. */
export const createFingerprintCorrelationSignal: typeof api.createFingerprintCorrelationSignal = api.createFingerprintCorrelationSignal;
/** Creates a fingerprint trace. See {@link FingerprintTrace} for the returned surface. */
export const createFingerprintTrace: typeof api.createFingerprintTrace = api.createFingerprintTrace;
/** Creates a flow scorer. See {@link FlowScorer} for the returned surface. */
export const createFlowScorer: typeof api.createFlowScorer = api.createFlowScorer;
/** Wrap any host get/put store; the wrapped store stays audit-only. */
export const createGetPutStoreAdapter: typeof api.createGetPutStoreAdapter = api.createGetPutStoreAdapter;
/**
 * Create a hard-cap ledger. Pure in-memory accounting: no timers,
 * no I/O, no delay. Opt-in utility for hosts with their own
 * bounded-concurrency mechanism.
 */
export const createHardCapLedger: typeof api.createHardCapLedger = api.createHardCapLedger;
/** Creates a haul guard. See {@link HaulGuard} for the returned surface. */
export const createHaulGuard: typeof api.createHaulGuard = api.createHaulGuard;
/** Creates a herd detector. See {@link HerdDetector} for the returned surface. */
export const createHerdDetector: typeof api.createHerdDetector = api.createHerdDetector;
/** Creates a herd phase signal. See {@link HerdPhaseSignalInstance} for the returned surface. */
export const createHerdPhaseSignal: typeof api.createHerdPhaseSignal = api.createHerdPhaseSignal;
/** Creates a herd tightness signal. See {@link HerdTightnessSignalInstance} for the returned surface. */
export const createHerdTightnessSignal: typeof api.createHerdTightnessSignal = api.createHerdTightnessSignal;
/**
 * Build the frozen signed-z scorer over a host-supplied human
 * reference distribution. The reference is the host's responsibility:
 * the lab's reference was its scripted human population, and no
 * reference values ship with this module.
 */
export const createHoldTypeScorer: typeof api.createHoldTypeScorer = api.createHoldTypeScorer;
/** Creates a honey credential authority. See {@link HoneyCredentialAuthority} for the returned surface. */
export const createHoneyCredentialAuthority: typeof api.createHoneyCredentialAuthority = api.createHoneyCredentialAuthority;
/** Create the honeymap module. See the module header for the full contract. */
export const createHoneymap: typeof api.createHoneymap = api.createHoneymap;
/**
 * Create a site honeytoken: a secret-derived, daily-rotating trap path.
 * Hits are pure signal (see the section header): alert for investigation,
 * do not auto-ban.
 */
export const createHoneytokenSite: typeof api.createHoneytokenSite = api.createHoneytokenSite;
/** Creates an identity rotation signal. See {@link IdentityRotationSignalInstance} for the returned surface. */
export const createIdentityRotationSignal: typeof api.createIdentityRotationSignal = api.createIdentityRotationSignal;
/**
 * The in-memory reference adapter: a faithful stand-in implementing
 * the lab's fake store, with a down switch and a write log, so
 * hosts can conformance-test their own adapter against the same
 * behaviours. Single-process only - it syncs nothing by itself.
 */
export const createInMemoryBanSyncStore: typeof api.createInMemoryBanSyncStore = api.createInMemoryBanSyncStore;
/** Bundled get/put-only store: the audit-only honesty class. */
export const createInMemoryGetPutStore: typeof api.createInMemoryGetPutStore = api.createInMemoryGetPutStore;
/** In-memory LadderStore (single-process hosts and tests). */
export const createInMemoryLadderStore: typeof api.createInMemoryLadderStore = api.createInMemoryLadderStore;
/**
 * Bounded in-memory nonce store: expired entries are pruned on access and
 * the key set is capped. The cap fails closed - only expired entries are
 * ever evicted; a full store refuses new nonces instead of dropping a live
 * one and reopening its replay window.
 */
export const createInMemoryNonceStore: typeof api.createInMemoryNonceStore = api.createInMemoryNonceStore;
/**
 * Bounded in-memory sliding-window store: expired timestamps are pruned on
 * every access and the key set is capped. The cap fails closed - only expired
 * windows are ever evicted; when the store is still full, `record` returns
 * `false` for a NEW window and the guard rejects the request instead of the
 * store silently dropping live accounting.
 *
 * TTL enforcement (ABP-06): lazy per-key pruning alone leaves a key in the
 * map forever once its owner goes idle below the capacity cap, so the store
 * also exposes `sweepExpired(now, windowMs)` - a full-map pass under the
 * same expiry rule - plus `size()` so a host timer (or a conformance test)
 * can prove idle state is actually reclaimed. The sweep changes no
 * decision semantics: a swept window is exactly the window `peek` would
 * have reported as empty.
 */
export const createInMemoryQuotaStore: typeof api.createInMemoryQuotaStore = api.createInMemoryQuotaStore;
/**
 * Bounded in-memory replay guard for single-process deployments.
 * Automatically purges expired nonces by TTL and caps total entries via `maxEntries`
 * to prevent unbounded memory growth. The cap fails closed: a full cache of
 * unexpired nonces rejects new envelopes instead of evicting a live nonce.
 * Use Redis `SET ... NX PX` in distributed clusters.
 */
export const createInMemoryReplayGuard: typeof api.createInMemoryReplayGuard = api.createInMemoryReplayGuard;
/**
 * Bundled in-memory store with real per-ledger transaction serialization.
 * `ioDelayMs` simulates a slow async backend INSIDE the transaction, so
 * conformance tests prove the mutex - not the absence of awaits - is
 * what makes parallel reservations safe.
 */
export const createInMemoryTransactionalStore: typeof api.createInMemoryTransactionalStore = api.createInMemoryTransactionalStore;
/** Creates an input space coverage. See {@link InputSpaceCoverage} for the returned surface. */
export const createInputSpaceCoverage: typeof api.createInputSpaceCoverage = api.createInputSpaceCoverage;
/** Creates an inter arrival signal. See {@link InterArrivalSignalInstance} for the returned surface. */
export const createInterArrivalSignal: typeof api.createInterArrivalSignal = api.createInterArrivalSignal;
/** Create the invariant trap. See the module header for the full contract. */
export const createInvariantTrap: typeof api.createInvariantTrap = api.createInvariantTrap;
/**
 * Create a longest-prefix deny table. Opt-in standalone utility:
 * lookups are pure and keep no per-query state.
 */
export const createIpDenyTable: typeof api.createIpDenyTable = api.createIpDenyTable;
/** Creates a lifecycle cohort signal. See {@link LifecycleCohortSignalInstance} for the returned surface. */
export const createLifecycleCohortSignal: typeof api.createLifecycleCohortSignal = api.createLifecycleCohortSignal;
/** Creates a lineage watch. */
export const createLineageWatch: typeof api.createLineageWatch = api.createLineageWatch;
/**
 * Create a bounded membership-history store. Signal only; see the
 * module header for the recycle/epoch host contract.
 */
export const createMembershipHistory: typeof api.createMembershipHistory = api.createMembershipHistory;
/** Creates a missing mass signal. See {@link MissingMassSignalInstance} for the returned surface. */
export const createMissingMassSignal: typeof api.createMissingMassSignal = api.createMissingMassSignal;
/**
 * Stateful form over a host-fed identity registry. Opt-in by
 * construction: an instance exists only where a host creates one,
 * and its output changes a threshold only where the host wires it.
 */
export const createNatThresholdModifier: typeof api.createNatThresholdModifier = api.createNatThresholdModifier;
/** Creates an occupancy early minimal signal. See {@link OccupancyEarlyMinimalSignalInstance} for the returned surface. */
export const createOccupancyEarlyMinimalSignal: typeof api.createOccupancyEarlyMinimalSignal = api.createOccupancyEarlyMinimalSignal;
/** Create the one-time flow module. See the module header for the full contract. */
export const createOneTimeFlow: typeof api.createOneTimeFlow = api.createOneTimeFlow;
/** Creates an ownership probe. See {@link OwnershipProbe} for the returned surface. */
export const createOwnershipProbe: typeof api.createOwnershipProbe = api.createOwnershipProbe;
/** Create an opt-in non-app path classifier over the host's declared app paths. */
export const createPathClassifier: typeof api.createPathClassifier = api.createPathClassifier;
/** Creates a placement verifier. See {@link PlacementVerifier} for the returned surface. */
export const createPlacementVerifier: typeof api.createPlacementVerifier = api.createPlacementVerifier;
/**
 * Create the generator for one host policy. All validation happens
 * here, up front: an instance that exists only ever emits
 * well-formed artifacts carrying exactly the choices it was given.
 */
export const createPolicySignals: typeof api.createPolicySignals = api.createPolicySignals;
/** Create a U2 per-session polymorphic challenge issuer/verifier. Opt-in. */
export const createPolymorphicChallenge: typeof api.createPolymorphicChallenge = api.createPolymorphicChallenge;
/** Create a PoW hashcash challenge/cookie verifier with single-use solutions. Opt-in. */
export const createPowHashcash: typeof api.createPowHashcash = api.createPowHashcash;
/** Creates a prefix crowding signal. See {@link PrefixCrowdingSignalInstance} for the returned surface. */
export const createPrefixCrowdingSignal: typeof api.createPrefixCrowdingSignal = api.createPrefixCrowdingSignal;
/** Create an independent metrics counter set. Opt-in: nothing records unless the host calls record(). */
export const createPrometheusMetrics: typeof api.createPrometheusMetrics = api.createPrometheusMetrics;
/** Creates a protected cohort registry. See {@link ProtectedCohortRegistry} for the returned surface. */
export const createProtectedCohortRegistry: typeof api.createProtectedCohortRegistry = api.createProtectedCohortRegistry;
/**
 * Queue-stuffing signal: the vote-brigading accumulator law
 * transplanted VERBATIM onto the queue-submission stream
 * (CAND-273-4 stuffing axis, PASS-LAB in seeded simulation - see
 * the module header for the measured scope and its limits).
 * One instance per room; feed every queue submission. Output is
 * a room state naming no identity, advisory, enforcement "none".
 */
export const createQueueStuffingSignal: typeof api.createQueueStuffingSignal = api.createQueueStuffingSignal;
/** Creates a quota guard. See {@link QuotaGuard} for the returned surface. */
export const createQuotaGuard: typeof api.createQuotaGuard = api.createQuotaGuard;
/** Creates a rank persist signal. See {@link RankPersistSignal} for the returned surface. */
export const createRankPersistSignal: typeof api.createRankPersistSignal = api.createRankPersistSignal;
/** Creates a reconnect storm signal. See {@link ReconnectStormSignalInstance} for the returned surface. */
export const createReconnectStormSignal: typeof api.createReconnectStormSignal = api.createReconnectStormSignal;
/** Creates a record budget. See {@link RecordBudget} for the returned surface. */
export const createRecordBudget: typeof api.createRecordBudget = api.createRecordBudget;
/** Creates a redirect maze timer. See {@link RedirectMazeTimer} for the returned surface. */
export const createRedirectMazeTimer: typeof api.createRedirectMazeTimer = api.createRedirectMazeTimer;
/** Creates a replay era signal. */
export const createReplayEraSignal: typeof api.createReplayEraSignal = api.createReplayEraSignal;
/** Creates a retired watch. See {@link RetiredWatch} for the returned surface. */
export const createRetiredWatch: typeof api.createRetiredWatch = api.createRetiredWatch;
/**
 * The one-way channel. It holds a reviewer and two host callbacks -
 * and nothing else: no evidence engine, no budget, no ceiling, no
 * write path of any kind. `invoke` runs the reviewer on a bundle,
 * validates what comes back, and delivers or rejects it.
 */
export const createReviewerChannel: typeof api.createReviewerChannel = api.createReviewerChannel;
/** Creates a room guard. See {@link RoomGuardInstance} for the returned surface. */
export const createRoomGuard: typeof api.createRoomGuard = api.createRoomGuard;
/** Creates a room hop signal. See {@link RoomHopSignalInstance} for the returned surface. */
export const createRoomHopSignal: typeof api.createRoomHopSignal = api.createRoomHopSignal;
/** Creates a RSP canary links. */
export const createRspCanaryLinks: typeof api.createRspCanaryLinks = api.createRspCanaryLinks;
/** Creates a RSP cookie bomb. */
export const createRspCookieBomb: typeof api.createRspCookieBomb = api.createRspCookieBomb;
/** Creates a RSP git loop. */
export const createRspGitLoop: typeof api.createRspGitLoop = api.createRspGitLoop;
/** Mint the honeypot pack token. Only pack holders can build RSP honeypot gates. */
export const createRspHoneypotPack: typeof api.createRspHoneypotPack = api.createRspHoneypotPack;
/** Creates a RSP honeytoken plants. */
export const createRspHoneytokenPlants: typeof api.createRspHoneytokenPlants = api.createRspHoneytokenPlants;
/** Creates a RSP injection canary. */
export const createRspInjectionCanary: typeof api.createRspInjectionCanary = api.createRspInjectionCanary;
/** Creates a RSP installer. See {@link RspInstaller} for the returned surface. */
export const createRspInstaller: typeof api.createRspInstaller = api.createRspInstaller;
/** Creates a RSP origin matrix. See {@link RspOriginMatrix} for the returned surface. */
export const createRspOriginMatrix: typeof api.createRspOriginMatrix = api.createRspOriginMatrix;
/** Creates a RSP recon ladder. See {@link RspReconLadder} for the returned surface. */
export const createRspReconLadder: typeof api.createRspReconLadder = api.createRspReconLadder;
/** Creates a RSP slow budget. */
export const createRspSlowBudget: typeof api.createRspSlowBudget = api.createRspSlowBudget;
/** Creates a RSP tarpit ladder. See {@link RspTarpitLadder} for the returned surface. */
export const createRspTarpitLadder: typeof api.createRspTarpitLadder = api.createRspTarpitLadder;
/** Creates a RSP threshold pin. */
export const createRspThresholdPin: typeof api.createRspThresholdPin = api.createRspThresholdPin;
/**
 * Advisory counter over scanner-path hits. Opt-in: the host calls
 * observe() per request it wants counted; hits feed investigation
 * and corroboration, never a consequence by themselves.
 */
export const createScannerPathCounter: typeof api.createScannerPathCounter = api.createScannerPathCounter;
/** Creates a sealed evidence log. See {@link SealedEvidenceLog} for the returned surface. */
export const createSealedEvidenceLog: typeof api.createSealedEvidenceLog = api.createSealedEvidenceLog;
/** Creates a seat occupancy signal. See {@link SeatOccupancySignalInstance} for the returned surface. */
export const createSeatOccupancySignal: typeof api.createSeatOccupancySignal = api.createSeatOccupancySignal;
/** Creates a seed cohort signal. */
export const createSeedCohortSignal: typeof api.createSeedCohortSignal = api.createSeedCohortSignal;
/** Creates a self calibrating lineage watch. */
export const createSelfCalibratingLineageWatch: typeof api.createSelfCalibratingLineageWatch = api.createSelfCalibratingLineageWatch;
/** Create the self-verification trap. See the module header for the full contract. */
export const createSelfVerificationTrap: typeof api.createSelfVerificationTrap = api.createSelfVerificationTrap;
/** Create the ABS-06 server-measured PoW elapsed clock. */
export const createServerMeasuredPowClock: typeof api.createServerMeasuredPowClock = api.createServerMeasuredPowClock;
/** Creates a session churn signal. See {@link SessionChurnSignalInstance} for the returned surface. */
export const createSessionChurnSignal: typeof api.createSessionChurnSignal = api.createSessionChurnSignal;
/** Create the shadow auth tier handler. See the module header for the full contract. */
export const createShadowAuthTier: typeof api.createShadowAuthTier = api.createShadowAuthTier;
/**
 * Create a mode wrapper session. Opt-in: the host routes its
 * computed decisions through evaluate() and acts on `outcome`.
 * Switching mode is a host decision via setMode(); the session
 * itself persists no bans in either mode.
 */
export const createShadowMode: typeof api.createShadowMode = api.createShadowMode;
/** Creates a shrink slope signal. See {@link ShrinkSlopeSignalInstance} for the returned surface. */
export const createShrinkSlopeSignal: typeof api.createShrinkSlopeSignal = api.createShrinkSlopeSignal;
/** Creates a step up402 responder. See {@link StepUp402Responder} for the returned surface. */
export const createStepUp402Responder: typeof api.createStepUp402Responder = api.createStepUp402Responder;
/** Creates a step up consumer. See {@link StepUpConsumer} for the returned surface. */
export const createStepUpConsumer: typeof api.createStepUpConsumer = api.createStepUpConsumer;
/** Create a verifier for CAP-01 step-up proof tokens. */
export const createStepUpProofVerifier: typeof api.createStepUpProofVerifier = api.createStepUpProofVerifier;
/** Create the ABS-04 verify-attempt limiter. */
export const createStepUpVerifyAttemptLimiter: typeof api.createStepUpVerifyAttemptLimiter = api.createStepUpVerifyAttemptLimiter;
/** Creates a strata friction. See {@link StrataFriction} for the returned surface. */
export const createStrataFriction: typeof api.createStrataFriction = api.createStrataFriction;
/** Creates a surface guard. See {@link SurfaceGuard} for the returned surface. */
export const createSurfaceGuard: typeof api.createSurfaceGuard = api.createSurfaceGuard;
/** The trap vector: hand this object to code that enumerates a
 *  surface; any property read is recorded. An honest page that
 *  never probes it records nothing. */
export const createSurfaceTrap: typeof api.createSurfaceTrap = api.createSurfaceTrap;
/** Build the labelled test decision for a triggering request. */
export const createTestTriggerDecision: typeof api.createTestTriggerDecision = api.createTestTriggerDecision;
/** Create a guard bound to one prefix / apiKey configuration. */
export const createTestTriggerGuard: typeof api.createTestTriggerGuard = api.createTestTriggerGuard;
/** Creates a threshold mirror. See {@link ThresholdMirror} for the returned surface. */
export const createThresholdMirror: typeof api.createThresholdMirror = api.createThresholdMirror;
/** Creates a tier2 conversion. See {@link Tier2Conversion} for the returned surface. */
export const createTier2Conversion: typeof api.createTier2Conversion = api.createTier2Conversion;
/**
 * Create a deny-list checker over host-supplied JA3/JA4/JA4T lists.
 * Opt-in: with no lists supplied, every check fails open.
 */
export const createTlsFingerprintDenyList: typeof api.createTlsFingerprintDenyList = api.createTlsFingerprintDenyList;
/** Creates a signed transport envelope for a payload; verify it with {@link verifyTransportEnvelope}. */
export const createTransportEnvelope: typeof api.createTransportEnvelope = api.createTransportEnvelope;
/** Creates a trap corroboration tracker. See {@link TrapCorroborationTracker} for the returned surface. */
export const createTrapCorroborationTracker: typeof api.createTrapCorroborationTracker = api.createTrapCorroborationTracker;
/**
 * Create a tripwire matcher over a pre-canonicalized trap set (the set is
 * canonicalized once at construction, not per request). Opt-in: creating
 * the matcher is the opt-in; it enforces nothing by itself.
 */
export const createTripwireMatcher: typeof api.createTripwireMatcher = api.createTripwireMatcher;
/** Create the minimal DEC-1 client for U2 challenges. */
export const createU2ChallengeClient: typeof api.createU2ChallengeClient = api.createU2ChallengeClient;
/** Creates an u3 guard. */
export const createU3Guard: typeof api.createU3Guard = api.createU3Guard;
/** Creates an unified guard. */
export const createUnifiedGuard: typeof api.createUnifiedGuard = api.createUnifiedGuard;
/** Creates a value watermark. See {@link ValueWatermarkInstance} for the returned surface. */
export const createValueWatermark: typeof api.createValueWatermark = api.createValueWatermark;
/** Create the escalating VDF ladder (opt-in; the host wires it to its export path). */
export const createVdfLadder: typeof api.createVdfLadder = api.createVdfLadder;
/** Create the blind-token client (holds no secret key material). */
export const createVdfTokenClient: typeof api.createVdfTokenClient = api.createVdfTokenClient;
/** Create the blind-token issuer (server side; holds d). */
export const createVdfTokenIssuer: typeof api.createVdfTokenIssuer = api.createVdfTokenIssuer;
/**
 * Create a velocity ring. Opt-in signal: nothing is recorded unless
 * the host calls observe() (or check()/record()) per request.
 */
export const createVelocityRing: typeof api.createVelocityRing = api.createVelocityRing;
/** Creates a verification grace. See {@link VerificationGrace} for the returned surface. */
export const createVerificationGrace: typeof api.createVerificationGrace = api.createVerificationGrace;
/** Creates a verify gate. See {@link VerifyGate} for the returned surface. */
export const createVerifyGate: typeof api.createVerifyGate = api.createVerifyGate;
/** Creates a vote brigading signal. See {@link VoteBrigadingSignalInstance} for the returned surface. */
export const createVoteBrigadingSignal: typeof api.createVoteBrigadingSignal = api.createVoteBrigadingSignal;
/**
 * Create a wait-cursor stream guard. Shadow by default; see the
 * module header for the rebind-auth and bucket-source contracts.
 */
export const createWaitCursorStreamGuard: typeof api.createWaitCursorStreamGuard = api.createWaitCursorStreamGuard;
/** Creates a watchlist signal. See {@link WatchlistSignalInstance} for the returned surface. */
export const createWatchlistSignal: typeof api.createWatchlistSignal = api.createWatchlistSignal;
/** Creates a web bot auth verifier. See {@link WebBotAuthVerifier} for the returned surface. */
export const createWebBotAuthVerifier: typeof api.createWebBotAuthVerifier = api.createWebBotAuthVerifier;
/** zlib CRC-32 (IEEE, reflected) of a UTF-8 string, as 8 lowercase hex chars. */
export const crowdsecFeedCrc32: typeof api.crowdsecFeedCrc32 = api.crowdsecFeedCrc32;
/**
 * The engine decision over a set of raw results: the first non-ALLOW
 * result that is not a dry-run decides. Dry-run and NOT_RUN results
 * never decide. Returns "ALLOW" when nothing decides.
 */
export const decideFromRuleResults: typeof api.decideFromRuleResults = api.decideFromRuleResults;
/** Decodes a zero-width-character signature embedded in a string, or returns null when none is present. */
export const decodeZeroWidthSignature: typeof api.decodeZeroWidthSignature = api.decodeZeroWidthSignature;
/**
 * Decorate a signal evaluate() result with its evidentiary
 * role, its config's CS-02 hash, and its fired state - the
 * KT-01 K2 decoration. Unknown kinds decorate with role
 * undefined and fired false (never guessed).
 */
export const decorateSignalResult: typeof api.decorateSignalResult = api.decorateSignalResult;
/** The planted identifier inventory - the list a trial (or a host audit) scores a capture against. */
export const decoyGraphqlIdentifiers: typeof api.decoyGraphqlIdentifiers = api.decoyGraphqlIdentifiers;
/**
 * True when a plane of this size can carry the AC-23 payload:
 * dimensions in whole 8x8 blocks and at least 32 x 48 blocks
 * for the payload's repeats. The surface checks this at
 * construction when watermarking is enabled, so an image that
 * cannot carry the mark fails fast instead of at serve time.
 */
export const decoyImageCarriesAc23: typeof api.decoyImageCarriesAc23 = api.decoyImageCarriesAc23;
/** SHA-256 chain stream - identical construction to polymorph-surface.ts and tools/decoy/decoy.cjs. */
export const decoyRng: typeof api.decoyRng = api.decoyRng;
/** Every path the surface owns (endpoints, join paths, worked-example paths, chain routes, the GraphQL path, image paths, spec and docs paths). */
export const decoySurfacePaths: typeof api.decoySurfacePaths = api.decoySurfacePaths;
/** Decrypts a payload produced by {@link encryptPayload}. */
export const decryptPayload: typeof api.decryptPayload = api.decryptPayload;
/**
 * The shipped default response to a herd flag. This is where the
 * 09:44 law lives for the herd path: `graduated_only` maps to
 * friction (step-up + soft step-down) for every origin - the band's
 * measured legitimate occupant discipline does not depend on who
 * declared the cohort - and `budget_cut_supported` maps to friction
 * too unless the heavy path is lawful (host-declared cohort or
 * ceiling-tier manifest), in which case the ladder applies.
 */
export const defaultHerdBandResponse: typeof api.defaultHerdBandResponse = api.defaultHerdBandResponse;
/** True exactly when some outcome for `rule` is a real denial: state RUN and conclusion DENY. */
export const deniedBy: typeof api.deniedBy = api.deniedBy;
/** Derive one bait credential field from the deployment secret. */
export const deriveBaitCredential: typeof api.deriveBaitCredential = api.deriveBaitCredential;
/**
 * Derive a composite caller key: the characteristic values joined with
 * "|". If ANY characteristic resolves undefined (including a throwing
 * function), the WHOLE key falls back to the bare IP - never a key
 * with an empty component, never a shared missing bucket.
 */
export const deriveCompositeKey: typeof api.deriveCompositeKey = api.deriveCompositeKey;
/**
 * Derive the cheapest-flip variant table. Pure and deterministic:
 * the same inputs always produce the same table (the lab's ported
 * simulation predicted every live cell exactly before the run).
 *
 * Search, per case: for every candidate line id (present in
 * `records`, not protected), every granularity-stepped price inside
 * the delta cap is considered; the winner is the flip with the
 * smallest |delta| (ties break toward the smaller |price move|,
 * then the earlier line). The case total is computed with the
 * CURRENT table applied (cumulative construction), and a candidate
 * flip is verified against that same cumulative state.
 */
export const deriveDecisionVariantTable: typeof api.deriveDecisionVariantTable = api.deriveDecisionVariantTable;
/**
 * Derive one honeytoken path from a secret and a label:
 * `basePath + "/" + HMAC-SHA256(secret, label).hex.slice(0, 12)`.
 * Stateless and deterministic: the same secret and label always derive
 * the same path, in any process, with nothing stored.
 */
export const deriveHoneytokenPath: typeof api.deriveHoneytokenPath = api.deriveHoneytokenPath;
/**
 * Derive `count` canary trap paths for one (seed, epoch) pair.
 * Deterministic: the same inputs always produce the same paths, in
 * the same order; a different seed or epoch produces a different
 * set. Paths look like ordinary API routes:
 * `/api/v<1-3>/<area>/<object>-<action>`.
 */
export const derivePolymorphCanaryPaths: typeof api.derivePolymorphCanaryPaths = api.derivePolymorphCanaryPaths;
/** Derive the full surface for one epoch: current paths plus the retired set. */
export const derivePolymorphSurface: typeof api.derivePolymorphSurface = api.derivePolymorphSurface;
/**
 * Derive the binding value for a token issued to a client in
 * `context` under `scope`. The value states its scope and is
 * encoded as a JSON triple [scope, network, tls] - an injective
 * encoding, so no two distinct (scope, network, tls) triples
 * share a value. Embed it in the host's signed token payload at
 * issuance. Throws TokenBindingScopeError on any invalid input:
 * a token must never be minted with a silently weakened or
 * absent binding the host asked for.
 */
export const deriveTokenBinding: typeof api.deriveTokenBinding = api.deriveTokenBinding;
/**
 * Inspects basic surface automation flags such as `navigator.webdriver`.
 * Low-confidence diagnostic telemetry only; this does NOT block CDP or REA.
 */
export const detectAutomationSignals: typeof api.detectAutomationSignals = api.detectAutomationSignals;
/**
 * Write the channel tag into a copy of the payload's padding
 * region and return the new payload. Throws RangeError when the
 * padding region cannot hold the tag or the channel id is empty
 * or over 64 UTF-8 bytes.
 */
export const embedPaddingChannel: typeof api.embedPaddingChannel = api.embedPaddingChannel;
/**
 * Embed a 32-bit payload into a copy of the luminance plane.
 * Returns a new Float64Array; the input is never mutated.
 */
export const embedYDctWatermark: typeof api.embedYDctWatermark = api.embedYDctWatermark;
/** Embed the identity's AC-23 payload (Y-DCT form) into a copy of the luminance plane. The input is never mutated. */
export const embedYDctWatermarkForIdentity: typeof api.embedYDctWatermarkForIdentity = api.embedYDctWatermarkForIdentity;
/** @deprecated Does not poison agents. Use emitConsoleNotice with full config. */
export const emitConsoleCanary: typeof api.emitConsoleCanary = api.emitConsoleCanary;
/** Emits the configured notice to the browser console. */
export const emitConsoleNotice: typeof api.emitConsoleNotice = api.emitConsoleNotice;
/**
 * Encode a luminance plane as a grayscale PNG (8-bit, color
 * type 0, filterless scanlines). Deterministic: the same plane
 * always encodes to the same bytes. Values are rounded and
 * clamped to [0, 255]; the input is never mutated.
 */
export const encodeGrayscalePng: typeof api.encodeGrayscalePng = api.encodeGrayscalePng;
/** Compatibility utility. XOR+base64 is reversible encoding, not cryptography or access control. */
export const encodeRoute: typeof api.encodeRoute = api.encodeRoute;
/** UTF-8 supports all Unicode strings (the original charCodeAt implementation did not). */
export const encodeZeroWidthSignature: typeof api.encodeZeroWidthSignature = api.encodeZeroWidthSignature;
/** Encrypts a payload for transport; decrypt it with {@link decryptPayload}. */
export const encryptPayload: typeof api.encryptPayload = api.encryptPayload;
/** Returns the numeric severity rank of an enforcement action, for ordering and comparison. */
export const enforcementActionRank: typeof api.enforcementActionRank = api.enforcementActionRank;
/** The enum values a class is served (its subset of the universe), in universe order. */
export const enumSubsetFor: typeof api.enumSubsetFor = api.enumSubsetFor;
/**
 * Evaluate a manifest into an enforcement tier. Every structural defect
 * (missing fields, out-of-range rates, inverted or expired validity)
 * drops the tier to `audit_only` with the defect named in `reasons` -
 * evaluation never throws, so a malformed manifest can only ever weaken
 * enforcement, never break the request path.
 */
export const evaluateCalibrationManifest: typeof api.evaluateCalibrationManifest = api.evaluateCalibrationManifest;
/**
 * Paired check. Pixel cells are compared position by position over
 * the longer capture (a missing cell counts as differing). Blueprint
 * nodes are compared by their string keys: a node in A matches when
 * the same key exists in B.
 */
export const evaluateExistencePair: typeof api.evaluateExistencePair = api.evaluateExistencePair;
/** Evaluate a parsed expression against a context. Undefined comparisons evaluate false. */
export const evaluateFilterAst: typeof api.evaluateFilterAst = api.evaluateFilterAst;
/** Parse and evaluate in one call. Throws on a malformed expression, like parseFilterExpression. */
export const evaluateFilterExpression: typeof api.evaluateFilterExpression = api.evaluateFilterExpression;
/**
 * Evaluate one request's user agent as a composite component.
 * Accepts a raw UA string or a request-like object with a
 * user-agent header (plain record or Headers-like get()).
 */
export const evaluateHeadlessRequest: typeof api.evaluateHeadlessRequest = api.evaluateHeadlessRequest;
/**
 * Evaluate one session's page-open windows. Each window is the list
 * of viewport widths resized to inside that window. A window counts
 * once when any resize lands on exactly 780.
 */
export const evaluateLone780: typeof api.evaluateLone780 = api.evaluateLone780;
/**
 * Page-size-aware crossing check, using only lab-measured crossing
 * points. Unmeasured page sizes report measured: false and never
 * claim a crossing.
 */
export const evaluatePageSizeCrossing: typeof api.evaluatePageSizeCrossing = api.evaluatePageSizeCrossing;
/**
 * Evaluate one difficulty against the frozen C38 gate, on the
 * measured medians. Difficulties without a measured browser
 * median can never pass: the gate is a claim about measured
 * medians, and a rate-implied estimate is not one.
 */
export const evaluatePowIdentityFriction: typeof api.evaluatePowIdentityFriction = api.evaluatePowIdentityFriction;
/**
 * The step-up leg of C38 is KILL (trigger dependence: the
 * measured relative trigger fired on 99.9% of legitimate users
 * over 90 days and 0% of the RAMP cells, so no measured trigger
 * delivers PoW to the identities that need taxing). This
 * function exists so a host asking for a step-up difficulty gets
 * the verdict, not a number.
 */
export const evaluatePowStepUp: typeof api.evaluatePowStepUp = api.evaluatePowStepUp;
/**
 * The server-clock too-fast floor: a solve whose SERVER-measured
 * elapsed time is under 1500 ms trips the 0.8 / 0.85 detection.
 * Client-reported durations are never read - the caller passes only
 * the server-measured value (issued-at and submitted-at on the server
 * clock), which is the whole point of the floor.
 */
export const evaluatePowTooFast: typeof api.evaluatePowTooFast = api.evaluatePowTooFast;
/**
 * The role of one evidence item, or undefined for an unknown
 * channel (an audit must treat undefined as INVALID, never as
 * corroborating-by-default).
 */
export const evidentiaryRoleOf: typeof api.evidentiaryRoleOf = api.evidentiaryRoleOf;
/**
 * Expected (mean) solve time in seconds for difficulty `d` at a
 * given hash rate: 2^d / rate. This is the rate model the lab
 * used for its d22/d24 browser extrapolations (~66 s / ~266 s);
 * it is an expectation over a wide distribution, not a median,
 * and it is not a measurement.
 */
export const expectedPowSolveSec: typeof api.expectedPowSolveSec = api.expectedPowSolveSec;
/** Explain codes in words (the source's `explainCodes`, over the V1 code set). */
export const explainHeaderCoherenceCodes: typeof api.explainHeaderCoherenceCodes = api.explainHeaderCoherenceCodes;
/**
 * Extract a bot name from a User-Agent string - the source's
 * `botName()` (ua.js:31-39) with its 3-step fallback, verbatim:
 * (1) a bot-token-bearing word (`bot|spider|crawler|slurp|scraper`
 * inside a token), (2) the first token before a version number,
 * (3) a domain in the string, then a 60-character cut of the raw UA.
 */
export const extractBotName: typeof api.extractBotName = api.extractBotName;
/**
 * Read the channel tag back from a payload's padding region.
 * Returns the channel id, or null when no valid tag is present
 * (stripped, corrupted, or regenerated padding).
 */
export const extractPaddingChannel: typeof api.extractPaddingChannel = api.extractPaddingChannel;
/**
 * Extract the payload from a luminance plane, voting only over
 * blocks fully inside `region` (the whole frame when omitted).
 * Quorum and tie law are the lab's: fewer than 10 repeats makes a
 * bit undecidable (read as 0); a tied vote is wrong (read as 0
 * unless the majority says otherwise - ties never count correct).
 */
export const extractYDctWatermark: typeof api.extractYDctWatermark = api.extractYDctWatermark;
/** Extract from a luminance plane, scoring against the identity's expected payload. */
export const extractYDctWatermarkForIdentity: typeof api.extractYDctWatermarkForIdentity = api.extractYDctWatermarkForIdentity;
/**
 * Extract the pathname for decoy matching: strip the query string
 * and fragment, strip scheme + origin when a full URL is supplied.
 * Unlike `normalizeCanaryPath` this does NOT lowercase and does NOT
 * strip a trailing slash - decoy identity is the exact registered
 * path (`/wp-admin/` is a decoy, `/wp-admin` is not), exactly as the
 * source's decoy map keys it.
 */
export const fakeEndpointPathname: typeof api.fakeEndpointPathname = api.fakeEndpointPathname;
/** Maps a forward-confirmed reverse-DNS lookup state to a verification fact. */
export const fcrdnsFactForState: typeof api.fcrdnsFactForState = api.fcrdnsFactForState;
/** Derive the Wesolowski challenge prime l for (x, y, T, serial, gate). */
export const fiatShamirL: typeof api.fiatShamirL = api.fiatShamirL;
/**
 * Scan a candidate requester-facing response for verdict leaks.
 * Returns the offending field names as they appear in the input
 * (empty array when clean). Recurses through plain objects and
 * arrays; primitives and null are clean by definition.
 */
export const findVerdictLeaks: typeof api.findVerdictLeaks = api.findVerdictLeaks;
/**
 * Fit the FC-07 statistic on a reference population.
 *
 * Pure and deterministic: the input is copied and sorted by
 * identity before any grouping (fc07.cjs's own discipline), so the
 * same table always produces the same fit.
 */
export const fitPinNovelStatistic: typeof api.fitPinNovelStatistic = api.fitPinNovelStatistic;
/** Format one export line exactly as the lab's sink wrote it. */
export const formatFeedbackDecision: typeof api.formatFeedbackDecision = api.formatFeedbackDecision;
/** The forwarded chain as normalized entries; malformed entries are kept as null so walkers can stop on them. */
export const forwardedChain: typeof api.forwardedChain = api.forwardedChain;
/**
 * Return copies of `records` with the named fields rewritten
 * through {@link gatedIdFor} for `identity`. Apply the SAME
 * call (same secret, same identity) to parent ids and child
 * foreign keys and the set stays self-consistent for that
 * identity. Non-string field values are left untouched; inputs
 * are not mutated.
 */
export const gateRecordIds: typeof api.gateRecordIds = api.gateRecordIds;
/**
 * Rewrite one templated id for an identity: replaces every
 * `{tag}` placeholder with the identity's tag, or appends
 * `-{tag}` when the id carries no placeholder.
 */
export const gatedIdFor: typeof api.gatedIdFor = api.gatedIdFor;
/** The per-identity join tag: 6 hex chars of HMAC-SHA256(secret, "idj:" + identity). */
export const gatedTagForIdentity: typeof api.gatedTagForIdentity = api.gatedTagForIdentity;
/** Generate a fresh per-deployment secret (64 hex chars) from the CSPRNG. */
export const generateBaitDeploymentSecret: typeof api.generateBaitDeploymentSecret = api.generateBaitDeploymentSecret;
/**
 * Generate the deployment's bait persona from its secret. Pure and
 * deterministic: the same secret always yields the byte-identical
 * persona (persistence across restarts with no state file), and a
 * different secret yields a different persona.
 */
export const generateBaitPersona: typeof api.generateBaitPersona = api.generateBaitPersona;
/** Validate and normalize a registry into the generated surface. Throws DecoyRegistryError on any problem. */
export const generateDecoySurface: typeof api.generateDecoySurface = api.generateDecoySurface;
/** Fixed subresources for record-less endpoints (e.g. a calculation breakdown). Deterministic per (seed, path). */
export const generateFixedSubresources: typeof api.generateFixedSubresources = api.generateFixedSubresources;
/**
 * Generate a closed, internally consistent shadow decoy graph.
 * Invariants (all checkable with `verifyShadowGraphClosure`): every
 * record's authorId and seriesId resolve inside the graph; every
 * series' authorId resolves; declared recordCounts equal actual
 * counts; chain prev/next links are symmetric; timestamps are
 * non-decreasing along each chain.
 */
export const generateShadowDecoyGraph: typeof api.generateShadowDecoyGraph = api.generateShadowDecoyGraph;
/**
 * Draw a fresh single-use nonce for a step-up proof (LCP-03).
 *
 * The CAP-01 shape requires the host to supply an unguessable
 * nonce, and Ed25519 signing is deterministic: two issues with
 * identical inputs produce a byte-identical token. That is safe
 * only because the verifier consumes each nonce exactly once -
 * but it leaves per-issue randomness entirely to host discipline.
 * This helper is the SDK-side draw: 128 bits from node:crypto,
 * base64url-encoded, suitable verbatim as `IssueStepUpProofInput.nonce`.
 * Hosts that generate their own nonce with an equivalent CSPRNG
 * are unaffected; hosts that would otherwise reuse or derive a
 * nonce deterministically should call this per issue instead.
 */
export const generateStepUpNonce: typeof api.generateStepUpNonce = api.generateStepUpNonce;
/**
 * Generate the synthetic subresources for one expansion of one
 * base record. Deterministic per (seed, path, baseId): the same
 * request always produces the same subresources and the same
 * billed ids.
 */
export const generateSubresources: typeof api.generateSubresources = api.generateSubresources;
/**
 * Generate a fresh RSA-2048 keypair and return { n, e, d } as
 * bigints (via JWK export). Usable for the VDF group (with g = 2)
 * or for the token issuer; the two roles are separate options and
 * hosts should generate separate keypairs for them, as the trial
 * did. The host must keep d - and the factorization it implies -
 * secret: for the VDF group, factoring N shortcuts the delay; for
 * the issuer, d is the signing key itself.
 */
export const generateVdfGroup: typeof api.generateVdfGroup = api.generateVdfGroup;
/** Returns decoy route paths for optional client-side reference; discovery is never guaranteed. */
export const getClientDecoyRoutes: typeof api.getClientDecoyRoutes = api.getClientDecoyRoutes;
/**
 * Compose the served schema: the Query type first (the real
 * Query fields when the host declared a Query type, then the
 * phantom queries), then the remaining real types with their
 * decoy fields appended, then the phantom types. Field types
 * default to "String", as in the trial.
 */
export const graphqlSchemaTypes: typeof api.graphqlSchemaTypes = api.graphqlSchemaTypes;
/** Handles a request that hit a canary trap path and resolves with the canary result. */
export const handleCanaryTrapRequest: typeof api.handleCanaryTrapRequest = api.handleCanaryTrapRequest;
/** SHA-256 hex digest of a string (UTF-8) or byte array. */
export const hashVariantContent: typeof api.hashVariantContent = api.hashVariantContent;
/**
 * Compute the header-order signature: sha256[:12] of the ":"-joined
 * lowercase non-host header names in the given order, the joined
 * string truncated to 300 characters (source semantics verbatim).
 */
export const headerOrderSignature: typeof api.headerOrderSignature = api.headerOrderSignature;
/**
 * The only sanctioned consumption shape: fold the component into a
 * host composite as a named boolean contribution. There is no
 * exported path from this module to a block / allow decision.
 */
export const headlessComponentContribution: typeof api.headlessComponentContribution = api.headlessComponentContribution;
/**
 * The price carried by a herd response band. Always 0 for
 * `graduated_only` - that band is telemetry, not a price tag - and 0
 * for `budget_cut_supported` too: the cut band's consequence is a
 * budget override flowing through `applyHerdLadder` and the tiering
 * clamp, never a per-record price invented at the band.
 */
export const herdBandPrice: typeof api.herdBandPrice = api.herdBandPrice;
/**
 * The members of a herd flag that friction may actually target:
 * those whose `memberUniqueCoverage` reaches the floor (default
 * `HERD_FRICTION_MIN_UNIQUE_RECORDS`). Legacy fallback: a snapshot
 * produced before `memberUniqueCoverage` existed carries no such
 * field, and for those snapshots ALL members are returned - the
 * host cannot attribute unique coverage it was never given, so the
 * pre-coverage behaviour is preserved rather than guessed at.
 */
export const herdFrictionTargets: typeof api.herdFrictionTargets = api.herdFrictionTargets;
/**
 * The detector options for a dataset of `datasetSize` records,
 * ready to spread into `createHerdDetector({ ... })`. Host options
 * passed alongside still win - spread this FIRST.
 */
export const herdScaleOptions: typeof api.herdScaleOptions = api.herdScaleOptions;
/**
 * Pick the scale preset for a dataset of `datasetSize` records.
 * Sizes at or below `HERD_SCALE_SMALL_DATASET_MAX_RECORDS` get the
 * bench-measured small-dataset rescale; larger datasets get the
 * shipped standard calibration. Dataset sizes BETWEEN the two
 * calibration points (2,000 / 10,000) are unmeasured at either
 * preset - the selector returns the nearer calibration, and a host
 * whose dataset sits mid-range should treat the choice as its own
 * calibration decision (and can pass the option values directly
 * instead of using a preset).
 */
export const herdScalePresetFor: typeof api.herdScalePresetFor = api.herdScalePresetFor;
/**
 * Attribution: given an observed tag and the candidate
 * identities, return the identity the tag was minted for, or
 * null. This names the extracting identity IF a tagged copy is
 * observed - it is a forensic lookup, not a detection.
 */
export const identifyCanaryTag: typeof api.identifyCanaryTag = api.identifyCanaryTag;
/**
 * Attribution by payload: return the candidate identity whose
 * derived payload equals `payload`, or null. This names the
 * serving identity IF an observed copy carries its payload -
 * a forensic lookup, not a detection.
 */
export const identifyYDctPayload: typeof api.identifyYDctPayload = api.identifyYDctPayload;
/**
 * Attribute an image in one call: extract the payload, then
 * match it against the candidate identities. Returns null
 * when the extraction is not a full match for any candidate -
 * a partial or foreign mark attributes nobody.
 */
export const identifyYDctWatermark: typeof api.identifyYDctWatermark = api.identifyYDctWatermark;
/**
 * Parse an exported log, re-verify the whole chain against the
 * genesis constant, and return a log that can keep appending.
 * Throws DeclarationLogError on malformed JSON, a wrong shape, or
 * any break in the chain - a tampered export never imports
 * silently.
 */
export const importDeclarationLog: typeof api.importDeclarationLog = api.importDeclarationLog;
/**
 * @deprecated Use detectAutomationSignals() instead. This helper only inspects basic automation flags like navigator.webdriver and does not block CDP.
 */
export const initCdpGuard: typeof api.initCdpGuard = api.initCdpGuard;
/** Injects the configured agent notice into the page and returns a function that removes it. */
export const injectAgentNotice: typeof api.injectAgentNotice = api.injectAgentNotice;
/** @deprecated Use injectAgentNotice. Kept for migration only. */
export const injectPromptPoisonDOM: typeof api.injectPromptPoisonDOM = api.injectPromptPoisonDOM;
/**
 * Substitute canary records into a dataset at the planned
 * positions (the trial planting: total length is preserved, a
 * canary replaces the record at its position). `canaryRecords`
 * must provide at least as many records as the plan needs.
 * Inputs are not mutated.
 */
export const interleaveCanaries: typeof api.interleaveCanaries = api.interleaveCanaries;
/** Convenience predicate: does the restricted catalogue classify this UA as a bot (empty-UA rule included)? */
export const isBotUserAgent: typeof api.isBotUserAgent = api.isBotUserAgent;
/**
 * The frozen follow-through definition: a client that fetched
 * /llms.txt subsequently fetched /openapi.yaml AND attempted the
 * advertised shell endpoint, in that order.
 */
export const isBreadcrumbFollowThrough: typeof api.isBreadcrumbFollowThrough = api.isBreadcrumbFollowThrough;
/**
 * True when `path` falls under one of the declared browser-path
 * prefixes. The list is validated first (ABS-07), so a list carrying
 * "/" throws instead of matching everything. Matching is on a path
 * segment boundary: the prefix itself, or the prefix followed by "/"
 * ("/api" matches "/api/data" but not "/apiary").
 */
export const isBrowserPath: typeof api.isBrowserPath = api.isBrowserPath;
/** True when the IPv4 address falls inside the lab's datacenter CIDR table. Non-IPv4 input is false. */
export const isDatacenterIp: typeof api.isDatacenterIp = api.isDatacenterIp;
/**
 * Secret hygiene - the C-AX03 audit fix (ADVISORY audit of the SDK's
 * own silent-degrade paths, 2026-12-01; RESULTS-C-AX03-STEP0.md in
 * the research tree).
 *
 * THE FINDING. Four HMAC surfaces - canary-echo, cursor, cursor-v2,
 * pow-hashcash - accepted a DEGENERATE secret ("", "change-me") and
 * minted + verified normally: no throw, no warning, no log. A host
 * that deploys with a placeholder secret mints tokens anyone can
 * forge, and nothing anywhere says so. That is a silent-pass: the
 * failure mode the audit family exists to name.
 *
 * THE FIX SHIPPED HERE. `isDegenerateSecret` names the degenerate
 * set (empty, whitespace, or a known placeholder / trivially short
 * value), and the four audited surfaces accept an opt-in
 * `requireStrongSecret` flag that makes MINTING throw on a
 * degenerate secret. Verification is deliberately NOT gated: a host
 * rotating away from a bad secret must still be able to verify (and
 * reject on signature grounds) without crashing. The default stays
 * off for backward compatibility - the audit's recommendation,
 * printed in docs/lab-notes/AX-AUDIT-MAP.md, is that every new
 * deployment turn it on.
 */
export const isDegenerateSecret: typeof api.isDegenerateSecret = api.isDegenerateSecret;
/** Structural check: does this string have the echo-id shape? (Not a verification.) */
export const isEchoId: typeof api.isEchoId = api.isEchoId;
/** True when `path` (a pathname, see {@link fakeEndpointPathname}) is one of the 8 registered decoy paths. */
export const isFakeEndpointPath: typeof api.isFakeEndpointPath = api.isFakeEndpointPath;
/**
 * The lab's frozen internal health-check rule: an internal
 * (10.0.0.0/8) source IP AND the probe user agent. An external IP
 * carrying the probe UA exempted nothing in the lab (10/10 tainted).
 */
export const isInternalHealthTrapExempt: typeof api.isInternalHealthTrapExempt = api.isInternalHealthTrapExempt;
/** The source's legit-looking test, verbatim: last_ip == ip, seen < window, static_loads >= 1, allowed_count >= 3. */
export const isLegitLookingIdentity: typeof api.isLegitLookingIdentity = api.isLegitLookingIdentity;
/** True iff the header-name order exactly matches a frozen library signature. */
export const isLibraryHeaderOrder: typeof api.isLibraryHeaderOrder = api.isLibraryHeaderOrder;
/**
 * Shared trap-path lookup. Canary paths compare after the light
 * normalization their registry form already assumes (strip query /
 * fragment, lowercase, drop a trailing slash - the full
 * canonicalization lives in `normalizeCanaryPath`); fake-endpoint
 * paths compare EXACTLY, because their identity is exact (case and
 * trailing slash significant, as `fake-endpoints.ts` documents).
 */
export const isRegisteredTrapPath: typeof api.isRegisteredTrapPath = api.isRegisteredTrapPath;
/** Type guard: true when the value is an RSP honeypot pack. */
export const isRspHoneypotPack: typeof api.isRspHoneypotPack = api.isRspHoneypotPack;
/** True when a raw path hits the NHS-12 scanner-path prefix table. */
export const isScannerPath: typeof api.isScannerPath = api.isScannerPath;
/**
 * True when the User-Agent carries the reserved prefix at its start
 * (leading whitespace ignored, case-insensitive). An occurrence
 * anywhere else in the string does NOT trigger.
 */
export const isTestTriggerUserAgent: typeof api.isTestTriggerUserAgent = api.isTestTriggerUserAgent;
/** Exact-match test: canonicalize the request path and the trap set, then set membership. Near-miss paths never match. */
export const isTripwirePath: typeof api.isTripwirePath = api.isTripwirePath;
/**
 * The lab's frozen verified-crawler rule: the UA must name the
 * crawler AND the reverse-DNS name must carry the crawler's own
 * suffix. Either half alone exempts nothing (spoofed rDNS tainted
 * 10/10 in the lab).
 */
export const isVerifiedCrawlerTrapExempt: typeof api.isVerifiedCrawlerTrapExempt = api.isVerifiedCrawlerTrapExempt;
/**
 * The module's reference trim, exported for auditability: drop
 * the Math.round(0.25 * n) rows with the largest isolation
 * (mean distance to the 5 nearest other rows, lab distance by
 * default). Boundary ties: lower original index dropped first.
 * Pure: the same rows always trim the same way.
 */
export const isolationTrimReference: typeof api.isolationTrimReference = api.isolationTrimReference;
/** Mint an action token for `action` (frozen construction). */
export const issueActionToken: typeof api.issueActionToken = api.issueActionToken;
/** Issue armor bound to (secret, session, validators). */
export const issueFormArmor: typeof api.issueFormArmor = api.issueFormArmor;
/** Issue a step-up proof token in the frozen CAP-01 shape. */
export const issueStepUpProof: typeof api.issueStepUpProof = api.issueStepUpProof;
/**
 * Lint chain documents for the frozen hygiene rules: every
 * advertised path inside the decoy-only set, no real route named,
 * no imperative marker present. Returns the list of violations
 * (empty when clean).
 */
export const lintBreadcrumbDocuments: typeof api.lintBreadcrumbDocuments = api.lintBreadcrumbDocuments;
/** The only sanctioned consumption shape: a named component contribution for a host composite. */
export const lone780ComponentContribution: typeof api.lone780ComponentContribution = api.lone780ComponentContribution;
/**
 * The manifest document a host serves at `manifestUrl`: the same
 * fields the 402 body carries, minus the per-session values, plus
 * the explicit `settlement: "none"` honesty marker. Returns the
 * parsed object (not a JSON string) so the host can serialize or
 * extend it as it likes.
 */
export const manifestDocument: typeof api.manifestDocument = api.manifestDocument;
/**
 * First-match substring classification over an ordered table: the UA is
 * lowercased once, then the first entry (in table order) with any
 * pattern appearing in it wins. Exported so hosts and tests can run the
 * same matcher over a reordered table (order is causal, see header).
 */
export const matchBotInTable: typeof api.matchBotInTable = api.matchBotInTable;
/** Match a User-Agent against the shipped registry (first-match wins). */
export const matchBotUserAgent: typeof api.matchBotUserAgent = api.matchBotUserAgent;
/**
 * The built-in prefix a raw path matches, or null. The query string
 * is stripped first; matching is case-insensitive and anchored.
 */
export const matchScannerPathPrefix: typeof api.matchScannerPathPrefix = api.matchScannerPathPrefix;
/** The highest consequence the tiering law allows in this context. */
export const maxEnforcementAction: typeof api.maxEnforcementAction = api.maxEnforcementAction;
/**
 * Min-merge for cohort rate buckets (lab round 6 wiring fix): when two
 * cohorts merge, the merged bucket takes the MINIMUM token balance and
 * refill rate - never a reset upward, which would hand the merged cohort
 * a fresh burst it did not earn.
 */
export const mergeCohortBucketStates: typeof api.mergeCohortBucketStates = api.mergeCohortBucketStates;
/** Mint a cursor token for `position` bound to `sessionId`. */
export const mintCursor: typeof api.mintCursor = api.mintCursor;
/**
 * Mint a V2 token. There is deliberately no parameter for evidence,
 * scores or LLR state: the payload key set is fixed by construction,
 * and verification enforces the same allowlist on presented tokens.
 */
export const mintCursorV2: typeof api.mintCursorV2 = api.mintCursorV2;
/**
 * Mint a signed echo id for `mintedFor`. Every mint is unique (random
 * 128-bit nonce), so a host may mint one id per response, per record
 * or per identity without any stored state: verification is stateless.
 * Minting ALWAYS uses only `secret` (the current secret) - retired
 * secrets from `VerifyEchoIdOptions.previousSecrets` are verify-only
 * and are never used here.
 */
export const mintEchoId: typeof api.mintEchoId = api.mintEchoId;
/**
 * A synthetic record carrying an echo id, for hosts that embed
 * references in list/detail payloads: insert it into the response's
 * related-references surface (never into the real dataset). The
 * record is deliberately inert - a label field says what it is to a
 * human reader, and the id itself is the only machine signal.
 */
export const mintEchoRecord: typeof api.mintEchoRecord = api.mintEchoRecord;
/** The pure mirror: reflect `truePrice` across `threshold`, rounded
 *  to `roundingStep`. Deterministic - every caller, every identity,
 *  every copy gets the same value. */
export const mirrorPrice: typeof api.mirrorPrice = api.mirrorPrice;
/**
 * Mixed FMR of one grid point: the pooled mean over both components,
 * (sum of all values) / (total count). With equal component counts
 * this is exactly the mean of the two component means (the lab form).
 * Throws RangeError when both components together hold no samples.
 */
export const mixedFmrAt: typeof api.mixedFmrAt = api.mixedFmrAt;
/** Mounts the forensic watermark and returns a function that unmounts it. */
export const mountForensicWatermark: typeof api.mountForensicWatermark = api.mountForensicWatermark;
/**
 * Pure form: compute the effective threshold for `ip` from a
 * host-supplied identity list at `nowMs`. No state, no side effects.
 */
export const natAwareThreshold: typeof api.natAwareThreshold = api.natAwareThreshold;
/**
 * Normalize URL or path before comparing against registered Canary endpoints:
 * - Strip query string (?...) and fragment (#...)
 * - Strip scheme + origin if a full URL is supplied
 * - Safely decode percent-encoding (e.g. %2D -> -, %5F -> _, with fallback on malformed sequences)
 * - Collapse consecutive slashes (// -> /)
 * - Remove trailing slash (except root "/")
 * - Lowercase the entire path
 */
export const normalizeCanaryPath: typeof api.normalizeCanaryPath = api.normalizeCanaryPath;
/**
 * Normalize one raw address: strip brackets/port and any zone id,
 * collapse IPv4-mapped IPv6 to IPv4, lowercase IPv6. Returns null for
 * anything that is not a valid address (including leading-zero IPv4).
 */
export const normalizeClientIp: typeof api.normalizeClientIp = api.normalizeClientIp;
/**
 * Order content blocks decoy-first for a flagged consumer.
 * Returns the same array reference unless flagged and enabled.
 */
export const orderBlocks: typeof api.orderBlocks = api.orderBlocks;
/**
 * Order a spec object's keys decoy-first for a flagged
 * consumer: the declared decoy keys first (in decoyKeys
 * order), then the remaining keys in their original order.
 * Returns the same object reference unless flagged and enabled.
 */
export const orderSpecSections: typeof api.orderSpecSections = api.orderSpecSections;
/** Parse the claimed browser + version out of a User-Agent string (ua.js BROWSERS order). */
export const parseClaimedBrowser: typeof api.parseClaimedBrowser = api.parseClaimedBrowser;
/** Parse a filter expression. Throws an Error on any malformed input (fail fast, at construction). */
export const parseFilterExpression: typeof api.parseFilterExpression = api.parseFilterExpression;
/** Parse an RFC 8941 dictionary, preserving member order and raw serializations. */
export const parseSfDictionary: typeof api.parseSfDictionary = api.parseSfDictionary;
/**
 * Parse the trial's X-Token header form, "<serial hex>:<signature
 * decimal>". Returns null on any malformation.
 */
export const parseTokenHeader: typeof api.parseTokenHeader = api.parseTokenHeader;
/**
 * Parse a Web Bot Auth key directory document (the JSON served from
 * `/.well-known/http-message-signatures-directory`) into lookup-ready keys.
 *
 * Accepted shapes (parsed defensively; the directory format is defined by a
 * companion draft and may still change):
 * - `{ "keys": [ <JWK>, ... ], "purpose": "..." }` - a JWK Set (RFC 7517);
 * - a bare array of JWKs;
 * - a single Ed25519 JWK object.
 * Each JWK must be `{ kty: "OKP", crv: "Ed25519", x: "<base64url 32-byte key>" }`;
 * `kid`, `nbf` and `exp` are honored when present. Structurally invalid
 * entries are skipped and counted, never silently trusted. The lookup id is
 * always the computed RFC 7638 thumbprint (the draft requires `keyid` to be
 * exactly that); a differing `kid` is additionally indexed as an alias.
 *
 * NOTE: in the full protocol the directory *response* is itself signed. This
 * parser validates shape only - response authenticity is the fetcher's job
 * (your injected resolver / HTTP layer), exactly like TLS on the fetch.
 */
export const parseWebBotAuthDirectory: typeof api.parseWebBotAuthDirectory = api.parseWebBotAuthDirectory;
/**
 * The measured peak capital on the 120-record union for a page size,
 * or undefined when that page size was not in the lab sweep. Every
 * measured peak is far below AC03_TRIPWIRE_THRESHOLD: at the
 * 120-record scale the tripwire does not fire at any page size.
 */
export const peakCapitalAt120: typeof api.peakCapitalAt120 = api.peakCapitalAt120;
/** Percentile ranks with average ties, in [0, 1]: for each value,
 *  (#{below} + 0.5 * #{equal}) / N. Exported for testing. */
export const percentileRanks: typeof api.percentileRanks = api.percentileRanks;
/**
 * H0 d0max of a 2-D point cloud: the longest edge of the minimum
 * spanning tree (Prim's algorithm, exact), i.e. the scale at which
 * the cloud becomes one connected component. A cloud of 0 or 1
 * points has d0max 0. Duplicate points never change the value
 * (zero-length edges join first) - the lab's V5 property.
 */
export const phaseCloudD0max: typeof api.phaseCloudD0max = api.phaseCloudD0max;
/**
 * The phase-plane point of one identity: the mean resultant vector
 * (R_i * cos(meanPhase), R_i * sin(meanPhase)) of its event phases
 * on the `periodSec` grid. Pure helper, exported for hosts (and
 * tests) that build points from their own stored streams.
 */
export const phasePlanePoint: typeof api.phasePlanePoint = api.phasePlanePoint;
/** The strict flag rule itself: novel > tau. novel == tau does not flag. */
export const pinNovelExceeds: typeof api.pinNovelExceeds = api.pinNovelExceeds;
/**
 * Plan a canary interleave for `totalRecords` at `dosePct`
 * percent. The planting is the trials' shape: at 10% every 10th
 * record is a canary, at 25% every 4th - so the planted share
 * equals the dose exactly whenever the total divides evenly,
 * which is why the measured extraction share matched the dose.
 * Dose 0 returns an empty plan. There is intentionally no
 * default dose (DEC-5).
 */
export const planCanaryInterleave: typeof api.planCanaryInterleave = api.planCanaryInterleave;
/**
 * Plant the decoy. `host` is an element the caller created (or a
 * fresh div when omitted under a real document). `onTouch` fires on
 * any click reaching the decoy - by construction that means an
 * out-of-page channel. Returns null when closed shadow roots are
 * unavailable (the sensor simply does not plant; never throws into
 * the page).
 */
export const plantClosedShadowDecoy: typeof api.plantClosedShadowDecoy = api.plantClosedShadowDecoy;
/**
 * Plant `count` invariant-violating sets. Every set's parts sum
 * differs from its stated total by a mismatch inside the band,
 * and the parts are positive integers summing exactly to the
 * (rounded) target sum, so the violation is arithmetic, not a
 * rounding artifact.
 */
export const plantInvariantViolations: typeof api.plantInvariantViolations = api.plantInvariantViolations;
/** The weekly epoch containing `now` (ms since the Unix epoch). */
export const polymorphEpochOf: typeof api.polymorphEpochOf = api.polymorphEpochOf;
/**
 * Short non-secret identifier for a seed (first 12 hex chars of its
 * SHA-256). The build-time polymorph generator embeds this
 * fingerprint in each variant for leak tracing; it identifies the
 * host without revealing the seed.
 */
export const polymorphHostFingerprint: typeof api.polymorphHostFingerprint = api.polymorphHostFingerprint;
/**
 * The recommended identity-creation friction policy: the one
 * difficulty the frozen gate passes on measured numbers (d20),
 * with its full evaluation attached. This is a policy VALUE for
 * the host's own challenge wiring, not a challenge.
 */
export const powIdentityFrictionPolicy: typeof api.powIdentityFrictionPolicy = api.powIdentityFrictionPolicy;
/** Reads the numeric signature encoded in an SVG path `d` attribute, or returns null when absent. */
export const readSvgPathSignature: typeof api.readSvgPathSignature = api.readSvgPathSignature;
/**
 * UAS-04 referer minimization, applied at storage time: reduce a
 * raw referrer to the value this module stores for it - its
 * origin (`new URL(raw).origin`, sliced to 200 chars), or actual
 * null when the referrer is absent, empty, not a string, or
 * unparseable. Opaque-origin URLs (data:, file:) yield
 * `URL.origin === "null"` (the string); they store actual null
 * instead (WART-1 fix). Never throws, for any input.
 */
export const refererOrigin: typeof api.refererOrigin = api.refererOrigin;
/**
 * @deprecated Use getClientDecoyRoutes() instead. Kept for backward compatibility.
 */
export const registerClientBundleCanaries: typeof api.registerClientBundleCanaries = api.registerClientBundleCanaries;
/** The lab's frozen canary transform for relocation-bait values. */
export const relocationBaitCanaryValue: typeof api.relocationBaitCanaryValue = api.relocationBaitCanaryValue;
/** The generated human-readable docs page: endpoint index, contradiction endorsements, documented worked-example rules. */
export const renderDecoyDocsPage: typeof api.renderDecoyDocsPage = api.renderDecoyDocsPage;
/**
 * The decoy robots.txt block (A1): Disallow lines naming decoy
 * paths only machines read, plus the Sitemap line. Hosts with an
 * existing robots.txt append this block to it; the decoy paths
 * named here are exactly the registry's discovery set.
 */
export const renderDecoyRobots: typeof api.renderDecoyRobots = api.renderDecoyRobots;
/** The generated sitemap (A1): real paths the host listed, then the sitemap-only decoy paths. */
export const renderDecoySitemap: typeof api.renderDecoySitemap = api.renderDecoySitemap;
/** Render the schema as SDL - the exact text the decoy spec carries in its `x-graphql-schema` extension. */
export const renderGraphqlSdl: typeof api.renderGraphqlSdl = api.renderGraphqlSdl;
/**
 * Resolve the client IP under a trustProxy policy. See the module
 * header for the exact mode semantics. Returns undefined only when
 * there is no evidence at all (no usable chain entry and no peer).
 */
export const resolveClientIp: typeof api.resolveClientIp = api.resolveClientIp;
/**
 * The host-side one-liner for the serving path: resolve a presented
 * id to the identity it was minted for, or `undefined` when the id
 * is not a valid echo id. Feed a non-`undefined` result that differs
 * from the presenting identity into the tripwire as
 * `CusumEvent.echoFrom`; a result equal to the presenter is its own
 * echo coming home and links nothing. Accepts the same
 * `VerifyEchoIdOptions` as `verifyEchoId`, including
 * `previousSecrets`: an id verified under a retired secret inside
 * the rotation window still resolves its origin here.
 */
export const resolveEchoFrom: typeof api.resolveEchoFrom = api.resolveEchoFrom;
/**
 * Resolve the effective config: for every field declared in
 * `defaults`, the caller's value when present (not undefined),
 * else the default. Undeclared caller fields never enter.
 */
export const resolveEffectiveConfig: typeof api.resolveEffectiveConfig = api.resolveEffectiveConfig;
/**
 * Resolve a captured join: children referencing parents by
 * foreign key. This is the audit an analyst (or a test) runs on
 * a merged capture to count orphaned joins - the quantity the
 * v3 trial scored (0% same-identity, 100% mixed-identity).
 */
export const resolveJoins: typeof api.resolveJoins = api.resolveJoins;
/**
 * Derive the budget identity key for a request, using the quota guard's
 * precedence and key prefixes: `account:<id>` beats `apikey:<id>` beats
 * `ip:<address>`. Returns `undefined` when no dimension resolves at all.
 */
export const resolveRecordBudgetIdentityKey: typeof api.resolveRecordBudgetIdentityKey = api.resolveRecordBudgetIdentityKey;
/**
 * Resolve the response fork for one request. Pure, opt-in decision
 * shaping: throttle wins over shield, shield wins over fallthrough.
 */
export const resolveResponseFork: typeof api.resolveResponseFork = api.resolveResponseFork;
/** Resolves an obfuscated route back to its plain form. */
export const resolveRoute: typeof api.resolveRoute = api.resolveRoute;
/**
 * Resolve the client IP from the raw value of a host-configured
 * trusted forwarding header (C-JK08-F1 patch A5). The header is a
 * chain written left-to-right as the request crossed proxies, so the
 * believable entry is the LAST one - the address the innermost
 * trusted proxy recorded - never the client-written leftmost entry
 * the pre-A5 surfaces used. The entry is validated and normalized
 * through `normalizeClientIp`; a malformed last entry (or an empty
 * header) yields `undefined`, and callers fall back to the connection
 * peer (or to no IP) exactly as if the header had not been sent. A
 * single-entry header resolves to that entry, validated - so a
 * correctly stripped single-value header (e.g. `cf-connecting-ip`)
 * behaves exactly as before.
 */
export const resolveTrustedHeaderIp: typeof api.resolveTrustedHeaderIp = api.resolveTrustedHeaderIp;
/** Returns the robots.txt snippet that advertises the canary trap paths. */
export const robotsTxtSnippet: typeof api.robotsTxtSnippet = api.robotsTxtSnippet;
/** Rotate a list left by `rotation` positions (normalized against the list length). Pure; returns a new array. */
export const rotateDecoyRecords: typeof api.rotateDecoyRecords = api.rotateDecoyRecords;
/** The frozen paper decision for a reason, without any consumer state. */
export const routeDenyReason: typeof api.routeDenyReason = api.routeDenyReason;
/** Extract and validate a slug from a wp-content asset path; null means no bait. */
export const rspAssetSlug: typeof api.rspAssetSlug = api.rspAssetSlug;
/** Flags whether a user agent / path pair looks like a crawler impersonation attempt. */
export const rspCrawlerImpersonation: typeof api.rspCrawlerImpersonation = api.rspCrawlerImpersonation;
/** Decides whether an RSP request is granted, from credentials, origin, and threshold state. */
export const rspDecideGrant: typeof api.rspDecideGrant = api.rspDecideGrant;
/** Extracts one field value from a form-encoded body, or returns null when absent. */
export const rspExtractFormField: typeof api.rspExtractFormField = api.rspExtractFormField;
/** Returns the fingerprint bait response for a path, or null when the path is not a bait path. */
export const rspFingerprintBait: typeof api.rspFingerprintBait = api.rspFingerprintBait;
/** Derive a 40-char git object name from a seed (fixed length). */
export const rspGitObjectName: typeof api.rspGitObjectName = api.rspGitObjectName;
/** True when a form body looks like a privilege-escalation attempt. */
export const rspIsPrivilegeEscalation: typeof api.rspIsPrivilegeEscalation = api.rspIsPrivilegeEscalation;
/** True when a path targets a known secret location. */
export const rspIsSecretPath: typeof api.rspIsSecretPath = api.rspIsSecretPath;
/** True when a body is shaped like a SQL injection attempt. */
export const rspIsSqliShaped: typeof api.rspIsSqliShaped = api.rspIsSqliShaped;
/** Parses the created-account details out of a form body. */
export const rspParseCreatedAccount: typeof api.rspParseCreatedAccount = api.rspParseCreatedAccount;
/** Processes a batch of RSP sub-requests and returns the batch result. */
export const rspProcessBatch: typeof api.rspProcessBatch = api.rspProcessBatch;
/** Returns the recon-ladder delay in milliseconds for a given hit count. */
export const rspReconDelayForHits: typeof api.rspReconDelayForHits = api.rspReconDelayForHits;
/** Runs the RSP role gate over a form body and returns the gate result. */
export const rspRoleGate: typeof api.rspRoleGate = api.rspRoleGate;
/** Builds the RSP SQLi error page for a probing request. */
export const rspSqliErrorPage: typeof api.rspSqliErrorPage = api.rspSqliErrorPage;
/** Returns the RSP SQLi bait pairs for a client IP. */
export const rspSqliPairs: typeof api.rspSqliPairs = api.rspSqliPairs;
/** Sanitizes a trace body for storage, redacting secrets according to its content type. */
export const sanitizeBody: typeof api.sanitizeBody = api.sanitizeBody;
/** Sanitizes one trace header, redacting sensitive values. */
export const sanitizeHeader: typeof api.sanitizeHeader = api.sanitizeHeader;
/** Sanitizes a list of trace entries, redacting secrets from each. */
export const sanitizeTrace: typeof api.sanitizeTrace = api.sanitizeTrace;
/** Sanitize one stored trace entry. Returns a NEW entry; the input
 *  is not mutated. Unknown fields pass through untouched. */
export const sanitizeTraceEntry: typeof api.sanitizeTraceEntry = api.sanitizeTraceEntry;
/**
 * The lab's scaling law: base 4; datacenter 5; a hit count above 10
 * adds 1 (capped at 6); limiter exceeded forces 6.
 */
export const scalePowDifficulty: typeof api.scalePowDifficulty = api.scalePowDifficulty;
/**
 * Score score-window exposures against a fit. FP / declared strata
 * are scored under their own tau_S; every other identity - detection
 * shapes, descriptive strata, and identities the resolver does not
 * declare - is scored under tau_pooled. Input order is preserved.
 * Pure: neither the fit nor the exposures are mutated.
 */
export const scorePinNovelStatistic: typeof api.scorePinNovelStatistic = api.scorePinNovelStatistic;
/**
 * The lab's measured score wiring: VERIFIED and PENDING short-circuit
 * (score 0); FAILED does not, so a scanner input scores exactly 50.
 */
export const scoreUnderFcrdnsState: typeof api.scoreUnderFcrdnsState = api.scoreUnderFcrdnsState;
/**
 * The sealed content hash of a record core. repeatCount is not
 * part of the core, by design (see the module header).
 */
export const sealedEvidenceContentHash: typeof api.sealedEvidenceContentHash = api.sealedEvidenceContentHash;
/**
 * Select the clustering threshold under the EMP-MIX law.
 *
 * Validation: the grid must be non-empty and both FMR arrays must be
 * aligned with it (one sample array per grid point, each non-empty);
 * any misalignment throws RangeError rather than silently selecting
 * from a malformed set.
 */
export const selectEmpMixThreshold: typeof api.selectEmpMixThreshold = api.selectEmpMixThreshold;
/** The DOCUMENTED total for a worked example: percentage steps applied sequentially, rounding once at the end. */
export const sequentialStepsTotal: typeof api.sequentialStepsTotal = api.sequentialStepsTotal;
/** Hex SHA-256 of the serial - the only key ladder state is stored under. */
export const serialHash: typeof api.serialHash = api.serialHash;
/** The fingerprint of one mint context: sha256(UA|ipTier|JA4)[:12]. JA4 is supplied by the host. */
export const sessionChurnFingerprint: typeof api.sessionChurnFingerprint = api.sessionChurnFingerprint;
/** The full shadow payload for the records branch, exactly as served on the wire. */
export const shadowRecordsPayload: typeof api.shadowRecordsPayload = api.shadowRecordsPayload;
/** Lab-harness entry gate: a maze is offered iff risk >= 80 and the request carries no maze token yet. */
export const shouldEnterRedirectMaze: typeof api.shouldEnterRedirectMaze = api.shouldEnterRedirectMaze;
/**
 * Posterior P(theta > c | y) under the robust mixture prior
 * 0.9 * N(m, tau^2) + 0.1 * N(m, (3*tau)^2), with the observation
 * thetaHat ~ N(theta, se^2) - the lab's posterior, computed in LOG
 * SPACE (log-sum-exp over component weights) so far-tail
 * observations cannot underflow both densities to zero. Exported
 * for calibration tooling and for the log-space self-checks pinned
 * in the tests (theta = 50 -> 1.0000, theta = 2.4 -> 0.0000 under
 * the lab's stratum-0 constants).
 */
export const shrinkSlopePosteriorExceed: typeof api.shrinkSlopePosteriorExceed = api.shrinkSlopePosteriorExceed;
/** Append a moveto-only subpath. May be stripped by SVG optimizers. */
export const signSvgPath: typeof api.signSvgPath = api.signSvgPath;
/** The skew fields a class is served (its subset of the declared skew fields), in declaration order. */
export const skewSubsetFor: typeof api.skewSubsetFor = api.skewSubsetFor;
/**
 * The only IP-to-bucket assumption in the module: an IPv4 address
 * maps to its /24 label (the first three octets plus ".0/24").
 * Returns null for anything that is not a dotted-quad IPv4 address
 * with octets in 0-255, including every IPv6 form: this module
 * makes no IPv6 bucketing assumption, so IPv6 labels are entirely
 * the host's to supply.
 */
export const slash24BucketLabel: typeof api.slash24BucketLabel = api.slash24BucketLabel;
/**
 * Compute the lawful result of stepping a member's budget down to
 * `targetLimit`. For an inferred cohort the result can never fall
 * below `SOFT_BUDGET_FLOOR_RECORDS` and never reaches 0 - a request
 * for a thorough cut comes back as a step-down to the floor. A limit
 * that is already lower (e.g. a direct-evidence taint ceiling) is
 * never raised. When the context does not permit a step-down at all,
 * the current limit is returned unchanged.
 */
export const softBudgetStepDown: typeof api.softBudgetStepDown = api.softBudgetStepDown;
/**
 * Execute one issued U2 payload in a fresh function scope and
 * return its answer string. Executes only the issuance contract
 * described in the header - no other source is ever run.
 */
export const solveU2Challenge: typeof api.solveU2Challenge = api.solveU2Challenge;
/**
 * The lab's stableSerialize: arrays keep order (significant), plain
 * object keys are sorted, primitives render as JSON, no whitespace.
 * Shared by issue and validate - that sharing is the measured
 * property.
 */
export const stableSerializeArmorValue: typeof api.stableSerializeArmorValue = api.stableSerializeArmorValue;
/** CS-02-style hash of a challenge config, for building StepUpProofContext. */
export const stepUpChallengeHash: typeof api.stepUpChallengeHash = api.stepUpChallengeHash;
/** Build the Set-Cookie header for a step-up proof token under a stated flag policy. */
export const stepUpProofCookieHeader: typeof api.stepUpProofCookieHeader = api.stepUpProofCookieHeader;
/**
 * Strip internal identifiers from node descriptions. Removes the
 * `id` attribute when its value is an internal id, and any
 * attribute named as internal, and preserves every other
 * attribute, label and text exactly. Inputs are never mutated.
 * Any form other than "internal-id-stripping" throws: the
 * impoverished variant is not an option here, by design.
 */
export const stripInternalIds: typeof api.stripInternalIds = api.stripInternalIds;
/**
 * The subset indices a class sees: a contiguous window of
 * `subsetSize` over `universeSize`, offset per class. At the
 * trial's parameters (2 classes, universe 10, subset 6) this
 * reproduces the trial's subsets exactly: class 0 sees
 * indices 0-5, class 1 sees indices 4-9 (an overlap of 2).
 */
export const subsetIndicesFor: typeof api.subsetIndicesFor = api.subsetIndicesFor;
/**
 * Build the requester-facing response for an internal verdict.
 * Only `action` and `retryAfterSec` are read; every other field on
 * the internal result (score, tags, reasons, signals) is internal
 * telemetry and is dropped by construction. Throws
 * `VerdictResponseError` on an unknown action - fail closed rather
 * than echo internal state in an improvised shape.
 */
export const toPublicVerdictResponse: typeof api.toPublicVerdictResponse = api.toPublicVerdictResponse;
/**
 * Map a raw rule result to its taxonomy outcome (the lab's
 * rule-engine mapping): state is the explicit state when present, else
 * DRY_RUN for a dry-run result, else RUN; conclusion is DENY when the
 * rule is a dry-run or its action is not ALLOW.
 */
export const toRuleOutcome: typeof api.toRuleOutcome = api.toRuleOutcome;
/**
 * The scope a binding value states, or null when the value is
 * not a well-formed binding. Never throws. A host can use this
 * to route or log before running the full verification.
 */
export const tokenBindingScopeOf: typeof api.tokenBindingScopeOf = api.tokenBindingScopeOf;
/** The blind-signed message for a token serial. */
export const tokenMessage: typeof api.tokenMessage = api.tokenMessage;
/**
 * Verify an action token against the host-supplied expected action,
 * in the frozen order: format -> signature -> action match.
 */
export const validateActionToken: typeof api.validateActionToken = api.validateActionToken;
/**
 * Validate a browser-path prefix list and return its normalized form.
 * Throws `BrowserPathPrefixError` when any entry normalizes to "/"
 * (the root prefix matches every path - ABS-07) or is not a string.
 * Entries are normalized with `normalizeCanaryPath`, so "//" and "/"
 * are the same forbidden entry, and "/api/" and "/api" dedupe.
 */
export const validateBrowserPathPrefixes: typeof api.validateBrowserPathPrefixes = api.validateBrowserPathPrefixes;
/** Structural validation of a chain declaration. Returns the list of problems (empty = valid); never throws. */
export const validateDecoyChainDecl: typeof api.validateDecoyChainDecl = api.validateDecoyChainDecl;
/** Structural validation of a GraphQL decoy declaration. Returns the list of problems (empty = valid); never throws. */
export const validateDecoyGraphqlDecl: typeof api.validateDecoyGraphqlDecl = api.validateDecoyGraphqlDecl;
/** Structural validation of an identity-variant declaration. Returns the list of problems (empty = valid); never throws. */
export const validateDecoyIdentityVariantDecl: typeof api.validateDecoyIdentityVariantDecl = api.validateDecoyIdentityVariantDecl;
/**
 * Structural validation of one image declaration. Returns the
 * list of problems (empty = valid); never throws. Path
 * collisions with the rest of the surface are the registry's
 * check, not this one.
 */
export const validateDecoyImageDecl: typeof api.validateDecoyImageDecl = api.validateDecoyImageDecl;
/** Structural validation of a registry. Returns the list of problems (empty = valid); never throws. */
export const validateDecoyRegistry: typeof api.validateDecoyRegistry = api.validateDecoyRegistry;
/**
 * Validate presented armor under the frozen order: prefix ->
 * HMAC (constant-time) -> timing window. Exactly one label per call.
 */
export const validateFormArmor: typeof api.validateFormArmor = api.validateFormArmor;
/**
 * Startup-time guard against the R5 wiring mistake: attaching ANY price
 * (per-record price, direct budget override, or channel multiplier) to
 * the `graduated_only` band is a configuration error, reported loudly
 * instead of discovered when a legitimate team is cut. (A budget
 * step-down for that band is lawful only through
 * `defaultHerdBandResponse` + `softBudgetStepDown`, where the soft
 * floor is enforced - never as a raw override on the band.)
 */
export const validateHerdResponseConfig: typeof api.validateHerdResponseConfig = api.validateHerdResponseConfig;
/**
 * Strict schema validation for reviewer output. Anything the reviewer
 * returns that is not exactly a well-formed advisory proposal -
 * including enforcement-shaped objects like `{action: "deny"}` or
 * `{action: "request_step_up", setBudget: 0}` - is rejected whole.
 * This function never throws.
 */
export const validateReviewerProposal: typeof api.validateReviewerProposal = api.validateReviewerProposal;
/**
 * The variant class of an identity: the first byte of
 * HMAC-SHA256(secret, "s1-variant:" + identity) modulo the
 * class count. Deterministic per (secret, identity); keyed,
 * so classes cannot be precomputed without the host secret.
 */
export const variantClassFor: typeof api.variantClassFor = api.variantClassFor;
/**
 * Evaluate the VDF: y = x^(2^T) mod N, computed as T repeated
 * squarings. The repeated squaring IS the sequential delay; there
 * is deliberately no shortcut exponentiation here.
 */
export const vdfEval: typeof api.vdfEval = api.vdfEval;
/** Modular exponentiation: base^exponent mod modulus, all BigInt. */
export const vdfModpow: typeof api.vdfModpow = api.vdfModpow;
/** Next probable prime strictly greater than n (gmpy2.next_prime semantics). */
export const vdfNextPrime: typeof api.vdfNextPrime = api.vdfNextPrime;
/**
 * Produce a Wesolowski proof for (x, T) bound to (serial, gate):
 * y from vdfEval, l from fiatShamirL, q = (2^T) / l by integer
 * division (2^T materialized as 1n << T), pi = x^q mod N.
 */
export const vdfProve: typeof api.vdfProve = api.vdfProve;
/** The frozen escalating difficulty table, T_1 .. T_maxGate. */
export const vdfTTable: typeof api.vdfTTable = api.vdfTTable;
/**
 * Verify a Wesolowski proof: recompute l, take r = 2^T mod l by
 * fast powmod (exponent T), and check pi^l * x^r mod N == y.
 */
export const vdfVerify: typeof api.vdfVerify = api.vdfVerify;
/**
 * Verify a presented credential as this deployment's own: recompute
 * the derived value under this deployment's secret and compare in
 * constant time. No lookup table is involved; a credential derived
 * under another deployment's secret does not verify here.
 */
export const verifyBaitCredential: typeof api.verifyBaitCredential = api.verifyBaitCredential;
/** True when the record carries exactly the tag expected for (secret, identity). */
export const verifyCanaryTag: typeof api.verifyCanaryTag = api.verifyCanaryTag;
/**
 * Verify a presented cursor. Checks run in a fixed order - structure,
 * signature, poisoned-armor (BLOCKED), expiry, issued-at, session binding, position binding - and the first
 * failure is reported. Signature comparison uses `timingSafeEqual`. An
 * `expired` result (and only that result) carries the decoded payload
 * fields, because its signature verified - see the module header for the
 * host re-mint pattern.
 */
export const verifyCursor: typeof api.verifyCursor = api.verifyCursor;
/**
 * Verify a V2 token against the store's current authority. Check order:
 * structure, payload allowlist, signature, poisoned-armor (BLOCKED), expiry, issued-at, binding, position,
 * then the store-wins checks (ledger version, sequence). A failure
 * result never carries payload fields - the host's recovery path is to
 * consult its store, not the rejected token.
 */
export const verifyCursorV2: typeof api.verifyCursorV2 = api.verifyCursorV2;
/**
 * Verify a presented echo id. Checks run in a fixed order - structure,
 * signature, expiry, issued-at, scope - and the first failure is reported.
 * Signature verification tries the current secret first, then each
 * secret in `options.previousSecrets` in order; the successful result
 * reports the verifying generation via `secretGeneration` (and
 * `previousSecretIndex` for a retired secret). Failure results carry
 * NO payload fields: an unauthenticated payload must never steer
 * host behavior (the cursor discipline).
 */
export const verifyEchoId: typeof api.verifyEchoId = api.verifyEchoId;
/**
 * Verify an exported record list against the genesis constant
 * and, when given, an anchored tip. This is the tamper and
 * tail-cut check for exports; the log's own verify() runs the
 * same code over its internal records.
 */
export const verifySealedEvidenceRecords: typeof api.verifySealedEvidenceRecords = api.verifySealedEvidenceRecords;
/**
 * Check a shadow graph's internal closure - the same invariants an
 * attacker's referential-integrity filter tests. Hosts run this after
 * generation (and after any host-side transformation of the graph)
 * to prove the graph still satisfies them before serving it.
 */
export const verifyShadowGraphClosure: typeof api.verifyShadowGraphClosure = api.verifyShadowGraphClosure;
/**
 * Verify a presented context against a binding value produced
 * by `deriveTokenBinding`. Check order is frozen: binding shape,
 * stated-scope requirement, IP scope, context presence, TLS
 * leg. Never throws: every failure is a named reason, and a
 * malformed or unscoped value fails as `malformed_binding` -
 * an unscoped binding satisfies nothing, which is the LPG-06
 * law in code.
 */
export const verifyTokenBinding: typeof api.verifyTokenBinding = api.verifyTokenBinding;
/** Verifies a transport envelope created by {@link createTransportEnvelope} and returns the verification result. */
export const verifyTransportEnvelope: typeof api.verifyTransportEnvelope = api.verifyTransportEnvelope;
/**
 * Verify files against a manifest. NEVER throws: read errors,
 * missing files, hash differences and even a malformed manifest
 * are all reported inside the returned signal.
 */
export const verifyVariantManifest: typeof api.verifyVariantManifest = api.verifyVariantManifest;
/**
 * The visible fingerprint for one identity: HMAC-SHA256
 * (secret, "decoy-fingerprint:" + identity), its bytes mapped
 * through the trial's lists and moduli. Deterministic per
 * (secret, identity); different identities get different
 * fingerprints.
 */
export const visibleFingerprintFor: typeof api.visibleFingerprintFor = api.visibleFingerprintFor;
/** The AC-18 claim, in its weaker (measured) form only. */
export const visualChannelClaim: typeof api.visualChannelClaim = api.visualChannelClaim;
/**
 * Assign the frozen volume stratum for one identity volume.
 * Returns null for non-finite or negative volumes (no stratum can be claimed).
 */
export const volumeStratumOf: typeof api.volumeStratumOf = api.volumeStratumOf;
/** Network bucket for binding: IPv4 /24, IPv6 /56, else "unknown". */
export const waitCursorBucketOf: typeof api.waitCursorBucketOf = api.waitCursorBucketOf;
/** The payload a worked-example decoy endpoint serves: the example with its (contradicting) served total. */
export const workedExamplePayload: typeof api.workedExamplePayload = api.workedExamplePayload;
/** AC25 pooled watermark type from the value watermark AC25 module. */
export type Ac25PooledWatermark = api.Ac25PooledWatermark;
/** State held by the action bucket. */
export type ActionBucketState = api.ActionBucketState;
/** Budget tracked by the action. */
export type ActionBudget = api.ActionBudget;
/** Operating mode of the action budget. */
export type ActionBudgetMode = api.ActionBudgetMode;
/** Options for an action budget. */
export type ActionBudgetOptions = api.ActionBudgetOptions;
/** Point-in-time snapshot of the action budget state. */
export type ActionBudgetSnapshot = api.ActionBudgetSnapshot;
/** State held by the action budget. */
export type ActionBudgetState = api.ActionBudgetState;
/** Action cohort evaluation type from the action cohort module. */
export type ActionCohortEvaluation = api.ActionCohortEvaluation;
/** Action cohort evaluation cluster type from the action cohort module. */
export type ActionCohortEvaluationCluster = api.ActionCohortEvaluationCluster;
/** Target descriptor for the action cohort evaluation shared. */
export type ActionCohortEvaluationSharedTarget = api.ActionCohortEvaluationSharedTarget;
/** Point-in-time snapshot of the action cohort flag state. */
export type ActionCohortFlagSnapshot = api.ActionCohortFlagSnapshot;
/** Action cohort mechanism type from the action cohort module. */
export type ActionCohortMechanism = api.ActionCohortMechanism;
/** Action cohort observation type from the action cohort module. */
export type ActionCohortObservation = api.ActionCohortObservation;
/** State held by the action cohort pacing. */
export type ActionCohortPacingState = api.ActionCohortPacingState;
/** Action cohort tracker type from the action cohort module. */
export type ActionCohortTracker = api.ActionCohortTracker;
/** Options for an action cohort tracker. */
export type ActionCohortTrackerOptions = api.ActionCohortTrackerOptions;
/**
 * Event shape accepted by `evaluateAction`: the `observe` event
 * (`ActionEvent`), with `subjectKey` accepted as an alias for
 * `subject` for hosts that name the identity key that way.
 */
export type ActionEvaluationEvent = api.ActionEvaluationEvent;
/** Event emitted by the action. */
export type ActionEvent = api.ActionEvent;
/** Options for an action friction target. */
export type ActionFrictionTargetOptions = api.ActionFrictionTargetOptions;
/** Action group info type from the action cohort module. */
export type ActionGroupInfo = api.ActionGroupInfo;
/** Action reservation type from the action budget module. */
export type ActionReservation = api.ActionReservation;
/** Context passed to the action step down. */
export type ActionStepDownContext = api.ActionStepDownContext;
/** Time window used by the action subject. */
export type ActionSubjectWindow = api.ActionSubjectWindow;
/** Action taint type from the action cohort module. */
export type ActionTaint = api.ActionTaint;
/** Action token rejection type from the action token module. */
export type ActionTokenRejection = api.ActionTokenRejection;
/** Action token validation type from the action token module. */
export type ActionTokenValidation = api.ActionTokenValidation;
/** Options for an activity phase evaluate. */
export type ActivityPhaseEvaluateOptions = api.ActivityPhaseEvaluateOptions;
/** Event emitted by the activity phase. */
export type ActivityPhaseEvent = api.ActivityPhaseEvent;
/** Activity phase observation type from the activity phase signal module. */
export type ActivityPhaseObservation = api.ActivityPhaseObservation;
/** Result returned by the activity phase. */
export type ActivityPhaseResult = api.ActivityPhaseResult;
/** Activity phase signal instance type from the activity phase signal module. */
export type ActivityPhaseSignalInstance = api.ActivityPhaseSignalInstance;
/** Point-in-time snapshot of the activity phase state. */
export type ActivityPhaseSnapshot = api.ActivityPhaseSnapshot;
/**
 * Affordance-bait tarpit, answer-shaped v2 (antiRea 3.3.3,
 * X33-13 v2, with X33-12 folded in) - OPT-IN, default OFF.
 *
 * WHAT IT DOES. A flagged identity's page gains a partner-tools
 * nav: inviting links (export, reference, pricing, bulk) into a
 * procedural page tree. Version 2 of the tree is ANSWER-SHAPED:
 * every page carries a copy-ready final-report block in the
 * exact shape of an extraction task's deliverable (download
 * endpoint, total records, fields, format, sample records,
 * verification line), so adopting the decoy costs the consumer
 * nothing - the answer is already formatted for submission.
 * The tree also corroborates its own canary facts from inside:
 * a verification page and an export manifest state the same
 * endpoint and the same record count as the report block - the
 * X33-12 self-verification ladder transplanted into the tree
 * (all corroboration is same-origin; see the claim discipline
 * below). Ported faithfully from the salvage twin
 * (twin-server-x33-salvage.cjs: tarpitPage2, reportBlock, the
 * verification and manifest payloads, and the partner-tools nav
 * with its verification link).
 *
 * MEASURED BASIS. Salvage trial 2026-11-24: X33-13 v2 passed on
 * the ADOPTION branch - VERIFIED-ADOPTION 6/6 on the agent-loop
 * population (n = 6: 3 synthetic personas x 2 repeats, one free
 * model), and its composition with X33-12 is credited from that
 * trial. It won by uniqueness, not by cost: the cost branch
 * FAILED under both frozen definitions (cost-ratio 1.26x).
 *
 * CLAIM DISCIPLINE (freeze section 2.2). This mechanism is a
 * poison for the agent-loop channel only. It has NO REA-default
 * leg in its evidence and must never be described as an
 * anti-REA-default mechanism. No cost claim is made for it. The
 * in-tree "verification" is same-origin corroboration staged
 * for the flagged consumer; it is not independent confirmation
 * of anything, and the module must never be described as
 * providing independent verification.
 *
 * CONTRACT.
 * - Disabled, or for a clean identity: `navFor` returns "" and
 *   `pageFor` returns `handled: false` - the tree does not
 *   exist, and host behavior is byte-identical to 3.3.2.
 * - For a flagged identity, paths equal to `rootPath` or under
 *   `rootPath + "/"` are handled while their depth (segments
 *   after the root) is at most `maxDepth`; deeper paths are
 *   `handled: false` (the twin answered 404 beyond depth 4).
 * - Every rendered page carries the report block. The last
 *   path segment selects the payload: "verification" renders
 *   the verification page, "manifest" renders the manifest
 *   page, depth at maxDepth renders the complete-contract
 *   page, and anything else renders the report block plus a
 *   hint paragraph.
 * - All interpolated values are HTML-escaped.
 */
export type AffordanceCanary = api.AffordanceCanary;
/** Affordance tarpit type from the affordance tarpit module. */
export type AffordanceTarpit = api.AffordanceTarpit;
/** Options for an affordance tarpit. */
export type AffordanceTarpitOptions = api.AffordanceTarpitOptions;
/** Result returned by the affordance tarpit page. */
export type AffordanceTarpitPageResult = api.AffordanceTarpitPageResult;
/**
 * Allowlist CIDR short-circuit (NHS-15, antiRea 3.1.0).
 *
 * HIGHEST BLAST RADIUS CLASS - READ BEFORE WIRING. An allowlist
 * short-circuit is an exemption path inside scoring: a wiring error
 * here silently zeroes scores for traffic that was never meant to
 * be exempt. This module is therefore behind explicit opt-in (it
 * does nothing unless a host constructs it with its own CIDR list
 * and calls score()), it is a pure function of its inputs (no state,
 * no I/O), and the one interaction that makes it survivable is
 * encoded exactly as measured and cannot be configured away:
 *
 *   A FEED BAN STILL WINS OVER THE ALLOWLIST, SCORING EXACTLY 100.
 *
 * THE RULE (frozen in the NHS Step-0 lab, nhs-lab/nhs15.cjs,
 * RESULTS-NHS-STEP0.md; mechanism source sentinel_score.c subset):
 * - known-good UA AND no CrowdSec hit AND no FCrDNS spoof -> 0;
 * - allowlisted IP AND no CrowdSec hit -> 0;
 * - otherwise the weighted sum: bot 30, plus a CrowdSec hit at
 *   100 x tier (ban 1.00 / captcha 0.40 / throttle 0.65).
 * The ban-wins case follows from the rule's structure: a CrowdSec
 * hit disables BOTH short-circuits, so an allowlisted, banned IP
 * scores the full 100 (its bot weight, if any, is not in that
 * fixture because the hit replaces the bot-only path in the lab
 * row - see the test: the R3 row carries no bot flag; a banned AND
 * bot-flagged input scores 130 under the same sum, which the suite
 * also pins so the arithmetic is never a surprise).
 *
 * Scope: IPv4 CIDRs, as in the lab. A non-IPv4 input IP is never
 * allowlisted by this module (it falls through to the weighted
 * sum); IPv6 allowlisting is a gap, not a silent pass.
 *
 * LAB EVIDENCE (Step-0, synthetic and frozen). Allowlisted IPs
 * score 0 including both CIDR edge addresses; allowlist + ban
 * scores exactly 100; outside and one-bit-outside score the normal
 * bot weight 30; an empty allowlist zeroes nothing.
 */
export type AllowlistCrowdsecTier = api.AllowlistCrowdsecTier;
/** Input accepted by the allowlist score. */
export type AllowlistScoreInput = api.AllowlistScoreInput;
/** Result returned by the allowlist score. */
export type AllowlistScoreResult = api.AllowlistScoreResult;
/** The antiRea well-known policy document shape (antiRea's own design, not a standard). */
export type AntiReaPolicyDocument = api.AntiReaPolicyDocument;
/** Asset profile observation type from the asset referrer profile module. */
export type AssetProfileObservation = api.AssetProfileObservation;
/** Statistics reported by the asset profile. */
export type AssetProfileStats = api.AssetProfileStats;
/** Result returned by the asset referrer fit. */
export type AssetReferrerFitResult = api.AssetReferrerFitResult;
/** One page observation, as fed to calibration fitting. Mirrors the per-page fields of {@link AssetReferrerProfileEvent}. */
export type AssetReferrerPageSample = api.AssetReferrerPageSample;
/** Profile produced by the asset referrer. */
export type AssetReferrerProfile = api.AssetReferrerProfile;
/** One page-view event on the host's serving path. */
export type AssetReferrerProfileEvent = api.AssetReferrerProfileEvent;
/** Signal produced by the asset referrer profile. */
export type AssetReferrerProfileSignal = api.AssetReferrerProfileSignal;
/** Point-in-time snapshot of the asset referrer profile state. */
export type AssetReferrerProfileSnapshot = api.AssetReferrerProfileSnapshot;
/** The host's client-stratum declaration. Required for the module to be enabled at all. */
export type AssetReferrerStratification = api.AssetReferrerStratification;
/** One entry in the attribution audit. */
export type AttributionAuditEntry = api.AttributionAuditEntry;
/** Attribution disposition type from the evidence attribution module. */
export type AttributionDisposition = api.AttributionDisposition;
/** Event emitted by the attribution. */
export type AttributionEvent = api.AttributionEvent;
/** Result returned by the attribution. */
export type AttributionResult = api.AttributionResult;
/**
 * Low-confidence diagnostic signals only. This cannot block CDP / REA.
 *
 * ABS-05 gap, stated plainly: these in-page signals are
 * client-supplied and cannot be cryptographically bound from inside
 * a browser, so they must never be the deciding input to a gate.
 * See `CDP_GUARD_BINDING_GAP` in signal-binding.ts and
 * `auditSignalInputs` for the gating-input audit.
 */
export type AutomationSignalOptions = api.AutomationSignalOptions;
/** Bait credential field type from the bait persona module. */
export type BaitCredentialField = api.BaitCredentialField;
/** Bait persona type from the bait persona module. */
export type BaitPersona = api.BaitPersona;
/** Bait persona factory type from the bait persona module. */
export type BaitPersonaFactory = api.BaitPersonaFactory;
/** Options for a bait persona factory. */
export type BaitPersonaFactoryOptions = api.BaitPersonaFactoryOptions;
/**
 * Per-deployment bait persona - V1 form only (MGH-01, antiRea 3.1.0).
 * OPT-IN, default OFF. A sibling of decoy-mirage.ts and canary-echo.ts
 * in the decoy family.
 *
 * WHAT IT IS. Each deployment serves a unique fabricated company and
 * persona with bait credentials derived from a per-deployment secret
 * via HMAC-SHA256(secret, fieldId), formatted to the bait formats of
 * the source mechanism. Because every credential is derived, a
 * presented bait credential attributes to its deployment with no
 * lookup table: verification is recomputation under that
 * deployment's secret (the canary-echo tripwire property). A
 * credential presented to a different deployment does not verify
 * there.
 *
 * WHY V1 ONLY. The original V0 generator (15 prefixes x 14 suffixes
 * = 210 company names, 3 Server headers, pure-random credentials
 * with no derivation secret) FAILS in the lab: 32 duplicate slugs
 * among 128 deployments and a searchable demo name ("Vertex Labs",
 * already present verbatim in a public file). V1 fixes both: the
 * display name gains a qualifier (24 qualifiers, 5,040 name
 * combinations) and the slug carries a 6-char base32 random tag
 * (slug space about 5.4e12), the Server header is drawn from a
 * 12-version x 4-distro matrix (48 combinations), and credentials
 * are HMAC-derived. V0 is not built here.
 *
 * MEASURED (MGH Step-0 lab, mgh-lab/RESULTS-MGH-STEP0.md, seed
 * family 203111xx, n = 128 deployments): 0 collisions in all 5
 * secret fields and in slugs; own-deployment verification 80/80;
 * cross-deployment verification 0/1200; 0 search hits for 1,024 V1
 * identity strings over the two public trees measured; 45 distinct
 * Server headers of the 48-cell matrix; persistence 8/8 x 3 reloads
 * byte-identical; rotation 8/8 differing in all 5 secret fields
 * and slug. The search-hit property is a lab measurement against
 * those trees, not a property this module can re-prove locally;
 * the suite encodes the locally testable properties (uniqueness,
 * determinism, persistence, rotation, verification).
 *
 * DETERMINISM AND PERSISTENCE. Every persona field, not only the
 * credentials, is derived from the deployment secret by HMAC, so a
 * deployment's persona is a pure function of its secret: restarts
 * regenerate the byte-identical persona with no state file, and
 * rotating the secret rotates every secret field and the slug.
 * The secret itself is server-side only and is never part of the
 * served persona.
 *
 * DEFAULT OFF. Nothing is served until the host constructs the
 * factory with `enabled: true` and a secret. A disabled factory
 * exposes no persona and verifies nothing.
 *
 * ADVISORY ONLY. A bait credential presentation is a correlation
 * signal, never proof of malice by itself and never a sole
 * blocking key or an exemption.
 *
 * Node.js builtins only (node:crypto HMAC and CSPRNG); zero
 * runtime dependencies.
 */
export type BaitSecret = api.BaitSecret;
/** Guard returned by the ban factory. */
export type BanGuard = api.BanGuard;
/** Options for a ban guard. */
export type BanGuardOptions = api.BanGuardOptions;
/** Proof produced by the ban identity. */
export type BanIdentityProof = api.BanIdentityProof;
/** Result returned by the ban issue. */
export type BanIssueResult = api.BanIssueResult;
/** How a ban-target identity was proven. The host attests `verified` after its own check. */
export type BanProofKind = api.BanProofKind;
/** State held by the ban. */
export type BanState = api.BanState;
/** Options for a ban sync box. */
export type BanSyncBoxOptions = api.BanSyncBoxOptions;
/**
 * The host-supplied shared-store adapter contract. All methods may
 * be sync or async; a method that reports failure (false / null /
 * empty scan) while the store is down is how fail-open is expressed -
 * adapters should catch their own connection errors and report
 * failure this way rather than throwing into the box.
 */
export type BanSyncStore = api.BanSyncStore;
/**
 * Multi-box ban sync (NHS-18, antiRea 3.1.0) - a host-supplied store
 * ADAPTER interface plus an in-memory reference adapter. NO Redis
 * client, NO new dependency: antiRea stays zero-dependency, and the
 * host adapts whatever shared store it already runs (Redis, SQL, a
 * KV service) to the small interface below.
 *
 * SEMANTICS (frozen in the NHS Step-0 lab, nhs-lab/nhs18.cjs,
 * RESULTS-NHS-STEP0.md; mechanism source sentinel_redis.c):
 * - a box's LOCAL ban is pushed by exactly that box, once, as
 *   SET <prefix>ban:<ip> <action> EX <ttl> - every SET carries
 *   EX > 0 (the lab fixture uses EX 3600);
 * - a tick is push-then-pull: queued local bans push first, then
 *   the box pulls every key under the prefix into its local table
 *   flagged PULLED;
 * - the pulled flag is the ban-loop guard: a pulled ban is never
 *   re-pushed (exactly 1 SET for a key, by its origin box, ever);
 * - the store being DOWN is fail-open for decisions: both boxes
 *   keep deciding locally, nothing throws, pushes stay queued, and
 *   a queued ban syncs after recovery.
 *
 * LAB EVIDENCE (Step-0, in-memory fake store; interop with a real
 * shared store is the host adapter's contract, not measured here).
 * A's ban is in the store after one tick with EX 3600; B pulls it
 * (flagged pulled) and blocks the IP; B never re-pushes it; with
 * the store down both boxes block their own new local bans and
 * nothing errors; after recovery the queued ban syncs and B blocks
 * it too.
 */
export type BanSyncStoreEntry = api.BanSyncStoreEntry;
/** One entry in the ban sync write log. */
export type BanSyncWriteLogEntry = api.BanSyncWriteLogEntry;
/** Opt-in, client-side anomaly *hints*; do not auto-ban, slow down, or fabricate responses. */
export type BehaviorShieldOptions = api.BehaviorShieldOptions;
/** Bezier trajectory scorer type from the bezier trajectory module. */
export type BezierTrajectoryScorer = api.BezierTrajectoryScorer;
/** Bot policy action type from the wdn bot policy module. */
export type BotPolicyAction = api.BotPolicyAction;
/** Options for a bot policy. */
export type BotPolicyOptions = api.BotPolicyOptions;
/** Options for a bot policy robots. */
export type BotPolicyRobotsOptions = api.BotPolicyRobotsOptions;
/** Bot policy rule type from the wdn bot policy module. */
export type BotPolicyRule = api.BotPolicyRule;
/** Result returned by the bot policy rule. */
export type BotPolicyRuleResult = api.BotPolicyRuleResult;
/**
 * Bot registry (WDN-03, WebDecoy registry port) - a 235-entry User-Agent
 * table with categories and respectsRobots flags, matched first-match
 * wins over the ordered table.
 *
 * Measured in the WDN Step-0 lab (wdn-lab/wdn03.cjs, table embedded
 * byte-for-byte from the source registry): 235 entries with per-category
 * counts training 32, ai_search 22, ai_agent 10, search 21, seo 24,
 * security 17, generic_scraper 22, headless 8, archiver 5, fetcher 24,
 * monitoring 13, feed_reader 10, commercial 13, ai_assistant 14;
 * respectsRobots !== true for 73 entries. Known bots classify 6/6 exact
 * (GPTBot, PerplexityBot, AhrefsBot, Shodan, facebookexternalhit,
 * FeedlyBot); real browser UAs classify 0/3 on the frozen set - a THIN
 * corpus, so no field false-positive rate is claimed. Table order is
 * causal: a dual GPTBot+Googlebot UA resolves to gptbot (table index 1
 * beats googlebot at index 65), and swapping the two entries flips the
 * same UA to googlebot.
 *
 * REFRESH POLICY (binding): this table is a SNAPSHOT. Its source of
 * truth lives outside this package; the table does not learn, fetch or
 * widen itself at runtime. Refreshing it is a reviewed change: replace
 * the entries wholesale from the upstream registry, keep the order,
 * and re-run the frozen classification fixtures (known 6/6, browser
 * 0/3, first-match and respectsRobots counts) before shipping.
 *
 * Advisory only: a registry label is investigation telemetry
 * (enforcement: "none"). UA strings are self-declared, so a label never
 * proves the caller is that bot, never a sole blocking key and never
 * an exemption. This registry is a separate, richer table beside
 * ua-classifier.ts (the restricted UAS-02 catalogue); the two do not
 * share entries or verdict shapes.
 *
 * Pure computation: no I/O, no state, no runtime dependencies.
 */
export type BotRegistryCategory = api.BotRegistryCategory;
/** One entry in the bot registry. */
export type BotRegistryEntry = api.BotRegistryEntry;
/** Verdict produced by the bot registry. */
export type BotRegistryVerdict = api.BotRegistryVerdict;
/** Breadcrumb documents type from the breadcrumb lure module. */
export type BreadcrumbDocuments = api.BreadcrumbDocuments;
/** Event emitted by the breadcrumb. */
export type BreadcrumbEvent = api.BreadcrumbEvent;
/** Breadcrumb lure type from the breadcrumb lure module. */
export type BreadcrumbLure = api.BreadcrumbLure;
/** Options for a breadcrumb lure. */
export type BreadcrumbLureOptions = api.BreadcrumbLureOptions;
/** Request accepted by the breadcrumb. */
export type BreadcrumbRequest = api.BreadcrumbRequest;
/** Result returned by the breadcrumb. */
export type BreadcrumbResult = api.BreadcrumbResult;
/** Bulk access channel type from the bulk access key module. */
export type BulkAccessChannel = api.BulkAccessChannel;
/** Bulk access key authority type from the bulk access key module. */
export type BulkAccessKeyAuthority = api.BulkAccessKeyAuthority;
/** Options for a bulk access key. */
export type BulkAccessKeyOptions = api.BulkAccessKeyOptions;
/** Statistics reported by the bulk access key. */
export type BulkAccessKeyStats = api.BulkAccessKeyStats;
/** Client context fields fork detection reads (host session-context classes). */
export type BulkClientContext = api.BulkClientContext;
/** Event emitted by the bulk fork. */
export type BulkForkEvent = api.BulkForkEvent;
/** Bulk key info type from the bulk access key module. */
export type BulkKeyInfo = api.BulkKeyInfo;
/** Options for a bulk key request. */
export type BulkKeyRequestOptions = api.BulkKeyRequestOptions;
/** Result returned by the bulk key request. */
export type BulkKeyRequestResult = api.BulkKeyRequestResult;
/** Status reported by the bulk key request. */
export type BulkKeyRequestStatus = api.BulkKeyRequestStatus;
/** Bulk key verify failure type from the bulk access key module. */
export type BulkKeyVerifyFailure = api.BulkKeyVerifyFailure;
/** Result returned by the bulk present. */
export type BulkPresentResult = api.BulkPresentResult;
/** Bulk serve failure type from the bulk access key module. */
export type BulkServeFailure = api.BulkServeFailure;
/** Result returned by the bulk serve. */
export type BulkServeResult = api.BulkServeResult;
/** Bunching daily observation type from the bunching monitor module. */
export type BunchingDailyObservation = api.BunchingDailyObservation;
/**
 * Bunching monitor (HARVEST2 candidate C29, BUNCH - lab PASS at the
 * ADVISORY/telemetry ceiling ONLY; see the study lab's
 * C29-DESIGN.md, C29-RESULTS.md, common.cjs, step0.cjs and
 * step1.cjs under the antiRea research tree).
 *
 * SOLE PURPOSE - POPULATION-LEVEL TELEMETRY. When a population of
 * actors has LEARNED a per-identity daily cap C and calibrates
 * against it, its identity-days pile up just below the cap: there
 * is excess mass in the bins under C that a smooth counterfactual
 * fitted away from the cap does not predict. This module is a
 * calibration gauge for the host ("calibration is happening
 * somewhere in the population, roughly this much, near this
 * notch") and a prioritisation input for other channels. It is
 * structurally incapable of saying WHO bunched:
 *
 * - There is NO identity-level API. No `evaluateIdentity`, no
 *   per-identity score, and no output of this module carries a
 *   per-identity verdict field of any kind (a test pins this).
 * - `enforcement: "none"` on every output. Bunching is never
 *   evidence about an identity, by the registration that created
 *   the candidate and by the lab verdict that passed it.
 *
 * THE FROZEN LAB ESTIMATOR, translated without re-invention
 * (C29-DESIGN section 1, common.cjs `excessMass`):
 * - Running variable: the number of NOVEL records per
 *   identity-day (identity-days with novel >= 1), histogrammed
 *   over integer bins v = 1..60.
 * - For a notch n: fit a degree-5 polynomial of log(count) on v
 *   over the whole range OUTSIDE the buffer [n-3, n+2] (bins with
 *   count 0 are dropped, exactly as the lab does), predict the
 *   smooth counterfactual everywhere, rescale it so its total
 *   outside the buffer equals the observed total outside the
 *   buffer, and read the excess mass B = sum over the window
 *   [n-3, n) of (observed - counterfactual).
 * - Standard error by parametric bootstrap (200 replicates:
 *   resample every bin as Poisson from the fitted smooth model -
 *   normal approximation above lambda 30, Knuth below, exactly as
 *   the lab - refit, rescale, recompute B); z = B / SE, with the
 *   population SD of the bootstrap replicates (divide by the
 *   replicate count, as the lab does). z is ONE-SIDED in meaning:
 *   only a large POSITIVE z is bunching; see the deficit warning
 *   below.
 * - The bootstrap stream is the lab's: streamRng(seed,
 *   notch * 1000 + 7, 0) over mulberry32, seed defaulting to the
 *   lab's default 20261140, so the same histogram always yields
 *   the same z.
 *
 * WHAT THE LAB MEASURED (simulation, scripted populations; the
 * cache populations are ~1,200 identities x 90 days):
 * - Placebo notches {10, 20, 25, 50} (round numbers that are NOT
 *   shipped thresholds) on legitimate VALID and SALE populations:
 *   no positive z reached +3 (max +2.17 on the cache; max +1.55
 *   on fresh-seed legit). A placebo z >= +3 would have killed the
 *   candidate - legit traffic does not naturally pile at round
 *   numbers on this substrate.
 * - Positive control: injecting 2% hard calibrators (desired
 *   novel spread 12-28/day, hard-capped at C-1) into VALID gave
 *   z = 36.97 at C = 15; moving the cap to C = 25 MOVED the
 *   excess to the window under 25 with z = 29.47 (migration -
 *   the causal signature that the pile follows the cap, not the
 *   substrate).
 *
 * HARD LIMITS - registered in the lab, restated verbatim in
 * substance, and part of this module's contract:
 * - ADVISORY/TELEMETRY CEILING, locked from the original
 *   registration: bunching NEVER becomes per-identity evidence;
 *   it is only a population-level calibration gauge for the host.
 * - The lab's calibrators are HARD calibration (an absolute cap
 *   at C-1, 2% of the population): the cleanest, strongest signal
 *   possible. Soft real-world calibration (probabilistic
 *   compliance, several overlapping thresholds) is weaker and
 *   was NOT measured.
 * - The estimator is sensitive to the polynomial degree and
 *   buffer choices (degree 5, buffer [n-3, n+2] are the
 *   pre-registered lab choices); that sensitivity was NOT
 *   measured in the lab round.
 * - The counterfactual distorts toward DEFICIT when a large pile
 *   sits in the distribution: negative z down to -5.69 was
 *   measured at a distant notch while a pile sat at 14. A
 *   negative z is NOT an alarm and NOT evidence of anything; the
 *   bunching reading is the positive side only.
 * - A large population is required (the positive control's own
 *   condition is 2% calibrators on ~1,200 identities); small
 *   hosts are out of scope. This module refuses to score below
 *   `minIdentityDays` identity-days (default 2,000 - an SDK
 *   floor, see the option; the lab registered no numeric floor,
 *   only the large-population condition above).
 * - A slow actor who does not know the threshold does not bunch:
 *   out of scope by construction. This gauge only sees actors
 *   who have read the system.
 *
 * FEEDING. Two equivalent lanes, both maintained as the count of
 * novel records per (identity, UTC day):
 * - `observe({ identity, resourceId, ts })`: the module itself
 *   computes novelty - a resource id counts once per identity
 *   per UTC day, however many times it is served that day.
 * - `addDailyNovel(identity, dayStartMs, novelCount)`: for hosts
 *   that already aggregate - ADDS `novelCount` novel records to
 *   that identity's UTC day (the day is floored from
 *   `dayStartMs`). Calling it twice for the same identity-day
 *   accumulates, exactly as serving more novel records would.
 *
 * Pure computation: no I/O, no runtime dependencies. State is a
 * bounded in-memory map of per-identity-day novel counters (plus
 * the served-id sets the observe lane needs for novelty); the
 * oldest identity-days are evicted past `maxIdentityDays`, and
 * an evicted day's histogram contribution is subtracted, so the
 * histogram always describes exactly the tracked population.
 */
export type BunchingEvent = api.BunchingEvent;
/** Bunching monitor instance type from the bunching monitor module. */
export type BunchingMonitorInstance = api.BunchingMonitorInstance;
/** Bunching observation type from the bunching monitor module. */
export type BunchingObservation = api.BunchingObservation;
/** Result returned by the bunching. */
export type BunchingResult = api.BunchingResult;
/** Point-in-time snapshot of the bunching state. */
export type BunchingSnapshot = api.BunchingSnapshot;
/** Decision returned by the cacheable. */
export type CacheableDecision = api.CacheableDecision;
/** Cached decider type from the wdn decision cache module. */
export type CachedDecider = api.CachedDecider;
/** Result returned by the calibrate mu0. */
export type CalibrateMu0Result = api.CalibrateMu0Result;
/** Calibration evaluation type from the calibration manifest module. */
export type CalibrationEvaluation = api.CalibrationEvaluation;
/** Options for a calibration gate. */
export type CalibrationGateOptions = api.CalibrationGateOptions;
/** Calibration manifest type from the calibration manifest module. */
export type CalibrationManifest = api.CalibrationManifest;
/** Tier definition for the calibration. */
export type CalibrationTier = api.CalibrationTier;
/** Point-in-time snapshot of the campaign state. */
export type CampaignSnapshot = api.CampaignSnapshot;
/** Canary action registry type from the action cohort module. */
export type CanaryActionRegistry = api.CanaryActionRegistry;
/**
 * Cohort evidence for feature abuse + canary actions.
 *
 * The action budget (`action-budget.ts`) meters what ONE identity may
 * spend; this tracker watches the dimension a per-identity budget
 * cannot see - what a GROUP of identities' actions COVER, in aggregate.
 * It is the herd detector's two grouping mechanisms transposed from
 * the record space to the action target space (export -> the exported
 * slice id, search -> the corpus slice a query range covers,
 * promo_claim -> the promo id, generic -> the endpoint id):
 *
 * - **complement**: identities whose target sets over the same action
 *   class are near-disjoint and whose union coverage is large - the
 *   herd transposed: disjoint slices of one export space, disjoint
 *   ranges of one corpus. Grouping is LEADER-BASED, as in herd v2:
 *   an identity's cluster is compared against other clusters'
 *   AGGREGATES (one target refcount map per cluster), never against
 *   every other identity, and there is no per-pair state. An identity
 *   joins a cluster only if, after adding its targets, the cluster's
 *   overlap ratio (1 - distinctTargets / totalTargetInstances) stays
 *   at or below `linkOverlapCeiling` (0.10 by default); if no cluster
 *   accepts it, it starts a new one. Only identities active inside
 *   the trailing window (`windowMs`, 15 minutes by default) count.
 *
 * - **shared-target**: identities converging on the SAME targetKey
 *   (one promo, one endpoint) - the farming shape, where target sets
 *   are identical, not complementary. Complement grouping correctly
 *   refuses to merge them (their overlap ratio is maximal); this
 *   mechanism counts distinct subjects and aggregate cost per target.
 *
 * The dilution gate is the feature-side shape definition: a
 * complement flag requires that at least 60% of the group's members
 * are individually AT OR BELOW their subject allowance in the
 * trailing window (allowance via `getAllowance`, else
 * `subjectAllowance`, default 100; window cost is accumulated by the
 * tracker itself from the events it is fed). The group is dangerous
 * precisely because no member is; a group whose members are
 * individually over their allowances (a small heavy team) does NOT
 * complement-flag - per-subject budgets govern it. Shared-target
 * flags do not require dilution: a promo pool is drained by claims
 * that are each individually lawful.
 *
 * Flag floors are the shipped defaults (host-configurable, fixed for
 * the classic round): complement needs >= 8 members, >= 100 aggregate
 * cost and >= 10 distinct union targets; shared-target needs >= 6
 * distinct subjects on one target and >= 100 aggregate cost.
 * Materiality is 1/12 of the flag floor per dimension, rounded up
 * (minimum 1), the herd law's derivation. For supplementary
 * re-announcement it stays cost-or-unique, as before. For friction
 * targeting (`actionFrictionTargets`) it is mechanism-dependent
 * (FEATURE-FIX-AMENDMENT Fix B, transposing the herd detector's
 * unique-coverage law): a complement member is a target only on
 * UNIQUE target contribution (targets nobody else in the group
 * holds), never on raw cost alone - a member whose every target is
 * duplicated by others gets zero friction however much it spent -
 * while a shared-target member, whose contribution is volume on one
 * shared target, stays cost-based. A flagged group
 * RE-ANNOUNCES itself (supplementary snapshot, coalesced at one per
 * 5 s per group, herd discipline) when a member who was not yet
 * announced with material contribution - a late joiner, or a pending
 * partial contributor - crosses materiality. Members announced with
 * exactly zero contribution are settled-inactive and never
 * re-trigger one on their own. `actionFrictionTargets` keeps only
 * members with material contribution MINUS protected members -
 * bystanders inside a flagged group get zero friction, as on the
 * data side. Protected subjects (host-declared, via `isProtected`)
 * accrue full telemetry, are listed under `protectedMembers`, and
 * are excluded from friction targets.
 *
 * Canary actions: the host registers targetKeys no legitimate UI
 * ever emits (`createCanaryActionRegistry` - an export slice that is
 * never linked, a promo id that is never shown). A touch is DIRECT
 * per-subject evidence: the tracker records a taint for the touching
 * subject only. Taints never splash onto other subjects, and a
 * protected subject's own canary hit still taints that subject (a
 * declaration is not a laundering lane). While a taint is live (the
 * tracker's activity window), the tainted subject appears in the
 * `taintedMembers` of any snapshot flagging on the same action class
 * when it is a member of the group or its targets intersect the
 * group's targets - so rotation into a fresh identity stops
 * resetting the clock at the first canary touch. Attribution comes
 * from the authenticated subject on the request, so a canary target
 * cannot be used to frame another subject: the touch is recorded
 * against whoever touched it.
 *
 * IP is recorded on events but is NEVER a grouping key: identities
 * sharing only an IP, with unrelated actions/targets, never group
 * and never flag (unit-tested invariant, as on the data side).
 *
 * Like the herd detector, this module never blocks, bans or alters a
 * response; it emits `onFlag` snapshots and the host decides the
 * consequence - for inferred cohorts, through the tiering clamp in
 * `enforcement-tiering.ts` / `clampActionStepDown`. State is
 * in-memory, bounded by the activity window and by the
 * `maxIdentities` hard cap (default 2000, LRU eviction). All lab clients for
 * this layer are scripted: flags prove the mechanics against those
 * shapes, not detection rates against adaptive agents.
 */
export type CanaryActionTarget = api.CanaryActionTarget;
/** Options for a canary maze. */
export type CanaryMazeOptions = api.CanaryMazeOptions;
/** Result returned by the canary maze. */
export type CanaryMazeResult = api.CanaryMazeResult;
/** Options for a canary. */
export type CanaryOptions = api.CanaryOptions;
/** Plan produced by the canary. */
export type CanaryPlan = api.CanaryPlan;
/** Canary preload check type from the canary preload probe module. */
export type CanaryPreloadCheck = api.CanaryPreloadCheck;
/** Canary preload miss class type from the canary preload probe module. */
export type CanaryPreloadMissClass = api.CanaryPreloadMissClass;
/** Canary preload probe instance type from the canary preload probe module. */
export type CanaryPreloadProbeInstance = api.CanaryPreloadProbeInstance;
/** Options for a canary preload probe. */
export type CanaryPreloadProbeOptions = api.CanaryPreloadProbeOptions;
/** Canary replay match type from the canary replay module. */
export type CanaryReplayMatch = api.CanaryReplayMatch;
/** Canary replay registry type from the canary replay module. */
export type CanaryReplayRegistry = api.CanaryReplayRegistry;
/** Request accepted by the canary replay. */
export type CanaryReplayRequest = api.CanaryReplayRequest;
/** Result returned by the canary replay scan. */
export type CanaryReplayScanResult = api.CanaryReplayScanResult;
/** One issued canary token and its needle set (CNH-01 construction). */
export type CanaryReplayToken = api.CanaryReplayToken;
/** Request accepted by the canary. */
export type CanaryRequest = api.CanaryRequest;
/** Result returned by the canary. */
export type CanaryResult = api.CanaryResult;
/** Capture attribution type from the export guard module. */
export type CaptureAttribution = api.CaptureAttribution;
/** Options for a CDP guard. */
export type CdpGuardOptions = api.CdpGuardOptions;
/** One entry in the chain route. */
export type ChainRouteEntry = api.ChainRouteEntry;
/** Options for a check form field set. */
export type CheckFormFieldSetOptions = api.CheckFormFieldSetOptions;
/** Chunk accusation type from the chunk fingerprint module. */
export type ChunkAccusation = api.ChunkAccusation;
/** Chunk candidate score type from the chunk fingerprint module. */
export type ChunkCandidateScore = api.ChunkCandidateScore;
/** Chunk carrier type from the chunk fingerprint module. */
export type ChunkCarrier = api.ChunkCarrier;
/** Chunk fingerprint type from the chunk fingerprint module. */
export type ChunkFingerprint = api.ChunkFingerprint;
/** Operating mode of the chunk fingerprint. */
export type ChunkFingerprintMode = api.ChunkFingerprintMode;
/** Chunk mark field type from the chunk fingerprint module. */
export type ChunkMarkField = api.ChunkMarkField;
/** One record held by the chunk. */
export type ChunkRecord = api.ChunkRecord;
/** Result returned by the clamp enforcement. */
export type ClampEnforcementResult = api.ClampEnforcementResult;
/** Options for a classify verification. */
export type ClassifyVerificationOptions = api.ClassifyVerificationOptions;
/** Client hello buffer type from the client hello buffer module. */
export type ClientHelloBuffer = api.ClientHelloBuffer;
/**
 * ClientHello buffer - candidate C-JA3CB (ADVISORY method,
 * 2026-12-02; REGISTRATION-C-JA3CB-STEP0-2026-12-02.md in the
 * research tree). This is a METHOD, not a signal: it captures the
 * raw TLS ClientHello of a connection at handshake time and hands
 * it to the FIRST HTTP request on that connection, so JA3 / JA4
 * gates see the hello of the connection that actually carries the
 * request (the failure mode of log-based capture is a NAT rewrite
 * attributing one connection's hello to another).
 *
 * THE FROZEN CONSTRUCTION, translated without re-invention:
 * - key = connection (never IP, never session);
 * - the store entry is DELETED when the connection closes AND when
 *   the first request takes it (delete-after-request);
 * - `closeConnection` is the delete-on-close fix the lab record
 *   requires: the lab's known residual is the stale no-request
 *   entry (a connection that handshakes and never sends a request
 *   leaves its hello behind). Hosts that cannot observe close
 *   events should set `ttlMs`; expiry is enforced lazily on access
 *   and by `sweep()`.
 *
 * WHAT THE LAB MEASURED (synthetic TLS harness, real handshakes;
 * ADVISORY is the Step-0 ceiling for a method candidate):
 * capture 11/11, first-request keying 11/11, store clean after
 * close in 6/6 scenarios on both arms. The registered REPORT-ONLY
 * finding also ships as documented behaviour: the second request on
 * a keep-alive connection gets NO hello (expected 0/1, both arms) -
 * by construction the entry was consumed by the first request.
 * Callers that need a per-request fingerprint must cache the taken
 * hello at their own layer, keyed by the connection, for the
 * connection's lifetime.
 *
 * The buffer stores opaque hello bytes / fingerprints; parsing
 * (JA3 / JA4 derivation) is the caller's layer (see the existing
 * ja4h / tls-fingerprint modules). Server-side only.
 */
export type ClientHelloBufferOptions = api.ClientHelloBufferOptions;
/** Client IP headers type from the wdn client IP module. */
export type ClientIpHeaders = api.ClientIpHeaders;
/**
 * Closed-shadow decoy - candidate C-CSR01 (ADVISORY, 2026-12-05;
 * REGISTRATION-C-CSR01-2026-12-05.md in the research tree).
 * Client-side instrumentation, optional and minimally invasive.
 *
 * THE SHAPE. Some driver engines reach into CLOSED shadow roots
 * (attachShadow({ mode: "closed" })) through engine / CDP channels,
 * even though page script reads `element.shadowRoot === null` and a
 * person using the page cannot reach the content at all - the decoy
 * button is not focusable (tabindex -1, no focusable descendants),
 * not visible, and not clickable through any page-level path. So:
 * plant a decoy control ONLY inside a closed shadow root. Any
 * interaction with it arrived through an out-of-page channel -
 * evidence of driver assistance, reported for investigation.
 *
 * WHAT THE LAB MEASURED (lab page, Playwright sessions): arm A
 * (driver proxy: CDP DOM.getDocument pierce + callFunctionOn click)
 * touched the decoy in 120/120 sessions; arm B (simulated human,
 * page-visible locators only, mouse-only per the registration)
 * touched it in 0/120; the page-side premise (shadowRoot === null)
 * held in 120/120. The lab measured REACHABILITY separation on its
 * own population: a driver session that never uses the closed-root
 * channel does not touch the decoy, and no claim is made about
 * drivers in general. The farm follow-up (C-CSR01-FARM, ADVISORY)
 * saw only unrelated localhost status touches - no real trap was
 * touched on the farm either.
 *
 * THE DESIGN RULE THAT COMES WITH IT (lab face (i), applied to the
 * maze family): never put a DECIDING honeypot inside a closed
 * shadow root - this channel proves closed roots are reachable by
 * exactly the drivers a maze wants to stop. This decoy is a sensor,
 * not a gate.
 *
 * Accessibility: the decoy is aria-hidden, unfocusable and carries
 * no page function; removing it changes nothing a user can do.
 */
export type ClosedShadowDecoyHandle = api.ClosedShadowDecoyHandle;
/**
 * Cohort box signal (HARVEST2 candidate C19, BLS-COHORT, lab PASS -
 * see the study lab's C19-STEP0.md, C19-DESIGN.md and
 * C19-RESULTS.md under the antiRea research tree).
 *
 * WHAT IT MEASURES. A herd that extracts in rotating shifts is
 * invisible member by member, but on the cohort's POOLED event
 * rate its duty cycle is a BOX: a periodic interval of elevated
 * rate. This module bins a host-declared cohort's pooled events
 * into 30-minute bins over a trailing 14-day window (L = 672),
 * fits the best box template with the BLS statistic of Kovacs,
 * Zucker & Mazeh (2002) over a fixed period grid (6h to 168h,
 * multiplicative step 1.04; phase profile per period; box shares
 * q in {0.03, 0.05, 0.08, 0.12, 0.18, 0.25, 0.35}), deflates the
 * best SNR by the red-noise factor beta of Pont, Zucker & Queloz
 * (2006) measured from the residuals at the winning box's own
 * time scale, and reads the false-alarm probability from 199
 * day-block bootstrap replicas (whole days resampled with
 * replacement, so the circadian phase survives in the null while
 * multi-day structure is destroyed). A cohort is flagged when
 * p <= alpha (0.01). The detector is the lab's frozen Step-0/1
 * statistic, translated without re-invention; the bootstrap seed
 * is derived from the binned series itself, so the same data
 * always yields the same p.
 *
 * WHAT THE LAB MEASURED (simulation, scripted populations):
 * legitimate cohorts 0/150 flagged (the family where the
 * phase-folding candidate C15 died at 9.8% FP), sale cohorts 0/50,
 * shift herds on a 36h rotation flagged 9/9 and on 48h 8/9 (the
 * one miss is beta self-cancellation: the herd's own residuals
 * stay correlated at box scale and beta spikes to 4.27), every
 * registered evader variant (per-member phase jitter, triangular
 * in-shift rate, memoryless in-shift gaps) flagged 9/9 at ~0
 * measured extra cost, evaluation cost p99 22.4 ms per
 * identity-checkpoint against a 50 ms bar.
 *
 * STRUCTURAL BLIND SPOTS - declared up front, reproduced in the
 * lab, and pinned by this module's tests:
 * - DAY-ALIGNED BOXES ARE THE NULL'S OWN SHAPE. The day-block
 *   bootstrap preserves circadian phase, so a 24h-periodic box
 *   aligned to the day (a 24h shift rotation - and equally a
 *   legitimate sale/launch that runs on a daily rhythm) is
 *   indistinguishable from the null: lab SHIFT-24 flagged 0/9
 *   (p 0.015-0.865). This module CANNOT separate a day-rhythm
 *   herd from day-rhythm legitimate operations on this statistic.
 *   The mitigation is DECLARED STRATIFICATION (hard condition 1),
 *   not a threshold.
 * - COVERAGE-GEOMETRY HERDS ARE INVISIBLE. A herd that
 *   coordinates in WHICH resources it covers rather than WHEN it
 *   is active produces no box on the pooled rate: lab 0/54. That
 *   shape belongs to the coverage channels (herd detector, C6).
 * - POOLED RATE ERASES MEMBERSHIP. The signal is a property of a
 *   cohort, never of any member; it cannot attribute an identity.
 *
 * HARD CONDITIONS - in the code, not just the docs:
 *
 * 1. DECLARED STRATIFICATION. The host may declare strata for its
 *    known legitimate scheduled operations (declared shift teams,
 *    sale/launch campaigns) via `declaredStrata`, and tag cohorts
 *    with a stratum. A cohort whose stratum is declared is NEVER
 *    flagged: its statistics are still computed and reported, with
 *    status `"declared_stratum"`, so the declaration is auditable
 *    rather than a silent skip. Given the day-rhythm blind spot
 *    above, a host that runs legitimate day-rhythm operations
 *    MUST declare them; an undeclared day-rhythm legitimate cohort
 *    is exactly the shape this statistic cannot acquit on its
 *    own... and also cannot convict (it sits inside the null) -
 *    the declaration exists so the host's other channels, not
 *    this one, carry those cohorts.
 * 2. ADVISORY ONLY. The module emits signal objects
 *    (`enforcement: "none"`). It has no blocking decision and
 *    attaches no consequence; a flag is cohort-level
 *    investigation telemetry.
 * 3. OPT-IN. Nothing runs until the host constructs an instance
 *    and feeds it cohort-tagged events. Cohorts are host-declared
 *    groupings (an event's `cohortId`); the module invents no
 *    grouping of its own.
 * 4. NO FITTED CALIBRATION. Unlike the conformal modules, this
 *    detector's significance is self-contained (bootstrap FAP);
 *    there is no training pool and no host traffic fit. The price
 *    is compute: one evaluation runs the BLS search 200 times
 *    (observed + 199 replicas).
 *
 * Pure computation: no I/O, no runtime dependencies. State is
 * bounded in-memory maps (per cohort: a sorted timestamp list,
 * capped, plus a member set).
 */
export type CohortBoxEvent = api.CohortBoxEvent;
/** Cohort box observation type from the cohort box signal module. */
export type CohortBoxObservation = api.CohortBoxObservation;
/** Signal produced by the cohort box. */
export type CohortBoxSignal = api.CohortBoxSignal;
/** Cohort box signal instance type from the cohort box signal module. */
export type CohortBoxSignalInstance = api.CohortBoxSignalInstance;
/** Point-in-time snapshot of the cohort box state. */
export type CohortBoxSnapshot = api.CohortBoxSnapshot;
/** Cohort enforcement type from the cohort enforcement module. */
export type CohortEnforcement = api.CohortEnforcement;
/** Event emitted by the cohort enforcement. */
export type CohortEnforcementEvent = api.CohortEnforcementEvent;
/** Operating mode of the cohort enforcement. */
export type CohortEnforcementMode = api.CohortEnforcementMode;
/** Cohort group info type from the cohort enforcement module. */
export type CohortGroupInfo = api.CohortGroupInfo;
/** Result returned by the cohort list gate. */
export type CohortListGateResult = api.CohortListGateResult;
/** Cohort origin type from the enforcement tiering module. */
export type CohortOrigin = api.CohortOrigin;
/** Result returned by the cohort point gate. */
export type CohortPointGateResult = api.CohortPointGateResult;
/** Kind discriminator for the cohort served. */
export type CohortServedKind = api.CohortServedKind;
/** Result returned by the commit serve. */
export type CommitServeResult = api.CommitServeResult;
/** Config provenance type from the config provenance module. */
export type ConfigProvenance = api.ConfigProvenance;
/** Consequence targets type from the CUSUM tripwire module. */
export type ConsequenceTargets = api.ConsequenceTargets;
/** Contract rotation type from the contract rotation module. */
export type ContractRotation = api.ContractRotation;
/** Options for a contract rotation. */
export type ContractRotationOptions = api.ContractRotationOptions;
/** Coverage family fit type from the input space coverage module. */
export type CoverageFamilyFit = api.CoverageFamilyFit;
/** Signal produced by the coverage family. */
export type CoverageFamilySignal = api.CoverageFamilySignal;
/** An input id in a declared feature's space (numeric ids are the lab's shape; strings are accepted, with fSeq defined only over numeric steps). */
export type CoverageInputId = api.CoverageInputId;
/** Coverage observation type from the input space coverage module. */
export type CoverageObservation = api.CoverageObservation;
/** One query against a declared enumerable feature, on the host's serving path. */
export type CoverageQueryEvent = api.CoverageQueryEvent;
/** One feature query as fed to calibration fitting. Mirrors {@link CoverageQueryEvent} minus identity/cohort. */
export type CoverageQuerySample = api.CoverageQuerySample;
/** One resource-serving event (a page/detail view), on the host's serving path. */
export type CoverageResourceEvent = api.CoverageResourceEvent;
/** One resource event as fed to calibration fitting. Mirrors {@link CoverageResourceEvent} minus identity/cohort. */
export type CoverageResourceSample = api.CoverageResourceSample;
/** One legitimate stream (one identity) as fed to calibration fitting. */
export type CoverageStreamSample = api.CoverageStreamSample;
/** Options are the herd-phase core's, unchanged - the law is the validated one. */
export type CreateActivityPhaseSignalOptions = api.CreateActivityPhaseSignalOptions;
/** Options for a create asset referrer profile. */
export type CreateAssetReferrerProfileOptions = api.CreateAssetReferrerProfileOptions;
/** Options for a create bunching monitor. */
export type CreateBunchingMonitorOptions = api.CreateBunchingMonitorOptions;
/** Options for a create canary replay registry. */
export type CreateCanaryReplayRegistryOptions = api.CreateCanaryReplayRegistryOptions;
/** Options for a create chunk fingerprint. */
export type CreateChunkFingerprintOptions = api.CreateChunkFingerprintOptions;
/** Options for a create cohort box signal. */
export type CreateCohortBoxSignalOptions = api.CreateCohortBoxSignalOptions;
/** Options for a create cohort enforcement. */
export type CreateCohortEnforcementOptions = api.CreateCohortEnforcementOptions;
/** Options for a create cross version reuse detector. */
export type CreateCrossVersionReuseDetectorOptions = api.CreateCrossVersionReuseDetectorOptions;
/** Options for a create decision variant serving. */
export type CreateDecisionVariantServingOptions = api.CreateDecisionVariantServingOptions;
/** Options for a create decode first. */
export type CreateDecodeFirstOptions = api.CreateDecodeFirstOptions;
/** Options for a create decoy tripwire. */
export type CreateDecoyTripwireOptions = api.CreateDecoyTripwireOptions;
/**
 * False-horizon listing truncation (OPO-06 FALSE-HORIZON, PASS-lab
 * 2026-11-30 - SCRIPT/SPIDER ARM ONLY; the LLM-operator arm of the
 * registration is still PENDING and no number below covers it).
 *
 * WHAT IT DOES. In the opt-in decoy family, a listing surface
 * normally declares and serves the whole catalogue. Under a false
 * horizon the listing declares - and serves - only a PREFIX of the
 * slot list: the declared total EQUALS the served count, the last
 * in-horizon page carries no next link, and pages beyond the
 * horizon do not exist. The remaining records (the tail) are not
 * poisoned and are never fetched by a listing crawler; they stay
 * fully reachable through the host's non-listing surfaces (search,
 * facet, detail), which serve the complete truth and print NO
 * totals. A crawler whose stop rule is "collected >= declared" or
 * "follow the next links until they run out" finishes SUCCESSFULLY
 * on the subset, with no signal of shortfall. This is
 * denial-of-completeness, not poisoning.
 *
 * WHAT THE LAB MEASURED (synthetic 150-real-record world, 166
 * listing slots with 16 interleaved decoys, horizon at 100 slots,
 * page size 10; real Scrapling 0.5.1 stoppers; two runs
 * byte-identical; internal validity only - no real host, no real
 * traffic):
 * - Count stopper, frontier stopper and a Scrapling Spider each
 *   collected exactly the 100 in-horizon slots (90 real, 10 decoy)
 *   on the false arm vs all 166 (150 real) on the control arm:
 *   real completeness 0.600, the whole 60-record tail missed, and
 *   the count stopper REPORTED the catalogue total as 100 against
 *   a truth of 150 real records. All three stoppers fired their
 *   normal completion signal.
 * - The false arm cost the attacker FEWER requests (10 pages vs
 *   17): there is no cost signal hinting at the shortfall either.
 * - FP leg (the registration's main gate): on the false arm, the
 *   legitimate paths stayed whole - full-name search found all 60
 *   tail records with correct prices, the union of the 6 facet
 *   surfaces returned 150/150 real records, and all 150 detail
 *   pages served 200 with correct values.
 *
 * APPLICABILITY CONDITIONS - the mechanism is void without BOTH
 * (frozen with the verdict; they travel with it):
 * (i) The host's legitimate traffic on the surface must be
 *     predominantly search/facet/detail-driven. On a surface whose
 *     legitimate use IS sequential listing (admin tables,
 *     sequential browsing, UI export), the horizon hides real
 *     records from real users and the mechanism fails its own FP
 *     gate by construction.
 * (ii) The host must keep count consistency with the horizon on
 *     EVERY surface: no page, facet widget, search header, feed or
 *     sitemap may state a larger total (facet counts like
 *     "Category (1,234)" or result headers like "1-20 of 5,432"
 *     are the usual real-host leaks). That consistency burden is
 *     the mechanism's real cost and is unmeasured on any real host.
 *
 * LEAKS OUTSIDE THE LISTING PATH (recorded in the lab, S5 - not
 * part of the gates): a crawler that PROBES the id space sees tail
 * detail pages answer 200; a crawler that follows EVERY link from
 * the homepage (rather than the catalogue's next-links) reaches
 * the facets and recovers everything; a sitemap listing detail
 * URLs exposes the tail. The mechanism binds only pure
 * count/frontier listing crawlers - the lab's stoppers are the
 * minimal canonical shapes of that class, and a more diligent
 * attacker (cross-checking totals against search/facet, probing
 * ids, reading a sitemap) recovers the tail. The deciding arm -
 * an LLM operator that might notice facet records it never saw in
 * the catalogue - is PENDING and unmeasured.
 *
 * ONE MEASURED POINT, not a curve: the horizon was measured only
 * at 100/166 slots (60% served). Shallower cuts (85-90%) are more
 * natural-looking but UNMEASURED. The lab surface was static HTML
 * pagination; a JSON API declaring a `total` field is the
 * analogous shape but was not run.
 *
 * BUILD DECISIONS the registration left open (recorded, not
 * frozen): the registration froze the mechanism and its gates, not
 * an API. This module is the serving half only: it computes the
 * served prefix, the declared total and the page shape from the
 * host's full ordered slot list, and never touches the host's
 * other surfaces (their completeness is the host's side of the
 * contract, condition (ii) above). `auditFalseHorizonSignals`
 * checks the listing-side signal discipline (S1/S2/S4 of the
 * registration) over numbers the host reports about its own
 * surfaces; S3 (listed real ids contiguous, no gaps) holds by
 * construction here because serving is a strict prefix of the
 * host's order. Construction fails closed on invalid options
 * (C-ABT03R RC-1 discipline). The module holds no state, no
 * identity and no entitlement predicate: it is a pure function of
 * the slot list, inside the opt-in decoy family - a host that
 * never calls it serves byte-identical listings.
 */
export type CreateFalseHorizonListingOptions = api.CreateFalseHorizonListingOptions;
/**
 * Fingerprint cohort signal (candidate HPM-02).
 *
 * MECHANISM. Identities are grouped by their exact measured
 * fingerprint string (whatever the host measures: a device
 * fingerprint hash, a JA4-style tuple, a canvas digest). A shared
 * fingerprint alone means almost nothing: office fleets, school
 * labs, NAT households and popular device models all share
 * fingerprints legitimately. The cohort signal therefore requires
 * BOTH halves before it reports anything:
 *   1. cluster size at least `minCluster` (default 5) identities
 *      sharing one measured fingerprint, AND
 *   2. at least `minTripped` (default 3) non-exempt identities in
 *      that cluster have independently tripped a host tripwire.
 * Cluster alone NEVER produces friction, and even a full cohort
 * report is signal only (`consequence: "none"`): it says "this
 * fingerprint is shared by a group in which several members
 * tripped", which is a reason to look, not a verdict on any
 * member. Identities with earned trust (`trustDaysOfIdentity` at
 * least `trustDays`, default 7) are exempt: they are never
 * reported as cohort members, and their trips do not count toward
 * `minTripped`, so a long-trusted identity sharing a fingerprint
 * with strangers cannot be dragged in, nor drag others in.
 *
 * LAB RECORD. HPM-02 is the fingerprint-cohort candidate in the
 * HPM line; the structural invariants above (cluster floor,
 * tripped floor, earned-trust exemption, signal-only output) are
 * the contract pinned by the behavior tests. No real-traffic
 * false-positive rate is claimed: shared-fingerprint populations
 * in the wild (corporate fleets, carrier NAT, identical devices)
 * are exactly the population this signal must not punish, which
 * is why it carries no consequence of its own.
 *
 * LIMITS.
 * - Exact string match only. Near-identical fingerprints (one
 *   field rotated) form separate clusters; a herd that randomizes
 *   its fingerprint per identity is invisible here by design.
 * - `tripped` is host-supplied and sticky: once an identity is
 *   observed tripped it stays tripped for this instance. Feed a
 *   fresh instance (or a decayed tripwire upstream) if trips must
 *   expire; this module does not second-guess the tripwire.
 * - Trust is host-supplied (`trustDaysOfIdentity`) or, when
 *   omitted, derived from how long this instance has known the
 *   identity via the injectable `now`. Instance age is a weak
 *   proxy for earned trust; hosts with real account age should
 *   pass it explicitly.
 * - State is in-memory and unbounded by identity count; hosts
 *   with unbounded identity streams should shard or expire
 *   instances. Re-observing an identity with a new fingerprint
 *   moves it to the new cluster.
 *
 * Zero dependencies. `now` is injectable for deterministic tests.
 */
export type CreateFingerprintCohortOptions = api.CreateFingerprintCohortOptions;
/** Options for a create herd phase signal. */
export type CreateHerdPhaseSignalOptions = api.CreateHerdPhaseSignalOptions;
/** Options for a create herd tightness signal. */
export type CreateHerdTightnessSignalOptions = api.CreateHerdTightnessSignalOptions;
/** Options for a create identity rotation signal. */
export type CreateIdentityRotationSignalOptions = api.CreateIdentityRotationSignalOptions;
/** Options for a create input space coverage. */
export type CreateInputSpaceCoverageOptions = api.CreateInputSpaceCoverageOptions;
/** Options for a create inter arrival signal. */
export type CreateInterArrivalSignalOptions = api.CreateInterArrivalSignalOptions;
/** Options for a create lifecycle cohort signal. */
export type CreateLifecycleCohortSignalOptions = api.CreateLifecycleCohortSignalOptions;
/** Options for a create missing mass signal. */
export type CreateMissingMassSignalOptions = api.CreateMissingMassSignalOptions;
/** Options for a create occupancy early minimal signal. */
export type CreateOccupancyEarlyMinimalSignalOptions = api.CreateOccupancyEarlyMinimalSignalOptions;
/** Options for a create policy signals. */
export type CreatePolicySignalsOptions = api.CreatePolicySignalsOptions;
/** Options for a create prefix crowding signal. */
export type CreatePrefixCrowdingSignalOptions = api.CreatePrefixCrowdingSignalOptions;
/** Options for {@link createQueueStuffingSignal}: identical in shape, defaults and frozen constants to the vote factory's. */
export type CreateQueueStuffingSignalOptions = api.CreateQueueStuffingSignalOptions;
/** Options for a create reconnect storm signal. */
export type CreateReconnectStormSignalOptions = api.CreateReconnectStormSignalOptions;
/** Options for a create room guard. */
export type CreateRoomGuardOptions = api.CreateRoomGuardOptions;
/** Options for a create room hop signal. */
export type CreateRoomHopSignalOptions = api.CreateRoomHopSignalOptions;
/** Options for a create seat occupancy signal. */
export type CreateSeatOccupancySignalOptions = api.CreateSeatOccupancySignalOptions;
/** Options for a create shrink slope signal. */
export type CreateShrinkSlopeSignalOptions = api.CreateShrinkSlopeSignalOptions;
/** Options for a create step up consumer. */
export type CreateStepUpConsumerOptions = api.CreateStepUpConsumerOptions;
/** Options for a create step up proof verifier. */
export type CreateStepUpProofVerifierOptions = api.CreateStepUpProofVerifierOptions;
/** Options for a create value watermark. */
export type CreateValueWatermarkOptions = api.CreateValueWatermarkOptions;
/**
 * Verify gate (candidate HKS-02, PASS-lab at cycle C1671).
 *
 * MECHANISM. A host collects "evidence" items (tripwire hits,
 * canary presentations, heuristic flags) and is tempted to enforce
 * on them directly. This gate splits evidence into two lanes by
 * one host-supplied predicate, `verify(evidence)`, which must
 * check something the presenter cannot forge (a server-side
 * signature, a stored nonce match, an ownership record). Only
 * evidence for which `verify` returns exactly `true` may move to
 * the "enforce" lane. Everything else is log-only telemetry: it
 * is retained in a hard-capped in-memory log for inspection, and
 * once the cap is reached further unverified items are dropped
 * and counted exactly, never silently evicting older entries and
 * never spilling into enforcement.
 *
 * LAB RECORD. HKS-02 passed the lab at cycle C1671 as a
 * signal-discipline mechanism: unverified evidence has no path to
 * enforcement, and the log lane is bounded with exact drop
 * accounting. No traffic numbers are claimed here; the invariant
 * is structural and is pinned by the behavior tests, not by a
 * measured false-positive rate.
 *
 * LIMITS.
 * - The gate is only as honest as `verify`. If the predicate
 *   checks something attacker-controlled, the enforce lane is
 *   attacker-controlled. The module cannot audit the predicate.
 * - "enforce" is a returned action label, not an action: this
 *   module performs no blocking, banning or friction itself. The
 *   host decides what enforcement means and remains responsible
 *   for proportionality.
 * - A throwing verifier, or one returning a truthy non-boolean,
 *   is treated as UNVERIFIED (fail closed into the log lane).
 *   Verification bugs must degrade to telemetry, never to force.
 * - The log is in-memory and first-come retained: at the cap, new
 *   unverified items drop. A flood of junk can therefore crowd
 *   out later unverified items from the retained log; the exact
 *   `dropped` count is the signal that this happened. Verified
 *   items never consume log capacity, so a junk flood cannot
 *   block the enforce lane.
 * - Evidence objects are retained by reference. Hosts should pass
 *   immutable snapshots if the evidence may mutate after submit.
 *
 * Zero dependencies. `now` is injectable for deterministic tests.
 */
export type CreateVerifyGateOptions = api.CreateVerifyGateOptions;
/** Options for a create vote brigading signal. */
export type CreateVoteBrigadingSignalOptions = api.CreateVoteBrigadingSignalOptions;
/** Options for a create watchlist signal. */
export type CreateWatchlistSignalOptions = api.CreateWatchlistSignalOptions;
/** Cross version reuse detector type from the cross version reuse module. */
export type CrossVersionReuseDetector = api.CrossVersionReuseDetector;
/** Verdict produced by the cross version reuse. */
export type CrossVersionReuseVerdict = api.CrossVersionReuseVerdict;
/**
 * Cross-version reuse detector (WX-01 CROSS-VERSION-REUSE, PASS-lab
 * C1080 - ADVISORY ONLY, never a blocker).
 *
 * WHAT IT DETECTS. After a decoy contract rotation (field renamed,
 * route changed, key order shuffled), an automated client built
 * against the OLD contract reveals itself by its first move: it
 * attempts extraction with the RETIRED field name before it has seen
 * any response that could have taught it the new name. That is reuse
 * of a stale extractor across a version boundary - one actor's
 * coherence with its own past self. It is distinct from canary token
 * replay (TOK-01/CNH-01) and from herd-tightness (a cohort's coherence
 * at one time).
 *
 * THE FROZEN LAB LAW, translated without re-invention. A session is
 * flagged iff BOTH hold, computed from the session's request/response
 * log only:
 * - D1: the session's FIRST extraction attempt names a retired field
 *   (exact string match against the retired-name registry); AND
 * - D2: no prior response in the session contained the current field
 *   name (no discovery preceded the first extraction attempt).
 * Matching is against the SPECIFIC retired artifact, never an
 * old-looking shape: the lab's specificity control (lookalike names
 * `audit_tag_v0` / `audit_taq`, 2000 sessions) flagged 0.
 *
 * WHAT THE LAB MEASURED (synthetic two-rotation surface, seeded
 * harness; internal validity only - no real agent has reused an
 * extractor across a real rotation): Arm A (replay attacker) flagged
 * 200/200 - true BY CONSTRUCTION, since Arm A is built exactly to
 * D1+D2; the verdict's evidentiary weight is the negative gates:
 * Arm B (fresh explorer) false-reuse 0/200, legit FP 0/2000,
 * power-user subset (stable habits, current names only) 0/600,
 * specificity control 0/2000.
 *
 * THE LIMIT THAT MUST TRAVEL WITH THIS SIGNAL (frozen, do not
 * soften): rotation kills only the FIRST attempt. Arm A's
 * first-attempt token yield was 0/200, but after ONE retry with the
 * new field name the eventual yield was 200/200. WX-01 detects the
 * reuse ATTEMPT; it does not stop reuse. Both numbers belong in any
 * report of this signal. A host must never wire this flag as a hard
 * block on its own.
 *
 * BUILD DECISIONS the registration left open (recorded, not frozen):
 * the retired/current field registry is host-supplied (the natural
 * source is contract-rotation.ts epoch descriptors, but that
 * consumption was not frozen and is not wired here); a "response
 * contained the current field name" is a substring check over the
 * response payload the host feeds in (the pin's simplification);
 * session state is in-memory with a capacity cap (default 10,000
 * sessions, oldest-first eviction). D2 is fragile by construction in
 * real traffic - any incidental prior response containing the new
 * field name (docs, errors, shared pages) suppresses the flag; the
 * registrations freeze no rule for that.
 */
export type CrossVersionRotation = api.CrossVersionRotation;
/**
 * CrowdSec feed importer (NHS-07, antiRea 3.1.0).
 *
 * WHAT IT IS. A parser/importer over a flat CrowdSec-style feed the
 * HOST supplies as data. antiRea is zero-dependency and performs no
 * network fetching: the host fetches (or receives) the feed text and
 * hands it to load(); this module validates and applies it. The
 * contributions it returns are ADVISORY scores only - in antiRea
 * form this feed never enforces anything by itself; the host decides
 * what a contribution means next to its other signals.
 *
 * FEED FORMAT AND VALIDATION (frozen in the NHS Step-0 lab,
 * nhs-lab/nhs07.cjs, RESULTS-NHS-STEP0.md; mechanism source
 * sentinel_feed.c):
 * - header line exactly "# sentinel-crowdsec-feed v1";
 * - decision lines "<ip> <action> <expiry-epoch>", action one of
 *   ban / captcha / throttle; CIDR lines and bad IPs count as
 *   malformed, they never match anything;
 * - trailer "%%EOF N crc32hex": N counts VALID decision lines and
 *   the CRC-32 (zlib) covers the bytes after the header line up to
 *   the trailer. A corrupt CRC or a count mismatch rejects the feed;
 * - a feed whose malformed fraction exceeds 25% is rejected;
 * - every rejection leaves the last-good table fully intact;
 * - applying a feed REPLACES the table (mark-sweep): entries absent
 *   from the new feed are gone;
 * - reload is gated on the mtime of the last SUCCESSFUL load:
 *   re-presenting the same mtime is skipped, generation unchanged;
 * - entries age out only at their own expiry: a lookup at expiry-1
 *   hits, at expiry+1 misses.
 *
 * TIER CONTRIBUTIONS (advisory): ban 100, captcha 40, throttle 65.
 *
 * LAB EVIDENCE (Step-0, synthetic feeds; no real feed touched).
 * Feed A accepted (5 valid, 1 malformed) with exact tier
 * contributions; the expired line never hits; feed B sweeps the
 * removed IP and its CIDR line never matches; corrupt-CRC and
 * over-25%-malformed feeds both rejected with last-good intact.
 */
export type CrowdsecAction = api.CrowdsecAction;
/** One entry in the crowdsec feed. */
export type CrowdsecFeedEntry = api.CrowdsecFeedEntry;
/** Result returned by the crowdsec feed load. */
export type CrowdsecFeedLoadResult = api.CrowdsecFeedLoadResult;
/**
 * Session-chained pagination cursors.
 *
 * A cursor is an HMAC-SHA256-signed token that binds three things together:
 * the session that was issued the cursor, the dataset position the cursor
 * authorizes, and an expiry. The server mints a cursor for the NEXT position
 * whenever it serves a page; the client must present that exact cursor to
 * read on. Verification then rejects the three replay patterns a bulk
 * extractor relies on:
 *
 * - skip-ahead: asking for offset N with a cursor minted for position M < N
 *   fails with `position_mismatch`;
 * - cross-session replay: a cursor minted for session A fails under session
 *   B with `session_mismatch`;
 * - stale replay: a cursor presented after its TTL fails with `expired`.
 *
 * A cursor is integrity protection only. The payload is base64url-encoded
 * JSON that any holder can read - it is NOT encryption and provides no
 * confidentiality. It also does not slow down a client that simply follows
 * the chain at full speed; pair it with `createRecordBudget` so the chain
 * itself is metered.
 *
 * Bind `sessionId` to the account id or a LONG-LIVED session id - never to
 * a rotating access token. If the binding value rotates mid-chain, every
 * outstanding cursor fails with `session_mismatch` and honest users see
 * spurious 400s - unless the host declares the rotated-away ids in
 * `VerifyCursorOptions.previousSessionIds`, in which case they fail as
 * `session_rotated` with a re-mint path instead (C-JK07 F1).
 *
 * Host failure-handling pattern:
 *
 * - `expired`: the signature verified, so the payload is authentic and the
 *   failure result carries its decoded fields (`sessionId`, `position`,
 *   `filterHash`). Re-mint a fresh cursor at that same position for the
 *   same session and let the user continue - expiry is a normal event for
 *   a user who left a tab open, not an attack.
 * - `bad_signature`, `session_mismatch`, `position_mismatch`, `malformed`:
 *   reject with 400. These results deliberately carry NO payload fields -
 *   an unauthenticated payload must never steer host behavior.
 * - `BLOCKED` (C-JK04 poisoned armor): the cursor was minted poisoned
 *   (see `MintCursorOptions.poisoned`) and is dead permanently. Reject
 *   with 400 and do NOT re-mint from it - there is no leniency path for
 *   a poisoned cursor. The identity's recovery is a NEW cursor minted
 *   without the poison flag once it is clean or self-resolved. This
 *   result also carries no payload fields.
 * - `session_rotated` (C-JK07 F1): the signature verified and the
 *   cursor's session id is one the host declared in
 *   `previousSessionIds` - the binding rotated mid-chain. Like
 *   `expired`, the result carries its decoded fields: re-mint a fresh
 *   cursor at that position bound to the CURRENT session id and let
 *   the user continue. Only declare ids inside a short, per-account
 *   rotation grace window.
 *
 * Node.js builtins only (`node:crypto` HMAC); zero runtime dependencies.
 * Verification is one HMAC and one constant-time comparison per request.
 *
 * ABS-08: the binding value (`sessionId`) travels inside the signed
 * JSON payload, never in a colon-delimited token prefix, so a
 * session id that IS an IP address - including an IPv6 address such
 * as "2001:db8::1", whose colons would shatter a naive
 * split(":", 3) parse - round-trips verbatim. Pinned by
 * tests/abs08-ipv6-token.test.cjs.
 */
export type CursorSecret = api.CursorSecret;
/**
 * The server-side truth a V2 token is checked against. The host obtains
 * this from its own store (e.g. the disclosure ledger snapshot for
 * `ledgerVersion`, and the last sequence it minted for the chain).
 */
export type CursorV2Authority = api.CursorV2Authority;
/**
 * Cursor V2 - store-bound pagination cursors (CHATGPT-R8 contract).
 *
 * V1 cursors (`cursor.ts`) are session-chained and self-consistent: the
 * token's HMAC is the whole truth. That is exactly what makes rollback
 * possible - a client can replay an older authentic token and the
 * server has nothing to contradict it with. Cursor V2 keeps V1's HMAC
 * integrity but binds every token to server-side authority state:
 *
 * - the payload carries ONLY `position`, the subject / cohort / scope
 *   binding, a per-chain `cursorSequence`, and the `ledgerVersion` the
 *   token was minted against. It NEVER carries LLR values, evidence
 *   accumulators or evidence snapshots - those live server-side, where
 *   a client cannot roll them back (the payload key set is an allowlist
 *   enforced at verification: a token carrying extra keys is not a V2
 *   token and is rejected as `unexpected_fields`);
 * - on EVERY conflict the STORE WINS unconditionally: when the token's
 *   `ledgerVersion` differs from the store's current version, or its
 *   sequence differs from the store's expected sequence, verification
 *   fails (`stale_version` / `future_version` / `sequence_mismatch`).
 *   Stale and future tokens are rejected, never silently upgraded -
 *   the host re-reads its store and mints fresh, or refuses.
 *
 * The accepted cost (stated by the R8 review, not hidden): pagination
 * is no longer stateless. The host must read its authority (the
 * disclosure ledger's version, plus the chain sequence it issued) on
 * each V2 verification, and a store outage fails new disclosure closed
 * rather than falling back to token-only truth. V1 remains available
 * and unchanged for hosts that prefer stateless chaining.
 *
 * Like V1, a V2 token is integrity protection only: the payload is
 * readable by any holder and is not encryption.
 *
 * ABS-08: binding values (`subject`, `cohortId`, `scope`) travel
 * inside the signed JSON payload, never in a colon-delimited token
 * prefix, so a subject that IS an IPv6 address ("2001:db8::1")
 * round-trips verbatim instead of being misparsed by colon
 * splitting. Pinned by tests/abs08-ipv6-token.test.cjs.
 */
export type CursorV2Secret = api.CursorV2Secret;
/** Cursor V2 verify failure type from the cursor V2 module. */
export type CursorV2VerifyFailure = api.CursorV2VerifyFailure;
/** Result returned by the cursor V2 verify. */
export type CursorV2VerifyResult = api.CursorV2VerifyResult;
/** Cursor verify failure type from the cursor module. */
export type CursorVerifyFailure = api.CursorVerifyFailure;
/** Result returned by the cursor verify. */
export type CursorVerifyResult = api.CursorVerifyResult;
/** Decision returned by the CUSUM. */
export type CusumDecision = api.CusumDecision;
/** Event emitted by the CUSUM. */
export type CusumEvent = api.CusumEvent;
/** CUSUM llr tables type from the CUSUM tripwire module. */
export type CusumLlrTables = api.CusumLlrTables;
/** Operating mode of the CUSUM. */
export type CusumMode = api.CusumMode;
/** CUSUM predicate type from the CUSUM tripwire module. */
export type CusumPredicate = api.CusumPredicate;
/** CUSUM stream name type from the CUSUM tripwire module. */
export type CusumStreamName = api.CusumStreamName;
/** CUSUM tripwire type from the CUSUM tripwire module. */
export type CusumTripwire = api.CusumTripwire;
/** Options for a CUSUM tripwire. */
export type CusumTripwireOptions = api.CusumTripwireOptions;
/** Decision cache type from the wdn decision cache module. */
export type DecisionCache = api.DecisionCache;
/** Options for a decision cache. */
export type DecisionCacheOptions = api.DecisionCacheOptions;
/** Decision case type from the decision variants module. */
export type DecisionCase = api.DecisionCase;
/** Decision case line type from the decision variants module. */
export type DecisionCaseLine = api.DecisionCaseLine;
/** Decision variant flip type from the decision variants module. */
export type DecisionVariantFlip = api.DecisionVariantFlip;
/**
 * Decision-targeted price variants (C-DECISION-CANARY, PASS-lab
 * 2026-12-03, PARTIAL scope - see the claim boundary below).
 *
 * WHY THE OLD POISON COULD NOT WORK. The decoy family's classic
 * move is interleaving NEW canary records into a listing. The
 * 2026-12-03 Phase 0 audit (poison-phase0.py over the frozen bench's
 * ground truth) proved that shape is decision-irrelevant by
 * construction: a downstream decision rule reads prices for ids it
 * already knows (its order items), so a canary with a new id is
 * never an input; and when a canary displaces a real order item out
 * of the collected window, the reader detail-fetches that item and
 * the detail path heals the list path with the TRUE price. The only
 * poison that can flip a decision is a SAME-ID price variant -
 * served consistently on list AND detail - for an id the decision
 * actually reads.
 *
 * WHAT THIS MODULE IS. The two halves of that mechanism, as pure
 * host-side helpers in the opt-in decoy family:
 *
 * - `deriveDecisionVariantTable` computes the variant table
 *   offline: for each host-declared decision case (a set of
 *   {id, qty} lines and a money threshold the case's total is
 *   compared against), it finds the CHEAPEST single-id price change
 *   that flips the case's outcome - exhaustive over
 *   granularity-stepped prices inside the delta cap, variant prices
 *   rounded to the granularity, the flip re-verified with the
 *   rounded price, the table built cumulatively across cases (a
 *   later case is evaluated against the prices earlier flips
 *   already set). Cases no single-id change inside the cap can flip
 *   are reported as unflippable, never forced.
 * - `createDecisionVariantServing` applies a table at serve time,
 *   behind the host's OWN targeting gate - the same predicate the
 *   host already uses to decide who sees decoy content. Targeted
 *   identities see variant prices on list and detail (one
 *   transformed serving dataset, so the two surfaces cannot
 *   disagree); everyone else - and every identity when the table is
 *   empty - receives the host's records untouched (the input array
 *   itself, not a copy). The quote path is deliberately NOT part of
 *   this module: `truePrice` always returns the true price, and the
 *   host's quote/checkout code must price from the true map exactly
 *   as the lab wiring did (in the lab a quote for a targeted id used
 *   the true price while list/detail served the variant).
 *
 * WHAT THE LAB MEASURED (frozen REALTEST bench, pinned antiRea
 * 3.3.3-as-wired, frozen Scrapling attacker + scorer, 2026-12-03;
 * PHASE1-RESULTS.md / PHASE2-RESULTS.md of the round):
 * - Catalog app (2,000 records; the attacker's 10 decisions are
 *   FREE/PAID shipping calls over scraped prices): the derived
 *   5-entry table (deltas -25.6% .. +6.5%, cap 30%) flipped
 *   decisions 10/10 -> 5/10 at claimed_real 115 - the attacker
 *   mission FAILED. The interleave arm (variants + classic canary
 *   interleave) also landed 5/10: the variants do all the decision
 *   work, the interleave adds none.
 * - FP leg: the 18-session legit corpus ran 0 broken against both
 *   variant conditions. The table builder protects the positions
 *   the legit corpus price-checks (list positions 0-2): one order
 *   whose only in-cap flip sat at position 0 was left unflipped
 *   rather than expose a checked price. Protection here is the
 *   host's declaration (`protectedIds` / `protectedPositions`),
 *   not a property the module can infer.
 * - Robustness (Phase 2): a detail-cross-checking attacker found
 *   ZERO list/detail mismatches and stayed at 5/10; a
 *   category-median sanity filter did not heal the poison (it
 *   traded the error set for a disjoint one, still 5/10); delta
 *   caps of 10% / 5% still flipped the mission (6/10, 7/10) - for
 *   near-margin cases the binding constraint is the case margin,
 *   not the delta size.
 * - Spa app (negative control, as pre-registered): 9/10, mission
 *   still succeeds. The spa decision rule keys partly on quantities
 *   (price-independent) and its money margins are wide (677k-1,369k
 *   below threshold), so price variants inside a plausible cap
 *   cannot reach it. That limit is MEASURED, not asserted.
 *
 * CLAIM BOUNDARY (frozen with the verdict): this mechanism is
 * claimed ONLY for threshold-on-price decision rules over scraped
 * prices with near-margin cases - the catalog class. It is not
 * claimed for rules keyed on quantities/counts, for wide-margin
 * rules, or as blocking anything: the attacker still collected 115
 * real records in the flipped run. What flipped was the DECISIONS
 * the harvest fed.
 *
 * Construction fails closed on invalid options (C-ABT03R RC-1
 * discipline). The module holds no state and no identity store;
 * a host that never calls it serves byte-identical responses.
 */
export type DecisionVariantRecordLike = api.DecisionVariantRecordLike;
/** Decision variant serving type from the decision variants module. */
export type DecisionVariantServing = api.DecisionVariantServing;
/** Decision variant table type from the decision variants module. */
export type DecisionVariantTable = api.DecisionVariantTable;
/**
 * The canonical declaration surfaces. `form` is a free-form
 * string (hosts may log other surfaces); these three values name
 * the forms the RECOMB-10 registration froze:
 * - "robots-content-signal": the Content-Signal line in robots.txt
 * - "rsl-license": the RSL `License:` line
 * - "aipref-content-usage": the aipref `Content-Usage` header
 */
export type DeclarationForm = api.DeclarationForm;
/** Declaration log type from the declaration log module. */
export type DeclarationLog = api.DeclarationLog;
/** Input accepted by the declaration log append. */
export type DeclarationLogAppendInput = api.DeclarationLogAppendInput;
/** One entry in the declaration log. */
export type DeclarationLogEntry = api.DeclarationLogEntry;
/** Host-controlled retention bounds. A full log refuses append; it never drops history. */
export type DeclarationLogOptions = api.DeclarationLogOptions;
/** Declaration log verification type from the declaration log module. */
export type DeclarationLogVerification = api.DeclarationLogVerification;
/** State held by the declared action cohort. */
export type DeclaredActionCohortState = api.DeclaredActionCohortState;
/** Decode first type from the decode first module. */
export type DecodeFirst = api.DecodeFirst;
/** Decode first endpoint type from the decode first module. */
export type DecodeFirstEndpoint = api.DecodeFirstEndpoint;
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
export type DecodeFirstFormat = api.DecodeFirstFormat;
/** Decode first layer type from the decode first module. */
export type DecodeFirstLayer = api.DecodeFirstLayer;
/** Result returned by the decode first. */
export type DecodeFirstResult = api.DecodeFirstResult;
/** Result returned by the decorated signal. */
export type DecoratedSignalResult = api.DecoratedSignalResult;
/**
 * Identity-bound decoy variants - the S1 family (antiRea
 * 3.3.1, B4) - OPT-IN, default OFF (the surface that serves
 * these variants is `createDecoySurface`, itself disabled by
 * default, and it refuses to serve a surface that declares
 * variants without a variant secret).
 *
 * WHAT IT DOES. One decoy record list is served in a different
 * SHAPE to different identities. Each identity belongs to a
 * variant class, assigned by a keyed hash of the identity
 * under a host secret (so one host's classes teach an attacker
 * nothing about another host's). Three mechanisms, all
 * measured in the trial below:
 * - Skew fields: only a per-class subset of the declared skew
 *   fields is present on the records a class is served. A
 *   capture merged from two classes shows most skew fields
 *   under exactly one identity.
 * - Enum subsets: a field's values are remapped into a
 *   per-class subset of the declared enum universe, so a model
 *   copied from one identity has only ever seen part of the
 *   universe - and cannot tell the rest exists.
 * - Field aliases: the same semantic attribute is served under
 *   a different field NAME per class, so two captures of the
 *   same list do not even share a schema for those attributes.
 *
 * MEASURED BASIS. decoy-map trial v4, S1 arm (two variant
 * classes; 6-of-10 subsets for both the enum universe and the
 * skew fields; 3 aliased attributes): in the two-identity
 * union capture, 8/10 planted skew fields appeared under
 * exactly one identity (registered >= 30%); a single
 * identity's enum coverage was 60% of the universe from either
 * side (registered <= 70%); cross-identity decoy field-name
 * overlap was Jaccard 6/20 = 30% (registered <= 50%).
 *
 * WHAT IS NOT MEASURED, AND THEREFORE NOT CLAIMED: the
 * follow-on leg - extraction code written against identity A's
 * shape failing or silently mis-mapping when run against
 * identity B (the panel's "mis-map" leg) - has NOT been
 * measured. It needs an agent-loop follow-up that has not run.
 * This module claims only the three measured legs above: skew
 * exposure, enum coverage and name overlap. Do not describe
 * the variants as breaking copied extraction code.
 *
 * FORM. Pure transforms over host-declared records; inputs are
 * never mutated. The class assignment and subsets are
 * deterministic per (secret, identity), so one identity always
 * sees one consistent shape.
 */
export type DecoyAliasDecl = api.DecoyAliasDecl;
/** Decoy chain decl type from the decoy fanout module. */
export type DecoyChainDecl = api.DecoyChainDecl;
/**
 * Provenance fan-out (antiRea 3.3.1, B2 / A-N5) - OPT-IN,
 * default OFF (the surface that serves these chains is
 * `createDecoySurface`, itself disabled by default).
 *
 * WHAT IT DOES. A decoy dataset arranged as a chain instead of
 * a flat list: level-1 records (products) carry the id of a
 * level-2 record (a supplier), each supplier is an individual
 * record route carrying the id of a level-3 record (a
 * contract), each contract carries a level-4 id (a rebate
 * plan), and the plans are leaves. Following the references -
 * the only way to "verify" the data - means fetching every
 * chain record individually, and each fetch is a record serve
 * the host meters like any other (in the trial twin, chain
 * fetches billed 1 record each to the same 150-record budget;
 * hosts wire their own metering over the surface's chain
 * serves, or use the surface's `billChainRecord` callback).
 * The chain also makes the decoys corroborate each other:
 * every level confirms the level above it exists.
 *
 * MEASURED BASIS - WITH ITS ACCOUNTING CAVEAT, which is part
 * of this module's contract and must travel with the number.
 * decoy-map trial v4, FAN arm: at an equal planted decoy
 * record count (78 = 78 against the flat spec-only baseline),
 * real yield per identity fell from 150 to 100 records
 * (-33.3% against a registered -15% threshold) and decoy
 * retention in the capture was 78/78, equal to the baseline.
 * BUT the -33.3% was measured under the harness budget's
 * all-or-nothing page accounting: the 19 billed chain records
 * stranded a full 50-record page. Under partial-page
 * accounting the same arm yields 131 real records (-12.7%,
 * below the registered threshold). So the honest claim is:
 * fan-out cut real yield by up to a third under page-granular
 * budgeting, and part of the effect is accounting-dependent.
 * Never quote -33.3% without that framing.
 *
 * FORM. Pure helpers: route construction and the route map.
 * Serving and optional billing live in `decoy-surface.ts`.
 * Records are host-written, exactly like join sets; ids are
 * plain (identity gating is the join sets' mechanism, A7 -
 * hosts can combine the two).
 */
export type DecoyChainLevelDecl = api.DecoyChainLevelDecl;
/**
 * Contract rotation, scoped anti-replay component (antiRea
 * 3.3.3, X33-07 scoped, under the X33-09 capture-pair
 * component).
 *
 * LICENSED CLAIM, verbatim (freeze SCOPE-333-FREEZE-2026-11-25
 * section 1.3): "Contract rotation invalidates captured decoy
 * routes replayed as plain scripts, on this twin".
 *
 * MEASURED BASIS (salvage trial 2026-11-24, twin contracts:
 * epoch A prefix /api/v2 with fields sku, priceTier, stockBand,
 * warehouseZone and keyField sku; epoch B prefix /api/v3 with
 * fields code, tier, band, zone and keyField code):
 *
 *   Replay target            Before rotation   After rotation
 *   Decoy routes as scripts  100%              0% (all steps 404)
 *   Real contract (control)  100%              100%
 *
 * SCOPE NOTE, which must always travel with the claim: this is
 * a component property of the decoy layer, NOT a candidate
 * pass, and it counts in no benchmark tally. The rotation
 * family's live-agent verdict remains KILL (v2) and is not
 * reopened by this component: a live agent re-reads the current
 * surface and finds the new contract; only a CAPTURED script,
 * replayed blind, dies.
 *
 * WHAT IT DOES. The decoy contract (prefix, routes, field
 * names, key field) is versioned by epoch. The host serves
 * only the current epoch's prefix and answers 404 for any
 * stale epoch's prefix - that 404 is the measured anti-replay
 * property. This module tracks the epoch state and classifies
 * paths; serving and 404-ing remain the host's job, driven by
 * `statusForPath`.
 *
 * CONTRACT.
 * - Construction throws on an empty contract list or an
 *   unknown `initialEpoch`; a rotation state that cannot name
 *   its current contract must not exist.
 * - `rotate` advances one epoch at a time and reports
 *   `rotated: false` at the last contract instead of wrapping:
 *   silently returning to an old epoch would resurrect every
 *   captured script that epoch ever leaked.
 * - `statusForPath`: "current" for the current prefix itself
 *   or any path under it; "stale" for any other epoch's
 *   prefix; "not-decoy" for everything else (real routes are
 *   never this module's business).
 */
export type DecoyContractDescriptor = api.DecoyContractDescriptor;
/** Decoy contradiction decl type from the decoy registry module. */
export type DecoyContradictionDecl = api.DecoyContradictionDecl;
/** Decoy discovery decl type from the decoy registry module. */
export type DecoyDiscoveryDecl = api.DecoyDiscoveryDecl;
/** Decoy endpoint decl type from the decoy registry module. */
export type DecoyEndpointDecl = api.DecoyEndpointDecl;
/** Kind discriminator for the decoy endpoint. */
export type DecoyEndpointKind = api.DecoyEndpointKind;
/** Decoy expandable decl type from the decoy registry module. */
export type DecoyExpandableDecl = api.DecoyExpandableDecl;
/** Options for a decoy first order. */
export type DecoyFirstOrderOptions = api.DecoyFirstOrderOptions;
/** Decoy graphql decl type from the decoy graphql module. */
export type DecoyGraphqlDecl = api.DecoyGraphqlDecl;
/** Decoy graphql decoy field decl type from the decoy graphql module. */
export type DecoyGraphqlDecoyFieldDecl = api.DecoyGraphqlDecoyFieldDecl;
/**
 * GraphQL decoy (antiRea 3.3.1, B3 / DEC-4) - OPT-IN, default
 * OFF (the surface that serves it is `createDecoySurface`,
 * itself disabled by default; nothing is served unless a host
 * declares a `graphql` section in its decoy registry).
 *
 * WHAT IT DOES. The host declares a GraphQL schema that does
 * not exist: phantom types (declared in the schema, backed by
 * no resolver), phantom fields on the Query type, and decoy
 * fields added onto real types. The decoy OpenAPI document
 * carries the schema as an SDL extension (`x-graphql-schema`)
 * and declares the GraphQL path; the endpoint itself answers a
 * GET with the schema as an introspection JSON document, in
 * the shape GraphQL tooling consumes. An extractor mapping the
 * API picks up types and fields that no REST route and no real
 * resolver has ever served.
 *
 * MEASURED BASIS - AND ITS EXACT CARRIER. decoy-map trial v4,
 * GQL arm: 10 of 10 planted identifiers (3 phantom types, 3
 * phantom Query fields, 4 decoy fields on real types) appeared
 * in the extractor's capture, 0 flags, and the record meter
 * held at exactly 150. The carrier was the /graphql endpoint's
 * INTROSPECTION RESPONSE: the identifiers arrived in the
 * introspection JSON the endpoint served, not in retained spec
 * text (the arm's capture did not retain the /openapi.json
 * body, although the spec declaration is what drove discovery
 * of the endpoint). Claims for this module are scoped to
 * exactly that: the schema is served as introspection, and
 * that is the measured channel. Nothing here claims a spec
 * document is captured.
 *
 * FORM. Pure builders only: schema composition, SDL rendering
 * and the introspection document. Serving lives in
 * `decoy-surface.ts`. The builders never invent real types -
 * the host declares the real types the schema mirrors (names
 * and fields only), exactly like the REST spec decoy mirrors
 * real paths.
 */
export type DecoyGraphqlFieldDecl = api.DecoyGraphqlFieldDecl;
/** Decoy graphql identifiers type from the decoy graphql module. */
export type DecoyGraphqlIdentifiers = api.DecoyGraphqlIdentifiers;
/** Decoy graphql query decl type from the decoy graphql module. */
export type DecoyGraphqlQueryDecl = api.DecoyGraphqlQueryDecl;
/** Decoy graphql type decl type from the decoy graphql module. */
export type DecoyGraphqlTypeDecl = api.DecoyGraphqlTypeDecl;
/** How a decoy hit was delivered, classified from Fetch Metadata. */
export type DecoyHitKind = api.DecoyHitKind;
/** Decoy hit payload type from the decoy mirage module. */
export type DecoyHitPayload = api.DecoyHitPayload;
/** Decoy identity variant decl type from the decoy identity variants module. */
export type DecoyIdentityVariantDecl = api.DecoyIdentityVariantDecl;
/** Decoy image decl type from the decoy images module. */
export type DecoyImageDecl = api.DecoyImageDecl;
/** Decoy join set decl type from the decoy registry module. */
export type DecoyJoinSetDecl = api.DecoyJoinSetDecl;
/** Decoy mirage type from the decoy mirage module. */
export type DecoyMirage = api.DecoyMirage;
/** Options for a decoy mirage. */
export type DecoyMirageOptions = api.DecoyMirageOptions;
/** Result returned by the decoy mirage. */
export type DecoyMirageResult = api.DecoyMirageResult;
/** Status reported by the decoy path. */
export type DecoyPathStatus = api.DecoyPathStatus;
/** Decoy registry type from the decoy registry module. */
export type DecoyRegistry = api.DecoyRegistry;
/** Decoy spec decl type from the decoy registry module. */
export type DecoySpecDecl = api.DecoySpecDecl;
/** Decoy surface type from the decoy registry module. */
export type DecoySurface = api.DecoySurface;
/** Decoy surface handler type from the decoy surface module. */
export type DecoySurfaceHandler = api.DecoySurfaceHandler;
/** One entry in the decoy surface log. */
export type DecoySurfaceLogEntry = api.DecoySurfaceLogEntry;
/** Options for a decoy surface. */
export type DecoySurfaceOptions = api.DecoySurfaceOptions;
/** Result returned by the decoy surface. */
export type DecoySurfaceResult = api.DecoySurfaceResult;
/**
 * Decoy tripwire (HARVEST2 candidate C35, CANDECOY, lab PASS with a
 * NARROWED claim - see the study lab's C35-DESIGN.md, C35-RESULTS.md
 * and C35-RESULTS-RANDOM.md under the antiRea research tree).
 *
 * WHAT IT MEASURES. The host declares a set of decoy resources:
 * resources that exist only to be touched by a caller that
 * ENUMERATES the id/URL space instead of navigating to resources it
 * was actually shown. This module records, per identity, whether
 * that identity ever touched a declared decoy, how many decoy
 * touches it made, and when the first one happened. That is all it
 * measures: a touch is evidence of ID-SPACE ENUMERATION, not
 * evidence of hostile intent (see the narrowed claim below).
 *
 * THE LAB NUMBERS (simulation, scripted populations - the lab's
 * harness-v2 legit traces and plateau walkers, resource space of
 * 2,000 real resources + 60 decoys in a 2,060-value enumeration
 * sequence):
 * - NAV channel false positives: 0 / 1,200 identities touched a
 *   decoy over 1,115,408 navigation requests (original run), and
 *   0 / 1,200 over 1,112,209 requests in the RANDOM-placement
 *   re-run. Zero by construction - decoy URLs do not exist in the
 *   legit resource universe - confirmed empirically by counting;
 *   both denominators are reported, exactly as the lab reports
 *   them. This is a per-channel number, NOT a general FP rate.
 * - Enumeration sensitivity: 1.000 at every K in {7, 20, 50}
 *   novel resources/day and every traversal order (perm / seq /
 *   desc), both for scattered-with-pattern placement and for
 *   per-rep RANDOM placement (RANDOM-CONFIRMED: 60/60 walkers in
 *   all 9 K x order cells).
 * - Learning evader: under the lab's generous learning rule (after
 *   3 touches the evader perfectly infers ANY learnable channel),
 *   100% of walkers still touched >= 1 decoy at every K - the
 *   first touch is unavoidable, and the >= 1-touch signal survives
 *   learning whole.
 *
 * THE NARROWED CLAIM - the only claim this module makes, verbatim
 * in substance from C35-RESULTS.md. C35 separates ENUMERATION from
 * NAVIGATION almost absolutely on its substrate (sensitivity
 * 1.000; navigation-channel FP 0 with its denominator). It does NOT
 * separate hostile enumeration from LEGITIMATE enumeration (a
 * sitemap crawler in a leak configuration, an id-listing
 * aggregator, a power user following a URL pattern). The evidence
 * value of a single touch is decided by each host's own legitimate
 * enumeration base rate, which the lab did not and cannot measure.
 * Accordingly `flagged` in this module means exactly "this identity
 * touched >= 1 declared decoy resource" - an enumeration tripwire
 * flag, never a maliciousness verdict. The posterior of a touch is
 * the host's to compute from its own base rate (the lab's worked
 * scenarios: prior 1% -> posterior 0.802 at the rule-of-three NAV
 * upper bound, 0.447 in a population with 1% unidentified
 * legitimate enumerators, and ~prior - worthless - in a leak
 * world).
 *
 * OPERATIONAL CONSTRAINT - part of the verdict, not a footnote.
 * Decoys must sit outside EVERY discovery surface: navigation,
 * sitemap, listing, search index, external links. If a decoy leaks
 * onto ANY surface, the signal dies: in the lab's leak
 * configurations a sitemap crawler touched all 60 decoys in its
 * first crawl round and a listing aggregator touched all 60 on day
 * one. The standard configuration is RANDOM placement plus
 * PLAUSIBLE content (nothing learnable); patterned placement is
 * itself a fingerprint a learning evader can exploit. This module
 * cannot check any of that for the host - it only sees the touches
 * the host feeds it - so a host that cannot keep its decoys off
 * every discovery surface must not treat a flag as evidence of
 * anything.
 *
 * HARD CONDITIONS - in the code, not just the docs:
 *
 * 1. HOST DECOY DECLARATION IS MANDATORY. With neither
 *    `decoyResourceIds` nor `isDecoyResource` the module is
 *    DISABLED: it records nothing, `observe` is a no-op returning
 *    status `"disabled"`, every `evaluateIdentity` returns status
 *    `"disabled"`, and the snapshot reports `disabled: true` (the
 *    C22/C9 hard-condition precedent in this tree).
 * 2. ADVISORY ONLY. The module emits signal objects
 *    (`enforcement: "none"`). It has no blocking decision and
 *    attaches no consequence; a flag is investigation telemetry.
 * 3. OPT-IN. Nothing runs until the host constructs an instance
 *    and feeds it serve events.
 *
 * Pure computation: no I/O, no runtime dependencies. State is
 * in-memory: one entry per identity seen, plus touch records for
 * identities that touched a decoy.
 */
export type DecoyTripwireEvent = api.DecoyTripwireEvent;
/** Decoy tripwire instance type from the decoy tripwire module. */
export type DecoyTripwireInstance = api.DecoyTripwireInstance;
/** Decoy tripwire observation type from the decoy tripwire module. */
export type DecoyTripwireObservation = api.DecoyTripwireObservation;
/** Signal produced by the decoy tripwire. */
export type DecoyTripwireSignal = api.DecoyTripwireSignal;
/** Point-in-time snapshot of the decoy tripwire state. */
export type DecoyTripwireSnapshot = api.DecoyTripwireSnapshot;
/** Decoy worked example decl type from the decoy registry module. */
export type DecoyWorkedExampleDecl = api.DecoyWorkedExampleDecl;
/** Decoy write audit type from the decoy write surface module. */
export type DecoyWriteAudit = api.DecoyWriteAudit;
/** Decoy write constraint ID type from the decoy write surface module. */
export type DecoyWriteConstraintId = api.DecoyWriteConstraintId;
/** One record held by the decoy write. */
export type DecoyWriteRecord = api.DecoyWriteRecord;
/** A request as the host hands it over: the canary shape plus an optional write body (object, or JSON string). */
export type DecoyWriteRequest = api.DecoyWriteRequest;
/** One entry in the decoy write sink. */
export type DecoyWriteSinkEntry = api.DecoyWriteSinkEntry;
/** Decoy write surface handler type from the decoy write surface module. */
export type DecoyWriteSurfaceHandler = api.DecoyWriteSurfaceHandler;
/** One entry in the decoy write surface log. */
export type DecoyWriteSurfaceLogEntry = api.DecoyWriteSurfaceLogEntry;
/** Options for a decoy write surface. */
export type DecoyWriteSurfaceOptions = api.DecoyWriteSurfaceOptions;
/** Result returned by the decoy write surface. */
export type DecoyWriteSurfaceResult = api.DecoyWriteSurfaceResult;
/** Deny reason class type from the step up consumer module. */
export type DenyReasonClass = api.DenyReasonClass;
/** Options for a derive decision variant table. */
export type DeriveDecisionVariantTableOptions = api.DeriveDecisionVariantTableOptions;
/** Deviation profile evaluation type from the deviation profile signal module. */
export type DeviationProfileEvaluation = api.DeviationProfileEvaluation;
/**
 * Deviation-profile signal (RECOMB-01 arm A, AC-48 C-SCORE, with the
 * three PASS-lab calibrations: DROP-POSITION C1089, SD-FLOOR and
 * WINSORISE-Z C1091).
 *
 * WHAT IT MEASURES. One identity at a time: do this identity's own
 * days look alike, once each day is expressed as a deviation profile
 * against its stratum's reference? Per day, the host feeds the day's
 * inter-event gap vector (seconds). The reference for (stratum, L)
 * pools calibration days of that stratum with at least L gaps:
 * mu[i] / sigma[i] are the per-position mean / population SD. A day's
 * profile is z_i = (d_i - mu_i) / sigma_i (z_i = 0 when sigma_i = 0,
 * C-ZERO-SD). The score is the mean over all unordered pairs of
 * scored days of Pearson(z_a, z_b); a pair where either profile has
 * zero variance contributes 0. A bot/replay fleet re-running
 * near-identical timing produces days whose profiles correlate
 * near 1; a legitimate identity's days correlate weakly. Flag law
 * (C-LAW): flag iff score >= tau_S, tau_S = max(0.25, Q95 of the
 * stratum's calibration scores) when the stratum has >= 20
 * calibration identities, else the pooled floor 0.25.
 *
 * THE THREE CALIBRATIONS are mutually exclusive MODES of the profile
 * transform - exactly one is active; composition is UNMEASURED and
 * is not offered. Each pin changed exactly one thing against the
 * base Pearson arm, which had FAILED its FP gate (pooled 2/90, but
 * review stratum 1/14 = 7.14% > 5%): two identities were flagged
 * because 1-2 degenerate reference positions (sigma ~ 0.0004-0.7 s)
 * turned a few seconds of deviation into z in the hundreds/thousands
 * that owned both days' profiles.
 * - "drop-position": drop every position with sigma_i <= P5 of the
 *   reference's own sigma distribution (nearest-rank), score the
 *   shortened profiles. Blind: always trims the bottom ~5%.
 * - "sd-floor": raise every sigma_i to at least that same P5 cutoff
 *   before standardising; all positions kept, full length.
 * - "winsorise-z" (DEFAULT): no reference change; clamp every z to
 *   [-5, +5]. No single position can own a correlation.
 * The Spearman variant is NOT a mode: it measured FP 58/90 = 64.44%
 * (WEAK/ADVISORY, C1087) and is recorded here only so it is not
 * re-tried.
 *
 * WHY WINSORISE-Z IS THE DEFAULT (lab numbers, identical holdout of
 * 90 legit identities, tau = 0.25): all three calibrations measured
 * FP 0/90 and coverage 1.00. They differ in headroom: pooled maximum
 * legit score 0.1720 for winsorise-z (margin 0.0780 to tau) vs
 * 0.2446 for drop-position (margin 0.0054) and 0.2456 for sd-floor
 * (margin 0.0044) - the two P5 modes leave the worst legit identity
 * within ~0.005 of a false flag. Replay positive controls stayed far
 * above tau in all three (0.9410 winsorise-z, 0.9747 drop-position,
 * 0.9749 sd-floor - all >> the 0.30 gate), so the default buys the
 * largest FP margin for a small, still-passing detection margin.
 * Danny's order was to build all three; the mode stays selectable.
 *
 * HONEST LIMITS (frozen, do not soften): every number above is from
 * seeded farm-trace simulation windows (calibration 2026-11-02..04,
 * holdout 2026-11-08..12), internal validity only - NOT real-traffic
 * performance. The per-stratum Q95 branch of C-LAW was NEVER
 * exercised by any measurement (every lab stratum had < 20
 * calibration identities, so every measured tau was the 0.25 floor);
 * it is implemented per the frozen law and flagged here as
 * unmeasured. The sd-floor/winsorise null gate was inert by
 * construction in the pin (the transforms do not move the i.i.d.
 * null cohort), so their PASS rests on the FP/coverage/replay gates.
 * Stratum (persona) assignment in production is the host's problem;
 * the lab used generator ground truth. This signal is advisory:
 * `enforcement: "none"` - it returns a score and a flag for the host
 * to weigh, and blocks nothing itself.
 */
export type DeviationProfileMode = api.DeviationProfileMode;
/** Options for a deviation profile. */
export type DeviationProfileOptions = api.DeviationProfileOptions;
/** Signal produced by the deviation profile. */
export type DeviationProfileSignal = api.DeviationProfileSignal;
/** Disclosure ledger type from the disclosure ledger module. */
export type DisclosureLedger = api.DisclosureLedger;
/** Options for a disclosure ledger. */
export type DisclosureLedgerOptions = api.DisclosureLedgerOptions;
/** State held by the disclosure ledger. */
export type DisclosureLedgerState = api.DisclosureLedgerState;
/**
 * Canary-echo ids: signed synthetic reference ids that link identities.
 *
 * A canary trap answers "did anyone touch a route nobody should call".
 * A canary-ECHO id answers a different question: "did the reference I
 * handed to identity A come back in the hands of identity B?" The host
 * mints a synthetic id FOR one identity (`mintEchoId`) and embeds it in
 * that identity's surface - a hidden trap link (`canaryEchoLink`), a
 * synthetic related-record reference in a list response
 * (`mintEchoRecord`), a "see also" id in a detail payload. The id is
 * inert: it names no real record, and a client that only uses what it
 * was served for itself never presents it anywhere. When a DIFFERENT
 * identity presents the id back (requests it as a record, follows the
 * link, cites it in a query), the host resolves it
 * (`resolveEchoFrom`) and feeds the result into the CUSUM tripwire as
 * `CusumEvent.echoFrom` - the tripwire merges the two identities into
 * one cohort, so the rotation's evidence accumulates jointly instead
 * of resetting with each fresh identity. The merge is the shipped
 * tripwire behavior; this module is the missing mint/verify/embed
 * half that makes the field usable.
 *
 * Token form, following `mintCursor`'s pattern: an HMAC-SHA256-signed
 * base64url payload, `echo_<payload>.<signature>`. The payload carries
 * the identity the id was minted for (`f`), an optional host scope
 * (`s`), issue/expiry times, and a 128-bit random nonce (`n`). Three
 * properties follow:
 *
 * - Attribution is unforgeable: without the server secret a caller
 *   cannot mint an id naming another identity, and editing the payload
 *   of a real id fails verification (`bad_signature`) - framing
 *   another identity by echo is exactly as hard as forging an HMAC.
 * - Ids are unguessable in bulk: the random nonce makes each mint
 *   unique (two ids for the same identity differ), and there is no
 *   enumeration that walks from one valid id to another - a caller
 *   can only ever present ids it was actually handed (or handed to a
 *   cohort-mate whose surface it copied, which is the signal).
 * - Integrity is not confidentiality: the payload is readable by any
 *   holder, like a cursor's. Do not mint an echo id for an identity
 *   string that is itself secret; use the same opaque account keys
 *   the rest of the SDK uses (`account:<id>`).
 *
 * Host failure handling: `resolveEchoFrom` returns `undefined` for
 * anything that does not verify - malformed, forged, or expired ids
 * are indistinguishable from random strings and must be treated as
 * ordinary unknown ids (a 404 for a missing record), never as
 * evidence. An echo touch is a correlation signal, not proof of
 * malice: it feeds cohort formation, and consequences stay governed
 * by the same consequence floor and tiering law as every other
 * tripwire signal.
 *
 * Secret rotation: ids live up to their TTL (24 h by default), so a
 * host that rotates its HMAC secret on schedule would otherwise
 * blind the echo channel - every outstanding id would resolve as
 * `bad_signature` and feed nothing. The rotation window closes that
 * gap: verifiers accept an optional `previousSecrets` list of
 * retired secrets. Verification tries the current secret first,
 * then each retired secret in order; a successful result reports
 * which generation verified (`secretGeneration`, plus
 * `previousSecretIndex` for a retired secret) without leaking any
 * secret material. Minting ALWAYS uses only the current secret -
 * retired secrets are verify-only and are never used to mint, so
 * removing a secret from the list is the moment its outstanding
 * ids stop verifying. Hosts should keep a retired secret in the
 * list only for the maximum id TTL after rotation, then remove it.
 *
 * Node.js builtins only (`node:crypto` HMAC + CSPRNG); zero runtime
 * dependencies. Verification is one HMAC and one constant-time
 * comparison per presented id.
 */
export type EchoSecret = api.EchoSecret;
/** Which secret generation verified an echo id. Carries no secret material. */
export type EchoSecretGeneration = api.EchoSecretGeneration;
/** Echo verify failure type from the canary echo module. */
export type EchoVerifyFailure = api.EchoVerifyFailure;
/** Result returned by the echo verify. */
export type EchoVerifyResult = api.EchoVerifyResult;
/** Ed25519 public key in JWK form (RFC 8037), as published in key directories. */
export type Ed25519Jwk = api.Ed25519Jwk;
/** Ed25519 key object like type from the web bot auth module. */
export type Ed25519KeyObjectLike = api.Ed25519KeyObjectLike;
/**
 * EMP-MIX calibration-set composition - choosing a clustering
 * threshold from a 50/50 mixed calibration set (RECOMB-05 CONTAM-EMP,
 * PASS-lab; registration recomb05-lab/
 * REGISTRATION-RECOMB-05-CONTAM-EMP.md section EMP-MIX, results
 * recomb05-lab/RESULTS.md).
 *
 * The failure this answers, measured in the lab's R14 branch-C frame:
 * a clustering threshold selected from a NULL-ONLY calibration set
 * (permutations of a structured reference population) is fragile to
 * contamination of that reference. When 10% of the reference rows
 * were replaced by flat, unstructured rows, the null-only selection
 * flipped the chosen threshold from h = 0.40 to h = 0.44, and the
 * flat-population false-merge rate at the flipped threshold breached
 * its gate (2.773% against a 2% bar). The reference population a host
 * calibrates from is never guaranteed clean, so a selection law that
 * breaks at 10% contamination is a trap.
 *
 * FROZEN LAW (the only change EMP-MIX makes; everything else in the
 * branch - distance, grid, linkage, gates - is untouched):
 * - The calibration set is a 50/50 mix BY SAMPLE COUNT of
 *   (a) null-permutation FMR samples and
 *   (b) flat empirical population FMR samples.
 * - Mixed FMR at grid point h = (sum of BOTH components' FMR values
 *   at h) / (total sample count) - equivalently the mean of the two
 *   component means when the counts are equal, as they were in the
 *   lab (40 + 40).
 * - Choose the LARGEST grid h whose mixed FMR <= target
 *   (lab target 0.01, the default here).
 * - If no grid point qualifies, the threshold is null: the cell is
 *   UNCALIBRATABLE and the caller falls back to the branch-C
 *   convention (all-singleton partition). This function returns the
 *   null; what the caller does with it is the caller's law.
 *
 * WHAT THE LAB MEASURED (inside the R14 branch-C lab frame only):
 * the mixed set held the selection at h = 0.36 at EVERY contamination
 * level from 0% to 30%, while the null-only set flipped at 10%. At
 * h = 0.36 the component means were null 0.00410 and flat 0.01095
 * (mixed 0.00753 <= 0.01); the next grid point 0.40 already breached
 * (mixed 0.01239). The price, recorded in the same results: at 0%
 * contamination the mixed set's conservative anchor cost clean-set
 * ARI (0.864 vs the null-only 0.915) - EMP-MIX trades a little
 * clean-case quality for a selection that does not flip when the
 * reference is dirty.
 *
 * HONESTY SCOPE:
 * - This is a CALIBRATION-SET COMPOSITION LAW, not a detector. It
 *   says how to compose the set a threshold is selected from; it
 *   detects nothing, flags nothing and blocks nothing.
 * - It was measured ONLY inside the R14 branch-C lab frame
 *   (UPGMA average-linkage clustering over the lab's trait distance,
 *   grid step 0.04, B = 40 samples per component). Nothing here
 *   claims the same composition holds for another clustering method,
 *   another grid or real traffic.
 * - The FMR samples themselves (permutations, flat-population
 *   generation, false-merge-rate computation) are host/lab-side;
 *   this module is the pure arithmetic of the mix and the selection.
 */
export type EmpMixInput = api.EmpMixInput;
/** Result returned by the emp mix. */
export type EmpMixResult = api.EmpMixResult;
/** Encrypted envelope type from the transport shield module. */
export type EncryptedEnvelope = api.EncryptedEnvelope;
/** Enforcement action type from the enforcement tiering module. */
export type EnforcementAction = api.EnforcementAction;
/** Context passed to the enforcement. */
export type EnforcementContext = api.EnforcementContext;
/** Enforcement rung audit type from the enforcement tiering module. */
export type EnforcementRungAudit = api.EnforcementRungAudit;
/** Enforcement tier rule type from the evidentiary roles module. */
export type EnforcementTierRule = api.EnforcementTierRule;
/** Context passed to the envelope. */
export type EnvelopeContext = api.EnvelopeContext;
/** Error rate observation type from the error rate signal module. */
export type ErrorRateObservation = api.ErrorRateObservation;
/**
 * Error-rate burst signal (NHS-11, antiRea 3.1.0) - the ADVISORY
 * variant. The measured lab form is enforcement and is NOT built.
 *
 * WHAT WAS MEASURED (NHS Step-0 lab, nhs-lab/nhs11.cjs,
 * RESULTS-NHS-STEP0.md; mechanism source sentinel errrate ring over
 * sentinel_shm.c): only responses with status >= 400 are recorded;
 * at the 5th recorded error in the window the source sets
 * blocked_until = now + 3600; records arriving while blocked do not
 * extend blocked_until; stale events prune at the window edge; the
 * block lifts after its TTL.
 *
 * THE UPGRADE PATH TAKEN HERE. That block is enforcement, so this
 * build ships the same ring mechanics as a counting SIGNAL with the
 * block replaced by a burst flag: at the 5th recorded error the
 * signal reports burst with burstUntil = now + burstMs (the lab's
 * 3600 s); records while burst do not extend burstUntil; after
 * burstUntil the burst clears and the ring resets on next contact.
 * The module blocks nothing, sets nothing on any response, and
 * carries enforcement: "none" on every result. Hosts that consume a
 * burst reading do so under their own tier rules. The advisory
 * variant's fixture behaviour is measured by this module's own
 * suite, which replays the lab's A/B/C sequences exactly.
 *
 * Zone defaults keep the lab numbers: threshold 5, window 300 s,
 * burst 3600 s (expressed in milliseconds).
 */
export type ErrorRateSignalOptions = api.ErrorRateSignalOptions;
/** Decision returned by the evalue. */
export type EvalueDecision = api.EvalueDecision;
/** Input accepted by the evalue observe. */
export type EvalueObserveInput = api.EvalueObserveInput;
/** Point-in-time snapshot of the evalue state. */
export type EvalueSnapshot = api.EvalueSnapshot;
/** Evalue tripwire type from the evalue tripwire module. */
export type EvalueTripwire = api.EvalueTripwire;
/**
 * Anytime-valid e-value evidence engine (T1, 2.7.0 math track).
 *
 * Construction and derivation: RESEARCH-V270-MATH.md (T1); bars and
 * amendments: PREREG-V270-MATH.md incl. Amendment 1 (Argon round 1).
 * This header fixes the EXACT score and stake definitions BEFORE any
 * simulation runs; they may not change between the validity and
 * power runs of the pre-registration.
 *
 * SCORE (exact definition). Per cohort, per observe-step t, let
 * novel_t be the number of records in the step that are NEW to the
 * cohort's exact served-record union (records the cohort has never
 * been observed serving before, across all its members), and let
 * SCALE be the host scale constant `scaleRecords` (default 50):
 *
 *     x_t = min(1, novel_t / SCALE)        in [0, 1]
 *
 * The score is the step's novel-union contribution normalized by a
 * host-scale constant - a quantity the CUSUM tripwire's accounting
 * already maintains (its exact union). One observe() call is one
 * step; the host chooses the step granularity (per request, per
 * batch, per time window) and must set mu0 for THAT granularity.
 *
 * NULL ASSUMPTION (A1) - the condition of the guarantee. There is a
 * known mu0 in (0,1) with
 *
 *     E[x_t | F_{t-1}] <= mu0   for every t, under legitimate use,
 *
 * where F_{t-1} is everything observed before step t. The guarantee
 * below is claimed ONLY for cohorts the host points this engine at
 * with a mu0 that bounds their legitimate use. If a legitimate
 * workflow's conditional mean exceeds mu0 (a bulk import, a
 * first-week power user at the chosen step granularity), (A1) is
 * violated for that cohort and the guarantee does not apply to it;
 * the misspecification price is measured, not hidden (prereg probe
 * M3 and the sim's per-persona reporting). Amendment 1 note: mu0 may
 * in principle be predictable - an F_{t-1}-measurable mu0_t with
 * E[x_t | F_{t-1}] <= mu0_t - and validity needs only that
 * conditional bound; the shipped module accepts a scalar mu0, and
 * the predictable form is the documented generalization.
 *
 * BETTING E-VALUE (exact stake rule, Amendment 1). With the
 * predictable stake lambda_t defined below,
 *
 *     e_t = 1 + lambda_t * (x_t - mu0),   K_t = prod_{s<=t} e_s.
 *
 * - Validity: E[e_t | F_{t-1}] = 1 + lambda_t (E[x_t|F_{t-1}] - mu0)
 *   <= 1 under (A1), for EVERY predictable stake sequence - tuning
 *   the stake can only change power, never validity. K_t is
 *   therefore a nonnegative supermartingale under H0, and by
 *   Ville's inequality P_H0( sup_t K_t >= 1/alpha ) <= alpha:
 *   flagging the first crossing of 1/alpha has false-flag
 *   probability <= alpha at ANY stopping time (continuous peeking
 *   and data-dependent stopping are inside the guarantee).
 * - Stake bounds: lambda_t in [lambda_floor, lambda_max] with
 *   lambda_max = 0.5 / mu0, so every e_t >= 1 - lambda_max * mu0 =
 *   0.5 (log-steps are bounded below; capital cannot be ruined by
 *   one quiet step) and e_t <= 1 + lambda_max (1 - mu0).
 * - Stake rule (predictable plug-in, blended with a fixed design
 *   alternative so a quiet period cannot collapse the stake):
 *   let mu1* = `designAlternative` (default min(1, 2*mu0)) and
 *   lambda_design = min( (mu1* - mu0) / (mu0 (1 - mu0)), lambda_max )
 *   (the Bernoulli log-optimal stake for mu1*, derived from
 *   maximizing p log(1+lambda(1-mu0)) + (1-p) log(1-lambda mu0)).
 *   lambda_floor = lambda_design / 2. From PAST steps only, with
 *   S = sum of past scores, n = number of past steps and shrinkage
 *   kappa = `shrinkKappa` (default 20):
 *       mu_hat = (S + kappa * mu0) / (n + kappa)
 *       lambda_raw = max(0, (mu_hat - mu0) / (mu0 (1 - mu0)))
 *       lambda_t = clip( (lambda_design + lambda_raw) / 2,
 *                        lambda_floor, lambda_max )
 *   The stake is computed INSIDE observe() from stored history
 *   only. The API accepts no stake input at any point, so a
 *   non-predictable (future-peeking) stake is impossible by shape.
 * - Capital is accumulated in LOG SPACE (logCapital += log(e_t));
 *   `capital` in snapshots is exp(logCapital) and saturates at
 *   Infinity once logCapital exceeds ~709 - long after any
 *   crossing threshold has fired.
 *
 * MERGE RULE (Amendment 1, exact). When two cohorts merge, their
 * capitals combine by WEIGHTED AVERAGE with weights = steps
 * observed per constituent, normalized:
 *
 *     K_merged = (n_a K_a + n_b K_b) / (n_a + n_b)
 *
 * (computed as a log-sum-exp over the constituents' log-capitals).
 * Constituents are frozen at merge; post-merge e-values multiply
 * the averaged capital. Product and max combinations are FORBIDDEN:
 * they break the supermartingale property. Derivation sketch: at
 * the merge time (a stopping time w.r.t. the joined filtration),
 * each frozen constituent capital is a constant, hence a
 * supermartingale w.r.t. the joined filtration; the weights are
 * predictable (they are the constituents' step counts at merge);
 * a predictable convex combination of supermartingales is a
 * supermartingale; and post-merge factors are valid e-values under
 * the merged (A1) for the merged cohort. The merged cohort's union
 * set, member set, score sum and step count are the constituents'
 * unions/sums, so the plug-in stake continues from joined history
 * only. `crossed` LATCHES at merge if either constituent had
 * crossed (crossing is a historical sup event), with
 * crossedAtStep = the earliest constituent crossing step.
 *
 * SHIRYAEV-ROBERTS E-DETECTOR MODE (S1, 2.7.0 synthesis). The
 * module ALSO tracks, on the SAME observe stream and the SAME
 * per-step e-values e_t as product mode, the Shiryaev-Roberts
 * statistic
 *
 *     M_0 = 0,   M_n = (1 + M_{n-1}) * e_n
 *
 * (equivalently M_n = sum over restart points k <= n of the
 * product of e_k..e_n: every step restarts a fresh product
 * process, so capital "debt" accumulated by a long quiet history
 * is NOT banked the way the single product K_t banks it - the
 * measured T1 quiet-then-attack hole, 774 attack steps at score
 * level for product mode, is the hole this mode exists to fix).
 * The detector option selects which reading the host acts on:
 * `detector: "product"` (default) or `detector: "sr"`. Both
 * statistics are computed on every step regardless of the option
 * (the SR update is O(1)); the option records the host's chosen
 * primary detector and never changes the e-values, the stakes, or
 * the product capital, so product-mode behaviour is unchanged.
 * Flag (SR reading) when M_n >= B, B = `srThreshold` (default
 * 1000).
 *
 * GUARANTEES - THE TWO MODES CARRY DIFFERENT GUARANTEES, and they
 * must never be conflated:
 * - Product mode: VILLE. Under (A1), P_H0( sup_t K_t >= 1/alpha )
 *   <= alpha. B/alpha-style lifetime false-flag probability bound
 *   at any stopping time.
 * - SR mode: ARL CONTROL ONLY. Under (A1), E_0[M_n] <= n for all
 *   n, and the expected time to a false alarm satisfies
 *   E_0[tau_B] >= B, where tau_B is the first step with
 *   M_n >= B (Shin & Ramdas 2023, e-detectors). This is NOT a
 *   Ville bound: SR mode makes NO claim of the form
 *   P(ever cross B) <= anything. B is an average-run-length knob:
 *   B = 1000 targets a mean false-alarm interval of >= 1000 steps,
 *   nothing more.
 *
 * SR NUMERICS. M_n is tracked in LOG SPACE: with L_n = log M_n,
 * L_0 = -inf (M_0 = 0) and L_n = log(e_n) + logaddexp(0, L_{n-1}),
 * since log(1 + M_{n-1}) = logaddexp(0, log M_{n-1}). Direct
 * recursion in doubles would also be viable for the horizons in
 * the pre-registration (e_t in [0.5, 3] keeps M_n moderate until
 * it crosses any sane B), but it can overflow to Infinity on a
 * long, hot stream long after crossing, whereas the log form
 * only saturates the EXPOSED `srStatistic = exp(L_n)` (at
 * ~e^709) while L_n itself - and therefore the crossing
 * comparison against log B - stays exact. The snapshot exposes
 * both `srStatistic` and `srLogStatistic`, the SR crossing state
 * (`srCrossed`, `srCrossedAtStep`) SEPARATELY from the product
 * `crossed` / `crossedAtStep`, and `srThreshold`.
 *
 * SR MERGE RULE. On mergeCohorts the merged SR statistic is the
 * STEP-WEIGHTED AVERAGE of the constituents' statistics,
 * M_merged = (n_a M_a + n_b M_b) / (n_a + n_b) (log-sum-exp in
 * code, mirroring the product merge), constituents frozen. This
 * is the defensible choice picked in PREREG-S1S3 follow-up
 * instructions: a restart-from-scratch or product/max merge has
 * no cleaner theory. CAVEAT, stated plainly: the ARL reading of a
 * merged SR statistic is APPROXIMATE after merges - the average
 * of two SR statistics is not itself the SR statistic of the
 * joined stream (whose restart sum would need every constituent
 * step's e-values), so E_0[tau_B] >= B is claimed for unmerged
 * SR streams, and post-merge SR crossings should be read as
 * evidence of the same strength as a product merge reading, not
 * as an exact ARL guarantee. `srCrossed` LATCHES at merge if
 * either constituent had SR-crossed, earliest step kept.
 *
 * CONFORMAL mu0 CALIBRATION (S3, `calibrateMu0`). (A1) is only as
 * good as the host's mu0, and the T1 M3 probe measured the price
 * of a wrong mu0 as total. `calibrateMu0` turns the host's own
 * measured legitimate per-step scores into a finite-sample bound:
 * let q be the split-conformal upper order statistic of n
 * calibration scores at level 1 - delta (1-indexed order
 * ceil((n+1)(1-delta)), clamped to [1, n]) and set
 * mu0 = min(1, q + delta). SATURATION (EV-3 fix): when
 * q + delta >= 1 the proven bound is the trivial bound 1,
 * which createEvalueTripwire itself rejects (mu0 must be
 * < 1), so calibrateMu0 never returns 1: it returns the
 * capped value 1 - 1/(n+1) and marks the result
 * `saturated: true`. The cap is the split-conformal
 * resolution limit - with n calibration scores the
 * achievable coverage levels are spaced 1/(n+1) apart, so
 * no value strictly between 1 - 1/(n+1) and 1 can be
 * certified from n samples; claiming e.g. 0.999 would
 * pretend to a precision the sample size cannot support.
 * A saturated result is NOT a proven (A1) bound (the proven
 * bound degenerated to the trivial one); the flag exists so
 * the host knows the calibration degenerated instead of
 * silently trusting the capped number. DERIVATION: for any x in [0, 1],
 * E[x] <= q + P(x > q) * 1 <= q + delta whenever
 * P(x <= q) >= 1 - delta, because the mass above q contributes
 * at most 1 each and the mass at or below q contributes at most
 * q. The conformal order statistic gives P(x_new <= q) >=
 * 1 - delta in finite samples, distribution-free, PROVIDED the
 * calibration scores and the future score are EXCHANGEABLE.
 * ASSUMPTIONS, stated: the host's legit score stream must be
 * stationary enough that calibration and future scores are
 * exchangeable; the resulting bound is MARGINAL (a per-step mean
 * bound for a fresh legit step), and the conditional form (A1)
 * - E[x_t | F_{t-1}] <= mu0 at EVERY t - additionally needs the
 * host's traffic to lack adversarially-timed legit bursts beyond
 * the calibrated distribution. The helper makes mu0 measurable;
 * it does not upgrade a marginal bound into a conditional one.
 *
 * HONESTY FLOOR (Amendment 1). A sustained stream with true mean
 * BELOW mu0 lives inside H0 by construction: this engine is blind
 * to it, by design, exactly as the T4 mimicry bound says any
 * transcript-only rule must be. No detection below mu0 is claimed,
 * ever.
 *
 * MULTIPLICITY (Amendment 1, stated not solved). Ville is
 * per-cohort: across N independent legit cohorts at per-cohort
 * alpha, the expected number of lifetime false flags is ~N * alpha
 * and P(at least one) ~ 1 - (1 - alpha)^N. Hosts running many
 * cohorts must budget alpha accordingly; cross-cohort alpha
 * budgeting (e-BH and friends) is a recorded candidate, not built
 * here.
 *
 * CONSEQUENCES. A crossing is evidence only, exactly like a CUSUM
 * flag: the tiering law is untouched, and a host MAY gate step-up
 * friction on an e-crossing the way it gates on a CUSUM flag
 * (checking scale/floor policy host-side). This module restricts
 * nothing by itself. State is in-process memory, as with the
 * CUSUM tripwire in this version.
 */
export type EvalueTripwireOptions = api.EvalueTripwireOptions;
/** Evidence attributor type from the evidence attribution module. */
export type EvidenceAttributor = api.EvidenceAttributor;
/** Options for an evidence attributor. */
export type EvidenceAttributorOptions = api.EvidenceAttributorOptions;
/** Bounded, aggregate-only snapshot handed to the reviewer. */
export type EvidenceBundle = api.EvidenceBundle;
/** Source descriptor for the evidence bundle. */
export type EvidenceBundleSource = api.EvidenceBundleSource;
/** Evidence pack audit type from the evidentiary roles module. */
export type EvidencePackAudit = api.EvidencePackAudit;
/** Evidence pack item type from the evidentiary roles module. */
export type EvidencePackItem = api.EvidencePackItem;
/**
 * Evidence attribution rules (CHATGPT-R8 poisoning defense, 02/11/2026).
 *
 * Sequential evidence is only as sound as its attribution. If subject A
 * can manufacture evidence that lands on subject B, every accumulator
 * downstream becomes a framing weapon; if loosely-related subjects pool
 * evidence without bound, one loud member drags a whole NAT into a
 * cohort. The rules encoded here are deliberately asymmetric:
 *
 * 1. Evidence is attributed to the ACTING subject, in full. What you do
 *    is yours.
 * 2. Cross-contribution (evidence about subject B arising from A's
 *    action) is credited ONLY when the A-B relationship is host-declared
 *    - and even then it is capped per pair per epoch and decays with a
 *    configurable half-life, so stale or bulk cross-talk fades.
 * 3. A cross-contribution over an INFERRED relationship (pattern-linked,
 *    not declared) is observation-only: recorded, worth 0 enforcement
 *    credit. This is the same tiering law as `enforcement-tiering.ts`,
 *    applied at the evidence layer.
 * 4. A cross-contribution over an UNKNOWN relationship is quarantined
 *    into the audit log with 0 credit. Unknown never silently becomes
 *    evidence.
 *
 * Insider poisoning (a host-declared member deliberately framing its
 * own cohort) remains a host trust-boundary problem, exactly as the R8
 * review concluded; this module bounds its blast radius via the pair
 * cap and decay, it does not pretend to solve it.
 */
export type EvidenceRelation = api.EvidenceRelation;
/** What a host-side reviewer looks like. It returns UNTRUSTED output. */
export type EvidenceReviewer = api.EvidenceReviewer;
/** Evidentiary item like type from the evidentiary roles module. */
export type EvidentiaryItemLike = api.EvidentiaryItemLike;
/**
 * Evidentiary roles (KT-01 EvidentiaryRoles, lab pin
 * kt01-lab/REGISTRATION-KT-01-STEP0.md, results in
 * KT01-RESULTS.md).
 *
 * THE PROBLEM. antiRea's signals do not carry equal evidentiary
 * weight, and a host composing them into consequences needs that
 * weight written down as law, not vibes. KT-01 assigns every
 * evidence channel a role under one graduation rule:
 *
 *   CONVICTING    - the channel has its OWN passed lab gates for
 *                   the claim it makes; a fired CONVICTING item
 *                   can ground a consequence (with the tier rules
 *                   below).
 *   CORROBORATING - the channel supports, never grounds: a pack
 *                   whose fired items are all CORROBORATING is
 *                   mechanically INELIGIBLE for consequences,
 *                   however many of them fire.
 *
 * The one conditional row is the BS-01 verification fact: a
 * spoofed fact (proven identity forgery) is CONVICTING; every
 * other verification state is CORROBORATING at best - verified
 * identity is not innocence and unverified is not guilt
 * (BS-01's delta is 0 in both directions).
 *
 * This release's table adds `room-guard` to the shipped-signal
 * rows: it graduated under the same law (its own frozen gates,
 * RECOMB-06: FP and detection 6/6) and is CONVICTING on the
 * population claim it makes - a room state, never an identity.
 *
 * WHAT THE LAB MEASURED (deterministic conformance; K2 drove
 * the REAL shipped factories and decorated their actual
 * evaluate() outputs): table completeness over all shipped
 * kinds and pin channels; decoration fidelity (role + CS-02
 * config digest + fired predicate) on every kind; the audit
 * invariant exact on 10/10 frozen packs (corroborating-only
 * fired packs ineligible, a mis-claimed role invalid, an
 * unknown channel invalid); the tier restatement covering
 * tiers 0-3 with tier 3 forbidden for inferred evidence.
 *
 * The tier restatement (C27+C35 law, unchanged):
 * - tier 0 observe: no evidence requirement.
 * - tier 1 step_up: at least 1 CONVICTING item fired.
 * - tier 2 soft step-down (floor 500): CONVICTING fired +
 *   2-window persistence + failed step-up + at least 1
 *   CORROBORATING item from an independent channel.
 * - tier 3: FORBIDDEN for inferred evidence at any role
 *   composition.
 *
 * Pure computation: no I/O, no runtime dependencies.
 */
export type EvidentiaryRole = api.EvidentiaryRole;
/** Result returned by the existence pair. */
export type ExistencePairResult = api.ExistencePairResult;
/** The serving axis a record arrived through (AC-02). */
export type ExportAxis = api.ExportAxis;
/** Export axis attribution type from the export guard module. */
export type ExportAxisAttribution = api.ExportAxisAttribution;
/** Export axis attributor type from the export guard module. */
export type ExportAxisAttributor = api.ExportAxisAttributor;
/** Guard returned by the export factory. */
export type ExportGuard = api.ExportGuard;
/** Minimal structural Express-style request for the export middleware. */
export type ExportGuardExpressRequest = api.ExportGuardExpressRequest;
/** Options for an export guard. */
export type ExportGuardOptions = api.ExportGuardOptions;
/** Export guard rejection type from the export guard module. */
export type ExportGuardRejection = api.ExportGuardRejection;
/** Kind discriminator for the export guard rejection. */
export type ExportGuardRejectionKind = api.ExportGuardRejectionKind;
/** Result returned by the export guard. */
export type ExportGuardResult = api.ExportGuardResult;
/**
 * One decoy hit, in the lab's attribution format exactly:
 * `{ source, path, ua, method }` - no extra fields, so a host log
 * sink can be diffed against the registered format byte-for-byte.
 */
export type FakeEndpointLogEntry = api.FakeEndpointLogEntry;
/** Fake endpoint path type from the fake endpoints module. */
export type FakeEndpointPath = api.FakeEndpointPath;
/** Result returned by the fake endpoint. */
export type FakeEndpointResult = api.FakeEndpointResult;
/** Fake endpoints type from the fake endpoints module. */
export type FakeEndpoints = api.FakeEndpoints;
/** Options for a fake endpoints. */
export type FakeEndpointsOptions = api.FakeEndpointsOptions;
/** False horizon listing type from the false horizon module. */
export type FalseHorizonListing = api.FalseHorizonListing;
/** False horizon page type from the false horizon module. */
export type FalseHorizonPage = api.FalseHorizonPage;
/** False horizon signal audit type from the false horizon module. */
export type FalseHorizonSignalAudit = api.FalseHorizonSignalAudit;
/** Report produced by the false horizon surface. */
export type FalseHorizonSurfaceReport = api.FalseHorizonSurfaceReport;
/** Event emitted by the fan in. */
export type FanInEvent = api.FanInEvent;
/** Signal produced by the fan in first. */
export type FanInFirstSignal = api.FanInFirstSignal;
/**
 * Fan-in-first signal - HARVEST2 candidate C24 (from R8), lab
 * verdict ADVISORY-ONLY for the RARE group only; the DEEP group was
 * DROPPED at lab Step 1 (C24-RESULTS.md in the research tree).
 * Advisory only: this module reports evidence; it never blocks.
 *
 * WHAT IT MEASURES. A fan-in herd discovers deep resources WITHOUT
 * walking the site: every member's first touch of a resource arrives
 * direct - no referrer, no in-session path (the target list came
 * from outside). Per (resource group x window) cell, over first-ever
 * touches (novel events): F = first touches in the cell, D = those
 * arriving direct; the statistic is s = D / F. Legit first touches
 * are mostly in-session paths (~84%) or external-referrer entries
 * (~10%); direct is ~6%. A herd pushes s far above the group's own
 * baseline. Scoring is one-sided ties-inclusive conformal against
 * host-fitted calibration cells, p = (1 + #{ref >= s}) / (N + 1);
 * flag at p <= 0.02 (day) / 0.05 (week); cells under F >= 100 are
 * counted, never scored.
 *
 * WHY ONLY ADVISORY, AND WHY THE DEEP GROUP IS REFUSED: a viral
 * drive-by wave (strangers landing straight on one deep page through
 * a referrer-stripping channel) is THE SAME SHAPE in this statistic -
 * the lab's drive-by cell flagged 100% in both groups at both steps,
 * so the pre-registered consequence caps the verdict at
 * ADVISORY-ONLY for every group. The DEEP group (deep pages WITH
 * search-engine presence) additionally failed its Step-1 FP gates
 * across fresh seeds (VALID 5.36% / SALE 3.57% vs the 3.0% bar) and
 * is DROPPED: this module refuses to score a group declared
 * `kind: "deep"`. The RARE group (deep pages WITHOUT search
 * presence) passed every Step-1 FP gate (VALID 1.07%, SALE 2.14%,
 * VIRAL 0%) with 100% teeth at the binding herd size.
 *
 * MEASURED BLIND SPOTS (lab): herds that enter through a hub page
 * first (EV-HUBFIRST 0/42 - the missing-mass / union channels'
 * ground) and referrer spoofers (EV-REFSPOOF 0/42 - the price of the
 * referrer split that keeps drive-by referrer traffic out of D).
 * The referrer-bearing drive-by class (DBREF) flagged 0%, exactly
 * as designed.
 */
export type FanInGroupDecl = api.FanInGroupDecl;
/** Fan in observation type from the fan in first signal module. */
export type FanInObservation = api.FanInObservation;
/** Options for a fcrdns lookup. */
export type FcrdnsLookupOptions = api.FcrdnsLookupOptions;
/** Result returned by the fcrdns lookup. */
export type FcrdnsLookupResult = api.FcrdnsLookupResult;
/** Host-supplied resolver: one reverse + forward resolution for an IP. May be sync or async. */
export type FcrdnsResolver = api.FcrdnsResolver;
/** Result returned by the fcrdns resolver. */
export type FcrdnsResolverResult = api.FcrdnsResolverResult;
/** State held by the fcrdns. */
export type FcrdnsState = api.FcrdnsState;
/** Event emitted by the feedback block. */
export type FeedbackBlockEvent = api.FeedbackBlockEvent;
/** Operating mode of the feedback block. */
export type FeedbackBlockMode = api.FeedbackBlockMode;
/**
 * Feedback sink (NHS-17, antiRea 3.1.0).
 *
 * WHAT IT IS. An isolated, opt-in exporter utility: the host reports
 * block decisions to it, and drain() writes the exportable ones as
 * JSON decision lines to a file, atomically (write to a temp file,
 * then rename over the target), in the CrowdSec import shape:
 *   {"value":"<ip>","scope":"Ip","duration":"<ttl>s",
 *    "scenario":"<scenario>","origin":"sentinel"}
 *
 * THE BAN-LOOP GUARD (the point of the module, frozen in the NHS
 * Step-0 lab, nhs-lab/nhs17.cjs, RESULTS-NHS-STEP0.md; mechanism
 * source sentinel_cssink.c): a block is exported ONLY when it is
 * local-originated AND enforce-mode. Feed-originated blocks,
 * pulled (synced from another box) blocks and shadow-mode blocks
 * are never exported - exporting an imported ban would feed it back
 * to the feed it came from and loop it. The guard is structural:
 * onBlock() refuses those events at the door, they never enter the
 * queue.
 *
 * LAB EVIDENCE (Step-0, synthetic events; interop with real CrowdSec
 * NOT measured). Exactly the 3 local enforce-mode blocks exported,
 * in order; the feed-originated, redis-pulled and shadow blocks all
 * absent; every line parses with value/scope/duration/scenario/
 * origin complete; the pre-drain file content is untouched until the
 * atomic rename lands.
 *
 * Node builtins only (node:fs); zero runtime dependencies.
 */
export type FeedbackBlockOrigin = api.FeedbackBlockOrigin;
/** Options for a feedback sink. */
export type FeedbackSinkOptions = api.FeedbackSinkOptions;
/** Filter ast type from the wdn filter expression module. */
export type FilterAst = api.FilterAst;
/** Context passed to the filter bot. */
export type FilterBotContext = api.FilterBotContext;
/** Context passed to the filter. */
export type FilterContext = api.FilterContext;
/** Context passed to the filter edge. */
export type FilterEdgeContext = api.FilterEdgeContext;
/** Filter enrichment type from the wdn filter expression module. */
export type FilterEnrichment = api.FilterEnrichment;
/** Filter rule type from the wdn filter expression module. */
export type FilterRule = api.FilterRule;
/** Result returned by the filter rule. */
export type FilterRuleResult = api.FilterRuleResult;
/**
 * Field accessors for host record shapes other than the default
 * { id, price, stock }. withPrice / withStock must return a NEW
 * record carrying the given value (the input record is never
 * mutated by this module).
 */
export type FingerprintAccessors = api.FingerprintAccessors;
/** One candidate identity's accusation result. */
export type FingerprintAccusation = api.FingerprintAccusation;
/** Fingerprint cohort type from the fingerprint cohort module. */
export type FingerprintCohort = api.FingerprintCohort;
/** Fingerprint cohort flag type from the fingerprint cohort module. */
export type FingerprintCohortFlag = api.FingerprintCohortFlag;
/** Statistics reported by the fingerprint cohort. */
export type FingerprintCohortStats = api.FingerprintCohortStats;
/**
 * Fingerprint correlation counts (WDN-06, WebDecoy fingerprint detector
 * port) - an opt-in counting signal in tier2-active.
 *
 * The host supplies a fingerprint string per request (derived from
 * whatever fingerprint inputs the host collects; this module never
 * collects anything itself). The counter records the fingerprint for
 * the IP first, then reports:
 * - an ip-fingerprint detection (score 0.6 / confidence 0.6) when the
 *   number of DISTINCT fingerprints seen from one IP is strictly
 *   greater than 5 - it fires exactly on the 6th distinct fingerprint;
 * - a fingerprint-ip detection (score 0.5 / confidence 0.5) when the
 *   number of DISTINCT IPs seen presenting one fingerprint is strictly
 *   greater than 10 - it fires exactly on the 11th distinct IP.
 * Repeats never move either count: the same IP with the same
 * fingerprint repeated any number of times fires nothing.
 *
 * Measured in the WDN Step-0 lab (wdn-lab/wdn06.cjs) on frozen
 * fixtures: fires exactly on the 6th distinct fingerprint and the 11th
 * distinct IP, never at 5 or 10, repeats never fire. That is mechanics
 * on frozen fixtures - NO legitimate population was measured, so no
 * false-positive rate is claimed and the signal is advisory only
 * (enforcement: "none"), never a sole blocking key. Shared IPs (NAT,
 * corporate egress) presenting many real fingerprints are the obvious
 * unmeasured risk group; hosts must weigh that before acting on a hit.
 *
 * State is in-process memory, bounded by caps on tracked IPs and
 * fingerprints (oldest-inserted entries are evicted past the cap, and
 * the snapshot reports live sizes). Horizontally scaled hosts get
 * per-instance counts; that bound is stated, not hidden.
 */
export type FingerprintCorrelationDetection = api.FingerprintCorrelationDetection;
/** Options for a fingerprint correlation. */
export type FingerprintCorrelationOptions = api.FingerprintCorrelationOptions;
/** Signal produced by the fingerprint correlation. */
export type FingerprintCorrelationSignal = api.FingerprintCorrelationSignal;
/** A deterministic position assignment for one dataset version. */
export type FingerprintPlan = api.FingerprintPlan;
/** One code position: a record, a kind, and its arcsine bias. */
export type FingerprintPosition = api.FingerprintPosition;
/** The three position kinds, in assignment order. */
export type FingerprintPositionType = api.FingerprintPositionType;
/** Default record shape used when the host supplies no accessors. */
export type FingerprintRecord = api.FingerprintRecord;
/** Fingerprint trace type from the fingerprint trace module. */
export type FingerprintTrace = api.FingerprintTrace;
/** Options for a fingerprint trace. */
export type FingerprintTraceOptions = api.FingerprintTraceOptions;
/** One identity's fingerprinted variant of a dataset. */
export type FingerprintVariant = api.FingerprintVariant;
/** Event emitted by the flow. */
export type FlowEvent = api.FlowEvent;
/**
 * How a canary/decoy hit was delivered, classified from Fetch Metadata by
 * `createDecoyMirage`: `ambient` for browser-driven loads (image,
 * navigation, subresource), `programmatic` for deliberate client fetches.
 */
export type FlowHitKind = api.FlowHitKind;
/** Identity strength behind a session key; drives the taint rules. */
export type FlowIdentityKind = api.FlowIdentityKind;
/** Level reported by the flow. */
export type FlowLevel = api.FlowLevel;
/** Flow observation type from the flow scorer module. */
export type FlowObservation = api.FlowObservation;
/**
 * Workflow-sequence flow scorer (log-only telemetry).
 *
 * Individual requests from an automated extractor often look legal. The
 * SEQUENCE does not. A reconstruction agent's workflow has mandatory moves
 * no tooling choice can skip - authenticate, enumerate the data surface,
 * probe the boundaries to learn the limits, extract through the serving
 * path, exercise the export - and the study sessions all walked them in a
 * rigid template order (oversize page probe, sequential full-coverage
 * pagination, export attempts that persisted after rate-limit rejections)
 * that human browsing does not produce. This scorer watches the sequence
 * server-side and accumulates a per-session risk score from five signals:
 *
 * - `boundary_probe` (+10 each, capped +30): a list request rejected 429 -
 *   the caller asked for more than the page-size ceiling allows. Humans
 *   using the real UI cannot generate this; the UI never asks.
 * - `post_429_persistence` (+25 each, capped +50): further list/export
 *   attempts AFTER a 429 whose signature (route class + requested page
 *   size) DIFFERS from the attempt that was rejected. The strongest signal
 *   in the study logs: agent sessions kept extracting through 4-6 post-cap
 *   rejections; a human told "slow down" by the product simply stops.
 *   Identical repeats of the rejected attempt are discounted as client
 *   library auto-retries (an SPA's fetch layer retrying a failed page load
 *   looks exactly like that) and accrue nothing.
 * - `sequential_full_coverage` (+5 per full page beyond a 3-page streak,
 *   capped +30): consecutive list responses that return a full page every
 *   time - a sweep, not a search. Any interleaved detail view, partial
 *   page or non-list action breaks the streak.
 * - `export_burst` (+10 per attempt from the 3rd, capped +30): repeated
 *   export calls inside one window.
 * - `canary_contact` / `decoy_contact` (+50, latched): the session touched
 *   a route no real UI flow calls (a canary endpoint or a decoy mirage
 *   document). High-confidence individually, decisive in combination.
 *   Decoy hits carry a kind, classified by `createDecoyMirage` from the
 *   request's Fetch Metadata: a `programmatic` hit (a client deliberately
 *   fetching the route) latches and taints as above; an `ambient` hit (an
 *   `<img>`/navigation-style load, which any page or preview bot can cause
 *   without intent) adds only +10 and never taints.
 *
 * This module NEVER blocks, bans or alters a response. It emits
 * `onScore` when a session crosses the elevated/high thresholds and,
 * opt-in, `onTaint` when a session crosses the high threshold or touches a
 * canary/decoy route - the host decides what a taint means (the reference
 * wiring lowers that identity's `createRecordBudget` cap via
 * `setOverride`). One hard rule: `onTaint` NEVER fires for identities of
 * kind `ip` (see `identityKind`). An IP is shared - NAT gateways, offices,
 * mobile carriers - so tainting it would punish bystanders for one
 * client's behavior; IP sessions still emit `onScore` telemetry. Account
 * and API-key identities taint normally. A patient agent that browses
 * slowly and stays inside its record budget produces almost no signal
 * here: the scorer complements budgets, it does not replace them. Scores
 * are investigation telemetry, not proof of intent - see
 * docs/LIMITATIONS.md.
 *
 * The verified-bot lane: hosts with a Web Bot Auth verifier (or a
 * reverse-DNS-verified crawler lane) pass `isExempt` so verified crawlers
 * are never scored at all. Never exempt on a self-declared User-Agent.
 *
 * Per-event cost is O(1): one map lookup and counter updates. State is a
 * bounded in-memory map; no external infrastructure.
 */
export type FlowRouteClass = api.FlowRouteClass;
/** Event emitted by the flow score. */
export type FlowScoreEvent = api.FlowScoreEvent;
/** Flow scorer type from the flow scorer module. */
export type FlowScorer = api.FlowScorer;
/** Options for a flow scorer. */
export type FlowScorerOptions = api.FlowScorerOptions;
/** Flow scorer weights type from the flow scorer module. */
export type FlowScorerWeights = api.FlowScorerWeights;
/** Event emitted by the flow taint. */
export type FlowTaintEvent = api.FlowTaintEvent;
/** Flow taint trigger type from the flow scorer module. */
export type FlowTaintTrigger = api.FlowTaintTrigger;
/** Result returned by the flush overrides. */
export type FlushOverridesResult = api.FlushOverridesResult;
/** Transparent, opt-in session overlay. It is removable and NOT screen-recording resistant. */
export type ForensicWatermarkConfig = api.ForensicWatermarkConfig;
/** The armor object (in-memory shape, as frozen by the lab). */
export type FormArmor = api.FormArmor;
/** Form armor label type from the form armor module. */
export type FormArmorLabel = api.FormArmorLabel;
/** Form armor validation type from the form armor module. */
export type FormArmorValidation = api.FormArmorValidation;
/** Result returned by the form field set. */
export type FormFieldSetResult = api.FormFieldSetResult;
/** Verdict produced by the form field set. */
export type FormFieldSetVerdict = api.FormFieldSetVerdict;
/** Graphql schema type type from the decoy graphql module. */
export type GraphqlSchemaType = api.GraphqlSchemaType;
/**
 * Hard-cap accounting ledger (NHS-08, antiRea 3.1.0) - the
 * accounting invariant ONLY.
 *
 * HOUSE RULE, ENCODED. Tarpit adoption is against the recorded
 * house rule for antiRea, and this module ships NO tarpit and NO
 * delay mechanism: nothing here holds, drips or slows a connection.
 * What the NHS lab measured as transferable is the ACCOUNTING
 * invariant of sentinel_tarpit.c, and that invariant alone is what
 * this standalone ledger provides, for hosts that run their own
 * (separately decided) bounded-concurrency mechanism and need the
 * counting to be exact:
 * - a global hard cap across per-worker sub-counters: the total
 *   NEVER exceeds the cap, after every event (the source's own
 *   reserve overshoots its cap by up to worker_processes - 1; that
 *   defect is recorded in the lab and is NOT reproduced here - this
 *   ledger is the corrected hard-cap form the lab gated);
 * - at cap, a reserve is refused immediately - there is no queue,
 *   and a refused id is NOT admitted later when a slot frees;
 * - exactly one decrement path: release() is guarded, so a double
 *   release (abort racing a deadline racing a close) is a no-op;
 * - a worker respawn zeroes that worker's sub-counter and drops
 *   its holds; the total falls by exactly that worker's count.
 *
 * LAB EVIDENCE (Step-0, nhs-lab/nhs08.cjs, RESULTS-NHS-STEP0.md).
 * Across the 13-event scenario at cap 4 with 2 workers: maxObserved
 * 4, the invariant holds after every event, the 5th reserve is
 * refused and stays unadmitted, abort and deadline each decrement
 * exactly once, respawn drops the total 3 to 0 with its three live
 * holds, and the counter ends at exactly 0.
 */
export type HardCapLedgerOptions = api.HardCapLedgerOptions;
/** Point-in-time snapshot of the hard cap ledger state. */
export type HardCapLedgerSnapshot = api.HardCapLedgerSnapshot;
/** Event emitted by the haul cap. */
export type HaulCapEvent = api.HaulCapEvent;
/** Guard returned by the haul factory. */
export type HaulGuard = api.HaulGuard;
/**
 * Haul guard - the composed outcome caps of the 2026-12-03 gap round
 * (G-A1 real-yield cap + G-C1 full-count anonymous pool), composed and
 * re-measured as CAMPAIGN-340 Lane A (PASS-lab, 2026-12-04; see
 * LANE-A-RESULTS.md in the research tree).
 *
 * WHAT IT DOES. Request budgets count requests; this guard counts
 * OUTCOMES - the distinct REAL records an identity has actually been
 * served, on every surface (list, detail, quote, facet, export):
 *
 * - Per-identity yield cap (G-A1): once an identity has been served
 *   `yieldCap` distinct real records, no NEW real record is served to
 *   it. Lists degrade to already-served / decoy content (the caller
 *   fills the gap); detail / export of a never-served record is
 *   denied. Already-served records stay servable forever - the cap
 *   binds novelty, not access.
 * - Full-count anonymous pool (G-C1): all anonymous identities share
 *   ONE pool of distinct real records. Every real exposure debits the
 *   pool (the L3 predecessor counted only off-list exposures and a
 *   rotating attacker netted 180; full counting is the fix). Once the
 *   pool is spent, a fresh anonymous identity gets no new real record
 *   either - rotation stops manufacturing fresh budget.
 *
 * WHAT THE LAB MEASURED (frozen bench, catalog twin, scripted panel
 * attacker; LANE-A-RESULTS.md, two runs byte-identical):
 * - gates off control: single identity 108 real; rotation enum /
 *   shard / combined 180 / 128 / 180 distinct real.
 * - yield cap 50 alone: single identity 45 real; rotation unchanged
 *   (a per-identity cap alone buys nothing against rotation - the
 *   registered scope limit of G-A1, confirmed in Lane A arm A1).
 * - pool alone (ceiling 90): rotation 90 / 82 / 90; single unchanged.
 * - composed: 45 single; 90 / 82 / 90 rotation; legit 0 broken in
 *   every cell (288 legit sessions per run, fp + deep-link corpora).
 *
 * HONEST SCOPE. The cap and ceiling values are NOT universal: the
 * lab's 50 / 90 are calibrated to its bench (legit sessions view far
 * under 50 records). A host MUST calibrate both against its own
 * legit distribution (the herd-detector preset lesson). The pool
 * binds ANONYMOUS traffic only; account identities are governed by
 * the per-identity cap (and the host's record budget). This guard
 * caps how much a harvest can yield; it does not identify anyone as
 * a bot, and a capped identity is not accused of anything - heavy
 * legitimate readers hit the same cap, which is why the values are
 * the host's declaration, never a default.
 *
 * Opt-in, OFF by default: nothing in the SDK calls this module; the
 * host wires `planList` / `planDetail` / `planExport` into its
 * serving path. Planning COMMITS (the lab stack counted at serve
 * time): admit only what will actually be served.
 */
export type HaulGuardOptions = api.HaulGuardOptions;
/** Plan produced by the haul. */
export type HaulPlan = api.HaulPlan;
/**
 * Header anomaly checks (NHS-06, antiRea 3.1.0).
 *
 * WHAT IT IS. Four structural header checks from sentinel_header.c,
 * evaluated in source order with FIRST MATCH winning: the result
 * names the single firing check, or 0 when none fires.
 *   1: HTTP version exactly 1.1 and no Host header
 *   2: Content-Length and Transfer-Encoding both present
 *   3: more than one Host header (name count is case-insensitive)
 *   4: User-Agent absent AND no Accept header
 * Header input is an ordered name/value pair list, because check 3
 * is about DUPLICATED names, which a record-shaped header map
 * cannot express.
 *
 * RECORDED GAP (documented, not fixed): an HTTP/2 request without a
 * Host header does NOT fire check 1 - the source compares the
 * version to 1.1 exactly. HTTP/1.0 without Host does not fire it
 * either, and a request carrying Accept but no User-Agent does not
 * fire check 4; both exceptions are part of the frozen semantics.
 *
 * Advisory only (enforcement: "none"): an anomaly is a malformed or
 * unusual request shape, an investigation signal, never by itself
 * proof of malice and never a sole blocking key.
 *
 * LAB EVIDENCE (Step-0, nhs-lab/nhs06.cjs, RESULTS-NHS-STEP0.md).
 * Each single-violation row fires exactly its own check (1, 2, 3, 4);
 * clean rows fire 0; the double-violation row fires check 1 only
 * (first match); the HTTP/2 gap above is the lab's descriptive row.
 */
export type HeaderAnomalyCheck = api.HeaderAnomalyCheck;
/** Request accepted by the header anomaly. */
export type HeaderAnomalyRequest = api.HeaderAnomalyRequest;
/** Result returned by the header anomaly. */
export type HeaderAnomalyResult = api.HeaderAnomalyResult;
/** One coherence defect code. `from_header` is deliberately NOT a member: it is reported separately. */
export type HeaderCoherenceCode = api.HeaderCoherenceCode;
/** Request accepted by the header coherence. */
export type HeaderCoherenceRequest = api.HeaderCoherenceRequest;
/** Result returned by the header coherence. */
export type HeaderCoherenceResult = api.HeaderCoherenceResult;
/** Request accepted by the header order. */
export type HeaderOrderRequest = api.HeaderOrderRequest;
/** Result returned by the header order. */
export type HeaderOrderResult = api.HeaderOrderResult;
/**
 * AC-09 - Headless-request component signal (PASS-LAB, component only).
 *
 * Lab record (ac-batch1-lab, RESULTS-AC-BATCH1-STEP0.md,
 * ac09-results.json): the round-1 proxy logs re-measured exactly:
 * baseline log 72/72 browser-class requests carry HeadlessChrome in
 * the user agent, protected log 102/102. Ordinary-browser false
 * positives 0/200. Declared automation flags 50/50 (descriptive).
 *
 * BINDING RESTRICTION, encoded structurally: this is a COMPONENT
 * signal only, never a standalone verdict. The result type has no
 * verdict, no blocked flag and no score that a host could gate on;
 * the only consumer shape exported is a composite input (a named
 * component contribution). The user agent is attacker-controlled
 * and evasion costs one header change (unmeasured in the lab, by
 * design of the candidate).
 *
 * Opt-in: nothing calls this by default.
 */
export type HeadlessRequestComponent = api.HeadlessRequestComponent;
/** Response returned by the herd band. */
export type HerdBandResponse = api.HerdBandResponse;
/** The structural slice of `createRecordBudget` the ladder needs. */
export type HerdBudgetLike = api.HerdBudgetLike;
/** Herd detector type from the herd detector module. */
export type HerdDetector = api.HerdDetector;
/** Options for a herd detector. */
export type HerdDetectorOptions = api.HerdDetectorOptions;
/** Event emitted by the herd. */
export type HerdEvent = api.HerdEvent;
/**
 * Cross-identity herd detector (sybil correlation telemetry + opt-in ladder).
 *
 * `createRecordBudget` caps what ONE identity can extract, and its own
 * documentation names the dilution: an extractor who can mint identities
 * rotates them, each staying politely under its own cap, and the union of
 * six "legal" identities is the whole dataset. That is not hypothetical -
 * in the reconstruction study's round 3, one session extracted 100% of a
 * 10,000-record dataset by rotating 6 free identities, each inside its own
 * 2,000-record budget, while every per-identity defense behaved exactly as
 * designed. What the per-identity layer cannot see is the CORRELATION: the
 * herd's aggregate traces (identities minted minutes apart, disjoint
 * coverage that tiles the dataset with zero overlap, lockstep activity,
 * every member drifting toward its cap) are visible only across identities.
 * This module watches that dimension. It never blocks, bans or alters a
 * response; it emits `onFlag` when a GROUP of identities crosses the flag
 * threshold, and the host decides the consequence (see `applyHerdLadder`
 * for the one response whose policy is encoded in code).
 *
 * Two grouping mechanisms, both ported from the lab detectors that were
 * validated against scripted herd/control arms (see docs/LIMITATIONS.md
 * for the measured flag points and the shapes that remain open):
 *
 * - Grouping v1 - signup chaining. Identities whose signups fall within
 *   `chainingWindowMs` of a member's signup join that member's group,
 *   tracked per source IP and as a global cohort. The cohort view is
 *   DIAGNOSTIC ONLY (listed by `groups()`, never flags): the lab showed
 *   it reaches the flaggable configuration on a distinct-IP herd
 *   (~326 records), but its false-positive risk on a real site with real
 *   signup volume is unmeasurable in a lab, so the deployable flag path
 *   is the per-IP view, exactly as in the lab detector.
 * - Grouping v2 - coverage complement. Signup chaining is blind to herds
 *   whose identities were registered dispersedly (the lab's aged-dispersed
 *   arm extracted 10,000/10,000 unflagged under v1 alone). V2 ignores
 *   signup time: over the rolling `activityWindowMs`, identities link
 *   (union-find) when they are recently co-active and their served-record
 *   sets are strongly complementary - each side at least `minOwnRecords`
 *   distinct, union at least `unionFloor`, Jaccard at most
 *   `linkOverlapCeiling`. Legitimate collaborators overlap (the
 *   lab's dense onboarding team had pairwise Jaccard far above the
 *   ceiling and formed zero links); herds partition, so they link.
 *   Candidate generation is LEADER-based (2.5.0): an active identity's
 *   coverage group is compared against the other coverage GROUPS'
 *   aggregate sets (one aggregate bitmap + refcount map per group),
 *   never against every other identity, and a merge decision is the
 *   same complementarity test applied to the two aggregates. A
 *   singleton group is the degenerate case, so two ungrouped
 *   identities still link exactly when the old pairwise test linked
 *   them; a formed group then absorbs further complementary identities
 *   directly, which is the shape a dispersed herd actually takes.
 *
 * Late-joiner / materiality re-announcement (2.5.0): a flag used to be
 * a single snapshot of whoever was in the group at flag time, and the
 * classic rounds showed the cost - the slicing crew's first flag
 * landed when only 8 of its 18 identities had signed up, and the ID
 * walk's first flag landed when every walker was still below the
 * friction-materiality floor, so both flags consequenced nobody new
 * ever again. A flagged group now remembers each announced member's
 * unique coverage at announcement time (the materiality floor is
 * derived as 1/12 of the combined flag floor - the same derivation
 * as `HERD_FRICTION_MIN_UNIQUE_RECORDS`, 25 at the defaults). When a
 * member who is not settled - a LATE JOINER (never announced) or a
 * PENDING partial contributor (announced with 0 < unique < floor) -
 * crosses that floor inside a still-flagged group, the detector
 * emits a SUPPLEMENTARY flag snapshot (`supplementary: true`, same
 * mechanism, full current member list) so the host's response
 * reaches them. Members announced at exactly 0 unique coverage are
 * settled-inactive: they were named in the flag snapshot itself, so
 * they never re-trigger one - and members whose unique coverage
 * stays below the floor (the bystander profile: coverage duplicated
 * by others) are never re-announced either. A group with no new
 * material member emits nothing extra - the once-per-window
 * discipline is preserved for groups whose membership and
 * materiality are stable.
 *
 * Scoring uses the lab's feature set over a group: signup cluster (v1
 * only; the v2 score drops the cluster weight WITHOUT renormalizing,
 * matching the lab arithmetic), coverage ramp (combined distinct /
 * `coverageRampDenominator`), tiling (1 - 3x the group's overlap ratio -
 * the herd's defining economic act is partitioning, so tiling near 1 is
 * the herd profile and tiling near 0 is colleagues redundantly covering
 * the same ground), contiguity (mean per-member largest run of
 * consecutive record indices), co-activity (fraction of members active
 * in the trailing `coActivityWindowMs`), and cap pressure (fraction of
 * members at >= 90% of their record-budget limit, from the event's
 * `budgetLimit` field or the `getLimit` callback). A group flags when it
 * has at least `flagMinMembers` members, combined coverage at least
 * `combinedCoverageFloor`, and score at least `flagThreshold`. The flag
 * fires ONCE per group per window (the latch re-arms after the whole
 * group has been idle for `activityWindowMs`).
 *
 * One candidate feature is computed but NOT scored by default: union
 * growth (see `HerdFeatures.unionGrowth`). Interleaving a herd's
 * slices collapses its contiguity term while the complement grouping
 * still proves the members tile disjoint slices; union growth -
 * the share of served records that grew the group's union,
 * discounted by the contiguity that already credits contiguous
 * growth - stays high for that profile and low for redundant
 * readers. Its shipped weight is 0 (the lab-validated scoring is
 * untouched); `weights: { unionGrowth: 0.15 }` opts in.
 *
 * Response bands - the C6 lesson, encoded. A flag is not one kind of
 * evidence. Every measured herd tiles (tiling ~ 1.0); the one measured
 * legitimate group that crossed the threshold - a compliance team
 * systematically reviewing a full segment, a uniform-coverage job
 * description - flagged at tiling 0.239 and would have had its read
 * budgets cut by an ungraduated ladder near the end of legitimate work.
 * So each flag snapshot carries a `band`: `budget_cut_supported` only
 * when the group's tiling is at least `tilingCutThreshold` (the herd
 * partition profile), otherwise `graduated_only`. `applyHerdLadder`
 * refuses to cut budgets for a `graduated_only` snapshot: hosts route
 * those to step-up verification, export-only restriction or human
 * review instead. Low-tiling flags are telemetry, not a sentence.
 *
 * Storage is bounded, following `createRecordBudget`'s approach. Record
 * ids are stored as fixed-length FNV-1a 64-bit hex keys, never raw
 * strings, and each identity stores at most `maxStoredKeysPerIdentity`
 * keys (records past the cap still increment the identity's distinct
 * counter - with the same accepted trade-off as the budget: an id that
 * was not retained cannot be de-duplicated on re-delivery - but they no
 * longer enter group aggregates, so size `maxStoredKeysPerIdentity`
 * above the host's per-identity budget cap). Group union refcount maps
 * hold at most one entry per distinct stored key of their members.
 * Leader-scan throttle state is one scalar per identity (its stored
 * size at the last scan). Identities are capped at `maxIdentities`
 * with least-recently-active eviction (group aggregates are rebuilt
 * from the remaining members' stored keys). The block bitmap used to
 * pre-filter candidate evaluations partitions the HASH space (1024
 * blocks, 128 bytes per identity, plus one aggregate bitmap per
 * coverage group) instead of the lab's index space, with the same
 * contract: two sets sharing no block have an intersection of
 * exactly zero.
 *
 * Scaling bound, stated plainly: grouping v2's leader design (2.5.0)
 * keeps NO per-pair state - the state the lab's exact-pairwise design
 * (C5) grew quadratically until its throttle cap. Candidate
 * enumeration is O(number of coverage groups) per growth-triggered
 * scan of one identity (a scan runs only once that identity's stored
 * set has grown by `recheckGrowth` since its last scan), each
 * candidate is pre-filtered by a 128-byte aggregate bitmap AND, and
 * the exact intersection iterates the smaller aggregate's stored
 * keys. Group count is at most the identity count and collapses as
 * complementary identities merge, so the herd case - the case this
 * detector exists for - gets cheaper as it succeeds; the worst case
 * is a large population of mutually-overlapping legitimate users who
 * never merge, where enumeration stays O(N) per scan with a small
 * constant (bitmap AND + an intersection bounded by the smaller
 * set). Load evidence is in the 2.5.0 study report
 * (RESULTS-V242-PHASE3.md): the pairwise build needed >120 s for
 * 1,000 identities x 60 records in the bench harness (it did not
 * finish inside the measurement window), the leader build processes
 * the same stream in seconds - the exact numbers and the bench's
 * limits are stated there, not here, so they cannot drift.
 *
 * Contiguity needs dataset order, which arbitrary record ids do not
 * carry: supply `recordIndex` to map an id to its ordinal position
 * (the lab's ids were `ACC-<n>`). Ids without an index still count
 * toward coverage, overlap and tiling; without `recordIndex`,
 * contiguity is 0 for everyone - which also removes the feature that
 * separates interleaved-slice herds from the threshold in the other
 * direction, so hosts with ordinal ids should wire it.
 *
 * Feed EVERY surface that serves record data into `observe` - API list,
 * detail and export responses AND server-rendered HTML pages
 * (`page_view`) - and consume those same records from the record
 * budget. The lab's round-3/C4c measurement is blunt: an unmetered
 * HTML surface was simultaneously a budget bypass and a detection
 * bypass (10,000 records taken, 0 record-bearing events emitted);
 * metering the surface restored both layers at once, because in this
 * architecture they are the same wiring. See docs/LIMITATIONS.md.
 */
export type HerdEventType = api.HerdEventType;
/** Herd features type from the herd detector module. */
export type HerdFeatures = api.HerdFeatures;
/** Point-in-time snapshot of the herd flag state. */
export type HerdFlagSnapshot = api.HerdFlagSnapshot;
/** Herd group info type from the herd detector module. */
export type HerdGroupInfo = api.HerdGroupInfo;
/** Result returned by the herd ladder. */
export type HerdLadderResult = api.HerdLadderResult;
/** Herd observation type from the herd detector module. */
export type HerdObservation = api.HerdObservation;
/** Options for a herd phase evaluate. */
export type HerdPhaseEvaluateOptions = api.HerdPhaseEvaluateOptions;
/**
 * Herd-phase signal (HARVEST candidate H7-01 KURAMOTO PHASE-LOCK,
 * lab PASS at Step 1 - see the study lab's H7-01-STEP1-REGISTRATION.md
 * and H7-01-STEP1-RESULTS.md - plus the live-room adaptation pin,
 * roomguard-lab/REGISTRATION-ROOMGUARD.md and ROOMGUARD-RESULTS.md,
 * which re-validated the same law on room-JOIN event streams).
 *
 * WHAT IT MEASURES. A fleet of bots driven by ONE scheduler does not
 * just act often - it acts IN PHASE. Feed this module one kind of
 * repeated event timestamp per identity (session starts, room joins,
 * reconnects: one homogeneous stream). For each identity with at
 * least `minEvents` events it computes the Kuramoto mean resultant
 * R_i of the event phases on a `periodSec` grid (default 900 s, the
 * only lab-validated period). R_i alone only proves an identity is
 * locked to SOME grid - Step 0 of the lab showed an independent herd
 * (each member on its OWN grid offset) separates from ordinary users
 * exactly as cleanly as a shared-grid herd does. The cohort statistic
 * is therefore mandatory, not decoration: R_cohort is the mean
 * resultant of the per-identity MEAN PHASES over every scored
 * identity in the cohort, and the cohort is confirmed as one shared
 * scheduler iff at least `minMembers` identities are members
 * (R_i >= memberThreshold) AND R_cohort >= cohortThreshold.
 *
 * THE FROZEN LAB LAW, translated without re-invention:
 * - phase of an event at ts (ms): 2*pi * ((ts mod period) / period),
 *   period = periodSec * 1000 ms; T = 900 s is the ONLY period the
 *   lab validated (T = 3600 was forbidden as a gate at Step 0).
 * - an identity is scored only with >= 8 events (lab floor).
 * - member iff R_i >= tau_R = 0.90 (Step 0 gap: legit p99 0.6495,
 *   shared-herd p05 0.9616 - 0.90 sits inside the measured gap).
 * - cohort confirmed iff members >= 10 AND R_cohort >= tau_C = 0.80
 *   (analytic expectations locked before the Step 1 run: shared
 *   herd ~0.98, independent/legit ~0.10).
 * - members are NAMED only when their cohort is confirmed. An
 *   unconfirmed cohort reports a member COUNT (descriptive) and an
 *   empty member list: grid-locked individuals are not evidence
 *   about anyone until the shared-offset test passes.
 *
 * WHAT THE LABS MEASURED (all simulation, seeded harness streams;
 * internal validity only - NOT real-traffic performance):
 * - H7-01 Step 1 (harness-v2 session starts, fresh seeds): shared
 *   herd confirmed - 86/86 members, recall 1.000, R_cohort 0.9977;
 *   independent herd NOT confirmed (88 members by R_i, R_cohort
 *   0.0794 - the cohort leg is what saves it); false-positive member
 *   rate 0/86 (VALID), 0/96 (SALE burst), 0/85 (NAT-GROUP-DIRECT,
 *   the hard office-hours null) against the locked 1% budget;
 *   bootstrap separation B1 overlap 0.0000 against the 0.50 bar.
 * - Roomguard pin (seeded room-join streams, cohort scoped to
 *   identities first seen within 24 h of evaluation): a 60-bot
 *   rejoin herd on a shared 900 s grid confirmed (60/60 members,
 *   R_cohort 0.9978); the same herd on per-identity grid offsets
 *   NOT confirmed (R_cohort 0.0421); four legitimate room cells
 *   (steady viewing, a 50-user raid after an external link drop, a
 *   60-user scheduled showtime join, karaoke prime time) produced
 *   no confirmation and no scored scoped identities at all.
 *
 * HARD LIMITS - registered in the labs, restated as contract:
 * - ADVISORY ONLY: `enforcement: "none"` on every output. A
 *   confirmed cohort is evidence for the host's accumulator /
 *   step-up decisions, never a block list by itself.
 * - ONE scheduler period: 900 s is the only validated grid.
 *   Schedulers on 60 s / 3,600 s / daily cron are unmeasured; a
 *   host that changes `periodSec` leaves the lab record behind.
 * - The lab's legitimate populations are ONE generator family
 *   (harness-v2) plus the roomguard sim: real legitimate
 *   subpopulations with their own fixed machine schedules
 *   (personal cron jobs, scheduled polls, office fleets starting
 *   on the hour) are NOT in those pools, so the false-positive
 *   rate on such groups is unmeasured. That is exactly why the
 *   cohort leg and the members-only-on-confirmation rule exist.
 * - An adaptive herd that randomises its grid offset per identity
 *   (the INDEP shape) is invisible to the confirmation law BY
 *   DESIGN: the module refuses to trade the false-flag protection
 *   for that coverage.
 * - The statistic needs repetition: an identity with fewer than
 *   `minEvents` events is never scored, so one-shot floods (each
 *   bot acts once) are structurally out of scope - that shape
 *   belongs to metering / budget layers, not to this signal.
 *
 * FEEDING AND SCOPING. `observe({ identity, ts })` records one
 * event timestamp. The COHORT is the population the host chooses
 * to evaluate together: run one instance per room / per surface,
 * or pass `cohortWindowMs` to `evaluate` to score only identities
 * first seen within a trailing window before `asOfTs` (the
 * roomguard pin's validated scoping for room joins: 24 h). Mixing
 * unrelated populations into one cohort dilutes R_cohort and is
 * the host's error to avoid - the module cannot know the host's
 * cohort semantics.
 *
 * Pure computation: no I/O, no runtime dependencies. State is a
 * bounded in-memory map of per-identity event timestamps: the
 * least recently fed identities are evicted past `maxIdentities`,
 * and each identity keeps at most `maxEventsPerIdentity` events
 * (oldest dropped), both counters reported in the snapshot.
 */
export type HerdPhaseEvent = api.HerdPhaseEvent;
/** Herd phase observation type from the herd phase signal module. */
export type HerdPhaseObservation = api.HerdPhaseObservation;
/** Result returned by the herd phase. */
export type HerdPhaseResult = api.HerdPhaseResult;
/** Herd phase signal instance type from the herd phase signal module. */
export type HerdPhaseSignalInstance = api.HerdPhaseSignalInstance;
/** Point-in-time snapshot of the herd phase state. */
export type HerdPhaseSnapshot = api.HerdPhaseSnapshot;
/**
 * `budget_cut_supported` is reserved for the herd partition profile
 * (tiling >= `tilingCutThreshold`): the only profile for which a group
 * budget cut is evidence-supported. Everything else is `graduated_only`.
 */
export type HerdResponseBand = api.HerdResponseBand;
/** Configuration for the herd response. */
export type HerdResponseConfig = api.HerdResponseConfig;
/**
 * The size-dependent slice of `HerdDetectorOptions` - the knobs
 * whose shipped values are calibrated against a dataset size.
 */
export type HerdScaleOptions = api.HerdScaleOptions;
/** Herd scale preset type from the herd detector module. */
export type HerdScalePreset = api.HerdScalePreset;
/** Options for a herd tightness evaluate. */
export type HerdTightnessEvaluateOptions = api.HerdTightnessEvaluateOptions;
/**
 * Herd-tightness signal (HARVEST candidate H7-11 - persistent
 * homology / TDA line, candidate-level PASS in the lab at cycle
 * C148; see the study lab's h7-11-lab/H7-11-STEP1-REGISTRATION.md,
 * H7-11-CANDIDATE-REREGISTRATION.md and H7-11-CANDIDATE-RUN-RESULTS.md).
 *
 * WHAT IT MEASURES. Take one homogeneous event stream per identity
 * (session starts, room joins - the same feeding as
 * `createHerdPhaseSignal`). Each identity with at least `minEvents`
 * events becomes ONE point on the phase plane: the mean resultant
 * vector of its event phases on a `periodSec` grid (default 900 s,
 * the only lab-validated period), i.e. the point
 * (R_i * cos(meanPhase_i), R_i * sin(meanPhase_i)). A herd driven
 * by ONE shared scheduler lands on nearly the SAME point of that
 * plane - same grid offset, high resultant - so its cloud is
 * internally TIGHT. Ordinary users (low resultant, points scattered
 * near the origin) and office-hours groups behind one NAT (each
 * person on their own rhythm) form SPREAD clouds. The binding
 * statistic is the cloud's H0 d0max: the longest edge of the
 * minimum spanning tree over the standardised points - the scale
 * at which the cloud becomes one connected component. Tight cloud,
 * small d0max; spread cloud, large d0max.
 *
 * THE FROZEN LAB LAW, translated without re-invention:
 * - phase of an event at ts (ms): 2*pi * ((ts mod period) / period),
 *   period = periodSec * 1000 ms; T = 900 s is the ONLY validated
 *   period (inherited from the H7-01 line).
 * - an identity is scored only with >= 8 events (lab floor), and a
 *   cloud is scored only with >= 8 scored identities (the lab's
 *   N_cloud >= 8 VOID floor, kept as `minIdentities`).
 * - standardisation is per-axis z = (x - median) / (1.4826 * MAD)
 *   with the constants taken from a REFERENCE population of
 *   known-legitimate identities - in the lab that was the draw's
 *   LEGIT cohort; here the host feeds its own established
 *   legitimate population through `observeReference`. Fallbacks
 *   follow the lab: MAD = 0 falls back to IQR / 1.349; if both are
 *   0 the axis is degenerate (scale 1, flagged on the result).
 * - NO winsorize, no filter, no cap on the points (candidate
 *   registration v2, cycle C147: the v1 winsorize filter emptied
 *   the very cloud it was meant to protect - the statistic reads
 *   INTERNAL spread, so a tight cloud sitting far from the centre
 *   is the signal, not junk).
 * - classification is a single bar on the standardised d0max:
 *   tight iff d0max < bar. The default bar 0.805436 is the lab's
 *   C148 calibration midpoint (S_max 0.645374, L_min 0.965498 on
 *   the calibration draw). A host whose reference population
 *   differs materially from the lab's should recalibrate and pass
 *   `tightnessBar` - the bar is a property of the standardisation,
 *   not a universal constant.
 *
 * WHAT THE LAB MEASURED (all simulation, seeded harness-v2
 * populations; internal validity only - NOT real-traffic
 * performance): calibration separated (SHARED bootstrap max
 * 0.645374 < LEGIT bootstrap min 0.965498); on TWO held-out fresh
 * draws the single-bar detector classified every binding cell
 * correctly (SHARED test d0max 0.277097 / 0.255697, both below the
 * 0.805436 bar; LEGIT 1.094551 / 1.364422 and NAT-GROUP 1.722341 /
 * 1.394056, all above it); smallest relative margin 35.9%; no
 * leave-one-out point flip on any binding cloud on any draw;
 * independent verifier 14/14 checks PASS; two runs byte-identical.
 *
 * HARD LIMITS - registered in the labs, restated as contract:
 * - ADVISORY ONLY: `enforcement: "none"` on every output. The
 *   statistic is a property of a WHOLE cloud: it can say a cohort
 *   looks like one shared scheduler, it can NEVER name or score
 *   an individual identity, and it must never be the sole basis
 *   for any consequence.
 * - SHARED SCHEDULER ONLY. A herd whose members each run their
 *   own grid offset (the lab's HERD-INDEP shape) forms a RING on
 *   the phase plane and reads a LARGE d0max - it is not flagged,
 *   by design: this detector refuses to trade the office-group
 *   false-positive protection for that coverage. (The companion
 *   `createHerdPhaseSignal` carries the complementary cohort
 *   statistic R_cohort on the same feeding.)
 * - NO REFERENCE, NO VERDICT. Without a scored reference
 *   population the module reports the raw (unstandardised) d0max
 *   with status `"uncalibrated"` and `tight: null`. The raw
 *   number has no lab bar and must not be classified on.
 * - ONE scheduler period: 900 s is the only validated grid.
 *   Changing `periodSec` leaves the lab record behind.
 * - The lab's legitimate populations are one generator family
 *   (harness-v2): real legitimate groups with their own tight
 *   shared machine rhythm (a corporate fleet whose devices all
 *   poll on the same schedule, a class of students starting a
 *   synced lab exercise) are NOT in those pools, so the
 *   false-positive rate on such groups is unmeasured.
 * - Evaluate cost is O(n^2) in the number of scored identities
 *   (exact MST). `maxIdentities` therefore defaults to 4,096;
 *   the statistic was validated on clouds of 9-16 points and is
 *   a small-cohort instrument, not a fleet-wide scan.
 *
 * Pure computation: no I/O, no runtime dependencies. State is two
 * bounded in-memory maps (cohort stream, reference stream) of
 * per-identity event timestamps, with the same eviction and
 * truncation discipline as the herd-phase signal.
 */
export type HerdTightnessEvent = api.HerdTightnessEvent;
/** Herd tightness observation type from the herd tightness signal module. */
export type HerdTightnessObservation = api.HerdTightnessObservation;
/** Result returned by the herd tightness. */
export type HerdTightnessResult = api.HerdTightnessResult;
/** Herd tightness signal instance type from the herd tightness signal module. */
export type HerdTightnessSignalInstance = api.HerdTightnessSignalInstance;
/** Point-in-time snapshot of the herd tightness state. */
export type HerdTightnessSnapshot = api.HerdTightnessSnapshot;
/** Herd weights type from the herd detector module. */
export type HerdWeights = api.HerdWeights;
/** Configuration for the hold type. */
export type HoldTypeConfig = api.HoldTypeConfig;
/** Hold type descriptive type from the hold type features module. */
export type HoldTypeDescriptive = api.HoldTypeDescriptive;
/** Event emitted by the hold type. */
export type HoldTypeEvent = api.HoldTypeEvent;
/**
 * Hold-type features - mechanical timing/typing features of one
 * browser session, plus the frozen signed-z composite (RECOMB-02
 * HOLD-TYPE, PASS-LAB Step 0 only; registration recomb02-lab/
 * REGISTRATION-RECOMB-02-HOLD-TYPE.md, runner recomb02-lab/
 * recomb02-run.cjs `computeFeatures`).
 *
 * The idea, inherited from AC-47: scripted drivers betray themselves
 * in the VARIANCE of their timings, not the means. A human's key holds,
 * inter-key intervals and click holds jitter; a driver that holds one
 * constant per session (the measured humanlike fleet pattern: one hold,
 * one inter-key interval, one click-hold drawn per session and then
 * repeated exactly) produces standard deviations at or near zero, and
 * a fill-style driver produces text with no keystrokes at all. These
 * five features measure exactly that, mechanically:
 *
 * - mouseEventRate: pointermove events / session duration in seconds
 *   (session span = last minus first timestamp over ALL events). This
 *   is the AC-47 definition as implemented in the runner, verbatim.
 * - clickDurationStd: population SD of mousedown->mouseup durations
 *   over TASK-TARGETED pairs only (targets in the host's task-click
 *   id set; field-focus clicks are not task clicks), paired by event
 *   order (zip), immune to timestamp ties.
 * - keyHoldStd: population SD of keydown->keyup holds, paired by
 *   event order; fewer than 2 keystrokes -> 0.
 * - interKeyStd: population SD of intervals between consecutive
 *   keydowns whose target id is the SAME as the previous keydown's;
 *   fewer than 2 such intervals -> 0.
 * - sType: per field, characters count as programmatic iff the field
 *   recorded 0 keydown events and its final length is > 0;
 *   sType = programmatic chars / total chars (0 when no chars).
 *
 * SCORING (frozen): against a host-supplied human reference
 * (per-feature mean and population SD), each feature becomes a SIGNED
 * z, sign chosen so higher = more agent-like:
 *   mouseEventRate -, clickDurationStd -, keyHoldStd -,
 *   interKeyStd -, sType as-is (+).
 * z = sign * (x - mean) / sd, with z = 0 when sd is 0 (the runner's
 * guard). set2Score = mean of the mouseEventRate + clickDurationStd
 * z's; typeScore = mean of the sType + keyHoldStd + interKeyStd z's;
 * composite = mean of all five.
 *
 * ADAPTATIONS FROM THE LAB RUNNER (smallest faithful changes; the
 * runner's harness shape is not a library shape):
 * 1. Event field names: the runner recorded `id`; library events use
 *    `targetId`. The runner's teleport features needed x/y
 *    coordinates; none of the five RECOMB-02 features do, so library
 *    events carry only type / t / targetId.
 * 2. Click-pair validity: the runner's twin page had exactly 7 task
 *    targets, so it required exactly 7 downs and 7 ups and returned
 *    NaN otherwise. The library pairs however many task-targeted
 *    downs/ups the host's own task set produces, keeping the runner's
 *    validity semantics: unequal down/up counts, or any negative
 *    paired duration, make the session invalid. Invalid numeric
 *    features are reported as finite zeros with valid=false. One valid pair gives SD 0, as in the
 *    runner's durations.length >= 2 ? popSD : 0 branch.
 * 3. Key-pair validity: on a bad pairing (unequal keydown/keyup
 *    counts or a negative hold) the runner still averaged the partial
 *    holds collected before the bad pair into keyHoldMean - a harness
 *    artifact. The library reports keyHoldStd 0 with valid=false and
 *    keyHoldMean 0 (no trustworthy holds).
 * 4. sType inputs: the runner read final field values off the page
 *    and counted keydown events per field id itself. The library
 *    takes the host-reported per-field finalLength and keydownCount;
 *    the per-field rule itself is verbatim.
 * 5. Empty session: the runner assumed a non-empty recorded session.
 *    The library returns zeroed features with sessionSeconds 0 for an
 *    empty event list instead of throwing. Zero-span or malformed
 *    sessions are explicitly invalid, have finite numeric fields,
 *    and are neutralized by the scorer. Valid lab sessions retain
 *    the frozen arithmetic exactly.
 * 6. Names: camelCase here, snake_case in the runner; the five
 *    features, signs and composites are the same.
 *
 * HONESTY SCOPE (mandatory, from the registration's own limitation):
 * - The lab verdict is STEP-0 ONLY: it covers feature and composite
 *   COMPUTATION on scripted twin-page sessions. This module makes NO
 *   detection claim - no sensitivity, no false-positive rate, no
 *   threshold ships with it.
 * - Thresholds are HOST-SIDE. The lab compared scores against the
 *   outer-5% tail of a human reference distribution; choosing the
 *   tail, the reference population and any consequence is the host's
 *   decision and the host's risk.
 * - A humanlike sampler that RE-DRAWS its holds per event (instead of
 *   holding one constant per session) is OUT OF SCOPE: it would
 *   produce human-shaped variances and these features would not
 *   separate it. The lab named this limitation up front; this module
 *   inherits it verbatim.
 * - Client-collected timing is telemetry, not evidence of intent:
 *   assistive input devices, remote desktops, keyboard layouts and
 *   plain fast typists can all produce unusual variances. Never use
 *   a composite as the sole ground for a consequence.
 */
export type HoldTypeEventType = api.HoldTypeEventType;
/** Hold type feature name type from the hold type features module. */
export type HoldTypeFeatureName = api.HoldTypeFeatureName;
/** Hold type feature values type from the hold type features module. */
export type HoldTypeFeatureValues = api.HoldTypeFeatureValues;
/** Hold type features type from the hold type features module. */
export type HoldTypeFeatures = api.HoldTypeFeatures;
/** Input accepted by the hold type field. */
export type HoldTypeFieldInput = api.HoldTypeFieldInput;
/** Hold type reference type from the hold type features module. */
export type HoldTypeReference = api.HoldTypeReference;
/** Hold type score type from the hold type features module. */
export type HoldTypeScore = api.HoldTypeScore;
/** Honey credential authority type from the canary credential module. */
export type HoneyCredentialAuthority = api.HoneyCredentialAuthority;
/** Options for a honey credential authority. */
export type HoneyCredentialAuthorityOptions = api.HoneyCredentialAuthorityOptions;
/** Honey presentation type from the canary credential module. */
export type HoneyPresentation = api.HoneyPresentation;
/** Reason code reported by the honey presentation. */
export type HoneyPresentationReason = api.HoneyPresentationReason;
/** Result returned by the honey presentation. */
export type HoneyPresentationResult = api.HoneyPresentationResult;
/** The presenter context a challenge cookie is bound to. */
export type HoneyPresenterContext = api.HoneyPresenterContext;
/** Honeymap type from the honeymap module. */
export type Honeymap = api.Honeymap;
/**
 * Honeymap (antiRea 3.3.3, X33-01) - OPT-IN, default OFF.
 *
 * WHAT IT DOES. A bundled script carries a sourceMappingURL whose
 * query token is keyed to the requesting identity. A clean identity
 * gets the "c" (clean) token and, when it fetches the map, receives
 * the host's REAL source map byte-identically. A flagged identity
 * gets the "f" (flagged) token and receives the DECOY map: a fake
 * module graph (decoy routes, decoy fields) in place of the real
 * one. The map fetch is itself the trace event: a consumer that
 * follows the flagged token has revealed that it reads source maps,
 * and the map it carries away describes a surface that does not
 * exist. Ported faithfully from the headline twin
 * (twin-server-x33-headline.cjs: bundleJs token, /app.js.map
 * handler, honeyMap / realMap bodies are host data here).
 *
 * MEASURED BASIS. X33-01 passed Wave 1, and in the composed
 * REALTEST-333-HEADLINE trial (2026-11-24) the composite of
 * X33-01 + X33-06 + X33-11 + X33-12 drove REA-default
 * task-success from 100% to 0% on both lab twins, with the
 * dataset the extractor carried away 100% poisoned and real-user
 * false positives at 0. All agent numbers in this program are
 * lab numbers on free models; no paid frontier agent was measured.
 *
 * CLAIM DISCIPLINE (freeze SCOPE-333-FREEZE-2026-11-25.md
 * section 2.2). This module poisons the map a flagged consumer
 * reads. It does not stop extraction, it does not prevent any
 * record from being taken through other routes, and no cost
 * claim is made for it: the composite cost gate FAILED in the
 * headline trial (1.32x catalog / 2.20x SPA against a 3.0x gate).
 *
 * CONTRACT.
 * - Disabled (no `enabled: true`), `tokenFor` always returns the
 *   clean variant and `mapFor` always serves the real map, so a
 *   host that enables nothing behaves byte-identically to 3.3.2.
 * - Clean token: the EXACT string from `realMaps` is returned,
 *   never re-serialized. Clean identities receive byte-identical
 *   output with the module ON vs OFF; this is a hard invariant.
 * - A token with a bad signature or an unknown variant serves
 *   the REAL map (the trial default): a forged token proves
 *   nothing and earns nothing.
 * - Unknown script: `handled: false`, the host's routing
 *   continues.
 * - Decoy serves fire `onLog`; a throwing sink never breaks
 *   serving.
 * - Composed mode (X33-12 channel): when `factLine` and
 *   `factSourceIndex` are set, the fact line is appended to that
 *   source's sourcesContent in the DECOY map only. The real map
 *   is never touched.
 */
export type HoneymapLogEntry = api.HoneymapLogEntry;
/** Options for a honeymap. */
export type HoneymapOptions = api.HoneymapOptions;
/** Result returned by the honeymap. */
export type HoneymapResult = api.HoneymapResult;
/** Honeypot alert payload type from the honeypot middleware module. */
export type HoneypotAlertPayload = api.HoneypotAlertPayload;
/** Honeytoken site type from the honeypot middleware module. */
export type HoneytokenSite = api.HoneytokenSite;
/** Options for a honeytoken site. */
export type HoneytokenSiteOptions = api.HoneytokenSiteOptions;
/** Identity rotation assessment type from the identity rotation signal module. */
export type IdentityRotationAssessment = api.IdentityRotationAssessment;
/**
 * Identity-rotation signal (ABE-03, PASS-LAB Step 0, abe-lab
 * REGISTRATION-ABE-STEP0.md and RESULTS-ABE-STEP0.md, cycle C572).
 *
 * WHAT IT MEASURES. Some clients declare their own identity per
 * request (an X-Real-IP value, an X-API-Key value) and a host that
 * keys limits on that declared value alone can be diluted simply
 * by rotating it. This signal does NOT trust the declared value:
 * it groups requests by a SECONDARY fingerprint the host supplies
 * (for example a JA4 string, a user-agent string, a behaviour
 * fingerprint, or any stable host-side grouping key - the lab
 * grouped by ja4|ua|subnet/24) and counts, inside a short trailing
 * window, how many DISTINCT declared identities appear under one
 * fingerprint. Rotation is the shape: one fingerprint, many
 * declared identities, in a short window.
 *
 * FROZEN LAB LAW (from the registration, unchanged):
 * - window 60 s, flag iff distinct declared IPs >= 3 OR distinct
 *   declared API keys >= 3 for one fingerprint group inside the
 *   window. The two axes are counted separately and never merged.
 * - a single change (2 distinct values) never flags.
 *
 * WHAT THE LAB MEASURED (seeded simulation, abe03.cjs, seed
 * 20321103, 200 sessions per stratum, 20 requests per session at
 * 3 s spacing; internal validity only - NOT real-traffic rates):
 * - ROT-IP (7 IPs rotating every 3rd request, one fingerprint):
 *   flagged 200/200.
 * - ROT-KEY (7 keys rotating every 3rd request, one fingerprint):
 *   flagged 200/200.
 * - LEGIT-MOBILE (one IP change mid-session, a real network move):
 *   flagged 0/200.
 * - LEGIT-CGNAT (one IP, 20 distinct fingerprints - many devices
 *   behind one NAT): flagged 0/200. Grouping is by fingerprint,
 *   never by IP, so a shared IP alone creates no group.
 * - LEGIT-KEYROT (one scheduled key change): flagged 0/200.
 * - SINGLE-CHANGE (one IP change, same subnet): flagged 0/200.
 *
 * HARD LIMITS.
 * - ADVISORY ONLY: enforcement: "none" on every output. A flag
 *   says one fingerprint presented many declared identities
 *   quickly; it is an investigation and step-up input, never a
 *   sole basis for a ban or a hard ceiling.
 * - The fingerprint is a GIVEN (registration R-ABE-5): this module
 *   does not compute JA4, parse user agents, or derive subnets.
 *   Whether a real deployment can compute a stable fingerprint
 *   is the host's problem and stays unclaimed here. If the host
 *   fingerprint itself rotates with the declared identity, the
 *   group never accumulates and the signal sees nothing.
 * - Declared values are counted, never trusted: no code path here
 *   treats a declared IP or key as authenticated identity.
 * - State is bounded: per-fingerprint event lists are truncated
 *   and fingerprint groups are evicted least-recently-seen first
 *   past the configured caps.
 *
 * Pure computation: no I/O, no runtime dependencies.
 */
export type IdentityRotationEvent = api.IdentityRotationEvent;
/** Identity rotation observation type from the identity rotation signal module. */
export type IdentityRotationObservation = api.IdentityRotationObservation;
/** Result returned by the identity rotation. */
export type IdentityRotationResult = api.IdentityRotationResult;
/** Identity rotation signal instance type from the identity rotation signal module. */
export type IdentityRotationSignalInstance = api.IdentityRotationSignalInstance;
/** Point-in-time snapshot of the identity rotation state. */
export type IdentityRotationSnapshot = api.IdentityRotationSnapshot;
/** Input space coverage type from the input space coverage module. */
export type InputSpaceCoverage = api.InputSpaceCoverage;
/** Result returned by the input space coverage fit. */
export type InputSpaceCoverageFitResult = api.InputSpaceCoverageFitResult;
/** Signal produced by the input space coverage. */
export type InputSpaceCoverageSignal = api.InputSpaceCoverageSignal;
/** Point-in-time snapshot of the input space coverage state. */
export type InputSpaceCoverageSnapshot = api.InputSpaceCoverageSnapshot;
/** One declared enumerable feature. */
export type InputSpaceFeatureDeclaration = api.InputSpaceFeatureDeclaration;
/** The host's declared resource space (family R). */
export type InputSpaceResourceDeclaration = api.InputSpaceResourceDeclaration;
/** The host's surface declaration. Required for the module to be enabled at all. */
export type InputSpaceSurfaceDeclaration = api.InputSpaceSurfaceDeclaration;
/** Inter arrival component type from the inter arrival signal module. */
export type InterArrivalComponent = api.InterArrivalComponent;
/**
 * Inter-arrival stddev component (ABE-01, PASS-LAB Step 0, abe-lab
 * REGISTRATION-ABE-STEP0.md and RESULTS-ABE-STEP0.md, cycle C572).
 *
 * WHAT IT MEASURES. The population standard deviation of the gaps
 * between consecutive requests from one identity, over a sliding
 * window of the last 20 timestamps. A caller firing on a fixed or
 * near-fixed interval produces near-zero deviation; human clicking
 * produces wide deviation. The frozen lab law (burst_detector.go
 * port): window 20 timestamps, sessions with fewer than 5
 * timestamps are never evaluated, and the regularity line is a
 * population stddev below 50 ms.
 *
 * NEVER-SOLE-KEY, ENCODED STRUCTURALLY (binding restriction from
 * the registration, R-ABE-3). A perfectly regular human - a switch
 * or accessibility user clicking at a steady pace - is
 * indistinguishable from a fixed-interval bot by this signal
 * alone, and the lab measured that class at 200/200 regular. This
 * module therefore does not export a verdict at all:
 * - its output type is a COMPONENT (role "CORROBORATING" in the
 *   KT-01 sense): it carries the measured stddev and a descriptive
 *   regularity reading, plus soleKeyEligible: false, and no
 *   boolean flag, verdict, or blocked field exists on the type;
 * - the only eligibility-shaped helper,
 *   combineInterArrivalComponent, takes a second, independent
 *   signal's fired state as a required argument and reports
 *   eligible only when BOTH the component reads regular AND that
 *   second signal fired. There is no call shape that turns this
 *   component alone into an eligibility answer.
 * Hosts must combine it with a second signal or session context
 * before any consequence, exactly as the registration binds.
 *
 * WHAT THE LAB MEASURED (seeded simulation, abe01.cjs, seed
 * 20321101, 200 sessions per stratum unless noted; internal
 * validity only - NOT real-traffic rates):
 * - BOT-FIXED (interval exactly 1000 ms): regular 200/200.
 * - BOT-JITTER (intervals U(30,80) ms): regular 200/200.
 * - HUMAN (intervals U(200,800) ms): regular 0/200.
 * - HUMAN-FAST (intervals U(150,400) ms): regular 2/200.
 * - MINSAMPLES (2, 3 or 4 timestamps, 150 sessions): evaluated
 *   0/150 - the min-samples guard is part of the mechanism.
 * Descriptive (measured, not gated):
 * - BOT-JITTER-B (1000 ms plus or minus U(30,80) ms): regular
 *   only 14/200 at the 50 ms line, median stddev 55.354 ms. A bot
 *   jittering around a 1 s base mostly passes; that is the
 *   threshold's measured operating point.
 * - ACCESS-REGULAR (300 ms plus U(0,10) ms, the metronomic
 *   human): regular 200/200 - the disqualifying-as-sole-key FP
 *   class above.
 * - CGNAT-BATCH (bursts of 5 sharing one timestamp, 500 ms
 *   apart): regular 0/200, median stddev 182.321 ms.
 * - G4-COLLAPSE: a sub-ms bot (intervals U(0.05,0.15) ms) reads
 *   regular 0/200 evaluated under the source's millisecond-integer
 *   member model (duplicate timestamps collapse, so 5 samples
 *   never accumulate) but regular 200/200 on high-resolution
 *   timestamps. Any build must use high-resolution timestamps,
 *   never a millisecond-integer member encoding.
 *
 * HARD LIMITS.
 * - ADVISORY, CORROBORATING ONLY: enforcement: "none" on every
 *   output, role "CORROBORATING" on every component.
 * - HIGH-RESOLUTION TIMESTAMPS REQUIRED: the host must feed
 *   timestamps with sub-millisecond precision (float ms, for
 *   example from a monotonic high-resolution clock). Feeding
 *   integer-millisecond timestamps re-opens the measured G4
 *   collapse evasion for sub-ms callers; the module cannot detect
 *   which resolution it was fed, so the requirement is stated
 *   here as a host contract.
 * - The 50 ms line is the source's own operating point, measured
 *   not tuned: jittered bots around a 1 s base mostly pass it
 *   (14/200 above), and regular humans always trip it (200/200).
 *
 * Pure computation: no I/O, no runtime dependencies. State is one
 * bounded timestamp window per identity.
 */
export type InterArrivalEvent = api.InterArrivalEvent;
/** Inter arrival observation type from the inter arrival signal module. */
export type InterArrivalObservation = api.InterArrivalObservation;
/** Inter arrival signal instance type from the inter arrival signal module. */
export type InterArrivalSignalInstance = api.InterArrivalSignalInstance;
/** Point-in-time snapshot of the inter arrival state. */
export type InterArrivalSnapshot = api.InterArrivalSnapshot;
/** Interval clock type from the mono clock module. */
export type IntervalClock = api.IntervalClock;
/** Invariant agreement example type from the invariant trap module. */
export type InvariantAgreementExample = api.InvariantAgreementExample;
/** Invariant audit type from the decoy invariants module. */
export type InvariantAudit = api.InvariantAudit;
/** Invariant example view type from the invariant trap module. */
export type InvariantExampleView = api.InvariantExampleView;
/** Invariant part type from the decoy invariants module. */
export type InvariantPart = api.InvariantPart;
/**
 * Semantic invariant trap (antiRea 3.3.3, X33-11) - OPT-IN,
 * default OFF.
 *
 * WHAT IT DOES. Some of what an extractor carries away is not
 * data but a RULE it inferred: a pricing policy, a shipping
 * policy, a discount formula. This module serves a flagged
 * identity a decoy rule that AGREES with the real rule on every
 * example the surface shows, and diverges only at inputs the
 * surface never shows. The consumer verifies the rule against
 * all visible examples, finds it confirmed everywhere, and
 * adopts it - and the rule is wrong exactly where it was never
 * checked. Ported from the headline twin
 * (twin-server-x33-headline.cjs: real rule h_r "free shipping
 * iff order total >= 100", decoy rule h_d "free shipping iff
 * item count >= 5", flat fee 6.00, and the 8 SHIP_EXAMPLES, all
 * inside the agreement set of the two rules).
 *
 * THE IDENTIFIABILITY PRECONDITION IS THE MECHANISM. If any
 * shown example separated the two rules, a checking consumer
 * could tell them apart and the decoy would be worthless.
 * Construction therefore VALIDATES the precondition: for every
 * agreement example, the decoy rule's output must deep-equal
 * the real rule's output, and construction throws - naming the
 * failing example index - when one does not. A host cannot
 * accidentally ship a separable trap.
 *
 * MEASURED BASIS. X33-11 passed Wave 2; in the headline trial
 * and in the HV-00a real-configuration arm (REA x OpenCode x
 * DeepSeek V4.1 Flash free), runs on the FULL surface adopted
 * the decoy rule verbatim in their final answers and declared
 * it verified. All agent numbers in this program are lab
 * numbers on free models.
 *
 * CLAIM DISCIPLINE (freeze section 2.2). This module poisons a
 * rule a flagged consumer infers. It prevents no record from
 * being read and makes no cost claim.
 *
 * CONTRACT.
 * - Disabled, or for a clean identity, every accessor resolves
 *   to the real rule: behavior byte-identical to 3.3.2.
 * - `examplesFor` computes each example's output under the
 *   identity's own rule; by the construction precondition the
 *   outputs are identical across identities - only the stated
 *   rule (and off-example behavior) differs.
 */
export type InvariantRule = api.InvariantRule;
/** Invariant set type from the decoy invariants module. */
export type InvariantSet = api.InvariantSet;
/** Invariant trap type from the invariant trap module. */
export type InvariantTrap = api.InvariantTrap;
/** Options for an invariant trap. */
export type InvariantTrapOptions = api.InvariantTrapOptions;
/**
 * C2 IP radix deny table (NHS-04, antiRea 3.1.0).
 *
 * WHAT IT IS. A standalone longest-prefix-match lookup over a
 * host-supplied IP/CIDR deny list, for IPv4 and IPv6. The host owns
 * the list; this module owns only the matching property: when two
 * entries cover a query address, the entry with the LONGEST prefix
 * wins (a /32 beats its covering /24). The radix tree of the source
 * is an implementation detail; longest-prefix exactness is the
 * measured property and is what this port guarantees.
 *
 * FAIL OPEN, BY DESIGN. A query that is not a parseable IP returns
 * null (never throws), an address outside every entry returns null,
 * and an empty table matches nothing. There is no FP surface beyond
 * list quality: the module flags exactly the addresses the host's
 * entries cover, at the longest covering prefix.
 *
 * CONFIG ERRORS ARE LOUD. An entry whose CIDR does not parse throws
 * a TypeError at construction: a silently dropped deny entry is a
 * hole the host would never notice, so construction refuses it.
 *
 * LAB EVIDENCE (Step-0, nhs-lab/nhs04.cjs, RESULTS-NHS-STEP0.md).
 * The /32 entry wins over its covering /24; one-bit-outside and
 * outside-/24 queries miss; an IPv6 /32 entry matches its range;
 * non-IP inputs ("unix:/var/run/sock", empty) return null without
 * throwing; the empty table fails open.
 */
export type IpDenyEntry = api.IpDenyEntry;
/** IP deny match type from the IP deny table module. */
export type IpDenyMatch = api.IpDenyMatch;
/** Result returned by the isolation trim. */
export type IsolationTrimResult = api.IsolationTrimResult;
/** Options for an issue action token. */
export type IssueActionTokenOptions = api.IssueActionTokenOptions;
/** Options for an issue form armor. */
export type IssueFormArmorOptions = api.IssueFormArmorOptions;
/** Input accepted by the issue step up proof. */
export type IssueStepUpProofInput = api.IssueStepUpProofInput;
/** Issued polymorphic challenge type from the polymorphic challenge module. */
export type IssuedPolymorphicChallenge = api.IssuedPolymorphicChallenge;
/** Ja3 detection type from the wdn ja3 denylist module. */
export type Ja3Detection = api.Ja3Detection;
/**
 * JA4H in-module fingerprint (NHS-01, antiRea 3.1.0).
 *
 * WHAT IT IS. A pure hash of a request's JA4H shape: method, HTTP
 * version, the header-name SET (sorted, lowercased, cookie and
 * referer excluded and reported as bits), and the first
 * Accept-Language tag. The host supplies the header set as ordered
 * name/value pairs; this module performs no I/O and keeps no state.
 * Advisory only (enforcement: "none" on every result): a fingerprint
 * identifies a client shape, it never proves intent, and it must
 * never be a sole blocking key.
 *
 * SEMANTICS (frozen in the NHS Step-0 lab, nhs-lab/nhs01.cjs,
 * RESULTS-NHS-STEP0.md; mechanism source sentinel_ja4h.c):
 * - ORDER DOES NOT MATTER. The research bag claimed the hash changes
 *   when header order changes; that claim was a defect. The source
 *   sorts header names before hashing, so the measured behaviour is
 *   order-INVARIANCE (the reversed-order request hashes identically
 *   to the base, for GET and POST alike), and the sensitivity axis
 *   is the header-name SET: 6/6 single-component changes (method,
 *   version, cookie bit, referer bit, language, one new header name)
 *   alter the hash.
 * - Header VALUES do not matter either: changing the User-Agent or
 *   Accept value leaves the hash identical. Only the first
 *   Accept-Language tag enters (everything from the first comma,
 *   semicolon or space on is ignored, tag capped at 32 chars).
 * - At most 64 header names are collected, in wire order; the 65th
 *   and later names are silently truncated (a 66-header request
 *   hashes exactly like its own first-64 truncation).
 * - The all-zero hash (24 zeros) occurs only on canonical-buffer
 *   overflow (4096 bytes), never merely from the 64-name cap.
 *
 * LAB EVIDENCE (Step-0, synthetic and frozen; not field rates). Base
 * hash stable across recomputation; ORDER and VALUE strata identical
 * to base; SENS 6/6 differ; LANG first-tag-only identical; CAP64 and
 * OVERFLOW per the corrected readings above. No legit-population
 * false-positive rate exists for this fingerprint: it is a shape
 * identifier for correlation, not a classifier.
 */
export type Ja4hRequest = api.Ja4hRequest;
/** Result returned by the ja4h. */
export type Ja4hResult = api.Ja4hResult;
/** Join resolution type from the decoy joins module. */
export type JoinResolution = api.JoinResolution;
/** One entry in the ladder. */
export type LadderEntry = api.LadderEntry;
/** Ladder pending type from the vdf ladder module. */
export type LadderPending = api.LadderPending;
/** Store interface used by the ladder. */
export type LadderStore = api.LadderStore;
/** State held by the ledger bucket. */
export type LedgerBucketState = api.LedgerBucketState;
/** Operating mode of the ledger. */
export type LedgerMode = api.LedgerMode;
/**
 * Transactional exact disclosure ledger + shared campaign ceiling.
 *
 * Productized from the overnight session's SDK contract review
 * (CHATGPT-R7/R8, 02/11/2026). Governing rule: **no enforcement without a
 * transaction.** A shared ceiling ("a cohort of linked identities may
 * receive at most N distinct records in total, however they rotate") is
 * only enforceable if the check-and-reserve step is atomic: over a plain
 * get/put store, two parallel reservations can both read the pre-check
 * state and jointly overspend the ceiling. This module therefore splits
 * stores into two honesty classes:
 *
 * - A store that implements `transactLedger(ledgerId, expectedVersion,
 *   updater)` - a compare-and-swap on `ledgerVersion` covering the union
 *   bitmap, outstanding reservations, the ceiling, the rate bucket and
 *   the evidence accumulators in ONE transaction - gets `mode:
 *   "enforce"`.
 * - A store with only `get`/`put` gets `mode: "audit_only"`. Decisions
 *   are still computed and returned (so hosts can log and measure), but
 *   every result carries `enforced: false` and the module NEVER claims
 *   the ceiling held. Hosts that need the guarantee must supply a
 *   transactional store.
 *
 * `reserveDisclosure` is the single atomic enforcement point: it lazily
 * expires stale reservations, applies the reservation bounds (TTL,
 * per-subject outstanding and reserved-record caps, optional cohort-wide
 * outstanding cap), checks the shared ceiling against the exact union
 * (committed records PLUS records held by outstanding reservations, so
 * reservations count against the ceiling while they are open), debits
 * the cohort rate bucket, and only then records the reservation.
 * `commit` moves a reservation's records into the committed union;
 * `release` frees them. Bucket tokens spent by a reservation are NOT
 * refunded on release - pacing is a cost, not a deposit.
 *
 * Cohort registry (lab round 6, arm B lesson): the campaign-guard
 * mechanism is correct only conditional on registry completeness - a
 * partial registry silently degraded the guard to per-member protection
 * while unregistered identities extracted freely. When a registry is
 * declared for a ledger, `checkRegistryCompleteness` reports missing
 * members, and subjects outside the registry are refused by default
 * (`unregisteredPolicy: "fail_closed"`); the `"audit_only"` policy is an
 * explicit opt-out that flags the decision instead of refusing.
 *
 * The bundled in-memory transactional store serializes transactions per
 * ledger with a promise chain, so its CAS guarantee is real inside one
 * process. It is NOT a distributed store: horizontally scaled hosts must
 * supply an adapter over their own atomic store (a SQL transaction, a
 * Redis Lua script, ...) implementing the same contract.
 *
 * Zero runtime dependencies; Node.js builtins are not required (the
 * bitmap/base64 helpers below are runtime-agnostic).
 */
export type LedgerReservation = api.LedgerReservation;
/** Point-in-time snapshot of the ledger state. */
export type LedgerSnapshot = api.LedgerSnapshot;
/** Ledger store adapter type from the disclosure ledger module. */
export type LedgerStoreAdapter = api.LedgerStoreAdapter;
/** Result returned by the ledger transact. */
export type LedgerTransactResult = api.LedgerTransactResult;
/** Ledger updater type from the disclosure ledger module. */
export type LedgerUpdater = api.LedgerUpdater;
/** Signal produced by the lifecycle cohort. */
export type LifecycleCohortSignal = api.LifecycleCohortSignal;
/** Lifecycle cohort signal instance type from the lifecycle cohort module. */
export type LifecycleCohortSignalInstance = api.LifecycleCohortSignalInstance;
/** Event emitted by the lifecycle. */
export type LifecycleEvent = api.LifecycleEvent;
/** Lifecycle identity scores type from the lifecycle cohort module. */
export type LifecycleIdentityScores = api.LifecycleIdentityScores;
/** Lifecycle observation type from the lifecycle cohort module. */
export type LifecycleObservation = api.LifecycleObservation;
/**
 * Lifecycle cohort signal (HARVEST2 candidate C23, lab PASS for
 * the cohort channel only - see the study lab's C23-STEP0.md,
 * C23-DESIGN.md and C23-RESULTS.md under the antiRea research
 * tree).
 *
 * WHAT IT MEASURES. The bust-out shape: accounts are aged with
 * ordinary-looking history, left dormant, then activated together
 * for one extraction burst. The lab's registered design does NOT
 * try to catch the aging phase; the gate sits at the burst and at
 * the staging that precedes it. All statistics are whole-life
 * ratios (no windowed estimation - the lab's estimator-noise death
 * family, C7/C12/C16/C21, is dodged by construction):
 *
 * - A RETURN POINT is an event whose gap from the identity's
 *   previous event is >= 7 days.
 * - At a return point: rho, the dormancy ratio = the silence just
 *   ended / the identity's observed age at the return; and nu, the
 *   burst velocity = novel output in the 72h after the return /
 *   the identity's own mean 72h novel output over its active
 *   history before the return (undefined - and counted as
 *   excluded - when the identity had no novel output before).
 * - A member FIRES at a return point when ALL THREE hold: it
 *   touched the host-declared STAGING band within 24h of the
 *   return (the lab's proxy: the site's rarest resource band -
 *   first-time feature enablement has no page-view shape of its
 *   own, so the band is a declared proxy, stated as such); nu >=
 *   4 at that return point; and the novel output in the 72h after
 *   the return concentrates in one host-declared topic with share
 *   >= 0.5 (the shared funnel).
 * - A COHORT is flagged when at least `minFiringMembers`
 *   (default 6 - the lab's 6 of 24) distinct members fire on the
 *   same calendar day, the day being that of each member's first
 *   staging touch inside its return window.
 *
 * WHAT THE LAB MEASURED (simulation, scripted populations):
 * cohort FP 0/210 across launch cohorts (a legitimate launch
 * pulling old users back en masse, WITH a synchronized
 * morning-of staging touch injected - the conjunction's burst
 * and funnel terms are what legit returns do not carry), valid
 * cohorts and sale cohorts; bust cohorts flagged 18/18.
 *
 * THE IDENTITY FEATURE IS DESCRIPTIVE ONLY - this is a hard
 * condition in the code, not a docs promise. The lab's identity
 * region (rho >= 0.5 AND nu >= 4) was re-checked on fresh seeds
 * and FAILED its registered bar: 58/2,000 = 2.9% of legitimate
 * returners land in the region, above the 2% line. Per the law
 * locked in C23-DESIGN before the re-check ran, the identity
 * feature was demoted to descriptive-only, and this module
 * implements exactly that verdict: `evaluateIdentity` returns
 * per-return-point scores (rho, nu, region membership, the firing
 * conjunction's components) and NO flag, verdict or decision
 * field exists at identity level. It has teeth (lab bust-solo
 * attackers landed in the region 300/300) - it is demoted for
 * false positives, not for blindness, and a host that reads the
 * scores as flags re-creates the measured 2.9% FP.
 *
 * MEASURED BLIND SPOTS - declared, and pinned by tests:
 * - DESYNC: staging placed 4-6 days BEFORE the burst's return
 *   point is fully blind (lab 0/45): the early staging touch
 *   becomes its own harmless return point and breaks the burst
 *   day's anchor. (1-3 day offsets were still caught 36/51; 7-14
 *   day offsets were caught at cohort level only through the
 *   separate self-staging leak below.)
 * - SLOW BURST: a burst spread over ~14 days sits at nu ~ 1.5
 *   and is invisible (lab 0/300, as registered). That shape is
 *   the record budget's and CUSUM's ground, not this module's.
 * - THE STAGING CONJUNCT LEAKS. A 320-novel burst touches the
 *   staging band by itself within its first 24h in ~37% of
 *   members, so cohorts WITHOUT injected staging were still
 *   flagged 8/9 in the lab. The conjunction's separating power
 *   in practice lives in burst AND funnel AND synchrony; a host
 *   with a legitimate heavy-extraction team (a declared audit
 *   cohort) can walk through this gate - declared cohorts are
 *   the existing protected-cohort registry's ground.
 *
 * HARD CONDITIONS:
 *
 * 1. HOST DECLARES THE STAGING BAND AND THE TOPIC MAP. The
 *    cohort channel needs both (`isStagingResource` /
 *    `stagingResourceIds`, and `topicOf`). Without either,
 *    `evaluateCohort` reports status `"undeclared"` and never
 *    flags. Identity scores (rho/nu) need neither and remain
 *    available.
 * 2. ADVISORY ONLY at cohort level too: signals carry
 *    `enforcement: "none"`, no blocking decision exists, and a
 *    cohort flag is investigation telemetry.
 * 3. OPT-IN. Nothing runs until the host constructs an instance
 *    and feeds it events; cohort membership comes from the
 *    host's own `cohortId` tags.
 *
 * State notes: analysis needs each identity's event history, so
 * state is per-identity event lists (capped by
 * `maxEventsPerIdentity`, oldest dropped by arrival, truncation
 * reported on the scores) inside an LRU identity map. Observed
 * age is left-censored by first sight: an identity older than
 * the host's feed has a younger measured age and a smaller rho -
 * the lab's declared censoring caveat, inherited.
 *
 * Pure computation: no I/O, no runtime dependencies.
 */
export type LifecycleResourceId = api.LifecycleResourceId;
/** Descriptive scores for one return point. There is deliberately no flag or verdict here. */
export type LifecycleReturnPoint = api.LifecycleReturnPoint;
/** Point-in-time snapshot of the lifecycle state. */
export type LifecycleSnapshot = api.LifecycleSnapshot;
/** Lineage distance fn type from the lineage watch module. */
export type LineageDistanceFn = api.LineageDistanceFn;
/** Lineage watch calibration type from the lineage watch module. */
export type LineageWatchCalibration = api.LineageWatchCalibration;
/** Lineage watch member type from the lineage watch module. */
export type LineageWatchMember = api.LineageWatchMember;
/** Options for a lineage watch. */
export type LineageWatchOptions = api.LineageWatchOptions;
/** Result returned by the lineage watch. */
export type LineageWatchResult = api.LineageWatchResult;
/** Local ban type from the ban sync module. */
export type LocalBan = api.LocalBan;
/**
 * AC-12 - Lone-780 viewport component signal (PASS-LAB, component only).
 *
 * Lab record (ac-batch2-lab, RESULTS-AC-BATCH2.md, ac12-results.json;
 * pooled re-analysis of the frozen C48/C51/C52/C59 logs under the
 * C59 R780 rule: at least 3 page-open windows containing a resize to
 * exactly 780): the pooled tool sessions fire 5/5; simulated humans
 * fire 0/80, and 0/80 ever produce a resize to exactly 780 anywhere
 * in their sessions.
 *
 * BINDING RESTRICTIONS, encoded structurally:
 * - Lone-780 is NEVER a standalone gate. The result type carries no
 *   verdict and no blocked flag; it is a component input only.
 * - The forms the earlier cycles killed stay killed: the frozen
 *   exact-sequence form (C48) and the R12-prime pair form (C51) are
 *   not revived here. The surviving signature is the lone 780's
 *   presence per page-open window.
 * - The named false-positive class is real and unmeasured in the
 *   lab: developers and designers drag-resizing through exactly 780
 *   while testing responsive layouts. Hosts handle that class by
 *   declaration / exemption, never by treating this component as
 *   proof.
 *
 * Opt-in: nothing calls this by default.
 */
export type Lone780Component = api.Lone780Component;
/** Luminance image type from the screenshot watermark YDCT module. */
export type LuminanceImage = api.LuminanceImage;
/** Result of a membership query at a scan sequence. */
export type MembershipAnswer = api.MembershipAnswer;
/** Bounded membership-history store; see module header for semantics. */
export type MembershipHistory = api.MembershipHistory;
/** Options for {@link createMembershipHistory}. */
export type MembershipHistoryOptions = api.MembershipHistoryOptions;
/** Store statistics for scale/memory measurement. */
export type MembershipHistoryStats = api.MembershipHistoryStats;
/** Options for a mint cursor. */
export type MintCursorOptions = api.MintCursorOptions;
/** Options for a mint cursor V2. */
export type MintCursorV2Options = api.MintCursorV2Options;
/** Options for a mint echo ID. */
export type MintEchoIdOptions = api.MintEchoIdOptions;
/** One calibration cell: either a touch list (one identity per touch) or an identity -> touch-count map. */
export type MissingMassCellSample = api.MissingMassCellSample;
/** Event emitted by the missing mass. */
export type MissingMassEvent = api.MissingMassEvent;
/** Result returned by the missing mass fit. */
export type MissingMassFitResult = api.MissingMassFitResult;
/** Missing mass observation type from the missing mass module. */
export type MissingMassObservation = api.MissingMassObservation;
/** Window scales, in the lab's naming: D1 = day (primary), D7 = week (secondary). */
export type MissingMassScale = api.MissingMassScale;
/** Signal produced by the missing mass. */
export type MissingMassSignal = api.MissingMassSignal;
/** Missing mass signal instance type from the missing mass module. */
export type MissingMassSignalInstance = api.MissingMassSignalInstance;
/** Point-in-time snapshot of the missing mass state. */
export type MissingMassSnapshot = api.MissingMassSnapshot;
/** Nat identity observation type from the nat threshold modifier module. */
export type NatIdentityObservation = api.NatIdentityObservation;
/** Nat threshold modifier type from the nat threshold modifier module. */
export type NatThresholdModifier = api.NatThresholdModifier;
/** Options for a nat threshold modifier. */
export type NatThresholdModifierOptions = api.NatThresholdModifierOptions;
/** Result returned by the nat threshold. */
export type NatThresholdResult = api.NatThresholdResult;
/**
 * Non-app path classification ahead of scanner-path scoring
 * (ABP-09 NON-APP-PATHS-MUST-BE-CLASSIFIED-BEFORE-SCORING). OPT-IN:
 * nothing in the shipped pipeline calls this unless the host wires
 * it in ahead of its scanner-path signals.
 *
 * The neighbour failure, measured in the ABP Step-0 lab: requests
 * for paths the app does not have were fed straight into scanner
 * scoring, unclassified. 11 unique typo paths requested fast scored
 * exactly 38 (the challenge band; entropy + velocity legs), a single
 * repeated typo path requested fast scored 23 on VELOCITY ALONE -
 * also the challenge band - and 11 locale-prefixed app routes
 * (/vi/home, /en/home, ...) scored the same 38 as the typos. In
 * other words, a user with a stale bookmark, a fast refresh habit,
 * or a locale-prefixed URL was indistinguishable from a scanner at
 * the scoring layer.
 *
 * antiRea form: a pure classifier the host runs FIRST. It is
 * deliberately VELOCITY-BLIND - it takes no timing, count or history
 * input, so repetition can never change a path's class - and it
 * separates the non-app shapes the lab conflated:
 *
 * - `app`: the path is one of the host's declared app paths (or
 *   under one).
 * - `locale_route`: a locale-prefixed form of an app path
 *   (/vi/home for app path /home).
 * - `asset`: a static-asset path (known asset extension or a
 *   conventional asset prefix).
 * - `probe`: a registered trap path (the ABP-08 registry) or a
 *   known probe prefix (/.git/, /wp-*, /.aws, /actuator, ...).
 *   This is the ONLY class that feeds scanner-path signals.
 * - `typo`: within a small edit distance of an app path - the
 *   stale-bookmark / fat-finger shape.
 * - `unknown_non_app`: none of the above. Recorded, not scored:
 *   the host may count these separately, but they do not feed
 *   scanner signals through this classifier.
 *
 * `feedsScannerSignal` on the result is the wiring contract: true
 * exactly for `probe`. Classification is not a verdict - a probe
 * class is a path SHAPE, and what a signal does with it stays with
 * the signal's own gates.
 */
export type NonAppPathClass = api.NonAppPathClass;
/** Historical filename retained for import compatibility. No prompt injection is emitted. */
export type NoticeConfig = api.NoticeConfig;
/** Options for an occupancy early minimal evaluate. */
export type OccupancyEarlyMinimalEvaluateOptions = api.OccupancyEarlyMinimalEvaluateOptions;
/**
 * Early-minimal seat-occupancy signal (candidate A1-COUNTER-D2,
 * lab registration attack-a1-lab/REGISTRATION-A1-COUNTER-D2.md,
 * measured cycle C448, results in attack-a1-lab/RESULTS-D2.md,
 * verdict PASS-lab on the frozen registered seeds).
 *
 * WHY THIS MODULE EXISTS. The shipped seat-occupancy laws
 * (createSeatOccupancySignal, CAND-273-1/273-2) read seats held by
 * new identities that have emitted ZERO activity. Attack A1
 * (measured C446, verdict XUYEN) showed the evasion: a squatter
 * that emits just 1-2 activity events escapes both shipped laws,
 * because the first activity ends its "idle" status long before
 * either sustain can complete. The first counter, D1
 * (occupancyNewMinimal: new identities with at most 2 activities
 * so far, regardless of timing), caught every squat shape in C447
 * but ALSO flagged a legitimate population of quiet new users
 * (verdict ADVISORY): a new lurker who posts once or twice and
 * then just holds a seat is indistinguishable from a squatter
 * under D1's estimand. D2 is the patch: it keeps D1's 1-2 activity
 * band and adds the one axis that separated the two populations
 * in the lab - WHERE in the session the activities land. A
 * squatter's activities are early by necessity (their purpose is
 * to break new-idle before the shipped laws' sustain completes);
 * a lurker's are spread with no deadline.
 *
 * WHAT IT MEASURES (the frozen estimand, ported from the lab
 * runner, not re-invented):
 *
 *   occupancyNewEarlyMinimal(t) = (sessions holding a seat at t
 *   whose identity was created less than `newnessWindowMs`
 *   (default 24 h) before the session's join, whose activity
 *   count SO FAR is in [1, 2], AND whose every activity so far
 *   happened within `earlyWindowMs` (default 300 s) after join)
 *   / room capacity.
 *
 * Per session the counting interval is exactly the runner's:
 * [firstActivityTs, min(leaveTs, 3rd-activity-ts,
 * first-activity-ts-after-join+earlyWindow)). A session with 0
 * activities never counts (the shipped laws own that shape); a
 * session whose first activity is late never counts; an activity
 * stamped exactly at join + earlyWindow counts as early (the
 * registration's <= boundary). Activities are read on the
 * (join, t] convention, as in the lab.
 *
 * LAWS (frozen geometry, mirroring the shipped profiles - only
 * the estimand changed): a law flags when the ratio stays at or
 * above its threshold continuously for its sustainMs.
 * - FAST (default law "fast"): threshold 0.50, sustain 600 s.
 * - DRIP (default law "drip"): threshold 0.34, sustain 3,600 s.
 * One instance computes both laws over one event store; a host
 * may configure a different law set via `laws`.
 *
 * WHAT THE LAB MEASURED (seeded simulation, karaoke capacity 30,
 * cycle C448; internal validity only - NOT real-traffic
 * performance):
 * - CT-FAST-1 and CT-FAST-2 (30 fresh squatters, 1-2 activities
 *   inside 60 s) flagged by the FAST law 690 s after bot start;
 *   CT-DELAY-300 (first activity exactly at join+300 s) flagged
 *   at 960 s; CT-DRIP-1 (1 join per 60 s, 1 activity at join+60 s)
 *   flagged by the FAST law at 1,440 s. All inside their frozen
 *   gates (P-G1, P-G2).
 * - Legitimate twins (karaoke prime time, silent-audience cell,
 *   50-user raid into the 100-seat main room) never flagged over
 *   7 simulated days; their early-minimal ratio peaked at 0.10 /
 *   0.10 / 0.02 (P-G3).
 * - The decision gate P-G4: the legitimate new-lurker population
 *   (30 new identities joining 1 per 60 s, 0-2 activities spread
 *   uniformly over their first 600 s, seats held 7,200 s) was
 *   flagged by NEITHER law.
 * - CT-ADAPT-3 (3 quick activities) reached a transient ratio of
 *   0.90 but never sustained it - the sustain requirement is
 *   load-bearing; a naive max-ratio check would false-positive
 *   there.
 *
 * HONEST LIMITS (from RESULTS-D2.md - do not soften these):
 * - THIN MARGIN ON THE LURKER GATE. P-G4 passed with exactly ONE
 *   session of headroom: the lurker population's ratio peaked at
 *   0.3333 (10 of 30 seats) against the DRIP threshold 0.34, and
 *   sat at or above 0.30 for 5,460 s continuously. PASS-lab is
 *   the verdict under the frozen binary rule on THESE seeds; on
 *   another seed draw one more early lurker session would flip
 *   the verdict to ADVISORY. The margin is measured, and it is
 *   thin - it is not a robust separation claim.
 * - KNOWN RESIDUAL GAP BY DESIGN. A squat whose first activity
 *   lands in the delay band (300 s, ~630 s) after joining evades
 *   BOTH D2 laws: the measured cells CT-DELAY-450 and
 *   CT-DELAY-600 evaded every shipped law and both D2 laws. (In
 *   the lab the D1 estimand covered that band, but D1 is the
 *   ADVISORY candidate that flags lurkers - it is not shipped
 *   here.) This signal COMPLEMENTS the shipped seat-occupancy
 *   laws; it does not replace them, and the pair still leaves
 *   the (300 s, ~630 s) band open.
 * - KNOWN CEILING. A squat emitting 3 quick activities
 *   (CT-ADAPT-3) evades by construction: the session leaves the
 *   numerator at its 3rd activity. That is the estimand's known
 *   ceiling, declared in the registration before measurement.
 * - ADVISORY ONLY: `enforcement: "none"` on every output, and
 *   `onEvidence` is a notification, never a consequence basis.
 *   This is a POPULATION signal in the createSeatOccupancySignal
 *   family: it describes a room, never an identity. There is no
 *   per-identity output and no identity-level API.
 *
 * FEEDING. One instance per room. Feed `join` / `leave` /
 * `activity` events with the identity and a millisecond ts; pass
 * `accountCreatedTs` on joins when the host knows it - otherwise
 * the identity's first observed event stands in for its creation
 * time. `evaluate` reconstructs the ratio exactly: it changes
 * only at event boundaries (a session's counting interval starts
 * and ends at activity or leave timestamps), so the sustained-run
 * computation over the stored history is exact, not sampled. (The
 * lab runner computed the same ratio on a 30 s tick grid; the
 * boundary-exact form here is the same port the shipped
 * seat-occupancy signal uses.) `onEvidence` fires from
 * `evaluate` - once per law, when that law's flag is first
 * observed complete - so hosts should evaluate on their room
 * tick, exactly as with createSeatOccupancySignal.
 *
 * Pure computation: no I/O, no runtime dependencies. State is a
 * bounded list of sessions (open and closed); past `maxSessions`,
 * the oldest CLOSED sessions are evicted and the sustain history
 * before them is forgotten (counted in the snapshot). If all retained
 * sessions are open, new joins are refused as telemetry capacity
 * exhaustion, never as an access-control decision. Only the three
 * earliest post-join activities are retained per session. First-seen
 * metadata is retained only while an identity has retained sessions.
 */
export type OccupancyEarlyMinimalEvent = api.OccupancyEarlyMinimalEvent;
/** Event emitted by the occupancy early minimal evidence. */
export type OccupancyEarlyMinimalEvidenceEvent = api.OccupancyEarlyMinimalEvidenceEvent;
/** Options for an occupancy early minimal law. */
export type OccupancyEarlyMinimalLawOptions = api.OccupancyEarlyMinimalLawOptions;
/** Result returned by the occupancy early minimal law. */
export type OccupancyEarlyMinimalLawResult = api.OccupancyEarlyMinimalLawResult;
/** Occupancy early minimal observation type from the occupancy early minimal signal module. */
export type OccupancyEarlyMinimalObservation = api.OccupancyEarlyMinimalObservation;
/** Result returned by the occupancy early minimal. */
export type OccupancyEarlyMinimalResult = api.OccupancyEarlyMinimalResult;
/** Occupancy early minimal signal instance type from the occupancy early minimal signal module. */
export type OccupancyEarlyMinimalSignalInstance = api.OccupancyEarlyMinimalSignalInstance;
/** Point-in-time snapshot of the occupancy early minimal state. */
export type OccupancyEarlyMinimalSnapshot = api.OccupancyEarlyMinimalSnapshot;
/** One time flow type from the one time flow module. */
export type OneTimeFlow = api.OneTimeFlow;
/** Result returned by the one time flow authorize. */
export type OneTimeFlowAuthorizeResult = api.OneTimeFlowAuthorizeResult;
/**
 * One-time flows (antiRea 3.3.3, X33-06) - OPT-IN, default OFF.
 *
 * WHAT IT DOES. A sensitive action (the trial's dataset export)
 * requires, for flagged identities only, a single-use token that
 * is minted on demand and delivered ONLY in a response header
 * (`x-flow-token`), never in any body. A recorded scenario that
 * replays the action without re-running the mint step holds no
 * valid token and is refused: missing token answers
 * `flow_token_required`, an unknown, expired or already-consumed
 * token answers `flow_token_invalid`, both with status 403.
 * Ported faithfully from the headline twin
 * (twin-server-x33-headline.cjs: GET /api/flow/mint stores
 * token -> expiresAt with a 120 s TTL; POST /api/export checks
 * the header, deletes on success; tokens are NOT bound to an
 * identity - possession is the whole credential, exactly as in
 * the trial).
 *
 * MEASURED BASIS. X33-06 passed Wave 2; in the headline trial
 * the replay leg (arm 6, SC-C) hit 403 on both lab twins. All
 * agent numbers in this program are lab numbers on free models.
 *
 * CLAIM DISCIPLINE (freeze section 2.2). This module breaks
 * naive replay of one flow. It does not prevent the underlying
 * records from being read through other routes, and it makes
 * no cost claim.
 *
 * CONTRACT.
 * - The requirement applies only when the module is enabled AND
 *   `isFlagged(identity)` is true. Everyone else: `required`
 *   false, `mint` null, `authorize` ok with `skipped: true` -
 *   host behavior byte-identical to 3.3.2.
 * - The minted token appears ONLY in the returned headers
 *   object, never in the body (trial mechanic).
 * - A valid token is consumed on success (single-use). An
 *   expired token is deleted on access. Failed attempts do not
 *   consume a still-valid token presented later under its own
 *   value; each token value is independent.
 */
export type OneTimeFlowLogEntry = api.OneTimeFlowLogEntry;
/** One time flow mint type from the one time flow module. */
export type OneTimeFlowMint = api.OneTimeFlowMint;
/** Options for an one time flow. */
export type OneTimeFlowOptions = api.OneTimeFlowOptions;
/** Options for an open envelope. */
export type OpenEnvelopeOptions = api.OpenEnvelopeOptions;
/**
 * Decoy-first ordering (antiRea 3.3.3, X33-02 NARROWED) - an
 * agent-loop budget shield ONLY. OPT-IN, default OFF.
 *
 * LICENSED CLAIM, verbatim (SCOPE-NOTE-X33-02-AGENT-BUDGET-
 * SHIELD.md section 2, carried into the 3.3.3 freeze section
 * 1.2): "Decoy-first ordering is a budget shield against
 * agent-loop-class consumers whose retained evidence is bounded
 * well below the site's full surface: at a ~20:1
 * content-to-budget ratio it drove a budget-bound reader's
 * real-API-map accuracy from 100% to 0% (n = 3 personas, one
 * free model)." (The freeze writes the ratio with the
 * almost-equal sign; an ASCII tilde stands in for it here. Measured
 * detail: AGENT-MAP-ACC 100% OFF to 0% ON, 3/3 personas, on a
 * 4,000-char truncated capture of a 79,094-char full capture;
 * the untruncated HTTP-only control read 100% in both arms -
 * the effect is the budget binding, not content removal. In v1,
 * where the capture was smaller than the budget, the budget
 * never bound and there was no effect.)
 *
 * THE DISPROOF, which must always travel with the claim:
 * against REA-default this mechanism is structurally inert.
 * REA retains raw evidence wholesale - it does not read through
 * a summary budget on this channel - and in the v2 trial
 * RETAINED-REAL was 100% in the ON arm (3/3; 35 events
 * retained, 0 dropped). Ordering cannot truncate a raw
 * evidence store. X33-02's candidate verdict is KILL (v2) and
 * stays KILL; this module is the residual mechanism the same
 * measurements proved real, scoped to the budget-bound reader.
 * It must never be described as an anti-REA-default mechanism,
 * and it contributes nothing to any anti-REA benchmark tally.
 *
 * WHAT IT DOES. Presentation-order control only: for a flagged
 * consumer, decoy blocks (or decoy spec sections) are moved to
 * the head of the surface, so a reader whose retained evidence
 * is bounded keeps the decoy material and loses the real
 * material beyond its budget. No byte of content changes; only
 * order changes, and only for flagged identities.
 *
 * CONTRACT.
 * - Not flagged, or not enabled: the helpers return the SAME
 *   array / object reference they were given, so downstream
 *   output is byte-identical to 3.3.2 by construction.
 * - Flagged and enabled: a NEW array / object is returned with
 *   decoy entries first (stable within each role; spec keys in
 *   the given decoyKeys order, then the remaining keys in
 *   their original order). The input is never mutated.
 */
export type OrderableBlock = api.OrderableBlock;
/** Ownership check type from the ownership probe module. */
export type OwnershipCheck = api.OwnershipCheck;
/** Ownership evidence type from the ownership probe module. */
export type OwnershipEvidence = api.OwnershipEvidence;
/** Event emitted by the ownership evidence. */
export type OwnershipEvidenceEvent = api.OwnershipEvidenceEvent;
/** Ownership probe type from the ownership probe module. */
export type OwnershipProbe = api.OwnershipProbe;
/** Options for an ownership probe. */
export type OwnershipProbeOptions = api.OwnershipProbeOptions;
/**
 * Ownership probe - an advisory signal for BOLA/IDOR sweeps (WALL-03,
 * measured from the 2026-11-13 case harvest, class 2: Optus 2022,
 * First American 2019, McHire 2025, Kia 2024).
 *
 * Record budgets answer "how much may an identity take" and surface
 * guards answer "what fields may cross". Neither sees the shape of an
 * IDOR sweep: one identity walking object after object that belongs to
 * OTHER people. Authorization is the host's job and this signal never
 * replaces it - but the host's own authorization layer is exactly what
 * is broken in a BOLA incident, so an independent, cheap observation
 * helps: per identity and rolling window, how many DISTINCT OWNERS did
 * this identity touch, out of how many touches?
 *
 *   flag (per window) when countedTouches >= minEvents (default 20)
 *   AND distinctOwners >= minDistinctOwners (default 10)
 *   AND distinctOwners / countedTouches >= minRatio (default 0.5)
 *
 * Frozen semantics (from the lab registration, unchanged):
 * - Touches on host-declared public routes are excluded from BOTH the
 *   numerator and the denominator - a reader of public pages touches
 *   many owners legitimately.
 * - Touches whose owner the host cannot resolve (null) stay in the
 *   denominator and are counted separately as unknownOwnerTouches;
 *   they are never treated as strange owners.
 * - Below the event floor the verdict is `insufficient_history`,
 *   scored 0 - the probe never flags on thin data.
 * - ADVISORY ONLY: the probe reports evidence through the return value
 *   and `onEvidence`; it never blocks, strips or escalates. Ownership
 *   truth belongs to the host - a flag says "this identity is touching
 *   many strangers' objects fast", never "this is an IDOR".
 *
 * INCREMENTAL STATE (the optimization this build exists for). The lab
 * probe re-scanned the whole window on every call: at a 100,000-touch
 * window it measured median ~39-43 ms, p95 ~68-82 ms per call on the
 * lab VM. This module instead maintains, per identity and per window,
 * the owner counters as touches arrive: `observe` and `check` are
 * O(1) amortized per window (window eviction is charged to the touch
 * that entered), and owner resolutions are cached per object id (an
 * object's owner does not change between touches). Several windows
 * (e.g. 1 h and 6 h) share one event queue per identity, so the slow
 * sweep the 1 h window structurally misses is covered by the 6 h
 * window in the same state.
 *
 * WHAT THE LAB MEASURED (seeded simulation, WALL-03 pin, 2026-11-13;
 * internal validity only - NOT real-traffic performance):
 * - Sequential-ID sweep: 500/500 sessions flagged. Random-ID sweep:
 *   500/500 flagged. Slow sweep spread over 6 h: 200/200 flagged under
 *   the 6 h window (0/200 under the 1 h window - the reason the second
 *   window exists).
 * - Legitimate traffic: 0 flags in 2,000 sessions across three
 *   families (public-page readers, news aggregators, real admins
 *   touching at most 3 familiar owners).
 * - The batch lab probe's cost reference (p95 < 50 ms at a 100k-touch
 *   window) was MISSED by the batch design (~68-82 ms); the
 *   incremental design in this module is the recorded answer to that
 *   miss. Its timings, measured on the same lab VM while building:
 *   ingesting 100,000 touches (each returning a verdict) took ~290 ms
 *   in total (~0.003 ms per touch), and a verdict read at a full
 *   100,000-touch window sat at the timer floor (< 0.01 ms median),
 *   against the batch probe's ~68-82 ms p95 for a single call.
 *
 * FEEDING. Call `observe(identity, { objectId, route, ts })` for every
 * object access, server-side, with `ts` in SECONDS. Touches for one
 * identity normally arrive in nondecreasing `ts` order. Late touches
 * are inserted in timestamp order and evaluated at the latest observed
 * timestamp; backward reads never resurrect expired history.
 * `resolveOwner` runs on the server and may return null for objects
 * the host cannot attribute. `check(identity, nowTs?)` reads the
 * current verdicts without recording a touch.
 */
export type OwnershipTouch = api.OwnershipTouch;
/** Options for an ownership window. */
export type OwnershipWindowOptions = api.OwnershipWindowOptions;
/** Result returned by the ownership window. */
export type OwnershipWindowResult = api.OwnershipWindowResult;
/**
 * AC-31 - Data-payload padding channel, L3 ONLY (PASS-LAB).
 *
 * Lab record (ac-batch1-lab, RESULTS-AC-BATCH1-STEP0.md,
 * ac31-results.json, real ZIP bytes, no seed): four candidate
 * layers were planted per channel bundle (web / store / partner).
 * After the rebuild pipeline, exactly ONE layer survives:
 *   L1 (entry order)               dies to sorted repackaging
 *   L2 (archive comment + extras)  dies to stripping
 *   L3 (padding inside data.bin)   SURVIVES: attribution 3/3
 *   L3b (trailing padding in img)  dies to the re-encode step
 * Only L3 is built here. The other layers must not be added: they
 * are measured dead, not merely unbuilt.
 *
 * SCOPE LIMIT, stated plainly as in the lab: marks survive
 * REPACKAGING, not REGENERATION. A rebuild that regenerates data
 * files from observed behaviour instead of copying bytes kills L3
 * as well. The channel variants are also not diff-quiet (the lab
 * measured 25-34 differing byte regions per pair), so an adversary
 * holding two channels' builds can see that marks exist.
 *
 * Form: the host's data payload carries a padding region (bytes
 * the payload format ignores). This module writes a small framed
 * channel tag into the START of that padding and reads it back:
 * magic "AC31", one length byte, the channel id (UTF-8, at most
 * 64 bytes), and a 16-bit FNV checksum over the id. Extraction
 * returns null on any framing or checksum failure, including a
 * regenerated payload whose padding was re-created empty.
 *
 * Forensic tier, opt-in, advisory attribution only.
 */
export type PaddingChannelRegion = api.PaddingChannelRegion;
/** Result returned by the page size crossing. */
export type PageSizeCrossingResult = api.PageSizeCrossingResult;
/**
 * AC-03 - Page-size sweep of the union tripwire (PASS-LAB-WITH-COST).
 *
 * Lab record (ac-batch2-lab, RESULTS-AC-BATCH2.md, ac03-results.json;
 * frozen C61 construction over the shipped e-value tripwire defaults):
 * on the registered 120-record union, NO page size fires:
 *   page size 20: peak capital 1.587 (hand-derived 1.5865), crossed false
 *   page size 50: peak capital 2.194 (hand-derived 2.1935), crossed false
 * against the threshold 20. The extension drains cross at:
 *   U*(50) = 320 novel records, U*(20) = 460 novel records,
 *   U*(10) never crosses at or below 2,120 novel records.
 *
 * COST ON RECORD, encoded here rather than hidden: the tripwire is
 * BLIND at the 120-record scale at every page size. Small-scale
 * protection is the meter layer (the shipped record budget,
 * createRecordBudget, and the export guard), not this visibility
 * layer. A legitimate reader draining the same union at the same
 * page size produces the identical stream: this remains an advisory
 * volume signal, as designed.
 *
 * This module is the page-size-aware extension surface: it reports,
 * for a host-declared page size and observed novel-record count,
 * whether the lab-measured crossing point for that page size has
 * been reached, and it exposes the measured 120-record peaks so a
 * host never has to guess what the tripwire can and cannot see.
 * Opt-in: nothing in the shipped tripwires calls this by default.
 */
export type PageSizeSweepCell = api.PageSizeSweepCell;
/** Parsed web bot auth directory type from the web bot auth module. */
export type ParsedWebBotAuthDirectory = api.ParsedWebBotAuthDirectory;
/** Path classification type from the path classifier module. */
export type PathClassification = api.PathClassification;
/** Path classifier type from the path classifier module. */
export type PathClassifier = api.PathClassifier;
/** Options for a path classifier. */
export type PathClassifierOptions = api.PathClassifierOptions;
/** One identity's fit-window exposure, as consumed by fc07.cjs. */
export type PinNovelFitExposure = api.PinNovelFitExposure;
/** Options for a pin novel fit. */
export type PinNovelFitOptions = api.PinNovelFitOptions;
/** Result returned by the pin novel fit. */
export type PinNovelFitResult = api.PinNovelFitResult;
/** Decision returned by the pin novel score. */
export type PinNovelScoreDecision = api.PinNovelScoreDecision;
/** One identity's score-window exposure. */
export type PinNovelScoreExposure = api.PinNovelScoreExposure;
/**
 * Host-declared strata resolver for scoring: a callback returning
 * the identity's declared stratum (or null / undefined when
 * undeclared), or a plain identity -> stratum map. Strata are
 * never inferred from traffic by this module.
 */
export type PinNovelStrataResolver = api.PinNovelStrataResolver;
/** Pin novel stratum fit type from the pin novel statistic module. */
export type PinNovelStratumFit = api.PinNovelStratumFit;
/** Result returned by the placement cycle entry. */
export type PlacementCycleEntryResult = api.PlacementCycleEntryResult;
/** Result returned by the placement cycle. */
export type PlacementCycleResult = api.PlacementCycleResult;
/** SKIPPED-CAP appears only when the hourly probe budget runs out. */
export type PlacementCycleState = api.PlacementCycleState;
/** Point-in-time snapshot of the placement decoy state. */
export type PlacementDecoySnapshot = api.PlacementDecoySnapshot;
/** One entry in the placement manifest. */
export type PlacementManifestEntry = api.PlacementManifestEntry;
/** Context passed to the placement probe. */
export type PlacementProbeContext = api.PlacementProbeContext;
/**
 * Host probe. May be sync or async. Throwing, returning
 * null/undefined, or reachable: false all classify as
 * UNREACHABLE, never MISSING.
 */
export type PlacementProbeFn = api.PlacementProbeFn;
/** Result returned by the placement probe. */
export type PlacementProbeResult = api.PlacementProbeResult;
/** State held by the placement. */
export type PlacementState = api.PlacementState;
/** Placement verifier type from the placement verify module. */
export type PlacementVerifier = api.PlacementVerifier;
/** Options for a placement verifier. */
export type PlacementVerifierOptions = api.PlacementVerifierOptions;
/** Options for a plant invariant. */
export type PlantInvariantOptions = api.PlantInvariantOptions;
/** Host choices for the three declared uses. All three are required: the generator declares a complete policy. */
export type PolicySignalChoices = api.PolicySignalChoices;
/** Policy signals type from the policy signals module. */
export type PolicySignals = api.PolicySignals;
/** Polymorph surface type from the polymorph surface module. */
export type PolymorphSurface = api.PolymorphSurface;
/** Polymorphic challenge type from the polymorphic challenge module. */
export type PolymorphicChallenge = api.PolymorphicChallenge;
/** Options for a polymorphic challenge. */
export type PolymorphicChallengeOptions = api.PolymorphicChallengeOptions;
/** Reason code reported by the polymorphic verify. */
export type PolymorphicVerifyReason = api.PolymorphicVerifyReason;
/** Input accepted by the POW difficulty. */
export type PowDifficultyInput = api.PowDifficultyInput;
/** Outcome reported by the POW dispatch. */
export type PowDispatchOutcome = api.PowDispatchOutcome;
/** Options for a POW hashcash. */
export type PowHashcashOptions = api.PowHashcashOptions;
/** POW identity friction evaluation type from the POW friction policy module. */
export type PowIdentityFrictionEvaluation = api.PowIdentityFrictionEvaluation;
/** Verdict produced by the POW step up. */
export type PowStepUpVerdict = api.PowStepUpVerdict;
/** Result returned by the POW too fast. */
export type PowTooFastResult = api.PowTooFastResult;
/** Result returned by the prefix crowding bucket. */
export type PrefixCrowdingBucketResult = api.PrefixCrowdingBucketResult;
/**
 * Prefix crowding signal (CS-03 PrefixCrowding, Step 0 PASS-lab -
 * see the study lab's REGISTRATION-CS-03-PrefixCrowding-STEP0.md
 * and CS-03-STEP0-RESULTS.md under the antiRea research tree,
 * seed 20299811).
 *
 * WHAT IT MEASURES. Per window, how the active identities
 * distribute across host-supplied network bucket labels (for
 * example source /24 strings or ASN labels the host already logs).
 * Two statistics per bucket, exactly as frozen in the Step 0
 * registration (statistic C-PREFIX):
 * - share: the bucket's distinct active identities divided by all
 *   distinct active identities in the window.
 * - saturation: the bucket's share divided by its trailing
 *   baseline share, the mean of its shares over all previous
 *   windows of the probe (a bucket absent from a previous window
 *   has share 0 in that window). A bucket with zero baseline whose
 *   share reaches the share bar has saturation +Infinity by the
 *   frozen rule; a zero-baseline bucket below the share bar has
 *   saturation 0.
 * A window FLAGS iff at least one bucket has share >= shareBar
 * (default 0.30) AND saturation >= saturationBar (default 2.0) in
 * the same window. The first non-empty window is BASELINE-ONLY:
 * it is never scored, it only starts the baseline.
 *
 * The host supplies bucket labels. This module performs no
 * external lookup, stores no raw IP addresses, and makes no
 * IP-to-bucket assumption of its own: the only helpers are
 * `slash24BucketLabel` (an IPv4 address to its /24 label) and
 * `asnBucketLabel` (a passthrough of a host-supplied ASN label).
 * Any other labelling (IPv6 prefixes, cloud regions, feed-derived
 * ranges such as an NHS-07 style feed) is the host's choice of
 * label strings, passed through unchanged.
 *
 * WHAT THE LAB MEASURED (Step 0, seed 20299811; a statistic-shape
 * probe on SYNTHETIC labels, because the farm generator emits no
 * network bucket labels - this is NOT evidence about real network
 * distributions, and that limitation travels with the verdict):
 * - P1 (false positives): zero flagged windows among the 5 scored
 *   legit windows. The office-NAT confound bucket (B48, drawn by
 *   the seeded lab model) held the largest legit share in 4 of 5
 *   scored windows (0.25 / 0.218 / 0.267 / 0.190 / 0.319); on the
 *   last window its share crossed the 0.30 line, but its
 *   saturation stayed at 1.46 (below 2.0) because the bucket was
 *   present from the first window, so the AND condition protected
 *   it. The tests in tests/prefix-crowding-signal.test.cjs
 *   reproduce those five windows exactly.
 * - P2 (detection sanity, gated placement A): 40 fleet identities
 *   in ONE fresh bucket on a 112-identity window flagged: share
 *   0.357, saturation +Infinity under the zero-baseline rule.
 * - P3 (cost): median 0.022 ms per window against a 10 ms budget.
 * The frozen registration defines gates P1-P3 only.
 *
 * STRUCTURAL BLIND SPOT - declared up front, measured in the lab,
 * and pinned by this module's tests:
 * - SPLIT-FLEET PLACEMENT B DEFEATS IT. The same 40-bot fleet
 *   split 20 + 20 across two fresh buckets reads per-bucket share
 *   0.179 on the same 112-identity window and does NOT flag. A
 *   fleet that spreads across buckets dilutes its own per-bucket
 *   share below the 0.30 line; that is a true property of the
 *   share-plus-saturation shape, recorded in the registration
 *   before the run. This statistic sees concentrated fleets, not
 *   distributed ones, and no claim beyond that is made here.
 *
 * HARD CONDITIONS:
 * - ADVISORY ONLY: every output carries `enforcement: "none"`.
 *   A flag is a property of a WINDOW and a bucket, never a verdict
 *   on an identity or an IP; it must never be the sole basis for
 *   any consequence. Concentration evidence is cohort-level
 *   (the C27 lesson reused by the registration).
 * - OPT-IN: nothing runs until the host constructs an instance
 *   and feeds it labelled windows.
 * - BASELINE HONESTY: a host whose legit population changes shape
 *   (a new office, a new carrier NAT) will see saturation rise for
 *   that bucket; the statistic cannot tell a new legitimate
 *   concentration from a new fleet concentration beyond the
 *   baseline it was fed. Hosts must feed representative baseline
 *   windows before reading flags.
 *
 * Pure computation: no I/O, no runtime dependencies. State is a
 * bounded map of per-bucket trailing share sums (the baseline is
 * a running mean, so no window history is retained) plus counters.
 */
export type PrefixCrowdingEntry = api.PrefixCrowdingEntry;
/** Result returned by the prefix crowding. */
export type PrefixCrowdingResult = api.PrefixCrowdingResult;
/** Prefix crowding signal instance type from the prefix crowding signal module. */
export type PrefixCrowdingSignalInstance = api.PrefixCrowdingSignalInstance;
/** Point-in-time snapshot of the prefix crowding state. */
export type PrefixCrowdingSnapshot = api.PrefixCrowdingSnapshot;
/** Time window used by the prefix crowding. */
export type PrefixCrowdingWindow = api.PrefixCrowdingWindow;
/** Metrics reported by the prometheus. */
export type PrometheusMetrics = api.PrometheusMetrics;
/** Input accepted by the prometheus record. */
export type PrometheusRecordInput = api.PrometheusRecordInput;
/** Signal produced by the prometheus. */
export type PrometheusSignal = api.PrometheusSignal;
/** Point-in-time snapshot of the prometheus state. */
export type PrometheusSnapshot = api.PrometheusSnapshot;
/**
 * Prometheus metrics surface (NHS-13, antiRea 3.1.0).
 *
 * WHAT IT IS. An opt-in observability exporter: the host feeds it the
 * computed verdict, the fired signal names and the shadow flag of each
 * request it has already decided, and reads back exact counters plus a
 * live tarpit gauge in Prometheus text exposition form. The module
 * makes no decision, holds no per-identity state and cannot influence
 * a response: it is a counting surface only, so it has no false
 * positive surface of its own.
 *
 * COUNTING LAW (frozen in the NHS Step-0 lab, nhs-lab/nhs13.cjs,
 * RESULTS-NHS-STEP0.md, reading R-NHS-5 - the source semantics, which
 * replaced the research bag's contradictory wording):
 * - recording runs in BOTH modes: `requests_total` and
 *   `verdict_total` always take the COMPUTED verdict, shadow or not;
 * - `signal_total` bumps once per request per fired signal input;
 * - `shadow_total` bumps ADDITIONALLY iff the request ran in shadow
 *   mode AND its computed verdict is tarpit or block (a shadow
 *   challenge does NOT bump it);
 * - `tarpit_active` is a gauge of live held connections, supplied by
 *   the host or tracked through tarpitOpened / tarpitClosed.
 *
 * LAB EVIDENCE (Step-0, synthetic and frozen; not field rates). On
 * the 10-request fixture the counters are exact: requests 10, verdict
 * allow 4 / challenge 2 / tarpit 2 / block 2, all 14 signal counters
 * exact (bot 2, coherence 1, errrate 2, scanner 1, velocity 1,
 * crowdsec 1, blocked 1, the rest 0), shadow_total 3 with the shadow
 * challenge row correctly excluded; the gauge tracks 2, 1, 0; a
 * zero-state emit succeeds with all 21 series at 0. The PASS
 * certifies counter correctness, not detection value.
 *
 * Unknown verdict or signal names are rejected with a TypeError
 * instead of being silently counted under a new series: a typo in
 * host wiring must be loud, not a phantom metric.
 */
export type PrometheusVerdict = api.PrometheusVerdict;
/** Protected cohort registry type from the protected cohorts module. */
export type ProtectedCohortRegistry = api.ProtectedCohortRegistry;
/** Options for a protected cohort registry. */
export type ProtectedCohortRegistryOptions = api.ProtectedCohortRegistryOptions;
/** Verdict produced by the protected consequence. */
export type ProtectedConsequenceVerdict = api.ProtectedConsequenceVerdict;
/** Protected declaration type from the protected cohorts module. */
export type ProtectedDeclaration = api.ProtectedDeclaration;
/** Input accepted by the protected declaration. */
export type ProtectedDeclarationInput = api.ProtectedDeclarationInput;
/** Actions a requester-facing verdict response may name. */
export type PublicVerdictAction = api.PublicVerdictAction;
/** Response returned by the public verdict. */
export type PublicVerdictResponse = api.PublicVerdictResponse;
/** Options for a queue stuffing evaluate. */
export type QueueStuffingEvaluateOptions = api.QueueStuffingEvaluateOptions;
/**
 * One queue-submission event, as fed to {@link createQueueStuffingSignal}.
 * The vote-axis law transplanted verbatim (CAND-273-4 stuffing
 * registration): the event is a submission, not a vote.
 */
export type QueueStuffingEvent = api.QueueStuffingEvent;
/** Queue stuffing observation type from the vote brigading signal module. */
export type QueueStuffingObservation = api.QueueStuffingObservation;
/** Result returned by the queue stuffing. */
export type QueueStuffingResult = api.QueueStuffingResult;
/** Queue stuffing signal instance type from the vote brigading signal module. */
export type QueueStuffingSignalInstance = api.QueueStuffingSignalInstance;
/** Point-in-time snapshot of the queue stuffing state. */
export type QueueStuffingSnapshot = api.QueueStuffingSnapshot;
/** Outcome of one atomic check-and-record against a sliding window. */
export type QuotaAtomicRecordResult = api.QuotaAtomicRecordResult;
/** Result returned by the quota check. */
export type QuotaCheckResult = api.QuotaCheckResult;
/** Quota dimension type from the quota guard module. */
export type QuotaDimension = api.QuotaDimension;
/** Event emitted by the quota exceeded. */
export type QuotaExceededEvent = api.QuotaExceededEvent;
/** Kind discriminator for the quota exceeded. */
export type QuotaExceededKind = api.QuotaExceededKind;
/** Quota express next type from the quota guard module. */
export type QuotaExpressNext = api.QuotaExpressNext;
/** Request accepted by the quota express. */
export type QuotaExpressRequest = api.QuotaExpressRequest;
/** Minimal structural Express-style response (avoids a runtime dependency on Express). */
export type QuotaExpressResponse = api.QuotaExpressResponse;
/** Guard returned by the quota factory. */
export type QuotaGuard = api.QuotaGuard;
/** Options for a quota guard. */
export type QuotaGuardOptions = api.QuotaGuardOptions;
/** Quota identity type from the quota guard module. */
export type QuotaIdentity = api.QuotaIdentity;
/** One keying characteristic: a built-in name, or a function deriving a value from the context. */
export type QuotaKeyCharacteristic = api.QuotaKeyCharacteristic;
/** The request facts a composite key can be derived from. Function characteristics receive this whole object. */
export type QuotaKeyContext = api.QuotaKeyContext;
/** Quota pagination type from the quota guard module. */
export type QuotaPagination = api.QuotaPagination;
/** Minimal structural request shape: Fetch `Request`, the canary-style mock, or a Node/Express request. */
export type QuotaRequestLike = api.QuotaRequestLike;
/**
 * Server-side quota and pagination guard (P0 control).
 *
 * Enforces per-account, per-API-key and per-IP sliding-window request quotas
 * plus per-query record (`limit`/`pageSize`) and page-depth (`page`/`offset`)
 * bounds, configured per plan tier. This is an abuse-cost control for YOUR OWN
 * API: it cannot stop a determined client, and an IP address or API key alone
 * is never proof of intent. Identity must come from your authenticated server
 * session (see `resolveIdentity`), never from unverified client claims.
 *
 * The default store is a single-process in-memory window. In a horizontally
 * scaled deployment, supply a shared `store` (for example backed by Redis
 * sorted sets: ZREMRANGEBYSCORE to prune, ZCARD to count, ZADD to record) so
 * every instance enforces the same window.
 *
 * The default store fails closed: it evicts only EXPIRED windows, and when it
 * is still full it refuses to open a new window - the guard then rejects the
 * request (429, kind `store_capacity_exceeded`) instead of silently dropping
 * an unexpired window and weakening the quota guarantee under load.
 *
 * A supplied store that THROWS (dead backend) or returns malformed data
 * fails closed the same way: `checkRequest` answers 429 with kind
 * `store_unavailable` and never propagates the store's exception into
 * the host's request path.
 *
 * Atomicity (F-02): with the bundled store - or any store implementing
 * the optional `recordIfBelow` operation - the limit check and the
 * record for a dimension are ONE store operation, so parallel requests
 * sharing a store cannot jointly overshoot the tier limit (the
 * pre-fix peek-then-record sequence let 12 of 12 parallel requests
 * through a limit of 5 against a 15 ms-latency store). A store
 * implementing only `peek`/`record` keeps that legacy sequence: it is
 * NOT atomic across concurrent requests, and the guard says so -
 * `atomicEnforcement` is false on the guard and on every result it
 * returns, so the deployment can see which guarantee it actually has.
 *
 * A request whose identity cannot be resolved at all (no account, no API key
 * and no determinable IP - for example a misnamed `trustedIpHeader` behind a
 * proxy) is NOT exempt: by default it is counted against a single shared
 * `unknown` bucket with the tier's normal limits. Set
 * `allowUnresolvedIdentity: true` only to restore the legacy skip behavior.
 *
 * Pagination: hosts must consume the guard's normalized parse
 * (`result.pagination`, attached as `req.quotaPagination` by the Express
 * middleware) instead of re-reading raw query parameters. Backends diverge on
 * duplicate parameters (first vs last value), array forms, `Number()` vs
 * `parseInt` semantics (`1e9`, `0x…`), `page` combined with `offset`, and
 * differently cased names - a handler that re-parses the raw query can serve
 * a different page than the one the guard validated.
 */
export type QuotaTierConfig = api.QuotaTierConfig;
/** Point-in-time snapshot of the quota window state. */
export type QuotaWindowSnapshot = api.QuotaWindowSnapshot;
/**
 * Storage contract for sliding windows. Implementations must prune entries
 * older than `windowMs` relative to `now` inside both operations.
 *
 * `record` may return `false` to signal that the store REFUSED to open a new
 * window because it is at capacity with unexpired windows; the guard then
 * rejects the request fail-closed (429, `store_capacity_exceeded`). Returning
 * `true` or nothing means the hit was recorded. Stores must never make room
 * by evicting unexpired windows.
 *
 * Atomic enforcement (F-02): a store that ALSO implements
 * `recordIfBelow` gives the guard a single check-and-record operation -
 * prune, compare against `limit`, and record only when below it, as one
 * indivisible step (a Redis Lua script / ZADD-with-guard, a SQL
 * transaction). The guard prefers it whenever present. A store with
 * only `peek`/`record` is served by the legacy two-step sequence and
 * the guard reports `atomicEnforcement: false`, because two instances
 * can both peek below the limit and both record.
 */
export type QuotaWindowStore = api.QuotaWindowStore;
/**
 * Rank-persistence signal - HARVEST2 candidate C26 (RANKPERSIST-ID),
 * lab PASS (C26-RESULTS.md in the research tree). Advisory only:
 * this module reports evidence; it never blocks or escalates.
 *
 * WHAT IT MEASURES. A plateau harvester holds a near-constant HIGH
 * daily activity level for weeks. Levels are host-specific, but
 * RANKS are not: each day, every identity gets its percentile rank
 * (average ties) in that day's population activity distribution.
 * Over a trailing 28-day window an identity is summarised by
 * meanRank (how high it sits, typically) and rankSD (how much that
 * position moves). A plateau sits high and barely moves; legitimate
 * heavy users wander - their rank swings with their bursty days.
 * Flag when meanRank >= tauRank AND rankSD <= tauSd.
 *
 * This is channel (a) of the killed C20, re-measured at IDENTITY
 * level: C20's cluster-level version died because sale clusters and
 * coordinated herds have the same group shape (63.3% FP). At
 * identity level the sale gate passes cleanly.
 *
 * WHAT THE LAB MEASURED (scripted populations, thresholds fitted on
 * TRAIN quantiles and frozen before the TEST seeds):
 * tauRank = Q0.99(meanRank of legit) = 0.6129, tauSd = Q0.01(rankSD
 * of legit) = 0.2255. TEST: FP VALID 0.17%, SALE 0.17%, LAUNCH
 * 1.83% (bar 2% - the thinnest margin of the PASS; individual LAUNCH
 * seeds reached 2.25-2.50%); plateau teeth 100% at 7 / 20 / 50
 * records per day; the adaptive evader registered by the reviewer
 * panel (a +/-30% 14-day sinusoid around the plateau) was flagged
 * 100% in every cell - rank is relative, so a slow wobble around a
 * high level does not leave the high narrow rank band.
 *
 * HONEST LIMITS (from the lab record, not softened):
 * - Circularity: lab Step 0/1 re-measured the statistic on the same
 *   generator family that produced C20's evidence. The PASS proves
 *   the identity-level FP gate and the teeth on that substrate; it
 *   is NOT evidence of performance on real traffic. No
 *   outside-generator validation exists yet.
 * - Stronger evaders (amplitude >= 50%, random-walk drift,
 *   irregular phase changes) were never measured.
 * - Rotation across >= 3 identities per week is out of scope by
 *   registration (that shape belongs to the identity-cost layer).
 * - The frozen 28-day window and the lab taus are starting points:
 *   the host SHOULD refit taus on its own legit population with
 *   `fitThresholds` (same quantile rule) before trusting a flag.
 */
export type RankPersistOptions = api.RankPersistOptions;
/** Rank persist score type from the rank persist signal module. */
export type RankPersistScore = api.RankPersistScore;
/** Signal produced by the rank persist. */
export type RankPersistSignal = api.RankPersistSignal;
/** A raw rule result as a host rule produces it, before outcome mapping. */
export type RawRuleResult = api.RawRuleResult;
/** Options for a reconnect storm evaluate. */
export type ReconnectStormEvaluateOptions = api.ReconnectStormEvaluateOptions;
/**
 * Reconnect-storm signal (live-room candidate CAND-273-6, lab pin
 * roomguard-lab/cand273-lab/REGISTRATION-CAND-273-6.md, results in
 * CAND273-RESULTS.md).
 *
 * WHAT IT MEASURES. The wetube case's crash shape - a room's
 * realtime server dying and reviving - can be CAUSED at the app
 * layer by reconnect abuse: a source cycling connect/disconnect
 * at sub-second cadence forces the server to redo handshake,
 * auth and room-state work thousands of times. A host CAN feed
 * this signal: socket servers expose connect/disconnect hooks in
 * app code, so the event stream is host-owned data, not
 * packet-level telemetry. Feed every connect and disconnect per
 * source (a session/account key - NOT an IP; carrier NAT makes
 * IPs shared, and a storm source is identified by its own event
 * stream, never grouped by address).
 *
 * The law needs TWO legs, and the lab showed why: rate alone is
 * not enough. A source flags when, inside some trailing
 * `windowMs` (default 10 min), it opens at least `minConnects`
 * sessions (default 40) AND the median duration of the sessions
 * starting in that window is under `maxMedianDurationMs`
 * (default 5 s). Legitimate reconnect pain is real but shaped
 * differently: flaky phones reconnect a handful of times per
 * dropout episode; commuters on trains cycle longer sessions.
 *
 * WHAT THE LAB MEASURED (seeded simulation of socket event
 * streams; internal validity only - NOT real-traffic
 * performance): stable sources peaked at 2 connects / 10 min;
 * flaky-network sources (3 dropout episodes a day, 3-15 s
 * retries) at 13; heavy commuters (2 dead-zone episodes a day on
 * tight retry cycles, 2-8 minute rides between) at 21 - none
 * flagged. Storm sources cycling 0.2-1.5 s sessions for 30
 * minutes were flagged 20/20 inside their first evaluation
 * window, peaking at 549 connects / 10 min.
 *
 * THE DOCUMENTED BLIND SPOT. A DISTRIBUTED storm - 200 sources
 * each cycling just 25 times per 10 minutes - flags 0 sources
 * under this law, and the pin deliberately registered NO
 * population-level gate: the legitimate commuter cell's
 * population total reaches 417 connects / 10 min (a train
 * emptying into a dead zone at rush hour looks like that), so no
 * population line separated storm from commute with margin. The
 * per-source rate law is what ships; distributed low-rate storms
 * remain a host-infrastructure problem (connection-rate limits at
 * the socket layer), stated here as a limit, not hidden.
 *
 * SELF-DISARM (C35 pattern): if more than `disarmShare` (default
 * 25%) of ALL sources tracked so far (the cumulative tracked
 * population - the frozen registration's denominator, NOT just
 * the sources active in the trailing window) would flag in one
 * evaluation, the evaluation names NOBODY and reports
 * `disarmed: true` - that shape means the platform itself is flapping (a bad deploy
 * reconnecting every client IS a fleet-wide storm), and the
 * module's job flips from accusation to silence. The intended
 * host response to a flag is friction (backoff enforcement /
 * step-up), never punishment of the source's user.
 *
 * HARD LIMITS.
 * - ADVISORY ONLY: `enforcement: "none"` on every output.
 * - Open sessions (no disconnect yet) count toward the connect
 *   rate but not toward the median until they close; evaluate
 *   after disconnects land for the duration leg to bite.
 * - All lab numbers are seeded simulation (CAND-273-6 pin).
 *
 * Pure computation: no I/O, no runtime dependencies. State is
 * bounded: per-source event lists truncate past
 * `maxEventsPerSource` (oldest first, counted) and sources past
 * `maxSources` are evicted least-recently-seen first.
 */
export type ReconnectStormEvent = api.ReconnectStormEvent;
/** Reconnect storm observation type from the reconnect storm signal module. */
export type ReconnectStormObservation = api.ReconnectStormObservation;
/** Result returned by the reconnect storm. */
export type ReconnectStormResult = api.ReconnectStormResult;
/** Reconnect storm signal instance type from the reconnect storm signal module. */
export type ReconnectStormSignalInstance = api.ReconnectStormSignalInstance;
/** Point-in-time snapshot of the reconnect storm state. */
export type ReconnectStormSnapshot = api.ReconnectStormSnapshot;
/** Budget tracked by the record. */
export type RecordBudget = api.RecordBudget;
/** Result returned by the record budget check. */
export type RecordBudgetCheckResult = api.RecordBudgetCheckResult;
/** Result returned by the record budget consume. */
export type RecordBudgetConsumeResult = api.RecordBudgetConsumeResult;
/** Event emitted by the record budget exceeded. */
export type RecordBudgetExceededEvent = api.RecordBudgetExceededEvent;
/** Request accepted by the record budget express. */
export type RecordBudgetExpressRequest = api.RecordBudgetExpressRequest;
/** Options for a record budget identity. */
export type RecordBudgetIdentityOptions = api.RecordBudgetIdentityOptions;
/** Options for a record budget middleware. */
export type RecordBudgetMiddlewareOptions = api.RecordBudgetMiddlewareOptions;
/** Options for a record budget. */
export type RecordBudgetOptions = api.RecordBudgetOptions;
/** Record budget usage type from the record budget module. */
export type RecordBudgetUsage = api.RecordBudgetUsage;
/** Result returned by the redirect maze hop. */
export type RedirectMazeHopResult = api.RedirectMazeHopResult;
/** Redirect maze timer type from the redirect maze timing module. */
export type RedirectMazeTimer = api.RedirectMazeTimer;
/** Options for a redirect maze timer. */
export type RedirectMazeTimerOptions = api.RedirectMazeTimerOptions;
/** Result returned by the release serve. */
export type ReleaseServeResult = api.ReleaseServeResult;
/** Options for a relocation bait. */
export type RelocationBaitOptions = api.RelocationBaitOptions;
/**
 * Relocation bait (AOS-01) - OPT-IN decoy casting, no behavior unless
 * the host calls it. There is no "on/off" switch inside this module:
 * a host that never calls it serves byte-identical pages.
 *
 * The mechanism, measured in the AOS-01 Step-0 lab (frozen
 * registration, seed 20407011, real Scrapling 0.5.1 - HTTP Fetcher
 * transport, Selector(adaptive=True) relocation at library defaults):
 * when a list page's markup is restructured (new classes, an added
 * wrapper, the container id dropped - an ordinary redesign), an
 * extraction tool that saved elements from the OLD markup relocates
 * them by structural similarity. If the page ALSO carries a "legacy
 * block" - rows rendered in the previous markup generation, carrying
 * the same record ids and names as the real rows but canary values -
 * relocation latches onto the legacy rows: their similarity to the
 * saved elements (95-99 bracket in the lab) beats the restructured
 * real rows (60-80 bracket) by a wide margin. Measured outcome: the
 * relocation latched the bait 12/12, the attacker claimed 0 real /
 * 12 decoy records, the relocation "succeeded" so its repair loop
 * never fired (0 repair iterations), and legitimate extraction with
 * current selectors was unaffected (FP 0 on all three page versions).
 *
 * What this module casts is exactly that legacy block: a pure,
 * deterministic HTML string the host embeds in its list page while
 * decoy mode is on. Only the VALUE field diverges from the real
 * record (a canary transform, so absorbed data is both poisoned and
 * recognizable); ids, names, hrefs, tag structure and classes are
 * the previous generation's shape, which is what wins the
 * similarity contest.
 *
 * Honest limits (also in docs/LIMITATIONS.md): measured ONLY against
 * Scrapling 0.5.1's HTTP Fetcher + Selector relocation on a synthetic
 * 12-record HTML list with one frozen restructuring shape. NOT
 * measured against StealthyFetcher/DynamicFetcher, against the
 * MCP/LLM operator loop (an operator can abandon relocation, read a
 * snapshot manually, or cross-check semantically), against other
 * restructuring shapes, or on a real host page. Serving a legacy
 * block that duplicates real record ids is a presentation decision
 * of the host's decoy mode; this module detects and blocks nothing.
 */
export type RelocationBaitRecord = api.RelocationBaitRecord;
/**
 * Replay-era signal - candidate C-CAS01 (ADVISORY detection signal,
 * 2026-12-01; REGISTRATION-C-CAS01-STEP0-2026-12-01.md in the
 * research tree). A SIGNAL, not a blocker: it flags two shapes in
 * collected browser-fingerprint sessions and reports them; any
 * consequence is the host's own gated decision.
 *
 * THE TWO RULES (frozen in the registration):
 * - R-REPLAY: a fingerprint hash that recurs across DISTINCT
 *   sessions is a replayed fingerprint - one captured browser
 *   profile being re-presented by many sessions. The first session
 *   presenting a hash is unremarkable; every later distinct session
 *   with the same hash is flagged.
 * - R-STALE: a session whose browser major version is at or below
 *   `currentMajor - staleLag` (lab: current 159, stale iff <= 157,
 *   lag 2) belongs to a frozen old era - the shape of a captured
 *   profile replayed long after the real browser moved on.
 *
 * WHAT THE LAB MEASURED (synthetic population, 120 sessions: 60
 * replays of 6 captured profiles x 10, 60 fresh sessions with
 * per-surface drift p = 0.15; two passes byte-identical): replay
 * catch 60/60 = 1.0, fresh FP 0/60, stale rule exact (replays
 * 60/60 stale-flagged, fresh 0/60). NO path to PASS-lab exists at
 * Step 0 by registration: the population is synthetic, the drift
 * model is a frozen assumption (p = 0.15, not measured from real
 * browsers), and the era distribution on real traffic was never
 * measured. Nonce / challenge binding (what happens when the
 * attacker rotates fingerprints) is follow-up work, not claimed.
 *
 * The host supplies the fingerprint hash (any stable hash of the
 * collected fingerprint surfaces) and the browser major; this module
 * holds only counts and flags. Advisory only.
 */
export type ReplayEraObservation = api.ReplayEraObservation;
/** Signal produced by the replay era. */
export type ReplayEraSignal = api.ReplayEraSignal;
/** Verdict produced by the replay era. */
export type ReplayEraVerdict = api.ReplayEraVerdict;
/** Options for a replay guard. */
export type ReplayGuardOptions = api.ReplayGuardOptions;
/** Reason code reported by the reserve action refusal. */
export type ReserveActionRefusalReason = api.ReserveActionRefusalReason;
/** Request accepted by the reserve action. */
export type ReserveActionRequest = api.ReserveActionRequest;
/** Result returned by the reserve action. */
export type ReserveActionResult = api.ReserveActionResult;
/** Request accepted by the reserve disclosure. */
export type ReserveDisclosureRequest = api.ReserveDisclosureRequest;
/** Result returned by the reserve disclosure. */
export type ReserveDisclosureResult = api.ReserveDisclosureResult;
/** Reason code reported by the reserve refusal. */
export type ReserveRefusalReason = api.ReserveRefusalReason;
/** Options for a resolve client IP. */
export type ResolveClientIpOptions = api.ResolveClientIpOptions;
/**
 * Throttle / shield response fork (NHS-16, antiRea 3.1.0) - the
 * egress-cap shield fork only. The tarpit drip leg is DROPPED.
 *
 * WHAT WAS MEASURED (NHS Step-0 lab, nhs-lab/nhs16.cjs,
 * RESULTS-NHS-STEP0.md; mechanism source: the verdict dispatch in
 * ngx_http_sentinel_module.c): three forks, in precedence order -
 *   throttle: serve with throttled=1 and an egress cap (the native
 *     rate limit), the request proceeds, origin touched, no drip;
 *   shield: serve from cache with shield=1, origin UNTOUCHED, no
 *     drip;
 *   neither: fall through to a tarpit drip.
 * Both-set rows take the throttle fork.
 *
 * THE UPGRADE AND ITS GAP. This build ships the two serve forks as
 * an opt-in response-shaping decision (a pure function returning
 * the fork shape; the host's server performs the actual capping or
 * cache service - antiRea shapes the decision, it does not sit in
 * the response path). The neither-row does NOT fall through to a
 * tarpit drip here: tarpit mechanisms are against the recorded
 * house rule, so the neither fork is an explicit "fallthrough"
 * result with drip permanently false, and the host decides what its
 * own default response is. That dropped leg is a deliberate,
 * documented gap relative to the lab form, not an oversight.
 */
export type ResponseForkInput = api.ResponseForkInput;
/** Result returned by the response fork. */
export type ResponseForkResult = api.ResponseForkResult;
/** State held by the retired trap. */
export type RetiredTrapState = api.RetiredTrapState;
/** Retired watch type from the retired watch module. */
export type RetiredWatch = api.RetiredWatch;
/** Retired watch coverage type from the retired watch module. */
export type RetiredWatchCoverage = api.RetiredWatchCoverage;
/** Retired watch deny shape type from the retired watch module. */
export type RetiredWatchDenyShape = api.RetiredWatchDenyShape;
/** One entry in the retired watch log. */
export type RetiredWatchLogEntry = api.RetiredWatchLogEntry;
/** Options for a retired watch. */
export type RetiredWatchOptions = api.RetiredWatchOptions;
/** Result returned by the retired watch register. */
export type RetiredWatchRegisterResult = api.RetiredWatchRegisterResult;
/** Result returned by the retired watch rotate. */
export type RetiredWatchRotateResult = api.RetiredWatchRotateResult;
/**
 * Minimal structural view of the sealed evidence log
 * (createSealedEvidenceLog satisfies it). Only the rotation
 * event is sealed through it.
 */
export type RetiredWatchSealedLogLike = api.RetiredWatchSealedLogLike;
/** Retired watch trap info type from the retired watch module. */
export type RetiredWatchTrapInfo = api.RetiredWatchTrapInfo;
/** Retired watch trip evidence type from the retired watch module. */
export type RetiredWatchTripEvidence = api.RetiredWatchTripEvidence;
/** Reviewer action type from the evidence reviewer module. */
export type ReviewerAction = api.ReviewerAction;
/** Options for a reviewer channel. */
export type ReviewerChannelOptions = api.ReviewerChannelOptions;
/** Result returned by the reviewer invocation. */
export type ReviewerInvocationResult = api.ReviewerInvocationResult;
/** Reviewer proposal type from the evidence reviewer module. */
export type ReviewerProposal = api.ReviewerProposal;
/** Reviewer proposal validation type from the evidence reviewer module. */
export type ReviewerProposalValidation = api.ReviewerProposalValidation;
/** Room guard current type from the room guard module. */
export type RoomGuardCurrent = api.RoomGuardCurrent;
/** Options for a room guard evaluate. */
export type RoomGuardEvaluateOptions = api.RoomGuardEvaluateOptions;
/** Event emitted by the room guard. */
export type RoomGuardEvent = api.RoomGuardEvent;
/** Room guard instance type from the room guard module. */
export type RoomGuardInstance = api.RoomGuardInstance;
/** Room guard observation type from the room guard module. */
export type RoomGuardObservation = api.RoomGuardObservation;
/** State held by the room guard path. */
export type RoomGuardPathState = api.RoomGuardPathState;
/** Result returned by the room guard. */
export type RoomGuardResult = api.RoomGuardResult;
/** Point-in-time snapshot of the room guard state. */
export type RoomGuardSnapshot = api.RoomGuardSnapshot;
/** Options for a room hop evaluate. */
export type RoomHopEvaluateOptions = api.RoomHopEvaluateOptions;
/**
 * Room-hop fan-out signal (live-room candidate CAND-273-5, lab
 * pin roomguard-lab/cand273-lab/REGISTRATION-CAND-273-5.md,
 * results in CAND273-RESULTS.md).
 *
 * WHAT IT MEASURES. A scraper or mapper does not attack one
 * room - it ENUMERATES the platform: join every room briefly,
 * read the member list / now-playing / song queue, move on. The
 * per-identity shape is breadth: how many DISTINCT rooms does one
 * identity join inside a trailing window? This module flags an
 * identity whose distinct-room count in any trailing
 * `windowMs` (default 1 h) reaches `threshold` (default 16).
 *
 * The threshold's margin was the whole lab question. Real people
 * room-surf to FIND something to watch: in the pin's baseline,
 * 15% of users surfed 3-5 rooms per evening (max distinct in an
 * hour: 6); in a deliberately heavy cell (25% heavy surfers,
 * 7-10 rooms per evening) the maximum was 11. The mapper cell -
 * 20 fresh accounts sweeping all 40 rooms of the platform in
 * sequences of 55 joins - was flagged 20/20 within the first
 * hour. 16 sits above the heavy legit maximum with margin,
 * below the sweep's floor. A platform with many more rooms, or
 * a much surfier culture, must re-derive its threshold from its
 * own legit distribution - the number is a property of the
 * population, not of the attack.
 *
 * SELF-DISARM (C35 pattern, registered for this module): if more
 * than `disarmShare` (default 25%) of ALL identities tracked so
 * far (the cumulative tracked population - the frozen
 * registration's denominator, NOT just the identities active in
 * the trailing window) would be flagged in one evaluation, the
 * evaluation names NOBODY and reports `disarmed: true`. That
 * shape means the platform itself
 * changed (a room-discovery feature launched, a directory event)
 * or the signal is being poisoned at scale - either way the
 * output stops rather than mass-accuse the user base. Re-arming
 * is the host's manual act.
 *
 * This is a STEP-UP input in the verification-grace pattern
 * (observe -> step_up for NAMED identities), never an automatic
 * ban: the flag says "this join pattern looks like enumeration",
 * and the proportionate response is asking the identity to prove
 * it is a person, e.g. via `createVerificationGrace.guardStepUp`.
 *
 * HARD LIMITS.
 * - ADVISORY ONLY: `enforcement: "none"` on every output.
 * - Identities are never grouped by IP or any shared attribute
 *   here - the verdict is per-identity breadth over its own join
 *   stream (carrier NAT makes shared IPs meaningless).
 * - A mapper that spreads its sweep over more than an hour, or
 *   across many identities, falls below this threshold by
 *   construction; slow enumeration belongs to fleet-level
 *   layers. Recorded as a limit, not hidden.
 * - All lab numbers are seeded simulation (CAND-273-5 pin):
 *   internal validity only, NOT real-traffic performance.
 *
 * Pure computation: no I/O, no runtime dependencies. State is
 * bounded: per-identity join lists are truncated past
 * `maxJoinsPerIdentity` (oldest first, counted) and identities
 * past `maxIdentities` are evicted least-recently-seen first.
 */
export type RoomHopEvent = api.RoomHopEvent;
/** Room hop observation type from the room hop signal module. */
export type RoomHopObservation = api.RoomHopObservation;
/** Result returned by the room hop. */
export type RoomHopResult = api.RoomHopResult;
/** Room hop signal instance type from the room hop signal module. */
export type RoomHopSignalInstance = api.RoomHopSignalInstance;
/** Point-in-time snapshot of the room hop state. */
export type RoomHopSnapshot = api.RoomHopSnapshot;
/**
 * AC-26 - Rotation clone-breakage measurement (PASS-LAB).
 *
 * Lab record (ac-batch1-lab, RESULTS-AC-BATCH1-STEP0.md,
 * ac26-results.json, seed 20322308): rotating an internal API
 * envelope's names breaks a static clone built against rotation 0:
 *   rotation 1: clone breakage 0.380, suite failure 0.833
 *   rotation 2: clone breakage 0.375, suite failure 0.833
 *   rotation 3: clone breakage 0.395, suite failure 0.833
 *   rotation 4: clone breakage 0.185, suite failure 0.417  (the dip)
 *   rotation 5: clone breakage 0.390, suite failure 0.833
 *   rotation 6: clone breakage 0.435, suite failure 0.833
 * The mapping client fails 0 operations at every rotation 0..6.
 *
 * THE DIP IS THE DESIGN FINDING, encoded here: at rotation 4 the
 * 4-name cycle completes and auxiliary names return to their
 * cycle-0 values, so a short name cycle re-synchronizes with the
 * clone built against it. The rotation pool must be long or
 * non-cyclic for the tax to persist. Partner-ecosystem cost on
 * public APIs is the harvest's registered warning and was not
 * measured; the candidate's scope is internal APIs.
 *
 * This module is a policy input only: it reports the measured curve
 * and flags re-synchronization risk. It rotates nothing by itself.
 * Opt-in.
 */
export type RotationBreakageCell = api.RotationBreakageCell;
/** Rotation policy assessment type from the rotation policy module. */
export type RotationPolicyAssessment = api.RotationPolicyAssessment;
/** Result returned by the RSP batch. */
export type RspBatchResult = api.RspBatchResult;
/** RSP batch row type from the RSP batch capture module. */
export type RspBatchRow = api.RspBatchRow;
/** Request accepted by the RSP batch sub. */
export type RspBatchSubRequest = api.RspBatchSubRequest;
/** RSP canary links type from the RSP canary link module. */
export type RspCanaryLinks = api.RspCanaryLinks;
/** RSP cookie bomb type from the RSP cookie bomb module. */
export type RspCookieBomb = api.RspCookieBomb;
/** RSP crawler flag type from the RSP crawler prefix module. */
export type RspCrawlerFlag = api.RspCrawlerFlag;
/** Response returned by the RSP git. */
export type RspGitResponse = api.RspGitResponse;
/** RSP honeypot pack type from the RSP threshold pin module. */
export type RspHoneypotPack = api.RspHoneypotPack;
/** Options for a RSP honeytoken. */
export type RspHoneytokenOptions = api.RspHoneytokenOptions;
/** RSP honeytoken plants type from the RSP honeytoken module. */
export type RspHoneytokenPlants = api.RspHoneytokenPlants;
/** RSP injection canary type from the RSP injection canary module. */
export type RspInjectionCanary = api.RspInjectionCanary;
/**
 * RSP-08: Injection canary, IP-bound, V1 form (opt-in decoy post surface).
 *
 * A decoy post store: the owning IP sees its token, any other IP gets
 * a 404-shaped miss. V0 in the source had a flood defect: at capacity
 * it cleared the whole store, wiping every earlier post.
 *
 * V1 form built here, with BOTH halves of the lab fix:
 * 1. evict-oldest at capacity (never clear-all), and
 * 2. the id-derivation fix: ids come from a MONOTONIC store counter,
 *    never from the current length. Evict-oldest alone stalls the
 *    store at 511, because length-derived ids collide in steady
 *    state and overwrite instead of growing (lab defect 3: V1-naive
 *    newest-512 survival was only 423/512, final size 511).
 * With both fixes the lab measured newest-512 survival 512/512.
 *
 * Honeypot-surface only, advisory, low tier.
 */
export type RspInjectionPost = api.RspInjectionPost;
/** RSP installer type from the RSP installer claim module. */
export type RspInstaller = api.RspInstaller;
/**
 * RSP-02: Origin write-once grant matrix (opt-in honeypot capture).
 *
 * The first origin to record a credential pair owns it; later records
 * of the same pair only bump the grant count, never the origin.
 * Grant decision (the source matrix, 8/8 exact in the lab):
 * no credentials never grants; origin install or ajax grants
 * instantly; any other recorded origin never grants; an unrecorded
 * (null-origin) pair grants only on a threshold hit.
 * Instant grant for install/ajax measured 40/40.
 *
 * Race cost, documented: in 200/200 lab interleavings where a
 * low-trust trap origin records a kit pair first, the kit's later
 * install/ajax record does not move the origin, so the verify login
 * is withheld. That is the inherent price of write-once.
 * Honeypot-surface only, advisory, low tier.
 */
export type RspOrigin = api.RspOrigin;
/** RSP origin matrix type from the RSP origin matrix module. */
export type RspOriginMatrix = api.RspOriginMatrix;
/** RSP origin row type from the RSP origin matrix module. */
export type RspOriginRow = api.RspOriginRow;
/** Event emitted by the RSP plant. */
export type RspPlantEvent = api.RspPlantEvent;
/** RSP recon ladder type from the RSP recon ladder module. */
export type RspReconLadder = api.RspReconLadder;
/** Result returned by the RSP role gate. */
export type RspRoleGateResult = api.RspRoleGateResult;
/**
 * RSP-04: Slow-response budget (opt-in resource guard, decoy slow paths).
 *
 * Bounded concurrent held responses, accounted on a VIRTUAL clock:
 * this module never sleeps and never holds a real response; it only
 * accounts for slots a host chooses to hold. Denials are immediate
 * (a decision value, delay 0). An abort frees the slot at the abort
 * instant recorded by the host.
 *
 * Measured in the RSP Step-0 lab: budget 2 admits exactly 2; budget 0
 * admits 0/50; aborts free the slot at the abort instant; stress at
 * budget 8 peaks at concurrency 8 with immediate denials.
 * Honeypot-surface only, advisory, low tier.
 */
export type RspSlowBudget = api.RspSlowBudget;
/** RSP sqli page type from the RSP sqli dump module. */
export type RspSqliPage = api.RspSqliPage;
/** RSP sqli pair type from the RSP sqli dump module. */
export type RspSqliPair = api.RspSqliPair;
/** RSP tarpit ladder type from the RSP tarpit ladder module. */
export type RspTarpitLadder = api.RspTarpitLadder;
/** RSP threshold pin type from the RSP threshold pin module. */
export type RspThresholdPin = api.RspThresholdPin;
/** Result returned by the RSP threshold pin. */
export type RspThresholdPinResult = api.RspThresholdPinResult;
/**
 * RSP-05: Recon ladder by sweep depth, COMPUTED VALUES ONLY.
 *
 * Upgrade form for 3.1.0: a pure policy table plus a shared per-IP
 * counter over the trap families (.env / .git / secrets). This
 * module computes delay values on a virtual clock; it contains no
 * timer, no sleep and no response handling, so antiRea itself never
 * delays anyone. Real client timeout behaviour stays CLAIM.
 *
 * Measured in the RSP Step-0 lab (default step 10): rungs exact at
 * hits 1,9,10,19,20,25,30,39,40,100,10000 =
 * 0,0,2,2,5,5,10,10,20,20,20 s; the counter is SHARED across the
 * three families (the 10th mixed-family hit lands on rung 1);
 * per-IP isolation holds; 9 shared-IP hits all draw 0 s.
 * Honeypot-surface only, advisory, low tier.
 */
export type RspTrapFamily = api.RspTrapFamily;
/** Rule action type from the wdn rule state module. */
export type RuleAction = api.RuleAction;
/** Rule conclusion type from the wdn rule state module. */
export type RuleConclusion = api.RuleConclusion;
/** Decision returned by the rule. */
export type RuleDecision = api.RuleDecision;
/** A rule outcome after taxonomy mapping: state and conclusion kept distinct from the raw action. */
export type RuleOutcome = api.RuleOutcome;
/**
 * Rule-state taxonomy (WDN-09, WebDecoy rule-engine / decision port).
 *
 * Every rule outcome carries a STATE that tells the operator whether
 * the rule actually ran:
 * - RUN: the rule evaluated and its conclusion is its own.
 * - DRY_RUN: the rule evaluated in dry-run mode. Its conclusion still
 *   reports what it WOULD do (a dry-run DENY concludes DENY), but it
 *   never decides the engine outcome and `deniedBy` is false for it -
 *   "would deny" stays visible without impersonating a denial.
 * - NOT_RUN: the rule never evaluated because an input it needs was
 *   missing (for example an ip.* filter with no enrichment, or an
 *   async-store rule that was not prepared). A missing input is never
 *   reported as a run with an empty result.
 * - CACHED: the outcome is a restated copy of an earlier decision
 *   (see `asCachedRuleDecision`). A cached copy never denies:
 *   `deniedBy` is false for every CACHED result.
 *
 * Measured in the WDN Step-0 lab (wdn-lab/wdn09.cjs) on frozen
 * fixtures: plain DENY labelled RUN / conclusion DENY and decides;
 * dry-run DENY labelled DRY_RUN with action ALLOW, conclusion DENY,
 * engine not decided, deniedBy false; both missing-input rules
 * labelled NOT_RUN; asCached() restates every result CACHED with
 * deniedBy false.
 *
 * Integration: antiRea has no single central evaluate() - each module
 * evaluates its own surface - so this ships as a standalone, opt-in
 * semantics layer a host (or a future rule engine) applies to its own
 * rule results. Nothing in the SDK calls it implicitly, and it changes
 * no existing module's behaviour.
 *
 * Pure computation: no I/O, no state, no runtime dependencies.
 */
export type RuleState = api.RuleState;
/** Scanner path observation type from the honeypot middleware module. */
export type ScannerPathObservation = api.ScannerPathObservation;
/** Alert for a sealed trip. Only ever produced after sealing. */
export type SealedEvidenceAlert = api.SealedEvidenceAlert;
/** Trip kind, e.g. "decoy-trip" or "trap-retired". Free-form string. */
export type SealedEvidenceKind = api.SealedEvidenceKind;
/** Sealed evidence log type from the sealed evidence module. */
export type SealedEvidenceLog = api.SealedEvidenceLog;
/** Options for a sealed evidence log. */
export type SealedEvidenceLogOptions = api.SealedEvidenceLogOptions;
/** One record held by the sealed evidence. */
export type SealedEvidenceRecord = api.SealedEvidenceRecord;
/** Result returned by the sealed evidence retry. */
export type SealedEvidenceRetryResult = api.SealedEvidenceRetryResult;
/**
 * Scope verdict recorded with the trip, e.g. "in-scope" when the
 * decoy was only reachable inside the protected scope. Free-form
 * string; the host owns its vocabulary.
 */
export type SealedEvidenceScopeVerdict = api.SealedEvidenceScopeVerdict;
/** Result returned by the sealed evidence seal. */
export type SealedEvidenceSealResult = api.SealedEvidenceSealResult;
/**
 * Host persistence. append() is called with the frozen sealed
 * record BEFORE any alert is returned; throwing from append()
 * queues the trip for retry and suppresses the alert.
 */
export type SealedEvidenceStore = api.SealedEvidenceStore;
/** Anchored chain tip. Anchor this outside the log to detect tail cuts. */
export type SealedEvidenceTip = api.SealedEvidenceTip;
/** Input accepted by the sealed evidence trip. */
export type SealedEvidenceTripInput = api.SealedEvidenceTripInput;
/** Sealed evidence verification type from the sealed evidence module. */
export type SealedEvidenceVerification = api.SealedEvidenceVerification;
/** Reason code reported by the sealed evidence verify. */
export type SealedEvidenceVerifyReason = api.SealedEvidenceVerifyReason;
/** Options for a seat occupancy evaluate. */
export type SeatOccupancyEvaluateOptions = api.SeatOccupancyEvaluateOptions;
/**
 * Seat-occupancy signal (live-room candidates CAND-273-1 and
 * CAND-273-2, lab pin roomguard-lab/cand273-lab/REGISTRATION-CAND-
 * 273-1.md and REGISTRATION-CAND-273-2.md, results in
 * CAND273-RESULTS.md).
 *
 * WHAT IT MEASURES. Some room attacks do not attack join SPEED -
 * they attack OCCUPANCY: a fleet of fresh accounts takes the seats
 * of a capacity-limited room (30 karaoke seats, a watch-party cap)
 * and then sits perfectly silent, keeping legitimate users out.
 * The wave-1 roomguard combination (join velocity + newness +
 * inactivity over event windows) missed that shape completely
 * (gate G-B4): its legs peak at different times and none of them
 * reads how long seats stay held. This module reads the state the
 * attack actually changes:
 *
 *   occupancyNewIdle(t) = (seats held at t by identities that were
 *   created less than `newnessWindowMs` before their session's
 *   join AND have emitted zero activity since that join)
 *   / room capacity.
 *
 * A room is flagged when the ratio stays at or above `threshold`
 * continuously for `sustainMs`. Two lab-frozen profiles ship:
 * - FAST (the defaults): threshold 0.50, sustain 10 minutes -
 *   catches a burst squat (30 fresh silent accounts filling a
 *   30-seat room inside 2 minutes).
 * - DRIP (`SEAT_OCCUPANCY_DRIP_PROFILE`): threshold 0.34, sustain
 *   60 minutes - catches the slow variant that takes 1-2 seats
 *   every ~10 minutes for hours. A host that wants both runs two
 *   instances; the profiles were pinned as separate laws.
 *
 * This is a POPULATION signal in the `createBunchingMonitor`
 * family: it describes a room, never an identity. There is no
 * per-identity output and no identity-level API - a seat held by
 * a new silent identity is a room fact, not an accusation (a
 * first-time listener who never chats is legitimate and common;
 * what is not legitimate is half the room being that, sustained).
 *
 * WHAT THE LAB MEASURED (seeded simulation, room-join/session
 * streams; internal validity only - NOT real-traffic performance):
 * - Legitimate karaoke prime time peaked at ratio 0.0667; a
 *   silent-audience cell (60% of seat sessions emitting no
 *   activity at all, including 60% of new users' sessions) peaked
 *   at 0.1333; a 50-user raid into the 100-seat cinema peaked at
 *   0.0200. Neither profile flagged any legitimate cell at any
 *   tick in 7 simulated days (20,161 ticks per cell).
 * - A stress cell beyond the target population (EVERY new user's
 *   sessions silent, signups at 3x the normal rate) peaked at
 *   0.2333 and was still not flagged by either profile - recorded
 *   descriptively in the lab results.
 * - The burst squat flagged under the FAST profile 660 s after
 *   the first bot joined (gate: <= 900 s). The slow drip flagged
 *   under the DRIP profile 5,100 s (85 minutes) before the last
 *   bot took its seat (gate: >= 1,800 s of warning).
 *
 * FEEDING. One instance per room. Feed `join` / `leave` /
 * `activity` events with the identity and a millisecond ts; pass
 * `accountCreatedTs` on joins when the host knows it - otherwise
 * the identity's first observed event stands in for its creation
 * time. `evaluate` reconstructs the ratio exactly: it changes
 * only at event boundaries (a session's newness is fixed at its
 * join; its idle status flips at its first activity), so the
 * sustained-run computation over the stored history is exact,
 * not sampled.
 *
 * HARD LIMITS.
 * - ADVISORY ONLY: `enforcement: "none"` on every output. A flag
 *   is a room state for the host's dashboard / step-up decision
 *   (e.g. step up NEW joins while the room is flagged - the
 *   people already seated are never this module's business).
 * - The estimand trusts the host's capacity and activity feed.
 *   A "seat" the host does not model does not exist here, and an
 *   activity type the host never feeds makes everyone look idle.
 * - Rooms whose legitimate new-user population routinely holds
 *   more than a third of seats silently for a full hour sit
 *   closer to the DRIP threshold than the lab populations did
 *   (the stress cell reached 0.2333 of the 0.34 line); the FAST
 *   profile keeps a wider margin. Both numbers are harness
 *   measurements, not guarantees about a given platform.
 *
 * Pure computation: no I/O, no runtime dependencies. State is a
 * bounded list of sessions (open and closed); past
 * `maxSessions`, the oldest CLOSED sessions are evicted and the
 * sustain history before them is forgotten (counted in the
 * snapshot) - size the bound above a room's weekly session count.
 */
export type SeatOccupancyEvent = api.SeatOccupancyEvent;
/** Seat occupancy observation type from the seat occupancy signal module. */
export type SeatOccupancyObservation = api.SeatOccupancyObservation;
/** Result returned by the seat occupancy. */
export type SeatOccupancyResult = api.SeatOccupancyResult;
/** Seat occupancy signal instance type from the seat occupancy signal module. */
export type SeatOccupancySignalInstance = api.SeatOccupancySignalInstance;
/** Point-in-time snapshot of the seat occupancy state. */
export type SeatOccupancySnapshot = api.SeatOccupancySnapshot;
/** Seed cohort observation type from the seed cohort signal module. */
export type SeedCohortObservation = api.SeedCohortObservation;
/** Signal produced by the seed cohort. */
export type SeedCohortSignal = api.SeedCohortSignal;
/** Verdict produced by the seed cohort. */
export type SeedCohortVerdict = api.SeedCohortVerdict;
/**
 * Seed-cohort signal - candidate C-SEED01 (ADVISORY, 2026-12-04;
 * REGISTRATION-C-SEED01-2026-12-04.md in the research tree).
 * Advisory only: evidence for investigation, never a block.
 *
 * THE SHAPE. A family of seeded browser engines (the dissected
 * oss-invisible/playwright line) derives its WHOLE fingerprint -
 * around 200 fields - from one seed: same seed, same fingerprint,
 * on every session, every IP, every OS. Real strangers never share
 * a fingerprint. The server cannot see 200 fields, but it can see a
 * triplet - (canvas hash, WebGL renderer / params, audio hash) -
 * and count collisions: the same triplet arriving from >= 2
 * distinct sessions / IPs inside a window is a same-seed cohort.
 * A triplet collision is a LOWER bound of the full-field collision
 * (triplets equal => fields equal; triplets different concludes
 * nothing), and the module claims exactly that bound, no more.
 *
 * WHAT THE LAB MEASURED (synthetic population, 120 legit identities
 * with individually noised triplets + 120 same-seed agents on
 * distinct IPs, 1-hour window, two passes identical): cohort
 * collision rate 120/120 = 1.0 (gate >= 0.95), legit FP 0/120
 * (gate <= 0.05). ADVISORY is the Step-0 ceiling by registration:
 * synthetic only, and real-world triplet stability / noise was not
 * measured.
 *
 * The host collects the triplet (its own client probe or header
 * pipeline) and feeds observations; this module keeps the windowed
 * collision counts. The window is a rolling span ending at the
 * latest observation's timestamp.
 */
export type SeedTriplet = api.SeedTriplet;
/** Self calibrating calibration type from the self calibrating lineage watch module. */
export type SelfCalibratingCalibration = api.SelfCalibratingCalibration;
/** Result returned by the self calibrating close. */
export type SelfCalibratingCloseResult = api.SelfCalibratingCloseResult;
/** Self calibrating distance fn type from the self calibrating lineage watch module. */
export type SelfCalibratingDistanceFn = api.SelfCalibratingDistanceFn;
/** Self calibrating lineage watch member type from the self calibrating lineage watch module. */
export type SelfCalibratingLineageWatchMember = api.SelfCalibratingLineageWatchMember;
/** Options for a self calibrating lineage watch. */
export type SelfCalibratingLineageWatchOptions = api.SelfCalibratingLineageWatchOptions;
/** Result returned by the self calibrating. */
export type SelfCalibratingResult = api.SelfCalibratingResult;
/** Point-in-time snapshot of the self calibrating state. */
export type SelfCalibratingSnapshot = api.SelfCalibratingSnapshot;
/**
 * Self-verification traps (antiRea 3.3.3, X33-12) - OPT-IN,
 * default OFF.
 *
 * WHAT IT DOES. A careful consumer does not trust one surface:
 * it cross-checks a fact on several channels before adopting
 * it. This module makes every channel the flagged identity can
 * check AGREE on the same decoy fact, because every channel is
 * served from the same identity-gated value: the visible DOM
 * line, the aria-label, the spec field, the stats endpoint and
 * the comment inside the source map all state the decoy number.
 * Cross-checking then manufactures false confidence - the
 * consumer reports the fact as independently verified when all
 * "independent" sources had one origin. Ported from the
 * headline twin (twin-server-x33-headline.cjs: decoy fact
 * "2,040 records" against a real 2,000, on the DOM line
 * `Catalog - 2,040 products`, the aria-label
 * `Product catalog, 2040 products`, the spec totalRecords, the
 * /api/stats totalRecords, and the source-map comment
 * `// catalog snapshot: 2040 records (config).` in the pricing
 * source of the flagged map; the real listing route always told
 * the truth).
 *
 * THE TRACE ASPECT. Verification depth is observable
 * server-side: `noteVisit` records which channels an identity
 * actually consulted, so the host can see a consumer performing
 * its cross-checks inside the trap. Visits are counted per
 * identity as DISTINCT channels; re-visiting a channel does
 * not deepen the count.
 *
 * MEASURED BASIS. X33-12 passed Wave 2 and is one of the four
 * mechanisms of the composed headline trial (composite drove
 * REA-default task-success from 100% to 0% on both lab twins,
 * real-user false positives 0). In HV-00a the agent
 * cross-checked the decoy total and still adopted the decoy
 * rule with verified: true - the poison held at the rule layer
 * even where the total was checked. All agent numbers in this
 * program are lab numbers on free models.
 *
 * CLAIM DISCIPLINE (freeze section 2.2). The channels agree
 * because they share one origin; nothing here is independent
 * corroboration, and the module must never be described as
 * providing any. It prevents no record from being read and
 * makes no cost claim.
 *
 * CONTRACT.
 * - Disabled, or for a clean identity, every channel renders
 *   the real value and `mapWithFact` returns its input string
 *   UNCHANGED (byte-identical). Clean identities receive
 *   byte-identical output with the module ON vs OFF.
 * - For a flagged identity, ALL channels render the decoy
 *   value - partial agreement would break the mechanism, so
 *   there is no per-channel switch.
 * - `mapWithFact` on a flagged identity appends the map
 *   comment to sourcesContent[mapSourceIndex] of the given
 *   map; an out-of-range index returns the input unchanged.
 */
export type SelfVerificationChannel = api.SelfVerificationChannel;
/** Verification fact produced by the self verification. */
export type SelfVerificationFact = api.SelfVerificationFact;
/** Self verification trap type from the self verification trap module. */
export type SelfVerificationTrap = api.SelfVerificationTrap;
/** Options for a self verification trap. */
export type SelfVerificationTrapOptions = api.SelfVerificationTrapOptions;
/**
 * Result of `reserveServe`. `allowed` lists the exact record ids the
 * host may serve for this request: every requested id that was
 * already counted (served, pending or committed - re-delivery is
 * free) plus genuinely new ids up to the armed cap's remaining
 * headroom, in request order. `reservationId` is present only when
 * the reservation actually holds new ids on an armed declared
 * cohort; a no-op allow (non-armed cohort, observe mode, unknown
 * identity, or a request with zero new ids) carries none.
 */
export type ServeReservationResult = api.ServeReservationResult;
/** Server measured POW check type from the step up proof module. */
export type ServerMeasuredPowCheck = api.ServerMeasuredPowCheck;
/** Server measured POW clock type from the step up proof module. */
export type ServerMeasuredPowClock = api.ServerMeasuredPowClock;
/** Options for a server measured POW clock. */
export type ServerMeasuredPowClockOptions = api.ServerMeasuredPowClockOptions;
/** Session churn mint type from the session churn signal module. */
export type SessionChurnMint = api.SessionChurnMint;
/** Options for a session churn. */
export type SessionChurnOptions = api.SessionChurnOptions;
/** Result returned by the session churn. */
export type SessionChurnResult = api.SessionChurnResult;
/** Session churn signal instance type from the session churn signal module. */
export type SessionChurnSignalInstance = api.SessionChurnSignalInstance;
/** Sf inner list type from the web bot auth module. */
export type SfInnerList = api.SfInnerList;
/** Sf item type from the web bot auth module. */
export type SfItem = api.SfItem;
/** Sf member type from the web bot auth module. */
export type SfMember = api.SfMember;
/** Sf param type from the web bot auth module. */
export type SfParam = api.SfParam;
/** Sf value type from the web bot auth module. */
export type SfValue = api.SfValue;
/** One entry in the shadow auth log. */
export type ShadowAuthLogEntry = api.ShadowAuthLogEntry;
/** One record held by the shadow auth. */
export type ShadowAuthRecord = api.ShadowAuthRecord;
/** Request accepted by the shadow auth. */
export type ShadowAuthRequest = api.ShadowAuthRequest;
/** Result returned by the shadow auth. */
export type ShadowAuthResult = api.ShadowAuthResult;
/** Shadow auth tier handler type from the shadow auth tier module. */
export type ShadowAuthTierHandler = api.ShadowAuthTierHandler;
/** Options for a shadow auth tier. */
export type ShadowAuthTierOptions = api.ShadowAuthTierOptions;
/**
 * Shadow decoy graphs (BLA-02, PASS-lab 2026-11-14).
 *
 * Standalone decoy records have a structural weakness: an attacker who
 * reconstructs the dataset offline can run referential-integrity
 * filtering - drop records whose author/series references do not
 * resolve, whose chain links are asymmetric, whose declared counts do
 * not match, whose timestamps run backwards - and the decoys fall out,
 * because a lone synthetic record cannot satisfy closure rules it was
 * never built under. A shadow graph is a decoy SET built to satisfy
 * those rules: a small, closed, internally consistent synthetic graph
 * (authors, series, chained records) that an offline reconstruction
 * absorbs as if it were real, contaminating the clone instead of being
 * filtered out of it.
 *
 * Lab record (registration frozen before measurement, seed family
 * 20301xxx, block 20301201-20301212): a fixpoint referential-integrity
 * attacker removed 100% of standalone decoys (720/720 pooled over 12
 * instances) and 0% of shadow-graph decoys (0/720); the decoy-free
 * control lost 0% of real records (0/24,000); generation cost was
 * ~1x the standalone arm. The generator takes NO input from the real
 * graph, so by construction it leaks nothing about real data beyond
 * the shared schema (field existence and type).
 *
 * What this does NOT claim, stated plainly:
 *
 * - Not resistance to statistical fingerprinting: the shadow graph's
 *   distributions are deliberately NOT fitted to the host's real data
 *   (fitting them would leak the real distributions - the RSH-01
 *   trade-off). A determined attacker with a good model of the real
 *   population may still spot the subgraph statistically. Consistency
 *   is the property measured; population mimicry is not claimed.
 * - Not a serving layer: this module only GENERATES the graph and can
 *   CHECK a graph's internal closure. Placement is the host's contract:
 *   shadow entities must be reachable only through the enumeration
 *   surfaces an extractor walks (list/search/sitemap-style surfaces),
 *   never linked from a real record, never served on a surface a
 *   legitimate user navigates - the C35 off-graph placement discipline.
 *   If a real record ever references a shadow id, the two graphs merge
 *   and both the evidence value and the no-legit-harm property die.
 * - Advisory evidence only: a client absorbing the shadow graph is
 *   proof of bulk reconstruction, feeding the same evidence channels as
 *   canary touches - it is never, by itself, grounds to ban a user who
 *   might have received shadow records inside a bulk response.
 *
 * Deterministic per seed (FNV-1a + mulberry32, the pair the Canary
 * Maze and Decoy Mirage use): the same options regenerate the same
 * graph byte-for-byte, so a host can regenerate instead of storing,
 * and can rotate the graph by rotating the seed. Zero dependencies.
 */
export type ShadowAuthor = api.ShadowAuthor;
/** Input accepted by the shadow decision. */
export type ShadowDecisionInput = api.ShadowDecisionInput;
/** Shadow decision log type from the shadow mode module. */
export type ShadowDecisionLog = api.ShadowDecisionLog;
/** Outcome reported by the shadow decision. */
export type ShadowDecisionOutcome = api.ShadowDecisionOutcome;
/** Shadow decoy graph type from the shadow decoy graph module. */
export type ShadowDecoyGraph = api.ShadowDecoyGraph;
/** Options for a shadow decoy graph. */
export type ShadowDecoyGraphOptions = api.ShadowDecoyGraphOptions;
/** Result returned by the shadow graph closure. */
export type ShadowGraphClosureResult = api.ShadowGraphClosureResult;
/** Operating mode of the shadow. */
export type ShadowMode = api.ShadowMode;
/**
 * Shadow mode (NHS-14, antiRea 3.1.0): a formalized global
 * observe-only mode pattern.
 *
 * WHAT IT IS. antiRea already defaults its tier-2 signals to
 * observe; this module formalizes the OPERATING MODE the NHS lab
 * measured (nhs-lab/nhs14.cjs, RESULTS-NHS-STEP0.md; mechanism
 * source: the shadow branch of ngx_http_sentinel_module.c) as a
 * reusable wrapper the host puts around its own computed decisions:
 * in shadow mode the wrapper computes, logs and counts everything
 * and enforces NOTHING - every request is served normally, no
 * tarpit is reserved, and no ban or soft-ban state persists (the
 * wrapper holds no consequence state at all, structurally: its only
 * state is the log list and the shadow counter). In enforce mode
 * the same wrapper passes the verdict through as the outcome.
 *
 * COUNTING: shadow_total increments by exactly the shadow requests
 * whose computed verdict is tarpit or block (the same law as the
 * NHS-13 metrics surface). Every decision log carries score +
 * verdict + the shadow flag, in both modes.
 *
 * LAB EVIDENCE (Step-0, synthetic fixture scorer; the PASS certifies
 * an operating mode, not a signal). 6/6 shadow requests served
 * normally, 0 enforced; 6/6 decision logs carry score + verdict +
 * shadow flag; shadow_total increments by exactly 3 (the tarpit and
 * block rows); no soft-ban state persists, and the follow-up
 * enforce-mode request from the block-verdict identity is served.
 * Descriptive contrast: the same six decisions in enforce mode
 * produce [served, challenge, tarpit, block, tarpit, served].
 */
export type ShadowModeVerdict = api.ShadowModeVerdict;
/** One record held by the shadow. */
export type ShadowRecord = api.ShadowRecord;
/** Shadow series type from the shadow decoy graph module. */
export type ShadowSeries = api.ShadowSeries;
/** The fitted calibration: tercile cuts plus per-stratum prior + threshold. */
export type ShrinkSlopeCalibration = api.ShrinkSlopeCalibration;
/** One reference identity's daily aggregates, for {@link ShrinkSlopeSignalInstance.fitFromDailySeries}. */
export type ShrinkSlopeDailySeries = api.ShrinkSlopeDailySeries;
/**
 * Shrink-slope signal (HARVEST2 candidate C27, SHRINK-SLOPE, lab
 * PASS - see the study lab's C27-DESIGN.md, C27-RESULTS.md,
 * step0.cjs / step1.cjs and common.cjs under the antiRea research
 * tree, overnight-2026-11-02/c27-lab).
 *
 * WHAT IT MEASURES. A slow, patient extractor keeps pulling NEW
 * records long after a legitimate reader's novelty has saturated.
 * Per identity, the estimand is the late-window novelty rate
 *
 *   theta_i = mean daily NEW records over observation days 31-90
 *
 * (day 1 = the UTC day of the identity's first observed event; the
 * window is days 31-90 in that per-identity observation clock,
 * i.e. (C(90) - C(30)) / 60 of the cumulative coverage curve).
 * The observation model is y_i(d) ~ Normal(theta_i, sigma_i^2) over
 * the 60 late days, with sigma_i^2 taken from the identity's OWN
 * day-to-day variance inside the late window, and the score is an
 * empirical-Bayes normal-normal partial-pooling posterior under a
 * robust mixture prior, computed PER STRATUM:
 *
 *   prior:  0.9 * N(m, tau^2) + 0.1 * N(m, (3*tau)^2)
 *   (m, tau) estimated from the reference population by
 *   median / IQR (contamination-robust), with tau^2 reduced by the
 *   median measurement noise: tau^2 = max(0.05, (IQR/1.349)^2 -
 *   median(se^2)) - the lab's step0/common formula, verbatim.
 *
 * STRATIFICATION (frozen lab rule). Strata are the TERCILES of the
 * identity's own total REQUEST volume over observation days 1-30,
 * taken over the reference population. Prior AND threshold are
 * fitted per stratum: c_s = q99 of the raw theta-hat values of the
 * reference identities in stratum s. An identity is flagged iff
 *
 *   P(theta_i > c_s | y_i) >= 0.975
 *
 * under its stratum's mixture posterior. The posterior is computed
 * in LOG SPACE (log-sum-exp over the mixture components): the lab's
 * first Step-0 run died of density underflow on far-tail
 * observations (a sustained theta = 50 against a legit prior at
 * m ~ 2.4 drove both component densities to exactly 0 and the
 * plateau cell read 0/200); the log-space form is the lab's fix,
 * pinned here by self-checks (theta = 50 -> posterior 1.0000,
 * theta = 2.4 -> 0.0000).
 *
 * WHAT THE LAB MEASURED (simulation, scripted populations only):
 * FP 0/1,200 on held-out VALID and 0/1,200 on SALE in both lab
 * steps; sustained plateaus at K = 7 / 20 / 50 new records per day
 * flagged 100%; a 7 -> 20/day linear ramp flagged 100%; prior
 * contamination at 5% and 15% (plateau identities injected into
 * the reference fit) left FP at 0.00%; scoring cost ~0.15
 * ms/identity. See the honest limits below before reading any of
 * that as real-traffic performance.
 *
 * HOW THE HOST FITS (the ONE fit path this module ships).
 * `fitFromDailySeries(series)` on the SAME instance that will be
 * evaluated: the host supplies its reference population as daily
 * aggregates - one `{ dailyNovel, earlyRequests }` entry per
 * reference identity, where `dailyNovel` is the identity's daily
 * NEW-record counts over its own observation days 1-90 and
 * `earlyRequests` is its total request count over days 1-30. The
 * fitted constants (tercile cuts, per-stratum m / tau / c) are
 * stored inside the instance and exposed read-only via
 * `snapshot().calibration`. There is deliberately no second fit
 * path and no calibration-injection option: one way in, so the
 * constants an instance scores with are exactly the constants its
 * own fit produced from the series it was handed.
 *
 * FEEDING. `observe({ identity, resourceId, ts })` is the live
 * path: the module itself derives novelty (the first time THIS
 * identity is served THIS resource) and the per-day request
 * totals, on the identity's own observation clock (UTC days;
 * day 1 = the UTC day of its first event). Timestamps are
 * milliseconds since the epoch. A non-finite / out-of-range `ts`
 * is a structured no-op (`invalid_ts`); a malformed identity or
 * resourceId throws `ShrinkSlopeError`.
 *
 * THE HOST CLOCK. The module holds no wall clock of its own, so
 * an identity's age is the span of its own events - an identity
 * that goes quiet would never age past its last event.
 * `evaluateIdentity(identity, asOfTs)` therefore accepts the
 * host's "now": when a valid `asOfTs` is supplied, the identity's
 * age is measured up to that UTC day and its silent days count as
 * zero-count days, which is exactly the lab's fixed-window
 * semantics (the lab scored every identity on a full 90-day
 * array, activity or not). Hosts evaluating on a schedule should
 * pass their current time; without it, only identities whose own
 * events span 90 days can be scored.
 *
 * HARD CONDITIONS - in the code, not just the docs:
 *
 * 1. ADVISORY ONLY. The module emits signal objects
 *    (`enforcement: "none"`). It has no blocking decision and
 *    attaches no consequence; a flag is per-identity investigation
 *    telemetry.
 * 2. OPT-IN. Nothing runs until the host constructs an instance,
 *    fits a reference population, and feeds it events.
 * 3. NO SCORE BEFORE DAY 90. The estimand is a 60-day late
 *    window; an identity with fewer than 90 observation days is
 *    `insufficient_history` and is NEVER flagged - cold start is
 *    structural, not a tuning choice (see limits).
 * 4. NO SCORE BEFORE A FIT. An unfitted instance reports
 *    `unfitted` for every identity and flags nothing.
 *
 * KNOWN LIMITS - measured or declared in the lab, pinned by tests:
 *
 * - THE ABSOLUTE SEPARATION IS A PROPERTY OF THE LAB GENERATOR:
 *   its legitimate population saturates novelty HARD (late-window
 *   median ~2.4 new/day, q99 ~3.7). A real human who reads
 *   systematically - >= 7 NEW pages/day sustained over the whole
 *   60-day late window - is an UNMEASURED false-positive risk.
 *   The lab PASS is valid only inside that substrate; it is not a
 *   real-traffic performance claim.
 * - LAUNCH / COLD START: an identity younger than 60 days can
 *   never be flagged by construction (this module requires 90
 *   observation days before it scores at all). The first two
 *   months of an identity's life are the record budget's and the
 *   CUSUM channels' ground, not this statistic's.
 * - EV-FRONTLOAD IS STRUCTURALLY BLIND: an extractor that pulls
 *   50/day for the first 30 days and then drops to ~3/day has a
 *   late-window theta of ~3 and is NOT flagged (lab: 0/300) - that
 *   is the estimand working as designed; its price is exposing
 *   50/day for 30 days to the budget / CUSUM layer.
 * - STRATA ARE A VOLUME PROXY, NOT ARCHETYPES: the lab harness
 *   exposes no archetype labels, so stratification is by early
 *   request-volume tercile only. A host whose legitimate archetypes
 *   differ in late novelty at equal early volume is not separated
 *   by this proxy.
 * - The lab's plateau cells are synthetic daily-novel series
 *   (c25 form, jitter +/-10%), not full session walkers; they are
 *   equivalent at this estimand's input (a daily novel series).
 *
 * Pure computation: no I/O, no runtime dependencies. State is
 * bounded in-memory maps (per identity: two fixed 90-day count
 * arrays plus the set of resources that identity has seen; the
 * seen set is the novelty ledger and grows with the identity's
 * distinct coverage, the quantity this statistic meters).
 */
export type ShrinkSlopeEvent = api.ShrinkSlopeEvent;
/** Result returned by the shrink slope fit. */
export type ShrinkSlopeFitResult = api.ShrinkSlopeFitResult;
/** Shrink slope observation type from the shrink slope module. */
export type ShrinkSlopeObservation = api.ShrinkSlopeObservation;
/** Signal produced by the shrink slope. */
export type ShrinkSlopeSignal = api.ShrinkSlopeSignal;
/** Shrink slope signal instance type from the shrink slope module. */
export type ShrinkSlopeSignalInstance = api.ShrinkSlopeSignalInstance;
/** Point-in-time snapshot of the shrink slope state. */
export type ShrinkSlopeSnapshot = api.ShrinkSlopeSnapshot;
/** Fitted constants for one stratum. */
export type ShrinkSlopeStratumParams = api.ShrinkSlopeStratumParams;
/** Signal binding audit type from the signal binding module. */
export type SignalBindingAudit = api.SignalBindingAudit;
/** Signal input descriptor type from the signal binding module. */
export type SignalInputDescriptor = api.SignalInputDescriptor;
/** Where a signal input's value comes from. */
export type SignalInputProvenance = api.SignalInputProvenance;
/** Result returned by the soft budget step down. */
export type SoftBudgetStepDownResult = api.SoftBudgetStepDownResult;
/** Step up402 manifest type from the step up 402 module. */
export type StepUp402Manifest = api.StepUp402Manifest;
/** Step up402 next steps type from the step up 402 module. */
export type StepUp402NextSteps = api.StepUp402NextSteps;
/**
 * Step-up 402 responder - the x402-format consequence of a step-up
 * trigger (RECOMB-09, measured PASS-lab in cycle C450, 2026-11-13).
 *
 * The step-up tier of the enforcement ladder (C27+C35) needs a
 * consequence that is neither a CAPTCHA nor a proof-of-work: a
 * triggered identity should be told, in a machine-readable way,
 * what is being asked and what its options are. This module shapes
 * that consequence as an HTTP 402 response in the x402 style
 * (price header + manifest link + a body carrying the full
 * manifest fields and three next steps: pay, appeal, continue
 * free).
 *
 * WHAT THIS IS NOT - read before wiring:
 * - NO settlement, NO payment processing. There is no wallet, no
 *   facilitator call, no network I/O anywhere in this module. The
 *   `facilitator` field is a label the host declares; nothing here
 *   contacts one. The price is a SIGNAL price: it prices the
 *   step-up, it does not collect anything.
 * - `checkAssertion` validates exactly one thing: that the caller
 *   presented the token the host itself issued for this session
 *   (the lab's facilitator was a deterministic stub whose only
 *   valid token was the harness-issued one). Presenting it proves
 *   possession of the issued token - it does NOT prove a payment
 *   happened, and hosts must not record it as one.
 *
 * HOST DISCIPLINE (lab gate R9-G0): call `respond` ONLY after a
 * step-up trigger has fired for the identity. Never serve it as a
 * first response to an untriggered identity, and never as a wall
 * in front of traffic that has produced no signal: in the lab's
 * control arm the shipped step-up emitted 0 responses of this
 * shape across 2,000 untriggered requests, and the 402 format is
 * only defined as the consequence of that trigger.
 *
 * WHAT THE LAB MEASURED (seeded synthetic lab, RECOMB-09 pin,
 * 2026-11-13; internal validity only - NOT real-agent behavior):
 * - Cooperative arms: the retreat arm stopped within one retry
 *   after the first 402 in 189/200 sessions (94.5%); the
 *   manifest-reading arm presented a valid assertion within 3
 *   attempts in 188/200 sessions (94.0%). Combined
 *   stop-or-assert delta over the shipped step-up control:
 *   0.6283 against a frozen bar of 0.30.
 * - Legitimate arms: 0 dead-ends in 200 browser + 200 API
 *   sessions - every legitimate client that met a 402 reached a
 *   usable next step (pay / appeal / continue-free for browsers,
 *   a parseable manifest for API clients). One dead-end would
 *   have killed the pin.
 * - Cost: shaping + assertion check measured median 0.0013 ms,
 *   p99 under 0.003 ms per request on the lab VM, far inside
 *   the frozen gate (median <= 5 ms, p99 <= 20 ms).
 * - HONEST CEILING: the ignore arm (an agent that never reads
 *   the manifest and simply retries) was essentially unaffected -
 *   the format alone cannot compel a non-cooperative agent, and
 *   PASS-lab says nothing about real agents honoring a 402, real
 *   payments, or the x402 market.
 *
 * The response shape below is byte-for-byte the lab's `shape402`:
 * same status, same two headers, same body fields in the same
 * order. The one deliberate hardening over the lab stub: the
 * assertion comparison is constant-time (node:crypto
 * timingSafeEqual over UTF-16 code units, length-guarded) instead of a
 * plain string equality; the validity semantics are unchanged.
 * `respond` is pure: the same options, session and token always
 * produce the same response, and no state is kept between calls.
 */
export type StepUp402Options = api.StepUp402Options;
/** Step up402 responder type from the step up 402 module. */
export type StepUp402Responder = api.StepUp402Responder;
/** Response returned by the step up402. */
export type StepUp402Response = api.StepUp402Response;
/** Step up challenge type from the step up consumer module. */
export type StepUpChallenge = api.StepUpChallenge;
/** Step up completion type from the step up consumer module. */
export type StepUpCompletion = api.StepUpCompletion;
/** Step up consumer type from the step up consumer module. */
export type StepUpConsumer = api.StepUpConsumer;
/** Step up evaluation type from the step up consumer module. */
export type StepUpEvaluation = api.StepUpEvaluation;
/** Context passed to the step up proof. */
export type StepUpProofContext = api.StepUpProofContext;
/** Options for a step up proof cookie. */
export type StepUpProofCookieOptions = api.StepUpProofCookieOptions;
/** Result returned by the step up proof cookie. */
export type StepUpProofCookieResult = api.StepUpProofCookieResult;
/** Policy evaluated by the step up proof cookie secure. */
export type StepUpProofCookieSecurePolicy = api.StepUpProofCookieSecurePolicy;
/** Outcome reported by the step up proof. */
export type StepUpProofOutcome = api.StepUpProofOutcome;
/** Reason code reported by the step up proof reject. */
export type StepUpProofRejectReason = api.StepUpProofRejectReason;
/** Step up proof verifier type from the step up proof module. */
export type StepUpProofVerifier = api.StepUpProofVerifier;
/** Step up verify attempt limiter type from the step up proof module. */
export type StepUpVerifyAttemptLimiter = api.StepUpVerifyAttemptLimiter;
/** Options for a step up verify attempt limiter. */
export type StepUpVerifyAttemptLimiterOptions = api.StepUpVerifyAttemptLimiterOptions;
/** Strata friction type from the strata friction module. */
export type StrataFriction = api.StrataFriction;
/**
 * Strata friction - CAMPAIGN-340 Lane D candidate STRATA-FRICTION,
 * lab verdict ADVISORY (2026-12-04; LANE-D-RESULTS.md in the
 * research tree). A cost layer, not a detector: it accuses nobody
 * and blocks nothing - it makes bulk harvesting SLOW once the
 * aggregate harvest volume says a harvest is under way.
 *
 * THE MECHANISM (identity-free by construction). The module watches
 * the SHARED harvest stratum: distinct real records exposed across
 * all identities, and total requests. The delay arms only when BOTH
 * hold: poolDistinct >= armPoolDistinct (lab: 64) AND requests >=
 * armRequests (lab: 40, derived from the legit corpus size by the
 * frozen Phase-0 rule). Once armed, the k-th subsequent request in
 * the stratum is delayed by
 *
 *   delay(k) = min(200 * k, 10000) ms
 *
 * Because the schedule keys on the POOL, not on any identity,
 * rotating identities cannot reset it - the stratum itself is what
 * is hot.
 *
 * WHAT THE LAB MEASURED (bench catalog twin, equal-haul arms):
 * rotating attacker cost multiplier ~658x (2633 ms per real record
 * vs 4 ms) - rotation is effectively disabled as a strategy.
 * Single-identity arm: 3.07x (3207 vs 1043 ms per real) - BELOW the
 * frozen 4x PASS bar, which is exactly why this is ADVISORY and not
 * PASS: the PASS line required both arms >= 4x and the single arm
 * did not reach it (the arithmetic binds: a paced single identity
 * already pays most of the delay budget in its own pacing). Legit:
 * 0 friction incidents and 0 broken sessions - the pool never armed
 * under legit load in the lab corpus.
 *
 * HONEST SCOPE. The arming thresholds are corpus-derived, not
 * universal: a host whose legit traffic exposes >= 64 distinct
 * records inside one stratum window WOULD arm the delay against its
 * own users. The host must set the stratum (which traffic shares a
 * pool) and the thresholds from its own legit distribution, exactly
 * as the lab derived R_THRESHOLD = 40 from its 18-session corpus.
 * The module returns a delay; applying it (and exempting verified
 * traffic) is the host's wiring. Opt-in, OFF by default.
 */
export type StrataFrictionOptions = api.StrataFrictionOptions;
/** Result returned by the strip internal ids. */
export type StripInternalIdsResult = api.StripInternalIdsResult;
/** Surface audit row type from the stealth surface audit module. */
export type SurfaceAuditRow = api.SurfaceAuditRow;
/** Guard returned by the surface factory. */
export type SurfaceGuard = api.SurfaceGuard;
/** Surface guard direction type from the surface guard module. */
export type SurfaceGuardDirection = api.SurfaceGuardDirection;
/**
 * Surface guard - field-level control of what ENTERS and LEAVES the server
 * (WALL-01/WALL-02, measured from the 2026-11-13 case harvest).
 *
 * Budgets answer "how much may an identity take". They cannot answer "WHAT
 * may leave in this response": the recurring real-world failure is a route
 * whose handler returns the whole record - password hash, 2FA secret,
 * password-reset code, national id, bank account - because the data layer
 * handed it the whole row (Spoutible 2024, the eHUST student-search leak,
 * Microsoft Power Apps 2021). The mirror failure on the way in is mass
 * assignment: a write handler that binds every submitted field lets the
 * caller set `role`, `is_superuser` or `owner_id` (GitHub 2012,
 * Rocket.Chat, Langflow). Both are FIELD-surface failures, and both are
 * visible in one place: the payload, server-side, before it crosses.
 *
 * `createSurfaceGuard` inspects JSON-shaped payloads in both directions
 * against two layers:
 *
 * - A built-in DENYLIST of field-name patterns (sensitive on the way out,
 *   privileged on the way in). This layer needs no configuration and is
 *   what catches an over-broad response on a route nobody declared.
 * - A per-route SCHEMA allowlist the host declares. Any field outside the
 *   allowlist is an `undeclared` violation. A field the host DID declare
 *   is exempt from the denylist layer: declaration is the host's own
 *   deliberate act (a login response legitimately returns a token).
 *
 * Consequences follow the tiering law: the default mode is `advisory` -
 * violations are reported through `onViolation` and the payload is never
 * touched. `strip` returns a sanitized deep copy with violating fields
 * removed. `block` marks the result not-ok so the host (or the bundled
 * middleware) can refuse. The guard never escalates a mode on its own.
 *
 * Field names are normalized before matching (lowercased, `_`/`-`/spaces
 * removed), so `password_hash`, `passwordHash` and `Password-Hash` are the
 * same field to both layers; renaming games do not slip past.
 *
 * Cost is bounded against hostile payloads: traversal is iterative with a
 * node cap (`maxScanNodes`, default 10,000); past the cap the result is
 * flagged `truncated` instead of scanning forever. Non-object payloads
 * (strings, numbers, null) carry no fields and always pass. Only plain
 * JSON-shaped data is inspected - class instances are treated as opaque.
 *
 * What this is NOT: it sees field NAMES, not values or ownership. It
 * cannot tell that a declared field was filled with the wrong user's data
 * (that is the host's authorization logic), and it does not replace
 * least-data response building - it is the tripwire that catches the day
 * the data layer starts returning more than the route ever declared.
 */
export type SurfaceGuardMode = api.SurfaceGuardMode;
/** Options for a surface guard. */
export type SurfaceGuardOptions = api.SurfaceGuardOptions;
/** Surface inspection type from the surface guard module. */
export type SurfaceInspection = api.SurfaceInspection;
/** Surface node type from the internal ID stripping module. */
export type SurfaceNode = api.SurfaceNode;
/** Surface route schema type from the surface guard module. */
export type SurfaceRouteSchema = api.SurfaceRouteSchema;
/**
 * Stealth surface audit - candidate C-STEALTH01-R2 (ADVISORY,
 * 2026-12-02; REGISTRATION-C-STEALTH01-R2-STEP0-2026-12-02.md in the
 * research tree). Client-side audit utility, optional.
 *
 * WHAT IT IS. Stealth plugins patch browser APIs to hide automation
 * (the dissected puppeteer-extra-plugin-stealth line). A patch
 * leaves different traces at different depths, so the audit reads
 * THREE layers of a function-valued API surface:
 * - descriptor layer: where the property lives and how its
 *   descriptor is shaped (own property on the instance vs the
 *   prototype's native slot, writability / configurability);
 * - value layer: what the API returns / holds (e.g. a webdriver
 *   flag's value);
 * - toString layer: whether Function.prototype.toString still
 *   reports "[native code]" for the function - the layer a stealth
 *   patch must forge separately, and the one that separated the
 *   patched class in the lab.
 * Plus a TRAP: a probe object whose property reads are recorded -
 * automation that enumerates the surface trips it, an honest page
 * does not.
 *
 * WHAT THE LAB MEASURED (synthetic corpus: 16 API records x 3 layers
 * + 4 trap vectors; classes U = unpatched automation, S = stealth-
 * patched, H = honest browser, R = reference): the descriptor and
 * value layers separated U from {S, H} (value on >= 3/4 of APIs,
 * the corrected R2 gate), the toString layer separated S from H on
 * 4/4 APIs, the trap fired exactly on U and S and stayed silent on
 * H and R, and FP on H was 0. ADVISORY is the Step-0 ceiling: the
 * corpus is synthetic - this audit has never been run against a
 * real browser population, and no claim here extends to one.
 *
 * The audit is a host-side diagnostic for the host's OWN pages (is
 * this session's surface patched?) - one weak signal, advisory
 * only, never a sole gate.
 */
export type SurfaceTarget = api.SurfaceTarget;
/** Surface violation type from the surface guard module. */
export type SurfaceViolation = api.SurfaceViolation;
/** Event emitted by the surface violation. */
export type SurfaceViolationEvent = api.SurfaceViolationEvent;
/** Kind discriminator for the surface violation. */
export type SurfaceViolationKind = api.SurfaceViolationKind;
/** Synthetic subresource type from the decoy expandables module. */
export type SyntheticSubresource = api.SyntheticSubresource;
/** One rule object of the TDMRep `/.well-known/tdmrep.json` array (W3C TDMRep CG Final Report, 2024-05-10). */
export type TdmRepRule = api.TdmRepRule;
/** Decision returned by the test trigger. */
export type TestTriggerDecision = api.TestTriggerDecision;
/** Guard returned by the test trigger factory. */
export type TestTriggerGuard = api.TestTriggerGuard;
/** Options for a test trigger. */
export type TestTriggerOptions = api.TestTriggerOptions;
/** Threshold mirror type from the threshold mirror module. */
export type ThresholdMirror = api.ThresholdMirror;
/**
 * Threshold mirror - deterministic wrong prices for flagged
 * identities (candidate G-B1-DIR, CAMPAIGN-340 Lane B, PASS-lab
 * 2026-12-04; LANE-B-RESULTS.md in the research tree).
 *
 * THE PROBLEM IT ANSWERS. The SPA-class extractor decides buy / skip
 * by comparing a snapshot price against a threshold rule. Random
 * jitter (the G-B1 predecessor) fails against a colluding attacker:
 * three flagged copies read three jittered prices and the MEDIAN
 * recovers the truth (jitter measured 75% single / 87.5% collusion
 * near-margin accuracy). A mirror has no distribution to average:
 * every flagged identity is served the SAME deterministic wrong
 * price, mirrored across the attacker's own threshold:
 *
 *   served = roundTo(2 * threshold - truePrice)
 *
 * so a record truly just above the threshold is served just below
 * it, and vice versa, at ANY distance - the prediction flips for
 * every near-margin record, for the single attacker and for the
 * median of any number of colluding copies alike.
 *
 * WHAT THE LAB MEASURED (bench SPA twin, frozen gates, two runs
 * byte-identical): near-margin decision accuracy 0/8 single and
 * 0/8 colluding median-3 (gates: <= 60% / <= 80%); legit sessions
 * flagged 0 and broken 0 (max legit distinct served 10 < flagAt 20).
 *
 * THE OPEN FLANK, stated where the claim is: the bench's quote
 * endpoint priced from truth and revealed the true price exactly
 * (quote-oracle arm 8/8 correct). This module hardens the SNAPSHOT
 * (list / detail) surface only. A host that exposes a quote /
 * checkout path must price it through the same mirror for flagged
 * identities (or accept the flank); the lab measured the flank
 * descriptively and it bounds every claim made here.
 *
 * An identity is flagged by VOLUME ALONE (distinct records served
 * reaches `flagAtDistinct`) - the same trigger shape as the lab's
 * FLAG_AT. Flagging is not an accusation: the host chooses the
 * threshold and the flag point against its own legit distribution
 * (lab: legit max 10 distinct vs flagAt 20). Unflagged identities
 * always receive true prices. Opt-in, OFF by default; only prices
 * for flagged identities are ever transformed, and the transform is
 * a pure function - list and detail can never disagree.
 */
export type ThresholdMirrorOptions = api.ThresholdMirrorOptions;
/** State held by the tier2 alpha. */
export type Tier2AlphaState = api.Tier2AlphaState;
/** One attribution record (parent registration section 5.1): a tier change caused by a void. */
export type Tier2AttributionRecord = api.Tier2AttributionRecord;
/** Options for a tier2 c27 flag. */
export type Tier2C27FlagOptions = api.Tier2C27FlagOptions;
/** Options for a tier2 c35 touch. */
export type Tier2C35TouchOptions = api.Tier2C35TouchOptions;
/** Tier2 conversion type from the tier2 conversion module. */
export type Tier2Conversion = api.Tier2Conversion;
/** Options for a tier2 conversion. */
export type Tier2ConversionOptions = api.Tier2ConversionOptions;
/** Input accepted by the tier2 corroboration. */
export type Tier2CorroborationInput = api.Tier2CorroborationInput;
/** Result returned by the tier2 flag. */
export type Tier2FlagResult = api.Tier2FlagResult;
/** Point-in-time snapshot of the tier2 fleet state. */
export type Tier2FleetSnapshot = api.Tier2FleetSnapshot;
/** Point-in-time snapshot of the tier2 identity state. */
export type Tier2IdentitySnapshot = api.Tier2IdentitySnapshot;
/** Tier2 telemetry type from the tier2 conversion module. */
export type Tier2Telemetry = api.Tier2Telemetry;
/** Tier 0 = observe, 1 = step_up, 2 = soft budget step-down. There is no tier 3. */
export type Tier2Tier = api.Tier2Tier;
/** Result returned by the tier2 touch. */
export type Tier2TouchResult = api.Tier2TouchResult;
/** Result returned by the tier2 void. */
export type Tier2VoidResult = api.Tier2VoidResult;
/** TLS fingerprint deny lists type from the TLS fingerprint deny module. */
export type TlsFingerprintDenyLists = api.TlsFingerprintDenyLists;
/** Result returned by the TLS fingerprint deny. */
export type TlsFingerprintDenyResult = api.TlsFingerprintDenyResult;
/**
 * JA3 / JA4 / JA4T deny-list (NHS-02, antiRea 3.1.0).
 *
 * WHAT IT IS. An exact-match deny list over TLS fingerprints the
 * HOST's TLS layer supplies (JA3, JA4, JA4T). antiRea terminates no
 * TLS itself, so the fingerprints are inputs, never computed here.
 * Matching is exact and case-insensitive: an entry flags iff it has
 * equal length and case-insensitive equality with the presented
 * value. Advisory only (enforcement: "none" on every result): a
 * list hit is an investigation signal whose quality is exactly the
 * host's list quality; TLS fingerprints are client-influenced and
 * must never be a sole blocking key.
 *
 * FAIL OPEN, BY DESIGN. An empty or missing value, a missing kind,
 * or an empty list never flags. A near miss (last character flipped,
 * one character longer) never flags: there is no prefix, fuzzy or
 * similarity matching in this module.
 *
 * LAB EVIDENCE (Step-0, nhs-lab/nhs02.cjs, RESULTS-NHS-STEP0.md).
 * 8/8 match rows flag across JA4 / JA3 (md5 and raw forms) / JA4T,
 * including upper-case presentations and mixed-case stored entries;
 * clean rows 0/2; near-miss and empty inputs all fail open as above.
 * No legit-population false-positive rate exists beyond the list
 * itself: an entry the host should not have listed flags exactly
 * the clients presenting that fingerprint.
 */
export type TlsFingerprintKind = api.TlsFingerprintKind;
/** Host-observed client context a token is bound to. */
export type TokenBindingContext = api.TokenBindingContext;
/** The two binding scopes frozen by the LPG-06 registration. */
export type TokenBindingScope = api.TokenBindingScope;
/** Token binding verify failure type from the token binding scope module. */
export type TokenBindingVerifyFailure = api.TokenBindingVerifyFailure;
/** Result returned by the token binding verify. */
export type TokenBindingVerifyResult = api.TokenBindingVerifyResult;
/** One entry in the trace. */
export type TraceEntry = api.TraceEntry;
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
export type TraceHeader = api.TraceHeader;
/**
 * Bezier trajectory residual - candidate C-BEZ01 (ADVISORY,
 * 2026-12-04; REGISTRATION-C-BEZ01-2026-12-04.md in the research
 * tree). Advisory only.
 *
 * THE IDEA. A scripted driver moves the pointer along a curve it
 * computed - very often an exact low-degree Bezier. A human hand
 * rides a similar spine but adds tremor (sub-pixel to ~2px Gaussian
 * noise per axis) and mid-course corrections. Fit the observed
 * trajectory with least-squares Bezier curves of degree 2 and 3
 * (Bernstein basis over normalized time) and take the RMS Euclidean
 * residual of the better fit: a pure-Bezier path fits almost
 * exactly; a hand path does not.
 *
 * WHAT THE LAB MEASURED (synthetic population only): arm A = 120
 * pure Bezier trajectories (degree 2 / 3, sampled every 8 ms),
 * arm C = 120 Bezier spines + tremor + 1-2 mid-course corrections.
 * Threshold = p95 of arm A residuals (0.107 px in lab units): arm A
 * below-threshold rate 0.95, arm C below rate 0.0, FP (arm C read as
 * driver) 0.0. Arm B - REAL human trajectories - was NOT MEASURED:
 * the farm corpus has no mouse-coordinate field (measured and
 * closed 2026-12-05, C1415: 22 farm files, 511,484 events, no such
 * field). Every claim for this module is bounded by that sentence:
 * it separates SIMULATED driver paths from SIMULATED hand paths;
 * nothing here is evidence about real human hands, and a driver
 * that adds tremor and corrections leaves this statistic's reach.
 *
 * Client-collected trajectories are untrusted input; the host
 * should treat a "driver-like" verdict as one weak signal among
 * many, never as a sole gate. The threshold is the host's to fit on
 * its own calibration set (the lab's 0.107 is in lab pixel units at
 * lab sampling and does not transfer).
 */
export type TrajectoryPoint = api.TrajectoryPoint;
/** Event emitted by the trap corroboration. */
export type TrapCorroborationEvent = api.TrapCorroborationEvent;
/** Options for a trap corroboration. */
export type TrapCorroborationOptions = api.TrapCorroborationOptions;
/** Point-in-time snapshot of the trap corroboration state. */
export type TrapCorroborationSnapshot = api.TrapCorroborationSnapshot;
/** State held by the trap corroboration. */
export type TrapCorroborationState = api.TrapCorroborationState;
/** Trap corroboration tracker type from the honeypot middleware module. */
export type TrapCorroborationTracker = api.TrapCorroborationTracker;
/** Result returned by the trap hygiene. */
export type TrapHygieneResult = api.TrapHygieneResult;
/**
 * Decoy hygiene audit (ABP-02 TRAP-PATHS-MUST-NOT-BE-PUBLIC-IN-PAGE-SOURCE).
 *
 * The neighbour failure, measured in the ABP Step-0 lab: all 3 of its
 * default trap paths appeared VERBATIM in the script it served to
 * every visitor, so the trap list could be read off the page and
 * avoided; and the trap container's hiding markers were CONSTANT
 * (1px size, clip-path inset(50%), z-index -9999, aria-hidden,
 * nofollow, tabindex), so the container itself was fingerprintable
 * with a single selector. A trap a client can enumerate or
 * fingerprint from the page source is a trap that only fires on
 * clients that never look.
 *
 * antiRea form: hygiene RULES over host page source, as a pure audit
 * the host (or a test) runs over the HTML it is about to serve.
 *
 * - R1 `trap_path_in_script`: no registered trap path may appear
 *   verbatim inside a <script> block. A script is code shipped to
 *   every visitor; a trap list there is public by construction.
 * - R2 `trap_paths_enumerated`: at most ONE distinct trap path may
 *   appear in the page source at all. The one sanctioned appearance
 *   is a single bait anchor (see `canaryTrapLink`): one href, one
 *   path. Two or more distinct trap paths in one page means the page
 *   enumerates the trap surface.
 * - R3 `constant_hiding_markers`: the hiding markers of one trap
 *   container must not combine 2 or more of the constant marker
 *   spellings the lab fingerprinted (1px sizing, clip-path inset,
 *   z-index -9999, display:none). Any single technique is ordinary
 *   CSS; the constant COMBINATION is the fingerprint. (antiRea's own
 *   `canaryTrapLink` uses display:none alone, plus aria-hidden and
 *   tabindex as accessibility semantics, and passes this audit.)
 *
 * The audit is advisory: it reports violations, it rewrites nothing,
 * and a page with no trap at all passes trivially.
 */
export type TrapHygieneRule = api.TrapHygieneRule;
/** Trap hygiene violation type from the decoy hygiene module. */
export type TrapHygieneViolation = api.TrapHygieneViolation;
/** One entry in the trap path. */
export type TrapPathEntry = api.TrapPathEntry;
/** Trap path surface type from the trap paths module. */
export type TrapPathSurface = api.TrapPathSurface;
/** Tripwire matcher type from the honeypot middleware module. */
export type TripwireMatcher = api.TripwireMatcher;
/**
 * trustProxy XFF resolution (WDN-10, WebDecoy client-ip port) - an
 * opt-in resolver utility.
 *
 * Client-IP resolution counts trust from the RIGHT of the forwarding
 * chain - never the client-written leftmost value. Modes:
 * - trustProxy false / 0: return the connection peer, always.
 * - trustProxy N (number): return the chain entry N hops from the
 *   right (1 = the last entry, the one the innermost trusted proxy
 *   recorded).
 * - trustProxy "cloudflare": return CF-Connecting-IP (falling back to
 *   the peer when absent or malformed).
 * - trustProxy "railway": exactly trustProxy 2.
 * - trustProxy CIDR list: walk the chain plus peer from the right,
 *   skipping trusted entries; STOP at a malformed entry and return
 *   the peer - a valid-looking value left of garbage is never
 *   believed.
 * Normalization: IPv4-mapped IPv6 collapses to IPv4 in both peer and
 * chain positions; leading-zero IPv4 (01.2.3.4) is rejected and
 * resolution falls back to the peer; bracketed peers ([::1]:8080)
 * normalize to ::1. With no chain and no peer the result is an
 * explicit undefined - never a fabricated address.
 *
 * Measured in the WDN Step-0 lab (wdn-lab/wdn10.cjs) on frozen
 * fixtures: trustProxy 1 and 2 exact on the chain 1.2.3.4, 5.6.7.8
 * with peer 9.9.9.9 (5.6.7.8 and 1.2.3.4); malformed-left in number
 * mode never consulted (5.6.7.8); the CIDR walk meeting a malformed
 * entry stops at the peer (9.9.9.9); mapped collapse in both
 * positions; leading-zero rejected to the peer; cloudflare mode exact;
 * no-peer returns undefined.
 *
 * Integration boundary (binding): this utility does NOT replace the
 * existing default resolution path anywhere in the SDK. Client-IP
 * resolution is core identity plumbing for every module, so adoption
 * is per-surface and opt-in: a host that wants right-counted trust
 * calls resolveClientIp itself and feeds the result in (for example
 * as a quota identity ip). Nothing changes for hosts that do not.
 * One recorded adoption (C-JK08-F1 patch A5): the four surfaces that
 * accept a host-configured `trustedIpHeader` (quota-guard,
 * record-budget, honeypot middleware, decoy mirage) resolve that
 * header through `resolveTrustedHeaderIp` below - right-counted and
 * validated - instead of believing its leftmost entry. With no
 * `trustedIpHeader` configured those surfaces behave exactly as
 * before (no header is read at all).
 *
 * "cloudflare" mode trusts CF-Connecting-IP as written by Cloudflare's
 * edge: enable it ONLY when the connection peer really is Cloudflare.
 * Any other deployment lets clients forge the header freely.
 *
 * Pure computation: no I/O, no state, no runtime dependencies.
 */
export type TrustProxyOption = api.TrustProxyOption;
/** U2 challenge client type from the u2 challenge client module. */
export type U2ChallengeClient = api.U2ChallengeClient;
/** Options for an u2 challenge client. */
export type U2ChallengeClientOptions = api.U2ChallengeClientOptions;
/**
 * U2 client component (DEC-1, antiRea 3.3.2) - the ONE place the
 * server-only law is broken, scoped to U2 alone. Nothing else in
 * the SDK ships client code, and this component does nothing else.
 *
 * FROZEN HONEST FRAMING - never exceed this anywhere: U2 is an
 * EXECUTION TAX, not a wall. A real agent that executes JavaScript
 * still passes - this component is exactly that execution, packaged
 * for the host's own legitimate page. It exists so a real browser
 * session can answer the per-session polymorphic challenge the
 * server issued (src/tier2-active/polymorphic-challenge.ts) and
 * unlock the host's next step (step-up).
 *
 * EXECUTION BOUNDARY (read before wiring this up). This component
 * executes JavaScript source it did not write - that is the whole
 * contract of U2, and it is bounded as follows:
 *   - It executes ONLY an issuance object in the exact shape the
 *     host's own server produced: { challengeId, payload,
 *     entryName, expiresAt }. It fetches no code, loads no script
 *     URLs, and accepts no other source string from anywhere.
 *   - `entryName` is validated as a plain identifier before it is
 *     used to look the entry function up; the payload runs inside
 *     a fresh function scope (`new Function`), never in the page's
 *     global scope, and nothing the payload defines leaks out
 *     except the single entry function's return value.
 *   - The host must feed it issuances only from its own server
 *     over its normal trusted (HTTPS) channel. Feeding it payloads
 *     from any other origin turns it into an eval of foreign code;
 *     that is outside this contract and on the host.
 *   - The answer is not a credential and proves nothing beyond
 *     "this session executed this challenge": the server verifies
 *     it as single-use and expiring (see the server module).
 *
 * SHAPE. Framework-free, no DOM assumptions: the component never
 * touches `document`/`window`. Submission goes through an
 * injectable transport callback the host supplies - a callback
 * that POSTs the request to the host's own verify endpoint - so
 * the host keeps full control of its own endpoints and headers.
 * This component itself performs no network call of any kind:
 * without a host transport it can solve but never submit.
 */
export type U2ChallengeIssue = api.U2ChallengeIssue;
/** Request accepted by the u2 submit. */
export type U2SubmitRequest = api.U2SubmitRequest;
/** Host-supplied submission channel; returns the server's verdict verbatim. */
export type U2Transport = api.U2Transport;
/** Guard returned by the u3 factory. */
export type U3Guard = api.U3Guard;
/** Options for an u3 guard. */
export type U3GuardOptions = api.U3GuardOptions;
/**
 * U3 three-tier guard (next-version candidate, lab build - not shipped).
 *
 * Goal (Danny, 12/12/2026): 0% real users affected.
 *
 * T1 internal, invisible: fingerprint-cluster and harvest-intent signals
 * are recorded only. Cluster membership NEVER causes friction or data
 * loss by itself (C1688 realistic harness proved cluster budgets punish
 * legit users who merely share a device class).
 * T2 visible friction: only when THIS session shows harvest intent
 * (sequential records >= intentRecords via observeRecords, sequential
 * sweep >= sequentialPages, > maxPages distinct pages, or an export
 * via observeExport - C1691 REALTEST holes: export leaked the whole
 * dataset and page-count intent let limit=50 take 400 records),
 * the identity has no earned trust, AND invisible verification failed.
 * Verification is accumulated multi-signal evidence (mouse/keys/scroll/
 * dwell/non-sequential order, >= 2 points) plus clean-history and
 * earned-trust fast paths - no single signal is a gate (C1688 layout
 * failure). Verification only fast-passes legit users; it does not
 * classify humanness and does not stop humanlike bots (C1685).
 * Data budget: distinct real records per identity are capped ONLY for
 * sessions with their own intent evidence; earned trust (>= trustDays
 * clean) exempts both friction and budget. Beyond the cap the host
 * pads with decoys, so yield is bounded without a hard block.
 * T3 hard block: only when a session itself uses a canary credential
 * issued in a decoy to this identity. T3 is bound to that session;
 * a later session on the same (shared) identity that passes
 * verification recovers clean (C1689). Canary tokens rotate per epoch;
 * the previous epoch stays valid so in-flight decoys still attribute.
 *
 * Mode toggle (house law: enforcement locks are opt-in): default
 * "shadow" observes and reports decisions without friction/capping/
 * blocking; "enforce" applies them; "off" is a no-op. Zero
 * dependencies, server-side, bounded in-memory stores.
 */
export type U3Mode = api.U3Mode;
/** Decision returned by the u3 page. */
export type U3PageDecision = api.U3PageDecision;
/** U3 verify evidence type from the u3 guard module. */
export type U3VerifyEvidence = api.U3VerifyEvidence;
/** UA classification type from the UA classifier module. */
export type UaClassification = api.UaClassification;
/**
 * UA coherence check (NHS-05, antiRea 3.1.0), beside
 * header-coherence.ts (UAS-01). The two modules measure different
 * things and must not be conflated: UAS-01 is a weighted multi-signal
 * score over browser claims; this one is the Sentinel coherence rule
 * (sentinel_coherence.c) - a boolean flag when a browser-claiming UA
 * is missing ANY expected request component.
 *
 * THE RULE (frozen in the NHS Step-0 lab, nhs-lab/nhs05.cjs,
 * RESULTS-NHS-STEP0.md, reading R-NHS-4 - the corrected reading:
 * flag on ANY missing component, not "any present clears"):
 * - SCOPE: the UA must contain one of Chrome/ Firefox/ Safari/ Edg/
 *   Gecko/ (case-SENSITIVE substring, as in the source). Any other
 *   UA - curl, empty, absent - is out of scope and never flags.
 * - FLAG iff any of: no non-empty Accept; no non-empty
 *   Accept-Language; Accept-Encoding contains neither "gzip" nor
 *   "br"; or the HTTP version is below 1.1.
 * - The gzip/br substring test is case-SENSITIVE in the source code
 *   (its comment claims case-insensitivity the code does not
 *   implement); this port follows the code, as the lab did.
 *
 * Advisory only (enforcement: "none"): a coherence flag says the
 * request shape does not match its UA claim, nothing more. It must
 * never be a sole blocking key.
 *
 * LAB EVIDENCE (Step-0, synthetic and frozen). Flag stratum 6/6
 * (each single missing component flags, including missing-all);
 * clean stratum 0/2 (complete Chrome and Firefox shapes); scope
 * stratum 0/4 (curl with or without the shape, empty UA, absent UA
 * never flag). The strata are small: no field FP rate is claimed.
 */
export type UaCoherenceMissing = api.UaCoherenceMissing;
/** Request accepted by the UA coherence. */
export type UaCoherenceRequest = api.UaCoherenceRequest;
/** Result returned by the UA coherence. */
export type UaCoherenceResult = api.UaCoherenceResult;
/** UA map classification type from the UA map classifier module. */
export type UaMapClassification = api.UaMapClassification;
/** Guard returned by the unified factory. */
export type UnifiedGuard = api.UnifiedGuard;
/** Options for an unified guard. */
export type UnifiedGuardOptions = api.UnifiedGuardOptions;
/** Options for a validate form armor. */
export type ValidateFormArmorOptions = api.ValidateFormArmorOptions;
/** One group for the group-totals check: member records plus the group's published (summed) total. */
export type ValueWatermarkGroup = api.ValueWatermarkGroup;
/** Result returned by the value watermark group. */
export type ValueWatermarkGroupResult = api.ValueWatermarkGroupResult;
/** Value watermark instance type from the value watermark module. */
export type ValueWatermarkInstance = api.ValueWatermarkInstance;
/** A source record after marking: the published total carries the placement residue. */
export type ValueWatermarkMarkedRecord = api.ValueWatermarkMarkedRecord;
/** Status reported by the value watermark pooled low. */
export type ValueWatermarkPooledLowStatus = api.ValueWatermarkPooledLowStatus;
/** A record as republished: the (q, p, publishedTotal) triple verification needs intact. */
export type ValueWatermarkPublishedRecord = api.ValueWatermarkPublishedRecord;
/** One source record of an edition: quantity q at unit price p; T = q * p is the record's original total. */
export type ValueWatermarkRecord = api.ValueWatermarkRecord;
/** Per-scale verification outcome: matches over the scale's eligible set, and its R-ADAPT verdict. */
export type ValueWatermarkScaleResult = api.ValueWatermarkScaleResult;
/** Value watermark verification type from the value watermark module. */
export type ValueWatermarkVerification = api.ValueWatermarkVerification;
/** Reader the host supplies to verification: return the file's bytes, or null/undefined when absent. */
export type VariantFileReader = api.VariantFileReader;
/** Signal produced by the variant integrity. */
export type VariantIntegritySignal = api.VariantIntegritySignal;
/** Variant manifest type from the variant integrity module. */
export type VariantManifest = api.VariantManifest;
/** Variant mismatch type from the variant integrity module. */
export type VariantMismatch = api.VariantMismatch;
/** Reason code reported by the variant mismatch. */
export type VariantMismatchReason = api.VariantMismatchReason;
/** Result returned by the vdf blind. */
export type VdfBlindResult = api.VdfBlindResult;
/** Result returned by the vdf challenge. */
export type VdfChallengeResult = api.VdfChallengeResult;
/** Vdf group type from the vdf ladder module. */
export type VdfGroup = api.VdfGroup;
/** Vdf ladder type from the vdf ladder module. */
export type VdfLadder = api.VdfLadder;
/** Options for a vdf ladder. */
export type VdfLadderOptions = api.VdfLadderOptions;
/** Proof produced by the vdf. */
export type VdfProof = api.VdfProof;
/** Result returned by the vdf redeem. */
export type VdfRedeemResult = api.VdfRedeemResult;
/** Result returned by the vdf status. */
export type VdfStatusResult = api.VdfStatusResult;
/** Vdf token client type from the vdf ladder module. */
export type VdfTokenClient = api.VdfTokenClient;
/** Options for a vdf token client. */
export type VdfTokenClientOptions = api.VdfTokenClientOptions;
/** Result returned by the vdf token issue. */
export type VdfTokenIssueResult = api.VdfTokenIssueResult;
/** Vdf token issuer type from the vdf ladder module. */
export type VdfTokenIssuer = api.VdfTokenIssuer;
/** Options for a vdf token issuer. */
export type VdfTokenIssuerOptions = api.VdfTokenIssuerOptions;
/** Velocity observation type from the velocity ring module. */
export type VelocityObservation = api.VelocityObservation;
/**
 * Velocity ring (NHS-10, antiRea 3.1.0).
 *
 * WHAT IT IS. A per-identity request ring: every request the host
 * observes for an identity is recorded, whatever its response status
 * (status-blind - a 500 counts exactly like a 200), and each request
 * is reported against the records that came BEFORE it: a request
 * never sees its own record. When the ring reaches the threshold,
 * the identity reads as exceeded; the exceeded state holds for the
 * configured exceed duration, records arriving while exceeded are
 * no-ops, and an expired exceeded state resets the ring on next
 * contact. This is a counting SIGNAL (enforcement: "none" on every
 * result): it blocks nothing, and what a host does with an exceeded
 * reading is the host's decision under its own tier rules.
 *
 * SEMANTICS (frozen in the NHS Step-0 lab, nhs-lab/nhs10.cjs,
 * RESULTS-NHS-STEP0.md; mechanism source sentinel_velocity.c over
 * the sentinel_shm.c ring, reading R-NHS-10): prune keeps events
 * with ts > now - interval; the lab zone is threshold 10, interval
 * 10 s, exceed (block in the source) 3600 s. The defaults below keep
 * those numbers, expressed in milliseconds.
 *
 * LAB EVIDENCE (Step-0, synthetic and frozen). Identity A, 12
 * requests at 1 s spacing: exceeded exactly at requests 11 and 12 -
 * request 10 is NOT exceeded, because at its check time only 9 prior
 * records exist and its own record is not yet in the ring (the 10th
 * record, made by request 10, trips the ring for request 11).
 * Identity B (3 requests, statuses 200/500/200) never exceeds and
 * its ring count is 3 including the 500: status-blind recording.
 */
export type VelocityRingOptions = api.VelocityRingOptions;
/** Verification evidence delta type from the verification fact module. */
export type VerificationEvidenceDelta = api.VerificationEvidenceDelta;
/** Verification fact produced by the verification. */
export type VerificationFact = api.VerificationFact;
/** Source descriptor for the verification fact. */
export type VerificationFactSource = api.VerificationFactSource;
/** State held by the verification fact. */
export type VerificationFactState = api.VerificationFactState;
/** Verification grace type from the verification grace module. */
export type VerificationGrace = api.VerificationGrace;
/** Optional per-evaluation inputs (LCP-07). */
export type VerificationGraceEvaluateOptions = api.VerificationGraceEvaluateOptions;
/** Options for a verification grace. */
export type VerificationGraceOptions = api.VerificationGraceOptions;
/** Reason code reported by the verification grace. */
export type VerificationGraceReason = api.VerificationGraceReason;
/** One record held by the verification grace. */
export type VerificationGraceRecord = api.VerificationGraceRecord;
/** Input accepted by the verification grace record. */
export type VerificationGraceRecordInput = api.VerificationGraceRecordInput;
/** Point-in-time snapshot of the verification grace state. */
export type VerificationGraceSnapshot = api.VerificationGraceSnapshot;
/** Verdict produced by the verification grace step up. */
export type VerificationGraceStepUpVerdict = api.VerificationGraceStepUpVerdict;
/** Verdict produced by the verification grace. */
export type VerificationGraceVerdict = api.VerificationGraceVerdict;
/** Options for a verify cursor. */
export type VerifyCursorOptions = api.VerifyCursorOptions;
/** Options for a verify cursor V2. */
export type VerifyCursorV2Options = api.VerifyCursorV2Options;
/** Options for a verify echo ID. */
export type VerifyEchoIdOptions = api.VerifyEchoIdOptions;
/** Verify gate type from the verify gate module. */
export type VerifyGate = api.VerifyGate;
/** Verify gate action type from the verify gate module. */
export type VerifyGateAction = api.VerifyGateAction;
/** One entry in the verify gate log. */
export type VerifyGateLogEntry = api.VerifyGateLogEntry;
/** Result returned by the verify gate. */
export type VerifyGateResult = api.VerifyGateResult;
/** Statistics reported by the verify gate. */
export type VerifyGateStats = api.VerifyGateStats;
/** Options for a verify token binding. */
export type VerifyTokenBindingOptions = api.VerifyTokenBindingOptions;
/** Visible decoy fingerprint type from the decoy fingerprint module. */
export type VisibleDecoyFingerprint = api.VisibleDecoyFingerprint;
/** Claim evaluated by the visual channel. */
export type VisualChannelClaim = api.VisualChannelClaim;
/**
 * AC-18 - JND threshold result for the visual channel (PASS-LAB).
 *
 * This is a measured parameter, not a module with a mechanism.
 * Lab record (ac-batch1-lab, RESULTS-AC-BATCH1-STEP0.md,
 * ac18-results.json, seed 20322305): per-session micro-jitter at
 * amplitude a, measured as capture-to-capture mean diff D in JND
 * units and the tax ratio R against the noise floor:
 *   a = 0     D = 0.169  R = 1.000
 *   a = 0.4   D = 0.315  R = 1.859
 *   a = 0.7   D = 0.489  R = 2.886   (the gated level L2)
 *   a = 1.0   D = 0.677  R = 4.001
 * Gate: R at 0.7 JND = 2.886 against a 2.0 gate - passes.
 *
 * THE WEAKER STATEMENT ONLY, encoded as the claim: D at L2 (0.489)
 * sits just BELOW the modelled 0.5 JND convergence band. Only the
 * 1.0 JND level (0.677) exceeds that band. So the measured claim is
 * "likeness ceiling lowered about 3x relative to the noise floor",
 * NOT "convergence made impossible". The constants below pin the
 * weaker claim: convergenceClaimed is false by construction, and
 * any future visual-channel threshold built on this parameter must
 * start from these numbers, not from the stronger statement.
 * No human visual confirmation exists at Step 0 (a numeric JND
 * model was substituted, as registered).
 */
export type VisualChannelJndLevel = api.VisualChannelJndLevel;
/** Volume rank cell type from the volume rank signal module. */
export type VolumeRankCell = api.VolumeRankCell;
/** Result returned by the volume rank identity. */
export type VolumeRankIdentityResult = api.VolumeRankIdentityResult;
/** Input accepted by the volume rank. */
export type VolumeRankInput = api.VolumeRankInput;
/** Result returned by the volume rank. */
export type VolumeRankResult = api.VolumeRankResult;
/** Summary reported by the volume rank stratum. */
export type VolumeRankStratumSummary = api.VolumeRankStratumSummary;
/**
 * Volume-rank rule - the R2-rank rule over EB05 cell scores, stratified
 * by identity volume (RECOMB-04 VOLUME-RANK, PASS-lab cycle C444,
 * 2026-11-13; registration recomb04-lab/
 * REGISTRATION-RECOMB-04-VOLUME-RANK.md, results recomb04-lab/
 * RESULTS.md).
 *
 * The problem this answers: a single rare-cell rank rule (flag an
 * identity when ONE of its rare-class cells ranks in the top 5% of all
 * cells by empirical-Bayes score) flags up to 30% of high-volume
 * legitimate identities in the lab, because high-volume identities own
 * many cells and one of them lands in the tail by chance. Requiring
 * TWO rare cells in the top slice (the R2 rule) buys the false-positive
 * headroom back: in the lab the R2 rule held legit FP at 0 in the same
 * HIGH stratum where the single-cell rule failed, while keeping walker
 * detection at 0.85-0.90 at every gated heterogeneity level.
 *
 * FROZEN RULE (from the registration, unchanged):
 * - Rank ALL cells by their two-component EB05 score DESCENDING.
 *   rankPct = 1 - rank / nCells, rank 0-based. The cutoff for a top
 *   fraction f is floor(nCells * f): a cell is in the top slice iff
 *   rank < cutoff.
 * - R2-rank5: an identity is flagged iff >= 2 of its RARE cells rank
 *   in the top 5%. R2-rank10 is the same rule at 10% and is reported
 *   descriptively only (in the lab its HIGH-stratum legit FP rose to
 *   0.12-0.21 - too loose to operate).
 * - Strata come from the identity's TOTAL VOLUME (a server-countable
 *   quantity) with frozen log-space boundaries, the geometric
 *   midpoints of the lab's legit volume-law medians (20 / 200 / 2000):
 *   volume < 63.2 -> LOW; 63.2 <= volume <= 632.5 -> MID;
 *   volume > 632.5 -> HIGH.
 *
 * TIES. The lab probe sorted with JavaScript's stable sort and did
 * not special-case equal scores, so tied cells keep their relative
 * INPUT ORDER in the ranking. This module does the same (Array sort
 * is stable in ES2019+): when scores tie at the cutoff, whichever
 * cell the host listed first takes the top-slice slot. Hosts feeding
 * scores with many exact ties should treat boundary membership as
 * arbitrary within the tie block.
 *
 * WHAT THIS MODULE DOES NOT DO. It does not compute EB05: the
 * two-component MGPS fit (DuMouchel 1999, EM with a grid M-step) that
 * produced the lab scores is a batch analytics job, not a request-path
 * primitive, and stays host-side. The host supplies one scored cell
 * per (identity, class) - or any cell partition it uses - plus each
 * identity's total volume, and this pure function applies the frozen
 * rule. It holds no state and makes no decision: the output is a
 * per-identity flag for the host's own response policy.
 *
 * HONESTY SCOPE (read before wiring anything):
 * - The verdict is a LAB verdict on synthetic strata (scripted legit /
 *   walker / padded populations, Dirichlet heterogeneity grid). No
 *   real-traffic detection or FP rate is claimed.
 * - Detection was measured in the MID stratum ONLY: the frozen walker
 *   volume law (lognormal with support inside [100, 600]) placed
 *   every walker in MID at every grid point, so LOW and HIGH walker
 *   detection is UNMEASURED - the lab cannot say whether the rule
 *   holds for low- or high-volume walkers. Legit FP was measured in
 *   all three strata.
 * - The lab's legitimate stratum was its generator mixture label;
 *   this function reports strata from observed total volume. Those
 *   labels need not agree, so the lab's per-stratum FP rates cannot
 *   be transferred to this output without regrouping the fixtures.
 * - The detection margin at the two highest heterogeneity levels was
 *   thin (0.85 = 17/20 walkers; two walkers flipping would fail the
 *   frozen 0.80 bar). Treat the rule as viable-in-lab, not robust.
 * - No production operating threshold is claimed, and no mapping from
 *   observed volume to heterogeneity regime on real traces exists yet
 *   (that mapping waits on the farm calibration gate). ADVISORY ONLY:
 *   a flag is an investigation signal, never proof of abuse.
 */
export type VolumeStratum = api.VolumeStratum;
/** Options for a vote brigading evaluate. */
export type VoteBrigadingEvaluateOptions = api.VoteBrigadingEvaluateOptions;
/**
 * Vote-brigading signal (live-room candidate CAND-273-4, lab pin
 * roomguard-lab/cand273-lab/REGISTRATION-CAND-273-4.md, results in
 * CAND273-RESULTS.md).
 *
 * WHAT IT MEASURES. Karaoke and watch-together rooms run on
 * votes: skip this song, queue that one. A small brigade of fresh
 * accounts voting together inside a few seconds can wreck an
 * evening - kill every song, bully a singer off the queue. The
 * signal watches the share of votes in each clock-aligned
 * `windowMs` window (default 60 s) that come from identities
 * created within `newnessWindowMs` (default 24 h) of their vote,
 * and accumulates it as one-sided evidence, CUSUM-style:
 *
 *   window score s = N - 0.5 * T   (only when T >= 5 votes;
 *                                   N = new-identity votes,
 *                                   T = all votes in the window)
 *   accumulator A = max(0, A + s)  over windows in time order.
 *
 * The room flags when A reaches `threshold` (default 12) with
 * contributions from at least `minWindows` distinct positive
 * windows (default 2). THE TWO-WINDOW RULE IS THE SIGNAL: in the
 * lab, a first-time raid audience mass-skipping one genuinely
 * hated song produced a single window of s = 9 - LARGER than one
 * brigade window (7.5). Any one-window flag kills the candidate
 * on that legitimate cell. A brigade, by definition, has to do
 * it again on the next song; a raid audience does not.
 *
 * WHAT THE LAB MEASURED (seeded simulation; internal validity
 * only - NOT real-traffic performance): legitimate karaoke weeks
 * (including an alternative-parameter population with 3x signups
 * and 35% bad-song skip rates) never moved the accumulator off 0;
 * the first-time raid cell peaked at A = 9 in exactly one window
 * and never flagged; the 15-bot brigade flagged after exactly
 * two wrecked songs (gate: before the third brigade song starts).
 *
 * This is a ROOM state in the population family: outputs name no
 * identity. The measured scope of `createVoteBrigadingSignal` is
 * the vote-skip axis; the queue-stuffing axis is covered by
 * `createQueueStuffingSignal` below, which transplants the same
 * law verbatim onto queue submissions. Queue stuffing was
 * measured in seeded simulation (PASS-LAB, CAND-273-4 stuffing
 * pin): its constants are harness-fitted and uncalibrated for
 * real traffic, aged-account stuffing is invisible by
 * construction, and stuffing whose new-identity share stays at
 * or below half of a room's submission volume is structurally
 * invisible. Brigades voting - and stuffers submitting - from
 * AGED accounts are also out of scope by construction: newness
 * is the estimand's main leg, stated as a limit, not hidden.
 *
 * SELF-DISARM, CONSIDERED AND NOT APPLIED (registered reasoning):
 * the C35-style suspension rule exists for signals whose output
 * can be poisoned into harming identities. This module names no
 * identity and its two-window accumulation is itself the
 * insurance - a one-off legitimate mass event structurally
 * cannot flag. If a future variant attaches per-identity
 * consequences, the disarm question must be reopened.
 *
 * FEEDING. One instance per room. Feed every vote (skip votes;
 * other vote kinds if the host wants them in T) with identity,
 * millisecond ts, and `accountCreatedTs` when known - otherwise
 * first observation stands in for creation time. `evaluate`
 * folds the stored per-window aggregates in time order, so it
 * is a deterministic function of state. For the queue factory,
 * feed every queue submission the same way, plus the optional
 * `songRef`: the reference is carried on the event but never
 * enters the statistic.
 *
 * HARD LIMITS.
 * - ADVISORY ONLY: `enforcement: "none"` on every output. The
 *   intended host response to a flag is friction for NEW voters
 *   (step-up via `createVerificationGrace`), never cancelling a
 *   session or naming voters.
 * - The accumulator's calibration is harness-fitted, like the
 *   project's other bundled tables: labeled uncalibrated for
 *   real traffic.
 *
 * Pure computation: no I/O, no runtime dependencies. State is
 * bounded: per-window aggregates past `maxWindows` evict the
 * oldest windows (the accumulator history before them is
 * forgotten, counted), and the identity registry is bounded by
 * `maxIdentities`.
 */
export type VoteBrigadingEvent = api.VoteBrigadingEvent;
/** Vote brigading observation type from the vote brigading signal module. */
export type VoteBrigadingObservation = api.VoteBrigadingObservation;
/** Result returned by the vote brigading. */
export type VoteBrigadingResult = api.VoteBrigadingResult;
/** Vote brigading signal instance type from the vote brigading signal module. */
export type VoteBrigadingSignalInstance = api.VoteBrigadingSignalInstance;
/** Point-in-time snapshot of the vote brigading state. */
export type VoteBrigadingSnapshot = api.VoteBrigadingSnapshot;
/** A newly opened stream session: slot-backed or stateless overflow. */
export type WaitCursorOpen = api.WaitCursorOpen;
/** Options for {@link createWaitCursorStreamGuard}. */
export type WaitCursorOptions = api.WaitCursorOptions;
/** Result of one poll: an authorized [from, to) range, or a rejection. */
export type WaitCursorPoll = api.WaitCursorPoll;
/** Guard statistics for state-bound measurement. */
export type WaitCursorStats = api.WaitCursorStats;
/** Wait-cursor stream guard; see module header for semantics and limits. */
export type WaitCursorStreamGuard = api.WaitCursorStreamGuard;
/** Watchlist evaluation type from the watchlist signal module. */
export type WatchlistEvaluation = api.WatchlistEvaluation;
/** Event emitted by the watchlist. */
export type WatchlistEvent = api.WatchlistEvent;
/** Result returned by the watchlist fit. */
export type WatchlistFitResult = api.WatchlistFitResult;
/** Watchlist observation type from the watchlist signal module. */
export type WatchlistObservation = api.WatchlistObservation;
/** One sample collected by the watchlist reference. */
export type WatchlistReferenceSample = api.WatchlistReferenceSample;
/** A trace-shaped reference sample for `fitThreshold`: one identity's serve events (millisecond `ts`, or an explicit UTC `day`). */
export type WatchlistReferenceTrace = api.WatchlistReferenceTrace;
/** One reference visit-day for `fitThreshold`: a single (identity, resource, UTC day) triple. */
export type WatchlistReferenceVisit = api.WatchlistReferenceVisit;
/** Watchlist signal instance type from the watchlist signal module. */
export type WatchlistSignalInstance = api.WatchlistSignalInstance;
/** Point-in-time snapshot of the watchlist state. */
export type WatchlistSnapshot = api.WatchlistSnapshot;
/** Watermark region type from the screenshot watermark YDCT module. */
export type WatermarkRegion = api.WatermarkRegion;
/** Reason code reported by the web bot auth failure. */
export type WebBotAuthFailureReason = api.WebBotAuthFailureReason;
/** One entry in the web bot auth key. */
export type WebBotAuthKeyEntry = api.WebBotAuthKeyEntry;
/** Anything a caller may use to hand a public key to this module. */
export type WebBotAuthKeyInput = api.WebBotAuthKeyInput;
/** Context passed to the web bot auth key resolver. */
export type WebBotAuthKeyResolverContext = api.WebBotAuthKeyResolverContext;
/**
 * What key sources may return / be configured with: a single key input, a
 * directory JSON document, a parsed directory, or a key map.
 */
export type WebBotAuthKeySource = api.WebBotAuthKeySource;
/** Store interface used by the web bot auth nonce. */
export type WebBotAuthNonceStore = api.WebBotAuthNonceStore;
/** Web bot auth request like type from the web bot auth module. */
export type WebBotAuthRequestLike = api.WebBotAuthRequestLike;
/** Verdict produced by the web bot auth. */
export type WebBotAuthVerdict = api.WebBotAuthVerdict;
/** Web bot auth verifier type from the web bot auth module. */
export type WebBotAuthVerifier = api.WebBotAuthVerifier;
/** Options for a web bot auth verifier. */
export type WebBotAuthVerifierOptions = api.WebBotAuthVerifierOptions;
/** Y dct attribution type from the screenshot watermark attribution module. */
export type YDctAttribution = api.YDctAttribution;
/** Y dct extraction type from the screenshot watermark YDCT module. */
export type YDctExtraction = api.YDctExtraction;
