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

export interface FanInGroupDecl {
  name: string;
  /** "rare" = deep without search presence (lab-validated scope).
   *  "deep" = deep with search presence - DROPPED at lab Step 1;
   *  the module refuses to score it. */
  kind: "rare" | "deep";
}

export interface FanInEvent {
  /** Resource group name (must match a declared group). */
  group: string;
  /** The identity's first-ever touch of this resource. Only novel
   *  events belong in this signal; repeat touches are ignored by
   *  the caller contract. */
  novel: true;
  /** Arrival class: "direct" (no referrer, no in-session path),
   *  "external" (session start WITH an external referrer), or
   *  "path" (arrived via an in-session path). Only "direct" feeds D. */
  arrival: "direct" | "external" | "path";
  /** Day index (any monotone day numbering the host uses). */
  day: number;
}

export interface FanInObservation {
  group: string;
  scale: "day" | "week";
  status: "scored" | "below_floor" | "uncalibrated" | "dropped_group";
  flagged: boolean;
  pValue: number | null;
  /** s = D / F for the cell. */
  directShare: number;
  firstTouches: number;
  directFirstTouches: number;
  alpha: number;
  enforcement: "none";
}

export interface FanInFirstSignal {
  fitCalibration(group: string, scale: "day" | "week", cellDirectShares: readonly number[]): void;
  observe(event: FanInEvent): void;
  /** Score one cell: the given day, or the 7-day week ending at it. */
  scoreCell(group: string, scale: "day" | "week", endDay: number): FanInObservation;
  reset(): void;
}

export function createFanInFirstSignal(groups: readonly FanInGroupDecl[]): FanInFirstSignal {
  const decl = new Map(groups.map((g) => [g.name, g] as const));
  const cells = new Map<string, { f: number; d: number }>();
  const pools = new Map<string, readonly number[]>();
  const cellKey = (group: string, day: number) => `${group}|${day}`;
  const poolKey = (group: string, scale: string) => `${group}|${scale}`;

  function aggregate(group: string, scale: "day" | "week", endDay: number): { f: number; d: number } {
    let f = 0;
    let d = 0;
    const days = scale === "day" ? [endDay] : [0, 1, 2, 3, 4, 5, 6].map((i) => endDay - i);
    for (const day of days) {
      const cell = cells.get(cellKey(group, day));
      if (cell) {
        f += cell.f;
        d += cell.d;
      }
    }
    return { f, d };
  }

  return {
    fitCalibration(group, scale, shares) {
      pools.set(poolKey(group, scale), [...shares]);
    },
    observe(event) {
      if (!decl.has(event.group)) return;
      const key = cellKey(event.group, event.day);
      const cell = cells.get(key) ?? { f: 0, d: 0 };
      cell.f += 1;
      if (event.arrival === "direct") cell.d += 1;
      cells.set(key, cell);
    },
    scoreCell(group, scale, endDay) {
      const alpha = scale === "day" ? 0.02 : 0.05;
      const { f, d } = aggregate(group, scale, endDay);
      const s = f > 0 ? d / f : 0;
      const base: FanInObservation = {
        group, scale, status: "scored", flagged: false, pValue: null,
        directShare: s, firstTouches: f, directFirstTouches: d, alpha, enforcement: "none",
      };
      const g = decl.get(group);
      if (!g || g.kind === "deep") return { ...base, status: "dropped_group" };
      if (f < 100) return { ...base, status: "below_floor" };
      const pool = pools.get(poolKey(group, scale));
      if (!pool || pool.length === 0) return { ...base, status: "uncalibrated" };
      let ge = 0;
      for (const ref of pool) if (ref >= s) ge++;
      const pValue = (1 + ge) / (pool.length + 1);
      return { ...base, pValue, flagged: pValue <= alpha };
    },
    reset() {
      cells.clear();
    },
  };
}
