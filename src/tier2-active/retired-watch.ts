/**
 * Retired watch - candidate C1706. A SIGNAL and evidence
 * module, not a blocker: every result carries autoBlock: false
 * and any consequence is the host's own gated decision.
 *
 * MECHANISM: decoy traps get rotated. When a trap is rotated
 * out, the old trap does not vanish from the world: stale
 * copies of it keep circulating in cloned datasets, cached
 * pages and scraper corpora, and identities keep tripping it
 * long after the host stopped serving it. Deleting the trap
 * from the registry would throw that signal away; treating a
 * retired trip like a live trip would over-claim it, because a
 * stale copy can be replayed by an identity that never touched
 * the live site. This module keeps the middle path:
 * registerTrap() marks a trap live, rotate() retires it (and
 * seals the retirement into the sealed evidence log when one is
 * supplied, kind "trap-retired"), and trip() keeps watching
 * the retired trap for maxAgeDays (default 180) while labeling
 * every retired trip as stale-copy evidence, never as proof of
 * current scraping.
 *
 * LABELING: a retired trip returns retired: true and a
 * staleCopyNote stating the limit in plain words. The deny
 * shape returned for a trip is IDENTICAL for live, retired,
 * expired and unknown traps (RETIRED_WATCH_DENY_SHAPE), so the
 * response an identity sees cannot reveal whether the trap it
 * hit is still live. The label is for the host's evidence
 * handling only; it never changes the outward shape and it
 * never auto-blocks the identity.
 *
 * EXPIRY AND COVERAGE: once a retired trap is older than
 * maxAgeDays its trips are no longer watched: trip() returns
 * watched: false and alert: false (the trip is still written
 * to the retained log for audit). coverage() counts ONLY live
 * traps toward coverageCount; retired traps under watch are
 * reported separately and never inflate coverage.
 *
 * FLOOD CAP: alerts are capped at 5 per 10 minutes per trap
 * and retired-state (RETIRED_WATCH_FLOOD_CAP over
 * RETIRED_WATCH_FLOOD_WINDOW_MS, sliding). Trips past the cap
 * return alert: false with suppressed: true, but the full trip
 * log is retained regardless: log() returns every trip ever
 * seen, suppressed, expired and unknown included.
 *
 * LIMITS: this module records what the host reports; it cannot
 * tell a genuinely stale copy from a live fetch of a trap the
 * host forgot to retire, which is exactly why retired evidence
 * is labeled and never auto-blocks. Trap ids must not be
 * reused after retirement (registerTrap throws), because reuse
 * would merge live and stale-copy evidence under one id. Times
 * are the host clock's readings, injectable via now. No I/O;
 * the optional sealed log is the only side channel, and a seal
 * failure does not block rotation: the result reports
 * sealed: false and the log's own retry queue owns the retry.
 */

/** Outward deny shape, identical for every trip state. */
export const RETIRED_WATCH_DENY_SHAPE = Object.freeze({
  action: "deny",
  status: 404,
  reason: "not-found",
} as const);

export type RetiredWatchDenyShape = typeof RETIRED_WATCH_DENY_SHAPE;

/** Alert flood cap per trap and retired-state. */
export const RETIRED_WATCH_FLOOD_CAP = 5;

/** Sliding window for the flood cap, in milliseconds. */
export const RETIRED_WATCH_FLOOD_WINDOW_MS = 10 * 60 * 1000;

/** Plain-words limit attached to every retired trip. */
export const RETIRED_WATCH_STALE_COPY_NOTE =
  "retired trap: this trip may come from a stale copy of the trap " +
  "circulating outside the live site; it is not proof of current scraping";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Minimal structural view of the sealed evidence log
 * (createSealedEvidenceLog satisfies it). Only the rotation
 * event is sealed through it.
 */
export interface RetiredWatchSealedLogLike {
  sealTrip(input: {
    identityHash: string;
    decoyId: string;
    scopeVerdict: string;
    kind: string;
  }): { sealed: boolean; retryQueued?: boolean };
}

export interface RetiredWatchOptions {
  /** When given, rotate() seals a "trap-retired" event into it. */
  sealedLog?: RetiredWatchSealedLogLike;
  /** Days a retired trap stays watched. Default: 180. */
  maxAgeDays?: number;
  /** Injectable clock, ms since epoch. Default: Date.now. */
  now?: () => number;
}

export type RetiredTrapState = "live" | "retired" | "retired-expired" | "unknown";

export interface RetiredWatchRegisterResult {
  trapId: string;
  state: "live";
  registeredAt: number;
  alreadyRegistered: boolean;
  autoBlock: false;
}

export interface RetiredWatchRotateResult {
  trapId: string;
  state: "retired";
  retiredAt: number;
  /** Retired trips stop being watched after this time. */
  expiresAt: number;
  /** True when the rotation event sealed; null when no log was supplied. */
  sealed: boolean | null;
  /** True when the seal failed and the log queued it for retry. */
  retryQueued: boolean;
  alreadyRetired: boolean;
  autoBlock: false;
}

export interface RetiredWatchTripEvidence {
  trapId: string;
  identityHash: string;
  state: RetiredTrapState;
  retired: boolean;
  /** False for unknown traps and retired traps past maxAgeDays. */
  watched: boolean;
  alert: boolean;
  /** True when the flood cap suppressed this alert. The log keeps the trip. */
  suppressed: boolean;
  /** Set on retired trips (watched or expired), null otherwise. */
  staleCopyNote: string | null;
  /** Identical for every state, so trips cannot probe trap liveness. */
  denyShape: RetiredWatchDenyShape;
  retiredAt: number | null;
  expiresAt: number | null;
  at: number;
  autoBlock: false;
}

export interface RetiredWatchLogEntry extends RetiredWatchTripEvidence {}

export interface RetiredWatchCoverage {
  liveCount: number;
  retiredWatchedCount: number;
  retiredExpiredCount: number;
  totalCount: number;
  /** Coverage counts only live traps. Retired traps never inflate it. */
  coverageCount: number;
}

export interface RetiredWatchTrapInfo {
  trapId: string;
  state: RetiredTrapState;
  registeredAt: number;
  retiredAt: number | null;
  expiresAt: number | null;
  watched: boolean;
}

export interface RetiredWatch {
  /**
   * Register a live trap. Idempotent for a live trap; throws for
   * a retired trap id, because id reuse would merge live and
   * stale-copy evidence.
   */
  registerTrap(trapId: string): RetiredWatchRegisterResult;
  /**
   * Retire a live trap and seal the rotation event when a
   * sealed log was supplied. Idempotent for a retired trap.
   * Throws for an unknown trap id.
   */
  rotate(trapId: string): RetiredWatchRotateResult;
  /**
   * Record a trip and return labeled evidence. Identity is the
   * host-computed identity hash (a string, or an object carrying
   * identityHash).
   */
  trip(trapId: string, identity: string | { identityHash: string }): RetiredWatchTripEvidence;
  /** Coverage counts only live traps; retired are reported apart. */
  coverage(): RetiredWatchCoverage;
  /** Full retained trip log, suppressed and expired trips included. */
  log(): readonly RetiredWatchLogEntry[];
  /** Current info for one trap, or null when unknown. */
  state(trapId: string): RetiredWatchTrapInfo | null;
}

interface TrapRecord {
  trapId: string;
  registeredAt: number;
  retiredAt: number | null;
  expiresAt: number | null;
}

function requireTrapId(trapId: unknown): string {
  if (typeof trapId !== "string" || trapId.length === 0) {
    throw new TypeError("retiredWatch: trapId must be a non-empty string");
  }
  return trapId;
}

export function createRetiredWatch(options: RetiredWatchOptions = {}): RetiredWatch {
  const maxAgeDays = options.maxAgeDays ?? 180;
  if (!Number.isFinite(maxAgeDays) || maxAgeDays <= 0) {
    throw new TypeError("retiredWatch: maxAgeDays must be a finite number > 0");
  }
  const now = options.now ?? Date.now;
  const sealedLog = options.sealedLog;

  const traps = new Map<string, TrapRecord>();
  const tripLog: RetiredWatchLogEntry[] = [];
  // Alert timestamps per trap + retired-state, for the flood cap.
  const alertTimes = new Map<string, number[]>();

  function stateOf(trap: TrapRecord, at: number): RetiredTrapState {
    if (trap.retiredAt === null || trap.expiresAt === null) return "live";
    return at <= trap.expiresAt ? "retired" : "retired-expired";
  }

  function infoOf(trap: TrapRecord, at: number): RetiredWatchTrapInfo {
    const state = stateOf(trap, at);
    return {
      trapId: trap.trapId,
      state,
      registeredAt: trap.registeredAt,
      retiredAt: trap.retiredAt,
      expiresAt: trap.expiresAt,
      watched: state === "live" || state === "retired",
    };
  }

  return {
    registerTrap(trapId: string): RetiredWatchRegisterResult {
      const id = requireTrapId(trapId);
      const existing = traps.get(id);
      if (existing !== undefined) {
        if (existing.retiredAt !== null) {
          throw new Error(
            "retiredWatch: trap id " + id + " is retired; reusing it would merge live and stale-copy evidence",
          );
        }
        return {
          trapId: id,
          state: "live",
          registeredAt: existing.registeredAt,
          alreadyRegistered: true,
          autoBlock: false,
        };
      }
      const registeredAt = now();
      traps.set(id, { trapId: id, registeredAt, retiredAt: null, expiresAt: null });
      return { trapId: id, state: "live", registeredAt, alreadyRegistered: false, autoBlock: false };
    },

    rotate(trapId: string): RetiredWatchRotateResult {
      const id = requireTrapId(trapId);
      const trap = traps.get(id);
      if (trap === undefined) {
        throw new Error("retiredWatch: cannot rotate unknown trap id " + id);
      }
      if (trap.retiredAt !== null && trap.expiresAt !== null) {
        return {
          trapId: id,
          state: "retired",
          retiredAt: trap.retiredAt,
          expiresAt: trap.expiresAt,
          sealed: null,
          retryQueued: false,
          alreadyRetired: true,
          autoBlock: false,
        };
      }
      const retiredAt = now();
      trap.retiredAt = retiredAt;
      trap.expiresAt = retiredAt + maxAgeDays * DAY_MS;

      let sealed: boolean | null = null;
      let retryQueued = false;
      if (sealedLog !== undefined) {
        try {
          const result = sealedLog.sealTrip({
            identityHash: "system:retired-watch",
            decoyId: id,
            scopeVerdict: "retired",
            kind: "trap-retired",
          });
          sealed = result.sealed;
          retryQueued = result.retryQueued === true;
        } catch {
          // Rotation stands; the evidence gap is reported, not hidden.
          sealed = false;
        }
      }
      return {
        trapId: id,
        state: "retired",
        retiredAt,
        expiresAt: trap.expiresAt,
        sealed,
        retryQueued,
        alreadyRetired: false,
        autoBlock: false,
      };
    },

    trip(trapId: string, identity: string | { identityHash: string }): RetiredWatchTripEvidence {
      const id = requireTrapId(trapId);
      const identityHash = typeof identity === "string" ? identity : identity?.identityHash;
      if (typeof identityHash !== "string" || identityHash.length === 0) {
        throw new TypeError("retiredWatch.trip: identity must be a non-empty identity hash");
      }
      const at = now();
      const trap = traps.get(id);
      const state: RetiredTrapState = trap === undefined ? "unknown" : stateOf(trap, at);
      const retired = state === "retired" || state === "retired-expired";
      const watched = state === "live" || state === "retired";

      let alert = false;
      let suppressed = false;
      if (watched) {
        const key = id + "\u0000" + (retired ? "retired" : "live");
        const times = (alertTimes.get(key) ?? []).filter((t) => at - t < RETIRED_WATCH_FLOOD_WINDOW_MS);
        if (times.length < RETIRED_WATCH_FLOOD_CAP) {
          times.push(at);
          alert = true;
        } else {
          suppressed = true;
        }
        alertTimes.set(key, times);
      }

      const evidence: RetiredWatchTripEvidence = {
        trapId: id,
        identityHash,
        state,
        retired,
        watched,
        alert,
        suppressed,
        staleCopyNote: retired ? RETIRED_WATCH_STALE_COPY_NOTE : null,
        denyShape: { ...RETIRED_WATCH_DENY_SHAPE },
        retiredAt: trap?.retiredAt ?? null,
        expiresAt: trap?.expiresAt ?? null,
        at,
        autoBlock: false,
      };
      tripLog.push(Object.freeze({ ...evidence, denyShape: Object.freeze({ ...evidence.denyShape }) }));
      return evidence;
    },

    coverage(): RetiredWatchCoverage {
      const at = now();
      let liveCount = 0;
      let retiredWatchedCount = 0;
      let retiredExpiredCount = 0;
      for (const trap of traps.values()) {
        const state = stateOf(trap, at);
        if (state === "live") liveCount++;
        else if (state === "retired") retiredWatchedCount++;
        else retiredExpiredCount++;
      }
      return {
        liveCount,
        retiredWatchedCount,
        retiredExpiredCount,
        totalCount: traps.size,
        coverageCount: liveCount,
      };
    },

    log(): readonly RetiredWatchLogEntry[] {
      return Object.freeze(tripLog.slice());
    },

    state(trapId: string): RetiredWatchTrapInfo | null {
      const trap = traps.get(requireTrapId(trapId));
      return trap === undefined ? null : infoOf(trap, now());
    },
  };
}
