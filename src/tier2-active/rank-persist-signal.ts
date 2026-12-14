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

export interface RankPersistOptions {
  /** Trailing window length in days (lab: 28). Default 28. */
  windowDays?: number;
  /** Flag threshold on meanRank (lab frozen: 0.6129). */
  tauRank?: number;
  /** Flag threshold on rankSD (lab frozen: 0.2255). */
  tauSd?: number;
  /** Minimum days present in the window before an identity scores
   *  (lab populations are present throughout; default 7). */
  minDaysPresent?: number;
}

export interface RankPersistScore {
  identity: string;
  daysPresent: number;
  meanRank: number | null;
  rankSD: number | null;
  flagged: boolean;
  status: "scored" | "insufficient_data";
  enforcement: "none";
}

export interface RankPersistSignal {
  /** Record one day of activity: identity -> activity count for
   *  that day (novel records served, requests, or the host's own
   *  activity unit - ranks are unit-free). Days must be supplied in
   *  increasing order; re-recording the same day replaces it. */
  recordDay(day: number, activity: ReadonlyMap<string, number> | Record<string, number>): void;
  /** Score every identity present in the trailing window ending at
   *  the latest recorded day. */
  evaluate(): RankPersistScore[];
  score(identity: string): RankPersistScore;
  /** The quantile rule of the lab, exposed for host calibration:
   *  tauRank = Q0.99 of legit meanRank, tauSd = Q0.01 of legit
   *  rankSD, computed from fitted per-identity features. */
  fitThresholds(features: readonly { meanRank: number; rankSD: number }[]): { tauRank: number; tauSd: number };
  reset(): void;
}

function quantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = q * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo] as number;
  const frac = pos - lo;
  return (sorted[lo] as number) * (1 - frac) + (sorted[hi] as number) * frac;
}

/** Percentile ranks with average ties, in [0, 1]: for each value,
 *  (#{below} + 0.5 * #{equal}) / N. Exported for testing. */
export function percentileRanks(values: readonly number[]): number[] {
  const n = values.length;
  return values.map((v) => {
    let below = 0;
    let equal = 0;
    for (const other of values) {
      if (other < v) below++;
      else if (other === v) equal++;
    }
    return n === 0 ? 0 : (below + 0.5 * equal) / n;
  });
}

export function createRankPersistSignal(options: RankPersistOptions = {}): RankPersistSignal {
  const windowDays = options.windowDays ?? 28;
  const tauRank = options.tauRank ?? 0.6129;
  const tauSd = options.tauSd ?? 0.2255;
  const minDays = options.minDaysPresent ?? 7;
  // day -> (identity -> rank that day)
  const days = new Map<number, Map<string, number>>();
  let latestDay = -Infinity;

  function featuresFor(identity: string): { daysPresent: number; meanRank: number | null; rankSD: number | null } {
    const ranks: number[] = [];
    const from = latestDay - windowDays + 1;
    for (const [day, table] of days) {
      if (day < from) continue;
      const r = table.get(identity);
      if (r !== undefined) ranks.push(r);
    }
    if (ranks.length === 0) return { daysPresent: 0, meanRank: null, rankSD: null };
    const mean = ranks.reduce((a, b) => a + b, 0) / ranks.length;
    const variance = ranks.reduce((a, b) => a + (b - mean) * (b - mean), 0) / ranks.length;
    return { daysPresent: ranks.length, meanRank: mean, rankSD: Math.sqrt(variance) };
  }

  function toScore(identity: string): RankPersistScore {
    const f = featuresFor(identity);
    if (f.meanRank === null || f.rankSD === null || f.daysPresent < minDays) {
      return { identity, daysPresent: f.daysPresent, meanRank: f.meanRank, rankSD: f.rankSD, flagged: false, status: "insufficient_data", enforcement: "none" };
    }
    return {
      identity,
      daysPresent: f.daysPresent,
      meanRank: f.meanRank,
      rankSD: f.rankSD,
      flagged: f.meanRank >= tauRank && f.rankSD <= tauSd,
      status: "scored",
      enforcement: "none",
    };
  }

  return {
    recordDay(day, activity) {
      const entries: [string, number][] = activity instanceof Map
        ? [...activity.entries()]
        : Object.entries(activity);
      const ranks = percentileRanks(entries.map(([, v]) => v));
      const table = new Map<string, number>();
      entries.forEach(([id], i) => table.set(id, ranks[i] as number));
      days.set(day, table);
      if (day > latestDay) latestDay = day;
      const from = latestDay - windowDays + 1;
      for (const d of [...days.keys()]) if (d < from) days.delete(d);
    },
    evaluate() {
      const ids = new Set<string>();
      for (const table of days.values()) for (const id of table.keys()) ids.add(id);
      return [...ids].map(toScore);
    },
    score: toScore,
    fitThresholds(features) {
      const means = features.map((f) => f.meanRank).sort((a, b) => a - b);
      const sds = features.map((f) => f.rankSD).sort((a, b) => a - b);
      return { tauRank: quantile(means, 0.99), tauSd: quantile(sds, 0.01) };
    },
    reset() {
      days.clear();
      latestDay = -Infinity;
    },
  };
}
