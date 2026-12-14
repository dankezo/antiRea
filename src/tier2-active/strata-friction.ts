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

export interface StrataFrictionOptions {
  /** Distinct real records exposed in the stratum that (partly)
   *  arms the delay (lab: 64). Default 64. */
  armPoolDistinct?: number;
  /** Total requests in the stratum that (partly) arms the delay
   *  (lab: 40). Default 40. */
  armRequests?: number;
  /** Per-step delay growth in ms (lab: 200). Default 200. */
  stepMs?: number;
  /** Delay ceiling in ms (lab: 10000). Default 10000. */
  maxDelayMs?: number;
  onArm?: () => void;
}

export interface StrataFriction {
  /** Feed one request in the stratum, with the distinct real record
   *  ids it exposed (empty for non-exposing requests). Returns the
   *  delay to apply BEFORE serving, in ms (0 while unarmed). */
  request(exposedRealIds?: readonly string[]): number;
  /** The delay the NEXT request would receive, without consuming it. */
  peekDelay(): number;
  armed(): boolean;
  snapshot(): { requests: number; poolDistinct: number; armedRequests: number; armed: boolean };
  reset(): void;
}

export function createStrataFriction(options: StrataFrictionOptions = {}): StrataFriction {
  const armPoolDistinct = options.armPoolDistinct ?? 64;
  const armRequests = options.armRequests ?? 40;
  const stepMs = options.stepMs ?? 200;
  const maxDelayMs = options.maxDelayMs ?? 10000;
  const pool = new Set<string>();
  let requests = 0;
  let armedRequests = 0;
  let armNotified = false;

  const isArmed = () => pool.size >= armPoolDistinct && requests >= armRequests;
  const delayFor = (k: number) => (k <= 0 ? 0 : Math.min(stepMs * k, maxDelayMs));

  return {
    request(exposedRealIds = []) {
      requests += 1;
      for (const id of exposedRealIds) pool.add(id);
      if (!isArmed()) return 0;
      if (!armNotified) {
        armNotified = true;
        options.onArm?.();
      }
      armedRequests += 1;
      return delayFor(armedRequests);
    },
    peekDelay: () => (isArmed() ? delayFor(armedRequests + 1) : 0),
    armed: isArmed,
    snapshot: () => ({ requests, poolDistinct: pool.size, armedRequests, armed: isArmed() }),
    reset() {
      pool.clear();
      requests = 0;
      armedRequests = 0;
      armNotified = false;
    },
  };
}
