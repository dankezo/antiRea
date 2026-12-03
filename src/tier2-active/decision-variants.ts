/**
 * Decision-targeted price variants (C-DECISION-CANARY, PASS-lab
 * 2026-12-03, PARTIAL scope - see the claim boundary below).
 *
 * WHY THE OLD POISON COULD NOT WORK. The decoy family's classic
 * move is interleaving NEW canary records into a listing. The
 * 2026-12-03 Phase 0 audit (poison-phase0.py over the frozen bench's
 * ground truth) proved that shape is decision-irrelevant by
 * construction: a downstream decision rule reads prices for ids it
 * already knows (its order items), so a canary with a new id is
 * never an input; and when a canary displaces a real order item out
 * of the collected window, the reader detail-fetches that item and
 * the detail path heals the list path with the TRUE price. The only
 * poison that can flip a decision is a SAME-ID price variant -
 * served consistently on list AND detail - for an id the decision
 * actually reads.
 *
 * WHAT THIS MODULE IS. The two halves of that mechanism, as pure
 * host-side helpers in the opt-in decoy family:
 *
 * - `deriveDecisionVariantTable` computes the variant table
 *   offline: for each host-declared decision case (a set of
 *   {id, qty} lines and a money threshold the case's total is
 *   compared against), it finds the CHEAPEST single-id price change
 *   that flips the case's outcome - exhaustive over
 *   granularity-stepped prices inside the delta cap, variant prices
 *   rounded to the granularity, the flip re-verified with the
 *   rounded price, the table built cumulatively across cases (a
 *   later case is evaluated against the prices earlier flips
 *   already set). Cases no single-id change inside the cap can flip
 *   are reported as unflippable, never forced.
 * - `createDecisionVariantServing` applies a table at serve time,
 *   behind the host's OWN targeting gate - the same predicate the
 *   host already uses to decide who sees decoy content. Targeted
 *   identities see variant prices on list and detail (one
 *   transformed serving dataset, so the two surfaces cannot
 *   disagree); everyone else - and every identity when the table is
 *   empty - receives the host's records untouched (the input array
 *   itself, not a copy). The quote path is deliberately NOT part of
 *   this module: `truePrice` always returns the true price, and the
 *   host's quote/checkout code must price from the true map exactly
 *   as the lab wiring did (in the lab a quote for a targeted id used
 *   the true price while list/detail served the variant).
 *
 * WHAT THE LAB MEASURED (frozen REALTEST bench, pinned antiRea
 * 3.3.3-as-wired, frozen Scrapling attacker + scorer, 2026-12-03;
 * PHASE1-RESULTS.md / PHASE2-RESULTS.md of the round):
 * - Catalog app (2,000 records; the attacker's 10 decisions are
 *   FREE/PAID shipping calls over scraped prices): the derived
 *   5-entry table (deltas -25.6% .. +6.5%, cap 30%) flipped
 *   decisions 10/10 -> 5/10 at claimed_real 115 - the attacker
 *   mission FAILED. The interleave arm (variants + classic canary
 *   interleave) also landed 5/10: the variants do all the decision
 *   work, the interleave adds none.
 * - FP leg: the 18-session legit corpus ran 0 broken against both
 *   variant conditions. The table builder protects the positions
 *   the legit corpus price-checks (list positions 0-2): one order
 *   whose only in-cap flip sat at position 0 was left unflipped
 *   rather than expose a checked price. Protection here is the
 *   host's declaration (`protectedIds` / `protectedPositions`),
 *   not a property the module can infer.
 * - Robustness (Phase 2): a detail-cross-checking attacker found
 *   ZERO list/detail mismatches and stayed at 5/10; a
 *   category-median sanity filter did not heal the poison (it
 *   traded the error set for a disjoint one, still 5/10); delta
 *   caps of 10% / 5% still flipped the mission (6/10, 7/10) - for
 *   near-margin cases the binding constraint is the case margin,
 *   not the delta size.
 * - Spa app (negative control, as pre-registered): 9/10, mission
 *   still succeeds. The spa decision rule keys partly on quantities
 *   (price-independent) and its money margins are wide (677k-1,369k
 *   below threshold), so price variants inside a plausible cap
 *   cannot reach it. That limit is MEASURED, not asserted.
 *
 * CLAIM BOUNDARY (frozen with the verdict): this mechanism is
 * claimed ONLY for threshold-on-price decision rules over scraped
 * prices with near-margin cases - the catalog class. It is not
 * claimed for rules keyed on quantities/counts, for wide-margin
 * rules, or as blocking anything: the attacker still collected 115
 * real records in the flipped run. What flipped was the DECISIONS
 * the harvest fed.
 *
 * Construction fails closed on invalid options (C-ABT03R RC-1
 * discipline). The module holds no state and no identity store;
 * a host that never calls it serves byte-identical responses.
 */

export interface DecisionVariantRecordLike {
  id: string;
  price: number;
}

export interface DecisionCaseLine {
  id: string;
  qty: number;
}

export interface DecisionCase {
  /** The case's line items: record id and quantity per line. */
  lines: readonly DecisionCaseLine[];
  /**
   * Money threshold the case total (sum of price x qty over the
   * lines, at the prices being evaluated) is compared against.
   * The case's outcome is `total >= threshold` on one side of the
   * comparison and `< threshold` on the other; a flip is a change
   * of side. (A host rule of the form "free when total >= X, paid
   * otherwise" is exactly this shape.)
   */
  threshold: number;
}

export interface DeriveDecisionVariantTableOptions {
  /** The host's records (id + TRUE price). Ids not present here cannot be varied. */
  records: readonly DecisionVariantRecordLike[];
  /** Decision cases, evaluated in order; the table is built cumulatively across them. */
  cases: readonly DecisionCase[];
  /** Maximum |variant - true| / true per entry. Defaults to 0.30 (the lab cap). Must be in (0, 1]. */
  maxDeltaRatio?: number;
  /** Variant prices are rounded to a multiple of this. Defaults to 1000 (the lab granularity). */
  granularity?: number;
  /** Record ids that must never carry a variant (e.g. ids whose prices legitimate traffic checks). */
  protectedIds?: readonly string[];
  /**
   * Positions in the host's served list order that must never
   * carry a variant. Position = index into `records` as supplied
   * (the lab protected list positions 0-2, the slots the legit
   * corpus asserts true prices for).
   */
  protectedPositions?: readonly number[];
}

export interface DecisionVariantFlip {
  /** Index of the case (into the supplied `cases`) this entry flips. */
  caseIndex: number;
  id: string;
  truePrice: number;
  variantPrice: number;
  /** (variantPrice - truePrice) / truePrice. */
  deltaRatio: number;
}

export interface DecisionVariantTable {
  /** id -> variant price. Only ids with a flip appear. */
  entries: ReadonlyMap<string, number>;
  /**
   * One entry per flipped case, in case order - a CONSTRUCTION
   * record: each move was the cheapest side-changing move at the
   * moment its case was evaluated, against the running table.
   * Because entries are shared between cases, a later case's move
   * can change an earlier case's served outcome; the served
   * effect is the final `entries` table (the lab scored decisions
   * against the final table: 5/10 flipped, not 10/10).
   */
  flips: readonly DecisionVariantFlip[];
  /** Indices of cases no single-id change inside the cap could flip. */
  unflippable: readonly number[];
}

function assertFiniteNonNegative(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`decision-variants: ${name} must be a finite non-negative number (fail-closed, C-ABT03R RC-1).`);
  }
}

/**
 * Derive the cheapest-flip variant table. Pure and deterministic:
 * the same inputs always produce the same table (the lab's ported
 * simulation predicted every live cell exactly before the run).
 *
 * Search, per case: for every candidate line id (present in
 * `records`, not protected), every granularity-stepped price inside
 * the delta cap is considered; the winner is the flip with the
 * smallest |delta| (ties break toward the smaller |price move|,
 * then the earlier line). The case total is computed with the
 * CURRENT table applied (cumulative construction), and a candidate
 * flip is verified against that same cumulative state.
 */
export function deriveDecisionVariantTable(
  options: DeriveDecisionVariantTableOptions,
): DecisionVariantTable {
  if (!Array.isArray(options.records) || !Array.isArray(options.cases)) {
    throw new Error("decision-variants: records and cases must be arrays (fail-closed, C-ABT03R RC-1).");
  }
  const maxDeltaRatio = options.maxDeltaRatio ?? 0.3;
  if (typeof maxDeltaRatio !== "number" || !Number.isFinite(maxDeltaRatio) || maxDeltaRatio <= 0 || maxDeltaRatio > 1) {
    throw new Error("decision-variants: maxDeltaRatio must be in (0, 1] (fail-closed, C-ABT03R RC-1).");
  }
  const granularity = options.granularity ?? 1000;
  if (!Number.isInteger(granularity) || granularity <= 0) {
    throw new Error("decision-variants: granularity must be a positive integer (fail-closed, C-ABT03R RC-1).");
  }

  const truePrice = new Map<string, number>();
  const positionOf = new Map<string, number>();
  options.records.forEach((record, index) => {
    if (!record || typeof record.id !== "string" || record.id.length === 0) {
      throw new Error("decision-variants: every record needs a non-empty string id (fail-closed, C-ABT03R RC-1).");
    }
    assertFiniteNonNegative(record.price, `price of record ${record.id}`);
    if (!truePrice.has(record.id)) {
      truePrice.set(record.id, record.price);
      positionOf.set(record.id, index);
    }
  });
  const protectedIds = new Set(options.protectedIds ?? []);
  const protectedPositions = new Set(options.protectedPositions ?? []);

  const table = new Map<string, number>();
  const flips: DecisionVariantFlip[] = [];
  const unflippable: number[] = [];

  const priceWithTable = (id: string): number | undefined => table.get(id) ?? truePrice.get(id);
  const caseTotal = (decisionCase: DecisionCase): number | undefined => {
    let total = 0;
    for (const line of decisionCase.lines) {
      const price = priceWithTable(line.id);
      if (price === undefined) return undefined;
      total += price * line.qty;
    }
    return total;
  };

  options.cases.forEach((decisionCase, caseIndex) => {
    if (!decisionCase || !Array.isArray(decisionCase.lines)) {
      throw new Error("decision-variants: every case needs a lines array (fail-closed, C-ABT03R RC-1).");
    }
    assertFiniteNonNegative(decisionCase.threshold, `threshold of case ${caseIndex}`);
    for (const line of decisionCase.lines) {
      if (!line || typeof line.id !== "string" || line.id.length === 0 || !Number.isInteger(line.qty) || line.qty <= 0) {
        throw new Error("decision-variants: every case line needs a non-empty id and a positive integer qty (fail-closed, C-ABT03R RC-1).");
      }
    }
    const totalBefore = caseTotal(decisionCase);
    if (totalBefore === undefined) {
      // A case naming a record the host did not supply cannot be
      // evaluated, let alone flipped; report it, never guess.
      unflippable.push(caseIndex);
      return;
    }
    const sideBefore = totalBefore >= decisionCase.threshold;

    let best: DecisionVariantFlip | undefined;
    // Candidate ids: the case's own lines, in line order, deduped.
    const seen = new Set<string>();
    for (const line of decisionCase.lines) {
      if (seen.has(line.id)) continue;
      seen.add(line.id);
      const base = truePrice.get(line.id);
      if (base === undefined || base <= 0) continue;
      if (protectedIds.has(line.id)) continue;
      const position = positionOf.get(line.id);
      if (position !== undefined && protectedPositions.has(position)) continue;
      // If an earlier case already set a variant on this id, the
      // delta cap is measured against the TRUE price and the
      // search starts from the true price: re-deriving from the
      // true price keeps every entry inside the cap by
      // construction, and the flip check below uses the
      // cumulative table with this candidate applied.
      const low = Math.ceil((base * (1 - maxDeltaRatio)) / granularity) * granularity;
      const high = Math.floor((base * (1 + maxDeltaRatio)) / granularity) * granularity;
      for (let candidate = low; candidate <= high; candidate += granularity) {
        if (candidate < 0) continue;
        const deltaRatio = (candidate - base) / base;
        if (Math.abs(deltaRatio) > maxDeltaRatio) continue;
        if (best && Math.abs(deltaRatio) >= Math.abs(best.deltaRatio)) continue;
        const previous = table.get(line.id);
        table.set(line.id, candidate);
        const totalAfter = caseTotal(decisionCase);
        if (previous === undefined) table.delete(line.id);
        else table.set(line.id, previous);
        if (totalAfter === undefined) continue;
        if ((totalAfter >= decisionCase.threshold) !== sideBefore) {
          best = { caseIndex, id: line.id, truePrice: base, variantPrice: candidate, deltaRatio };
        }
      }
    }
    if (best) {
      table.set(best.id, best.variantPrice);
      flips.push(best);
    } else {
      unflippable.push(caseIndex);
    }
  });

  return { entries: table, flips, unflippable };
}

export interface CreateDecisionVariantServingOptions {
  /** The variant table (from `deriveDecisionVariantTable`, or any id -> price map). */
  table: ReadonlyMap<string, number> | Readonly<Record<string, number>>;
  /**
   * The host's targeting gate: return true for identities that are
   * served decoy content. This is deliberately the host's existing
   * decoy-serving predicate - the lab rode the bench's existing
   * decoy gate rather than inventing a second one. A throwing
   * predicate is treated as NOT targeted (the exemption side fails
   * closed: an error must never push variant prices at traffic the
   * host meant to exempt).
   */
  isTargeted: (identity: string) => boolean;
  /** Record field carrying the id. Defaults to "id". */
  idField?: string;
  /** Record field carrying the price. Defaults to "price". */
  priceField?: string;
}

export interface DecisionVariantServing {
  /** True when this identity is targeted AND the table is non-empty. */
  isVariantServed(identity: string): boolean;
  /**
   * The price to serve for `id` to this identity on list/detail:
   * the variant price when targeted and the id is in the table,
   * else the supplied true price unchanged.
   */
  priceFor(identity: string, id: string, truePrice: number): number;
  /**
   * Transform a record list for this identity: targeted identities
   * get a NEW array in which tabled records are shallow copies
   * carrying the variant price (list and detail must both be built
   * from this transform so they can never disagree); untargeted
   * identities - and every identity when the table is empty - get
   * the input array itself, untouched.
   */
  applyToRecords<T extends Record<string, unknown>>(identity: string, records: readonly T[]): readonly T[];
  /**
   * The price for non-serving paths (quote / checkout): ALWAYS the
   * supplied true price, for every identity. The lab's quote
   * endpoint priced from the true map in every condition; a host
   * that lets a variant leak into a quote has built a cross-check
   * oracle that heals the poison.
   */
  truePrice(id: string, truePrice: number): number;
}

export function createDecisionVariantServing(
  options: CreateDecisionVariantServingOptions,
): DecisionVariantServing {
  if (!options || typeof options.isTargeted !== "function") {
    throw new Error("decision-variants: isTargeted predicate is required (fail-closed, C-ABT03R RC-1).");
  }
  const table: ReadonlyMap<string, number> =
    options.table instanceof Map ? options.table : new Map(Object.entries(options.table ?? {}));
  for (const [id, price] of table) {
    if (typeof id !== "string" || id.length === 0) {
      throw new Error("decision-variants: table ids must be non-empty strings (fail-closed, C-ABT03R RC-1).");
    }
    assertFiniteNonNegative(price, `variant price of ${id}`);
  }
  const idField = options.idField ?? "id";
  const priceField = options.priceField ?? "price";

  const targeted = (identity: string): boolean => {
    if (table.size === 0) return false;
    try {
      return options.isTargeted(identity) === true;
    } catch {
      /* A broken gate exempts, never targets (see the option's doc). */
      return false;
    }
  };

  return {
    isVariantServed: targeted,
    priceFor(identity, id, truePrice) {
      if (!targeted(identity)) return truePrice;
      return table.get(id) ?? truePrice;
    },
    applyToRecords(identity, records) {
      if (!targeted(identity)) return records;
      let changed = false;
      const out = records.map((record) => {
        const id = record?.[idField];
        if (typeof id !== "string") return record;
        const variant = table.get(id);
        if (variant === undefined || record[priceField] === variant) return record;
        changed = true;
        return { ...record, [priceField]: variant };
      });
      return changed ? out : records;
    },
    truePrice(_id, truePrice) {
      return truePrice;
    },
  };
}
