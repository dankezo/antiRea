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

export interface ThresholdMirrorOptions {
  /** The decision threshold the mirror reflects across. The host
   *  declares the threshold its extractor population is believed to
   *  use (lab bench value: 1,500,000). Required. */
  threshold: number;
  /** Distinct records served at which an identity becomes flagged
   *  (lab bench value: 20). Default 20. */
  flagAtDistinct?: number;
  /** Rounding step for the mirrored price (lab: round to 1000).
   *  Default 1000. Set 1 for no rounding. */
  roundingStep?: number;
}

export interface ThresholdMirror {
  /** Count distinct records served to an identity (call for every
   *  list / detail serve, flagged or not). */
  observeServed(identity: string, ids: readonly string[]): void;
  isFlagged(identity: string): boolean;
  distinctServed(identity: string): number;
  /** The price to serve this identity for a record: the true price,
   *  or its mirror when the identity is flagged. */
  priceFor(identity: string, truePrice: number): number;
  reset(): void;
}

/** The pure mirror: reflect `truePrice` across `threshold`, rounded
 *  to `roundingStep`. Deterministic - every caller, every identity,
 *  every copy gets the same value. */
export function mirrorPrice(truePrice: number, threshold: number, roundingStep = 1000): number {
  const mirrored = 2 * threshold - truePrice;
  if (roundingStep <= 1) return Math.round(mirrored);
  return Math.round(mirrored / roundingStep) * roundingStep;
}

export function createThresholdMirror(options: ThresholdMirrorOptions): ThresholdMirror {
  if (!Number.isFinite(options.threshold)) {
    throw new Error("createThresholdMirror: threshold must be a finite number");
  }
  const flagAt = options.flagAtDistinct ?? 20;
  if (!Number.isFinite(flagAt) || flagAt <= 0) {
    throw new Error("createThresholdMirror: flagAtDistinct must be a positive number");
  }
  const step = options.roundingStep ?? 1000;
  const served = new Map<string, Set<string>>();
  return {
    observeServed(identity, ids) {
      let set = served.get(identity);
      if (!set) {
        set = new Set<string>();
        served.set(identity, set);
      }
      for (const id of ids) set.add(id);
    },
    isFlagged: (identity) => (served.get(identity)?.size ?? 0) >= flagAt,
    distinctServed: (identity) => served.get(identity)?.size ?? 0,
    priceFor(identity, truePrice) {
      const set = served.get(identity);
      if (!set || set.size < flagAt) return truePrice;
      return mirrorPrice(truePrice, options.threshold, step);
    },
    reset: () => served.clear(),
  };
}
