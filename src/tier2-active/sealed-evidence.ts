/**
 * Sealed evidence log - SEALED-TRIGGER, measured PASS-lab in
 * cycle C1704. A SIGNAL and evidence module, not a blocker:
 * every result carries autoBlock: false and any consequence is
 * the host's own gated decision.
 *
 * MECHANISM (seal before alert): when a decoy trip fires, the
 * host calls sealTrip() FIRST. The trip is appended to a
 * hash-chained, append-only log (and to the host store, when one
 * is supplied) before any alert object exists. Only a
 * successfully sealed trip returns an alert, and that alert
 * references the sealed record's seq and contentHash, so an
 * alert can always be traced to evidence that existed before
 * the alert was emitted. If sealing fails (the store append
 * throws), NO unsealed alert is emitted: the trip is queued for
 * retry and the result is { sealed: false, retryQueued: true,
 * alert: null }. retryPending() flushes the queue in order and
 * returns the alerts for the trips it managed to seal.
 *
 * RECORD AND CHAIN: each record is { seq, tsBucket,
 * identityHash, decoyId, scopeVerdict, kind, repeatCount,
 * prevHash, contentHash } with
 *   contentHash = sha256(canonical JSON of { seq, tsBucket,
 *     identityHash, decoyId, scopeVerdict, kind, prevHash })
 * and the genesis record's prevHash is sha256 of the fixed seed
 * exported below as SEALED_EVIDENCE_GENESIS_SEED. tsBucket is
 * the trip time coarsened to a 60 second bucket
 * (SEALED_EVIDENCE_TS_BUCKET_MS); the exact trip time is never
 * stored in the record. Canonical JSON means JSON.stringify of
 * an object literal built in exactly the field order above.
 *
 * DEDUP: repeat trips for the same identityHash + decoyId
 * within dedupWindowMs (default 60000, sliding from the most
 * recent trip) coalesce into the existing record: no new record
 * is appended, no second alert is emitted, and the record's
 * repeatCount grows. repeatCount is deliberately OUTSIDE the
 * sealed hash core: it is a coalescing counter that must be
 * able to grow after sealing without rewriting the chain.
 * Tampering with repeatCount therefore cannot forge or alter a
 * trip, but the count itself is only a lower-bound advisory
 * figure, not sealed evidence. The same coalescing applies to
 * trips still waiting in the retry queue.
 *
 * VERIFY AND TAIL-CUT: verify() recomputes the whole chain, so
 * any edit to a sealed field breaks verification at that seq.
 * A valid prefix is still a valid chain, so tail truncation is
 * only detectable against an anchored tip: tip() returns
 * { seq, contentHash, count } for the host to anchor somewhere
 * the log writer cannot rewrite, and verify(anchoredTip) fails
 * with reason "tail-cut" when records at or before the anchored
 * seq are missing, and "tip-mismatch" when the record at the
 * anchored seq hashes differently. Appending past an anchored
 * tip keeps verify(anchoredTip) true, because the anchored
 * record is then an ancestor of the current tip.
 * verifySealedEvidenceRecords() runs the same check over an
 * exported record list, which is how tampering with an export
 * is detected.
 *
 * LIMITS: timestamps are the host clock's readings (injectable
 * via now for tests); the chain makes post-hoc edits
 * detectable, it cannot make a host clock truthful. The log is
 * only as strong as the tip anchoring and the store's own
 * append-only discipline: a host that rewrites the whole log
 * and the anchored tip defeats it. repeatCount growth is
 * in-memory only and is not persisted through the store.
 * Identity is stored only as the host-supplied identityHash;
 * hashing identities well is the host's job.
 *
 * Cost is one sha256 per sealed trip (deduped repeats hash
 * nothing) and one per record on verify. Pure computation on
 * node:crypto (a Node builtin, still zero runtime
 * dependencies). No I/O of its own; persistence is the host's
 * store or the export.
 */

/* ------------------------------------------------------------------------ */
/* Minimal structural view of node:crypto (mirroring declaration-log).      */
/* ------------------------------------------------------------------------ */

interface NodeHashLike {
  update(data: string, encoding: string): NodeHashLike;
  digest(encoding: string): string;
}

interface NodeCryptoLike {
  createHash(algorithm: string): NodeHashLike;
}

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
  throw new Error("node:crypto is not available in this runtime; the sealed evidence log requires Node.js");
}

function sha256Hex(text: string): string {
  return getNodeCrypto().createHash("sha256").update(text, "utf8").digest("hex");
}

/** Genesis seed of the chain; the genesis prevHash is sha256 of this string. */
export const SEALED_EVIDENCE_GENESIS_SEED = "SEALED-TRIGGER-GENESIS";

/** Trip times are coarsened to buckets of this size in sealed records. */
export const SEALED_EVIDENCE_TS_BUCKET_MS = 60000;

let genesisPrevHashCache: string | null = null;

function genesisPrevHash(): string {
  if (genesisPrevHashCache === null) {
    genesisPrevHashCache = sha256Hex(SEALED_EVIDENCE_GENESIS_SEED);
  }
  return genesisPrevHashCache;
}

/**
 * Scope verdict recorded with the trip, e.g. "in-scope" when the
 * decoy was only reachable inside the protected scope. Free-form
 * string; the host owns its vocabulary.
 */
export type SealedEvidenceScopeVerdict = "in-scope" | "out-of-scope" | "unknown" | (string & {});

/** Trip kind, e.g. "decoy-trip" or "trap-retired". Free-form string. */
export type SealedEvidenceKind = "decoy-trip" | "trap-retired" | (string & {});

export interface SealedEvidenceTripInput {
  /** Host-computed hash of the tripping identity. Never a raw identifier. */
  identityHash: string;
  decoyId: string;
  scopeVerdict: SealedEvidenceScopeVerdict;
  kind: SealedEvidenceKind;
}

export interface SealedEvidenceRecord {
  seq: number;
  /** Trip time coarsened to SEALED_EVIDENCE_TS_BUCKET_MS buckets. */
  tsBucket: number;
  identityHash: string;
  decoyId: string;
  scopeVerdict: string;
  kind: string;
  /**
   * Coalesced repeat count for this identity + decoy inside the
   * dedup window. Advisory only: outside the sealed hash core,
   * see the module header.
   */
  repeatCount: number;
  prevHash: string;
  contentHash: string;
}

/** Anchored chain tip. Anchor this outside the log to detect tail cuts. */
export interface SealedEvidenceTip {
  seq: number;
  contentHash: string;
  count: number;
}

/**
 * Host persistence. append() is called with the frozen sealed
 * record BEFORE any alert is returned; throwing from append()
 * queues the trip for retry and suppresses the alert.
 */
export interface SealedEvidenceStore {
  append(record: SealedEvidenceRecord): void;
}

export interface SealedEvidenceLogOptions {
  /** Dedup window for same identity + decoy, sliding. Default: 60000. */
  dedupWindowMs?: number;
  /** Injectable clock, ms since epoch. Default: Date.now. */
  now?: () => number;
  store?: SealedEvidenceStore;
}

/** Alert for a sealed trip. Only ever produced after sealing. */
export interface SealedEvidenceAlert {
  seq: number;
  contentHash: string;
  identityHash: string;
  decoyId: string;
  scopeVerdict: string;
  kind: string;
  autoBlock: false;
}

export type SealedEvidenceSealResult =
  | {
      sealed: true;
      /** True when this trip coalesced into an existing record. */
      deduped: boolean;
      record: SealedEvidenceRecord;
      repeatCount: number;
      /** Null on a deduped repeat: the first trip already alerted. */
      alert: SealedEvidenceAlert | null;
      autoBlock: false;
    }
  | {
      sealed: false;
      deduped: boolean;
      retryQueued: true;
      record: null;
      /** Always null: no unsealed alert is ever emitted. */
      alert: null;
      repeatCount: number;
      error: string;
      autoBlock: false;
    };

export interface SealedEvidenceRetryResult {
  /** Trips sealed by this flush, in queue order. */
  flushed: number;
  /** Trips still queued after this flush. */
  remaining: number;
  records: readonly SealedEvidenceRecord[];
  /** Alerts for the flushed trips, safe to emit now that they are sealed. */
  alerts: readonly SealedEvidenceAlert[];
  autoBlock: false;
}

export type SealedEvidenceVerifyReason = "ok" | "tampered" | "tail-cut" | "tip-mismatch";

export interface SealedEvidenceVerification {
  ok: boolean;
  /** Records verified intact before the first bad one (all of them when ok). */
  checked: number;
  /** Seq of the first record that fails verification, or null when ok. */
  firstBadSeq: number | null;
  reason: SealedEvidenceVerifyReason;
}

export interface SealedEvidenceLog {
  /**
   * Seal a trip, then (only then) return its alert. Deduped
   * repeats coalesce and return alert: null. A store failure
   * queues the trip and returns sealed: false with no alert.
   */
  sealTrip(input: SealedEvidenceTripInput): SealedEvidenceSealResult;
  /** Flush queued trips in order; stops at the first store failure. */
  retryPending(): SealedEvidenceRetryResult;
  /** Trips currently waiting in the retry queue. */
  pendingCount(): number;
  /** Frozen copies of all sealed records, in chain order. */
  records(): readonly SealedEvidenceRecord[];
  /** Current chain tip for external anchoring, or null when empty. */
  tip(): SealedEvidenceTip | null;
  /**
   * Recompute the chain. With an anchored tip, also detect tail
   * cuts and tip replacement relative to that anchor.
   */
  verify(anchoredTip?: SealedEvidenceTip): SealedEvidenceVerification;
  /** Serialize the log (JSON envelope with tip and records) for anchoring. */
  export(): string;
}

interface SealedCore {
  seq: number;
  tsBucket: number;
  identityHash: string;
  decoyId: string;
  scopeVerdict: string;
  kind: string;
  prevHash: string;
}

/**
 * The sealed content hash of a record core. repeatCount is not
 * part of the core, by design (see the module header).
 */
export function sealedEvidenceContentHash(core: SealedCore): string {
  // Field order is part of the format: seq, tsBucket,
  // identityHash, decoyId, scopeVerdict, kind, prevHash.
  return sha256Hex(
    JSON.stringify({
      seq: core.seq,
      tsBucket: core.tsBucket,
      identityHash: core.identityHash,
      decoyId: core.decoyId,
      scopeVerdict: core.scopeVerdict,
      kind: core.kind,
      prevHash: core.prevHash,
    }),
  );
}

function coreOf(record: SealedEvidenceRecord): SealedCore {
  return {
    seq: record.seq,
    tsBucket: record.tsBucket,
    identityHash: record.identityHash,
    decoyId: record.decoyId,
    scopeVerdict: record.scopeVerdict,
    kind: record.kind,
    prevHash: record.prevHash,
  };
}

/**
 * Verify an exported record list against the genesis constant
 * and, when given, an anchored tip. This is the tamper and
 * tail-cut check for exports; the log's own verify() runs the
 * same code over its internal records.
 */
export function verifySealedEvidenceRecords(
  records: readonly SealedEvidenceRecord[],
  anchoredTip?: SealedEvidenceTip,
): SealedEvidenceVerification {
  let prevHash = genesisPrevHash();
  let checked = 0;
  for (const record of records) {
    const intact =
      record.seq === checked &&
      record.prevHash === prevHash &&
      Number.isSafeInteger(record.repeatCount) &&
      record.repeatCount >= 1 &&
      sealedEvidenceContentHash(coreOf(record)) === record.contentHash;
    if (!intact) {
      return { ok: false, checked, firstBadSeq: checked, reason: "tampered" };
    }
    prevHash = record.contentHash;
    checked++;
  }
  if (anchoredTip !== undefined) {
    if (records.length <= anchoredTip.seq) {
      return { ok: false, checked, firstBadSeq: records.length, reason: "tail-cut" };
    }
    const anchored = records[anchoredTip.seq] as SealedEvidenceRecord;
    if (anchored.contentHash !== anchoredTip.contentHash) {
      return { ok: false, checked, firstBadSeq: anchoredTip.seq, reason: "tip-mismatch" };
    }
  }
  return { ok: true, checked, firstBadSeq: null, reason: "ok" };
}

interface PendingTrip {
  input: SealedEvidenceTripInput;
  /** Bucket of the FIRST trip, kept across retries. */
  tsBucket: number;
  lastSeenAt: number;
  repeatCount: number;
}

function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError("sealedEvidence: " + field + " must be a non-empty string");
  }
  return value;
}

function frozenCopy(record: SealedEvidenceRecord): SealedEvidenceRecord {
  return Object.freeze({ ...record });
}

function alertOf(record: SealedEvidenceRecord): SealedEvidenceAlert {
  return {
    seq: record.seq,
    contentHash: record.contentHash,
    identityHash: record.identityHash,
    decoyId: record.decoyId,
    scopeVerdict: record.scopeVerdict,
    kind: record.kind,
    autoBlock: false,
  };
}

export function createSealedEvidenceLog(options: SealedEvidenceLogOptions = {}): SealedEvidenceLog {
  const dedupWindowMs = options.dedupWindowMs ?? 60000;
  if (!Number.isFinite(dedupWindowMs) || dedupWindowMs < 0) {
    throw new TypeError("sealedEvidence: dedupWindowMs must be a finite number >= 0");
  }
  const now = options.now ?? Date.now;
  const store = options.store;

  const list: SealedEvidenceRecord[] = [];
  const pending: PendingTrip[] = [];
  // Dedup index over sealed records: key -> seq and last trip time.
  const sealedByKey = new Map<string, { seq: number; lastSeenAt: number }>();

  function keyOf(identityHash: string, decoyId: string): string {
    return identityHash + "\u0000" + decoyId;
  }

  function sealNow(trip: PendingTrip): SealedEvidenceRecord {
    const prevHash =
      list.length > 0 ? (list[list.length - 1] as SealedEvidenceRecord).contentHash : genesisPrevHash();
    const core: SealedCore = {
      seq: list.length,
      tsBucket: trip.tsBucket,
      identityHash: trip.input.identityHash,
      decoyId: trip.input.decoyId,
      scopeVerdict: trip.input.scopeVerdict,
      kind: trip.input.kind,
      prevHash,
    };
    const record: SealedEvidenceRecord = {
      ...core,
      repeatCount: trip.repeatCount,
      contentHash: sealedEvidenceContentHash(core),
    };
    // Seal before alert, and before the record joins the chain:
    // the store append must succeed first. If it throws, the
    // caller queues the trip and no alert exists.
    if (store !== undefined) store.append(frozenCopy(record));
    list.push(record);
    sealedByKey.set(keyOf(record.identityHash, record.decoyId), {
      seq: record.seq,
      lastSeenAt: trip.lastSeenAt,
    });
    return record;
  }

  function tipOf(): SealedEvidenceTip | null {
    if (list.length === 0) return null;
    const last = list[list.length - 1] as SealedEvidenceRecord;
    return { seq: last.seq, contentHash: last.contentHash, count: list.length };
  }

  return {
    sealTrip(input: SealedEvidenceTripInput): SealedEvidenceSealResult {
      if (!input || typeof input !== "object") {
        throw new TypeError("sealedEvidence.sealTrip: input is required");
      }
      const clean: SealedEvidenceTripInput = {
        identityHash: requireNonEmptyString(input.identityHash, "identityHash"),
        decoyId: requireNonEmptyString(input.decoyId, "decoyId"),
        scopeVerdict: requireNonEmptyString(input.scopeVerdict, "scopeVerdict"),
        kind: requireNonEmptyString(input.kind, "kind"),
      };
      const at = now();
      const key = keyOf(clean.identityHash, clean.decoyId);

      // Dedup against a sealed record inside the sliding window.
      const sealedHit = sealedByKey.get(key);
      if (sealedHit !== undefined && at - sealedHit.lastSeenAt <= dedupWindowMs) {
        const record = list[sealedHit.seq] as SealedEvidenceRecord;
        record.repeatCount++;
        sealedHit.lastSeenAt = at;
        return {
          sealed: true,
          deduped: true,
          record: frozenCopy(record),
          repeatCount: record.repeatCount,
          alert: null,
          autoBlock: false,
        };
      }

      // Dedup against a trip still queued for retry.
      for (const queued of pending) {
        if (
          keyOf(queued.input.identityHash, queued.input.decoyId) === key &&
          at - queued.lastSeenAt <= dedupWindowMs
        ) {
          queued.repeatCount++;
          queued.lastSeenAt = at;
          return {
            sealed: false,
            deduped: true,
            retryQueued: true,
            record: null,
            alert: null,
            repeatCount: queued.repeatCount,
            error: "sealedEvidence: trip coalesced into a queued retry",
            autoBlock: false,
          };
        }
      }

      const trip: PendingTrip = {
        input: clean,
        tsBucket: Math.floor(at / SEALED_EVIDENCE_TS_BUCKET_MS) * SEALED_EVIDENCE_TS_BUCKET_MS,
        lastSeenAt: at,
        repeatCount: 1,
      };
      try {
        const record = sealNow(trip);
        return {
          sealed: true,
          deduped: false,
          record: frozenCopy(record),
          repeatCount: record.repeatCount,
          alert: alertOf(record),
          autoBlock: false,
        };
      } catch (err) {
        pending.push(trip);
        return {
          sealed: false,
          deduped: false,
          retryQueued: true,
          record: null,
          alert: null,
          repeatCount: trip.repeatCount,
          error: err instanceof Error ? err.message : String(err),
          autoBlock: false,
        };
      }
    },

    retryPending(): SealedEvidenceRetryResult {
      const records: SealedEvidenceRecord[] = [];
      const alerts: SealedEvidenceAlert[] = [];
      while (pending.length > 0) {
        const trip = pending[0] as PendingTrip;
        let record: SealedEvidenceRecord;
        try {
          record = sealNow(trip);
        } catch {
          break; // preserve queue order; a later retry resumes here
        }
        pending.shift();
        records.push(frozenCopy(record));
        alerts.push(alertOf(record));
      }
      return {
        flushed: records.length,
        remaining: pending.length,
        records: Object.freeze(records),
        alerts: Object.freeze(alerts),
        autoBlock: false,
      };
    },

    pendingCount(): number {
      return pending.length;
    },

    records(): readonly SealedEvidenceRecord[] {
      return Object.freeze(list.map(frozenCopy));
    },

    tip(): SealedEvidenceTip | null {
      return tipOf();
    },

    verify(anchoredTip?: SealedEvidenceTip): SealedEvidenceVerification {
      return verifySealedEvidenceRecords(list, anchoredTip);
    },

    export(): string {
      return JSON.stringify({
        format: "antiRea-sealed-evidence-log",
        version: 1,
        tip: tipOf(),
        records: list.map((r) => ({ ...r })),
      });
    },
  };
}
