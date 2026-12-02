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

export interface CreateFalseHorizonListingOptions {
  /**
   * Slots the listing declares and serves (the horizon). Must be a
   * positive integer. A horizon at or beyond the full slot count
   * is the control arm: everything is served and declared.
   */
  horizonSlots: number;
  /** Records per listing page. Defaults to 10 (the lab's page size). */
  pageSize?: number;
}

export interface FalseHorizonPage<T> {
  /** 1-based page number. */
  page: number;
  /** Pages inside the horizon. */
  pageCount: number;
  /** Total the listing declares: always the served slot count (S1). */
  declaredTotal: number;
  /** This page's slots, in the host's order. */
  slots: T[];
  /** True only when a further in-horizon page exists (S2). */
  hasNext: boolean;
}

export interface FalseHorizonListing<T> {
  /** Slots actually served: min(horizon, full slot count). */
  readonly servedSlots: number;
  /** The declared total: identical to servedSlots, by construction (S1). */
  readonly declaredTotal: number;
  /** Pages inside the horizon: ceil(servedSlots / pageSize). */
  readonly pageCount: number;
  /** The served prefix, in the host's order (a copy; the input is never mutated). */
  served(): T[];
  /**
   * One page inside the horizon, or null for any page outside it
   * (the lab surface answered 404 there; mapping null to a 404 is
   * the host's choice).
   */
  page(n: number): FalseHorizonPage<T> | null;
}

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`false-horizon: ${name} must be a positive integer (fail-closed, C-ABT03R RC-1).`);
  }
}

export function createFalseHorizonListing<T>(
  slots: readonly T[],
  options: CreateFalseHorizonListingOptions,
): FalseHorizonListing<T> {
  if (!Array.isArray(slots)) {
    throw new Error("false-horizon: slots must be an array (fail-closed, C-ABT03R RC-1).");
  }
  assertPositiveInteger(options.horizonSlots, "horizonSlots");
  const pageSize = options.pageSize ?? 10;
  assertPositiveInteger(pageSize, "pageSize");

  const servedCount = Math.min(options.horizonSlots, slots.length);
  const prefix = slots.slice(0, servedCount);
  const pageCount = Math.ceil(servedCount / pageSize);

  return {
    servedSlots: servedCount,
    declaredTotal: servedCount,
    pageCount,
    served(): T[] {
      return prefix.slice();
    },
    page(n: number): FalseHorizonPage<T> | null {
      if (!Number.isInteger(n) || n < 1 || n > pageCount) return null;
      const start = (n - 1) * pageSize;
      return {
        page: n,
        pageCount,
        declaredTotal: servedCount,
        slots: prefix.slice(start, start + pageSize),
        hasNext: n < pageCount,
      };
    },
  };
}

export interface FalseHorizonSurfaceReport {
  /** Total the listing surface declares. */
  declaredTotal: number;
  /** Slots the listing surface actually serves. */
  servedSlots: number;
  /** True if any listing link (next/rel/last) points beyond the horizon. */
  hasLinkBeyondHorizon: boolean;
  /**
   * Every total stated on any OTHER surface or artifact the host
   * emits (facet counts, search result headers, feeds, sitemap
   * entry counts). Surfaces that print no total contribute nothing.
   */
  statedTotalsElsewhere: readonly number[];
}

export interface FalseHorizonSignalAudit {
  /** True when S1, S2 and S4 all hold. */
  clean: boolean;
  /** Names of the violated signals, in registration order. */
  violations: ("S1" | "S2" | "S4")[];
}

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
export function auditFalseHorizonSignals(report: FalseHorizonSurfaceReport): FalseHorizonSignalAudit {
  const violations: ("S1" | "S2" | "S4")[] = [];
  if (report.declaredTotal !== report.servedSlots) violations.push("S1");
  if (report.hasLinkBeyondHorizon) violations.push("S2");
  if (report.statedTotalsElsewhere.some((t) => t > report.declaredTotal)) violations.push("S4");
  return { clean: violations.length === 0, violations };
}
