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

export interface CreateVerifyGateOptions<E> {
  /**
   * Host predicate: return exactly `true` only for evidence whose
   * authenticity the host has checked against something the
   * presenter cannot forge. Throws and non-`true` returns are
   * treated as unverified.
   */
  verify: (evidence: E) => boolean;
  /**
   * Hard cap on retained unverified log entries. Default 1000.
   * Must be a non-negative integer; 0 means every unverified item
   * is dropped (and counted).
   */
  logCap?: number;
  /** Injectable clock, milliseconds. Default `Date.now`. */
  now?: () => number;
}

export type VerifyGateAction = "enforce" | "log" | "drop";

export interface VerifyGateResult {
  /** What the host may do with this item. */
  action: VerifyGateAction;
  /** True only when this submission was dropped at the log cap. */
  dropped: boolean;
  /** True only when `verify` returned exactly `true`. */
  verified: boolean;
  /** Running exact count of dropped unverified items, after this submit. */
  droppedCount: number;
}

export interface VerifyGateLogEntry<E> {
  evidence: E;
  /** Timestamp from the injected clock at submit time. */
  at: number;
}

export interface VerifyGateStats {
  submitted: number;
  verified: number;
  unverified: number;
  /** Submissions routed to the enforce lane (equals `verified`). */
  enforced: number;
  /** Unverified submissions retained in the log (equals `logSize`). */
  logged: number;
  /** Unverified submissions dropped at the cap, counted exactly. */
  dropped: number;
  logCap: number;
  logSize: number;
}

export interface VerifyGate<E> {
  submit(evidence: E): VerifyGateResult;
  /** Snapshot copy of the retained unverified log, oldest first. */
  log(): VerifyGateLogEntry<E>[];
  stats(): VerifyGateStats;
}

const DEFAULT_LOG_CAP = 1000;

export function createVerifyGate<E>(
  options: CreateVerifyGateOptions<E>,
): VerifyGate<E> {
  if (!options || typeof options.verify !== "function") {
    throw new TypeError("createVerifyGate: options.verify must be a function");
  }
  const logCap = options.logCap ?? DEFAULT_LOG_CAP;
  if (!Number.isInteger(logCap) || logCap < 0) {
    throw new RangeError(
      "createVerifyGate: logCap must be a non-negative integer",
    );
  }
  const now = options.now ?? Date.now;
  if (typeof now !== "function") {
    throw new TypeError("createVerifyGate: now must be a function");
  }
  const verify = options.verify;

  const entries: VerifyGateLogEntry<E>[] = [];
  let submitted = 0;
  let verified = 0;
  let dropped = 0;

  return {
    submit(evidence: E): VerifyGateResult {
      submitted += 1;
      let isVerified = false;
      try {
        // Strict identity: truthy non-booleans do not enforce.
        isVerified = verify(evidence) === true;
      } catch {
        // A broken verifier degrades to telemetry, never to force.
        isVerified = false;
      }
      if (isVerified) {
        verified += 1;
        return {
          action: "enforce",
          dropped: false,
          verified: true,
          droppedCount: dropped,
        };
      }
      if (entries.length < logCap) {
        entries.push({ evidence, at: now() });
        return {
          action: "log",
          dropped: false,
          verified: false,
          droppedCount: dropped,
        };
      }
      dropped += 1;
      return {
        action: "drop",
        dropped: true,
        verified: false,
        droppedCount: dropped,
      };
    },
    log(): VerifyGateLogEntry<E>[] {
      return entries.slice();
    },
    stats(): VerifyGateStats {
      const unverified = submitted - verified;
      return {
        submitted,
        verified,
        unverified,
        enforced: verified,
        logged: entries.length,
        dropped,
        logCap,
        logSize: entries.length,
      };
    },
  };
}
