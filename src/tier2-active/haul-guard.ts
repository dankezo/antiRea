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

export interface HaulGuardOptions {
  /** Max distinct real records served per identity. Required - there
   *  is no honest default (lab bench value: 50). */
  yieldCap: number;
  /** Max distinct real records served to the anonymous pool as a
   *  whole. Required when anonymous traffic is wired (lab bench
   *  value: 90). Omit to disable the pool leg. */
  poolCeiling?: number;
  /** Called when a plan withholds at least one new real record. */
  onCap?: (event: HaulCapEvent) => void;
}

export interface HaulCapEvent {
  identity: string;
  surface: "list" | "detail" | "export";
  cappedBy: "yield" | "pool";
  withheld: number;
  yieldUsed: number;
  poolUsed: number;
}

export interface HaulPlan {
  /** Candidate ids that may be served (already-served + admitted new). */
  serve: string[];
  /** Candidate NEW ids withheld by a cap; the host fills list slots
   *  with echo / decoy content and denies detail / export. */
  withheld: string[];
  cappedBy: "yield" | "pool" | null;
  yieldUsed: number;
  poolUsed: number;
}

export interface HaulGuard {
  planList(identity: string, candidateRealIds: readonly string[], opts?: { anonymous?: boolean }): HaulPlan;
  planDetail(identity: string, id: string, opts?: { anonymous?: boolean }): HaulPlan;
  planExport(identity: string, ids: readonly string[], opts?: { anonymous?: boolean }): HaulPlan;
  /** Distinct real records served to this identity so far. */
  yieldUsed(identity: string): number;
  /** Distinct real records debited to the anonymous pool so far. */
  poolUsed(): number;
  /** Has this identity already been served this record? */
  hasServed(identity: string, id: string): boolean;
  reset(): void;
}

export function createHaulGuard(options: HaulGuardOptions): HaulGuard {
  const yieldCap = options.yieldCap;
  if (!Number.isFinite(yieldCap) || yieldCap <= 0) {
    throw new Error("createHaulGuard: yieldCap must be a positive number (no honest default exists)");
  }
  const poolCeiling = options.poolCeiling;
  if (poolCeiling !== undefined && (!Number.isFinite(poolCeiling) || poolCeiling <= 0)) {
    throw new Error("createHaulGuard: poolCeiling must be a positive number when set");
  }
  const servedByIdentity = new Map<string, Set<string>>();
  const pool = new Set<string>();

  function plan(
    identity: string,
    ids: readonly string[],
    surface: "list" | "detail" | "export",
    anonymous: boolean,
  ): HaulPlan {
    let served = servedByIdentity.get(identity);
    if (!served) {
      served = new Set<string>();
      servedByIdentity.set(identity, served);
    }
    const serve: string[] = [];
    const withheld: string[] = [];
    let cappedBy: "yield" | "pool" | null = null;
    for (const id of ids) {
      if (served.has(id)) {
        serve.push(id);
        continue;
      }
      if (served.size >= yieldCap) {
        withheld.push(id);
        cappedBy = "yield";
        continue;
      }
      if (anonymous && poolCeiling !== undefined && !pool.has(id) && pool.size >= poolCeiling) {
        withheld.push(id);
        cappedBy = "pool";
        continue;
      }
      served.add(id);
      if (anonymous && poolCeiling !== undefined) pool.add(id);
      serve.push(id);
    }
    const out: HaulPlan = {
      serve,
      withheld,
      cappedBy,
      yieldUsed: served.size,
      poolUsed: pool.size,
    };
    if (withheld.length > 0 && options.onCap) {
      options.onCap({
        identity,
        surface,
        cappedBy: cappedBy as "yield" | "pool",
        withheld: withheld.length,
        yieldUsed: out.yieldUsed,
        poolUsed: out.poolUsed,
      });
    }
    return out;
  }

  return {
    planList: (identity, ids, opts) => plan(identity, ids, "list", opts?.anonymous === true),
    planDetail: (identity, id, opts) => plan(identity, [id], "detail", opts?.anonymous === true),
    planExport: (identity, ids, opts) => plan(identity, ids, "export", opts?.anonymous === true),
    yieldUsed: (identity) => servedByIdentity.get(identity)?.size ?? 0,
    poolUsed: () => pool.size,
    hasServed: (identity, id) => servedByIdentity.get(identity)?.has(id) ?? false,
    reset: () => {
      servedByIdentity.clear();
      pool.clear();
    },
  };
}
