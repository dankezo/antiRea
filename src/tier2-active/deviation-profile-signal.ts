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

export type DeviationProfileMode = "winsorise-z" | "drop-position" | "sd-floor" | "pearson";

/** Frozen pooled threshold floor (C-LAW). Never loosened by this module. */
export const DEVIATION_PROFILE_TAU_FLOOR = 0.25;
/** Frozen winsorise cap (5-sigma), a constant of the mode, not a tunable. */
export const DEVIATION_PROFILE_WINSORISE_CAP = 5;
/** Frozen P5 percentile for drop-position / sd-floor cutoffs, a constant of the modes. */
export const DEVIATION_PROFILE_P5 = 0.05;

export interface DeviationProfileOptions {
  /** Active calibration mode. Defaults to "winsorise-z" (see header for the lab-margin rationale). */
  mode?: DeviationProfileMode;
  /** Threshold floor. Defaults to 0.25 (frozen). */
  tau?: number;
  /** Calibration identities a stratum needs before its Q95 may raise tau (C-LAW). Defaults to 20 (frozen). */
  minCalibrationIdentitiesForStratumTau?: number;
  /** Minimum gaps for a day to qualify. Defaults to 10 (frozen). */
  minGapsPerDay?: number;
  /** Minimum qualifying days to score an identity. Defaults to 2 (frozen). */
  minDays?: number;
  /** Minimum pooled calibration days for a reference to exist. Defaults to 5 (frozen MIN_REF_DAYS). */
  minReferenceDays?: number;
  /** Bound on scored days retained per identity. Build choice (lab specified none). Defaults to 64. */
  maxDaysPerIdentity?: number;
  /** Bound on calibration days retained per stratum. Build choice. Defaults to 4096. */
  maxCalibrationDaysPerStratum?: number;
}

export interface DeviationProfileEvaluation {
  status: "scored" | "insufficient-days" | "no-reference";
  /** Score(X) under the active mode, in [-1, 1]; null when not scored. */
  score: number | null;
  /** tau_S actually applied (0.25 unless C-LAW raised it). */
  tau: number;
  /** score >= tau; null when not scored. */
  flagged: boolean | null;
  nDays: number;
  /** Lx: gap-count the scored days were truncated to; null when not scored. */
  L: number | null;
  mode: DeviationProfileMode;
  enforcement: "none";
}

interface Reference {
  mu: number[];
  sigma: number[];
  sortedSigma: number[];
  pooledDays: number;
}

function nearestRank(sortedAsc: readonly number[], p: number): number {
  const idx = Math.max(0, Math.ceil(p * sortedAsc.length) - 1);
  return sortedAsc[Math.min(idx, sortedAsc.length - 1)] as number;
}

function pearson(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  if (n === 0 || n !== b.length) return 0;
  let meanA = 0;
  let meanB = 0;
  for (let i = 0; i < n; i++) {
    meanA += a[i] as number;
    meanB += b[i] as number;
  }
  meanA /= n;
  meanB /= n;
  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let i = 0; i < n; i++) {
    const da = (a[i] as number) - meanA;
    const db = (b[i] as number) - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }
  // C-PEARSON-FARM: a zero-variance profile makes the pair contribute 0.
  if (varA === 0 || varB === 0) return 0;
  return cov / Math.sqrt(varA * varB);
}

export interface DeviationProfileSignal {
  /** Feed one calibration day (gap vector, seconds) for a stratum. `identity` enables the C-LAW Q95 leg. */
  observeCalibrationDay(input: { stratum: string; gapsSeconds: readonly number[]; identity?: string }): void;
  /** Feed one scored day for an identity. */
  observeDay(input: { identity: string; stratum: string; gapsSeconds: readonly number[] }): void;
  /** Evaluate one identity; null when the identity was never observed. */
  evaluate(identity: string): DeviationProfileEvaluation | null;
  /** Forget one identity's scored days, or everything when called with no argument. */
  reset(identity?: string): void;
}

export function createDeviationProfileSignal(options: DeviationProfileOptions = {}): DeviationProfileSignal {
  const mode: DeviationProfileMode = options.mode ?? "winsorise-z";
  const tauFloor = options.tau ?? DEVIATION_PROFILE_TAU_FLOOR;
  const minCalIdentities = options.minCalibrationIdentitiesForStratumTau ?? 20;
  const minGaps = Math.max(1, Math.floor(options.minGapsPerDay ?? 10));
  const minDays = Math.max(2, Math.floor(options.minDays ?? 2));
  const minRefDays = Math.max(1, Math.floor(options.minReferenceDays ?? 5));
  const maxDaysPerIdentity = Math.max(minDays, Math.floor(options.maxDaysPerIdentity ?? 64));
  const maxCalDays = Math.max(16, Math.floor(options.maxCalibrationDaysPerStratum ?? 4096));

  const calibrationDays = new Map<string, number[][]>();
  const calibrationByIdentity = new Map<string, Map<string, number[][]>>();
  const scoredDays = new Map<string, { stratum: string; days: number[][] }>();
  const referenceCache = new Map<string, Reference | null>();
  let calibrationVersion = 0;
  let cachedVersion = -1;

  const buildReference = (stratum: string, L: number): Reference | null => {
    const key = `${stratum} ${L}`;
    if (cachedVersion === calibrationVersion && referenceCache.has(key)) {
      return referenceCache.get(key) ?? null;
    }
    if (cachedVersion !== calibrationVersion) {
      referenceCache.clear();
      cachedVersion = calibrationVersion;
    }
    const days = calibrationDays.get(stratum) ?? [];
    const pooled = days.filter(d => d.length >= L);
    let reference: Reference | null = null;
    if (pooled.length >= minRefDays) {
      const mu = new Array<number>(L).fill(0);
      for (const day of pooled) for (let i = 0; i < L; i++) mu[i] = (mu[i] as number) + (day[i] as number);
      for (let i = 0; i < L; i++) mu[i] = (mu[i] as number) / pooled.length;
      const sigma = new Array<number>(L).fill(0);
      for (const day of pooled) {
        for (let i = 0; i < L; i++) {
          const diff = (day[i] as number) - (mu[i] as number);
          sigma[i] = (sigma[i] as number) + diff * diff;
        }
      }
      for (let i = 0; i < L; i++) sigma[i] = Math.sqrt((sigma[i] as number) / pooled.length);
      reference = { mu, sigma, sortedSigma: [...sigma].sort((x, y) => x - y), pooledDays: pooled.length };
    }
    referenceCache.set(key, reference);
    return reference;
  };

  const profileFor = (day: readonly number[], reference: Reference, L: number): number[] => {
    const { mu, sigma } = reference;
    if (mode === "drop-position") {
      const cut = nearestRank(reference.sortedSigma, DEVIATION_PROFILE_P5);
      const profile: number[] = [];
      for (let i = 0; i < L; i++) {
        const s = sigma[i] as number;
        if (s <= cut) continue;
        profile.push(((day[i] as number) - (mu[i] as number)) / s);
      }
      return profile;
    }
    if (mode === "sd-floor") {
      const floor = nearestRank(reference.sortedSigma, DEVIATION_PROFILE_P5);
      const profile = new Array<number>(L);
      for (let i = 0; i < L; i++) {
        const s = Math.max(sigma[i] as number, floor);
        profile[i] = s === 0 ? 0 : ((day[i] as number) - (mu[i] as number)) / s;
      }
      return profile;
    }
    const profile = new Array<number>(L);
    for (let i = 0; i < L; i++) {
      const s = sigma[i] as number;
      let z = s === 0 ? 0 : ((day[i] as number) - (mu[i] as number)) / s;
      if (mode === "winsorise-z") {
        z = Math.max(-DEVIATION_PROFILE_WINSORISE_CAP, Math.min(DEVIATION_PROFILE_WINSORISE_CAP, z));
      }
      profile[i] = z;
    }
    return profile;
  };

  const scoreDays = (days: readonly number[][], stratum: string): { score: number; L: number } | null => {
    const qualifying = days.filter(d => d.length >= minGaps);
    if (qualifying.length < minDays) return null;
    let L = Infinity;
    for (const day of qualifying) L = Math.min(L, day.length);
    const reference = buildReference(stratum, L);
    if (!reference) return null;
    const profiles = qualifying.map(day => profileFor(day.slice(0, L), reference, L));
    let sum = 0;
    let pairs = 0;
    for (let a = 0; a < profiles.length; a++) {
      for (let b = a + 1; b < profiles.length; b++) {
        sum += pearson(profiles[a] as number[], profiles[b] as number[]);
        pairs++;
      }
    }
    return { score: pairs > 0 ? sum / pairs : 0, L };
  };

  const tauFor = (stratum: string): number => {
    const byIdentity = calibrationByIdentity.get(stratum);
    if (!byIdentity || byIdentity.size < minCalIdentities) return tauFloor;
    const scores: number[] = [];
    for (const days of byIdentity.values()) {
      const scored = scoreDays(days, stratum);
      if (scored) scores.push(scored.score);
    }
    if (scores.length < minCalIdentities) return tauFloor;
    scores.sort((x, y) => x - y);
    return Math.max(tauFloor, nearestRank(scores, 0.95));
  };

  return {
    observeCalibrationDay({ stratum, gapsSeconds, identity }) {
      if (typeof stratum !== "string" || stratum.length === 0) return;
      if (!Array.isArray(gapsSeconds) || gapsSeconds.length === 0) return;
      const day = gapsSeconds.map(v => (typeof v === "number" && Number.isFinite(v) ? v : 0));
      let days = calibrationDays.get(stratum);
      if (!days) {
        days = [];
        calibrationDays.set(stratum, days);
      }
      days.push(day);
      if (days.length > maxCalDays) days.splice(0, days.length - maxCalDays);
      if (typeof identity === "string" && identity.length > 0) {
        let byIdentity = calibrationByIdentity.get(stratum);
        if (!byIdentity) {
          byIdentity = new Map();
          calibrationByIdentity.set(stratum, byIdentity);
        }
        let own = byIdentity.get(identity);
        if (!own) {
          own = [];
          byIdentity.set(identity, own);
        }
        own.push(day);
      }
      calibrationVersion++;
    },

    observeDay({ identity, stratum, gapsSeconds }) {
      if (typeof identity !== "string" || identity.length === 0) return;
      if (typeof stratum !== "string" || stratum.length === 0) return;
      if (!Array.isArray(gapsSeconds) || gapsSeconds.length === 0) return;
      const day = gapsSeconds.map(v => (typeof v === "number" && Number.isFinite(v) ? v : 0));
      let entry = scoredDays.get(identity);
      if (!entry) {
        entry = { stratum, days: [] };
        scoredDays.set(identity, entry);
      }
      entry.stratum = stratum;
      entry.days.push(day);
      if (entry.days.length > maxDaysPerIdentity) {
        entry.days.splice(0, entry.days.length - maxDaysPerIdentity);
      }
    },

    evaluate(identity) {
      const entry = scoredDays.get(identity);
      if (!entry) return null;
      const tau = tauFor(entry.stratum);
      const qualifying = entry.days.filter(d => d.length >= minGaps);
      if (qualifying.length < minDays) {
        return {
          status: "insufficient-days",
          score: null,
          tau,
          flagged: null,
          nDays: entry.days.length,
          L: null,
          mode,
          enforcement: "none",
        };
      }
      const scored = scoreDays(entry.days, entry.stratum);
      if (!scored) {
        return {
          status: "no-reference",
          score: null,
          tau,
          flagged: null,
          nDays: entry.days.length,
          L: null,
          mode,
          enforcement: "none",
        };
      }
      return {
        status: "scored",
        score: scored.score,
        tau,
        flagged: scored.score >= tau,
        nDays: qualifying.length,
        L: scored.L,
        mode,
        enforcement: "none",
      };
    },

    reset(identity) {
      if (typeof identity === "string") scoredDays.delete(identity);
      else {
        scoredDays.clear();
        calibrationDays.clear();
        calibrationByIdentity.clear();
        referenceCache.clear();
        calibrationVersion++;
      }
    },
  };
}
