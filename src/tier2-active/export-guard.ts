/**
 * Export scope guard (P0 control).
 *
 * Rate-limiting an export endpoint does not protect the dataset when ONE
 * call returns all of it: in the reconstruction-study lab, a 3-per-minute
 * export cap still leaked 100% of a 10,000-record dataset on call #1,
 * because the budget being limited was requests, not rows. This guard
 * limits the ROWS: an export whose estimated row count exceeds
 * `maxRowsPerExport` is rejected with `422 export_scope_too_broad` before
 * the handler runs, so the single-call dump stops existing.
 *
 * The wirings that make it real are the host's responsibility (see
 * docs/LIMITATIONS.md):
 *
 * - `estimateRows(req)` tells the guard how many rows the requested export
 *   would produce (for example by running the host's own COUNT query). As a
 *   fallback the guard reads a numeric `antireaExportRows` property an
 *   earlier host middleware stamped on the request. With no estimate the
 *   guard cannot judge scope: it still enforces `requireFilterParams`, but
 *   the row cap and the flat budget charge are skipped - wire an estimate.
 * - Budget pricing, when a `recordBudget` is supplied, comes in two forms:
 *   - Per-record (preferred): if the host also supplies `extractRecordIds`,
 *     the middleware wraps the export response and prices the ids it
 *     actually contained through the budget's per-record state machine
 *     (`consumeExported`): a record already viewed costs 1 more, an unseen
 *     record costs 2, a re-export costs 0. A record's all-in price is its
 *     highest state - it is never charged the full view price AND the full
 *     export price. Pre-flight, this path only gates an identity already
 *     at its cap; the exact charge lands with the response. Because that
 *     left a parallel-burst hole (F-03), the middleware additionally
 *     RESERVES the worst-case price of the estimate (2 x estimated rows)
 *     before the handler runs and releases it when the response settles,
 *     so concurrent exports cannot jointly overshoot the cap; the
 *     reservation is worst-case, so an export whose worst case alone
 *     exceeds the identity's remaining budget is refused even though
 *     its exact per-record price might have fit. A response body the
 *     extractor cannot price - a non-JSON body such as CSV, or a
 *     streamed body (F-04) - is NOT free: it is charged the flat
 *     estimate price (`budgetMultiplier` x estimated rows), or
 *     `unpricedBodyFloorUnits` when no estimate was wired.
 *   - Flat (cruder): with only a row estimate, an allowed export burns the
 *     budget at `budgetMultiplier` x rows up front, and an export the
 *     budget cannot afford is rejected with `429 record_budget_exceeded`.
 *     This path cannot see that exported rows were already viewed, so it
 *     overcharges exactly the records the per-record path prices fairly.
 * - Identity: when a `recordBudget` is wired but NO identity can be
 *   resolved for the request (no account, no API key and no determinable
 *   IP), the export is NOT exempt (F-14 - a NEW fix in this tree, not a
 *   port: the hole was still open in 2.6.3). Every budget effect -
 *   the rejection floor, the flat charge, the per-record gate and the
 *   middleware's pricing/reservation - is applied to a single shared
 *   `unknown:unresolved` bucket, the quota guard's precedent for the
 *   same situation. Set `allowUnresolvedIdentity: true` only to restore
 *   the legacy behavior of leaving such exports unbudgeted.
 * - Zero-cost oracles are priced too: a 422 rejection (unfiltered or
 *   over-scope) charges the identity `rejectionFloorUnits` (default 1)
 *   when a budget is attached, so probing the guard's boundaries is not
 *   free. And every response carries `Cache-Control: private, no-store`
 *   (option `noStore`) so a cached export response can never bypass
 *   accounting.
 * - Pre-flight reservation (opt-in, `preflightReservation`, the
 *   banked component of C-DISCOVERY-LEDGER, measured 2026-12-03):
 *   the per-record path above prices AFTER the response, so without
 *   a hold a single export can serve past the ceiling before any
 *   accounting lands (the bench's R3 shape: one export request
 *   drained a whole 2,000-record dataset against a 2,000 budget -
 *   and against a smaller budget the records are still SERVED, the
 *   excess is only recorded). The Express middleware's F-03 hold
 *   covers one wiring shape only (per-record path, estimate wired).
 *   With `preflightReservation: true`, `checkRequest` itself takes
 *   the hold BEFORE returning an allowed result - 2 x estimated
 *   rows when an estimate exists (the F-03 worst-case convention),
 *   or the identity's whole remaining budget when none does - and
 *   an export whose hold does not fit is rejected with 429 before
 *   the handler runs. On the SPA bench twin the reservation denied
 *   5/5 rotating export calls with 0 records served and legit
 *   traffic untouched. The hold is released by the middleware at
 *   settle, or by the host via `releasePreflight(result)` when it
 *   uses `checkRequest` directly; it is NOT a charge - the actual
 *   per-record price still lands through the normal settle path.
 *   Default off: with the option unset, every path behaves exactly
 *   as before.
 *
 * Normal users exporting a filtered report (the legitimate use) stay far
 * below the cap; the cap only bites on unfiltered, dataset-scale pulls.
 *
 * AC-02 export-axis attribution (opt-in, PASS-LAB): the lab measured
 * both axes of a quota-bounded session exactly - the served axis
 * (distinct served 20 / 120 / 60 on fresh sessions at quotas
 * 20 / 120 / 60) and the retained axis (all 15 captures of served
 * pages attributable to the axis that served them, zero leakage: no
 * capture held a token the server did not serve to that session).
 * A capture of a 429-rejected export is attributable-with-0: it
 * names its own URL and holds 0 tokens. The `attribution` option
 * adds that attribution shape to guard results, and
 * `createExportAxisAttributor` is the standalone tracker a host
 * uses to record which axis (list / detail / export) served which
 * records and to attribute a later capture to its serving axis.
 */

import type { QuotaExpressNext, QuotaExpressResponse, QuotaRequestLike } from "./quota-guard";
import {
  resolveRecordBudgetIdentityKey,
  type RecordBudget,
  type RecordBudgetIdentityOptions,
} from "./record-budget";

export interface ExportGuardOptions extends RecordBudgetIdentityOptions {
  /** Maximum rows a single export call may return. Required. */
  maxRowsPerExport: number;
  /**
   * Query parameters of which at least one must be present (non-empty) for
   * an export to be allowed at all - an unfiltered export is a dump.
   * Rejected with `422 export_filter_required` when none is present.
   */
  requireFilterParams?: readonly string[];
  /**
   * LAB-B export entitlement gate (anti-Scrapling panel, PASS-lab
   * 29/11/2026): when supplied, this host predicate is consulted FIRST,
   * before the filter floor, scope cap and budget pricing. A request it
   * does not entitle is rejected with `403 entitlement_required` and no
   * rows are served. The predicate decides WHO may export at all (a
   * grant a guest cannot mint); it is deliberately separate from the
   * row/budget logic below, which only meters entitled exports.
   * A predicate that throws fails CLOSED (treated as not entitled):
   * the predicate guards access, so the safe side of an error is
   * denial. When the option is absent the guard behaves exactly as
   * before (no entitlement leg). Measured scope of the lab PASS: an
   * always-deny entitlement check yielded 0 records to an unauthorised
   * export client, including across IP rotation, with list/detail
   * traffic unaffected; entitled-principal behaviour was NOT measured
   * (the bench had no entitled principal), and the gate closes only
   * the export route - it does not stop a list-route scraper.
   */
  resolveEntitlement?: (req: QuotaRequestLike) => boolean | Promise<boolean>;
  /** Budget cost multiplier applied to exported rows on the flat (estimate-only) pricing path. Defaults to 2. */
  budgetMultiplier?: number;
  /** Shared record budget (from `createRecordBudget`) that allowed exports are charged against. */
  recordBudget?: RecordBudget;
  /**
   * When a `recordBudget` is wired but the request's identity cannot be
   * resolved at all (no account, no API key, no determinable IP), the
   * default (`false`) charges the export against a single shared
   * `unknown:unresolved` budget bucket, so an unresolvable export is
   * never silently exempt (F-14; the quota guard's precedent). Set to
   * `true` only to restore the legacy behavior of skipping budget
   * enforcement for such requests.
   */
  allowUnresolvedIdentity?: boolean;
  /**
   * Estimate how many rows this export request would produce. May be async
   * (a COUNT query). Return `undefined` when the host cannot estimate.
   */
  estimateRows?: (req: QuotaRequestLike) => number | undefined | Promise<number | undefined>;
  /**
   * Extract the record ids an export response body actually contained.
   * When supplied (with `recordBudget`), the middleware prices the export
   * per-record via the budget's state machine instead of the flat
   * multiplier. A body that yields no ids because it is not JSON-shaped
   * (CSV, plain text, streamed) falls back to the flat estimate price -
   * it is never free (F-04). Errors thrown here are swallowed by the
   * middleware.
   */
  extractRecordIds?: (body: unknown, req: QuotaRequestLike) => readonly string[] | undefined | null;
  /**
   * Budget units charged to the identity when the guard rejects with 422
   * (filter floor or scope cap) and a record budget is attached. Defaults
   * to 1; set 0 to disable.
   */
  rejectionFloorUnits?: number;
  /**
   * Budget units charged when an export response body cannot be priced
   * per-record (a non-JSON body such as CSV, or a streamed body - F-04)
   * AND no row estimate is available to price it by. When an estimate
   * IS available, such a body is charged the flat estimate price
   * (`budgetMultiplier` x estimated rows) instead. Defaults to 1; set
   * 0 to disable.
   */
  unpricedBodyFloorUnits?: number;
  /**
   * Pre-flight reservation (opt-in, default false): when true and a
   * `recordBudget` is wired, `checkRequest` reserves budget units
   * BEFORE returning an allowed result on the paths that otherwise
   * price after the response (the per-record path, and the
   * no-estimate/no-extractor path) - 2 x estimated rows when an
   * estimate exists, else the identity's whole remaining budget -
   * and rejects with 429 `record_budget_exceeded` when the hold
   * does not fit, so one export request cannot drain past the
   * ceiling before accounting lands. The allowed result carries
   * `preflightReservationUnits`; the Express middleware releases
   * the hold when the response settles, and a host calling
   * `checkRequest` directly must call `releasePreflight(result)`
   * after the export settles (idempotent). The flat
   * estimate-charged-up-front path already pays before serving
   * and takes no hold. Measured on the SPA bench twin
   * (C-DISCOVERY-LEDGER T1): 5/5 rotating export calls denied, 0
   * records served, legit sessions untouched. When false or
   * absent, behaviour is exactly as before on every path.
   */
  preflightReservation?: boolean;
  /**
   * Add `Cache-Control: private, no-store` to every guard response
   * (rejections and allowed pass-throughs alike), so budget-metered export
   * responses are never served from cache. Defaults to true.
   */
  noStore?: boolean;
  /** Structured operator event sink for rejections. Errors thrown here are swallowed. */
  onRejected?: (event: ExportGuardRejection) => Promise<void> | void;
  /**
   * AC-02 opt-in: when true, every guard result carries an
   * `attribution` field naming the export axis, how many distinct
   * records this call served (the estimate, or 0 on a rejection),
   * and whether the call is attributable-with-0. Defaults to false.
   */
  attribution?: boolean;
}

/** The serving axis a record arrived through (AC-02). */
export type ExportAxis = "list" | "detail" | "export";

export interface ExportAxisAttribution {
  axis: ExportAxis;
  /** Distinct records this call served (0 on a rejection). */
  servedDistinct: number;
  /** The call or capture can be attributed to its serving axis. */
  attributable: boolean;
  /** True when attribution holds with exactly 0 records (the 429-export shape). */
  attributableWithZero: boolean;
}

export interface CaptureAttribution {
  attributable: boolean;
  /** The single axis that served every matched record, when there is one. */
  axis?: ExportAxis;
  /** Every axis that served a matched record. */
  axes: ExportAxis[];
  matchedRecords: number;
  /** Records in the capture that no axis served to this identity (leakage if > 0). */
  leakedRecords: number;
  attributableWithZero: boolean;
}

export interface ExportAxisAttributor {
  /** Record that `axis` served these records to `identity`. Returns the identity's distinct served count. */
  recordServe(identity: string, axis: ExportAxis, recordIds: readonly string[]): { distinctServed: number };
  /** Distinct records served to `identity`, optionally restricted to one axis. */
  distinctServed(identity: string, axis?: ExportAxis): number;
  /**
   * Attribute a capture (the record ids it holds) for `identity`:
   * attributable when every held record was served to that identity
   * (zero leakage). An empty capture is attributable-with-0, the
   * 429-export shape, and takes its axis from `axisHint`.
   */
  attributeCapture(identity: string, recordIds: readonly string[], axisHint?: ExportAxis): CaptureAttribution;
  /** Forget one identity, or all when called with no argument. */
  reset(identity?: string): void;
}

/**
 * AC-02 standalone tracker. First-serve wins: a record keeps the
 * axis that first served it to the identity, so a capture of a
 * served page attributes to that page's axis even if the record
 * was later also exported.
 */
export function createExportAxisAttributor(): ExportAxisAttributor {
  const served = new Map<string, Map<string, ExportAxis>>();
  return {
    recordServe(identity, axis, recordIds) {
      let per = served.get(identity);
      if (!per) {
        per = new Map();
        served.set(identity, per);
      }
      for (const id of recordIds) {
        if (typeof id === "string" && id.length > 0 && !per.has(id)) per.set(id, axis);
      }
      return { distinctServed: per.size };
    },
    distinctServed(identity, axis) {
      const per = served.get(identity);
      if (!per) return 0;
      if (!axis) return per.size;
      let n = 0;
      for (const a of per.values()) if (a === axis) n++;
      return n;
    },
    attributeCapture(identity, recordIds, axisHint) {
      const ids = (recordIds ?? []).filter(id => typeof id === "string" && id.length > 0);
      if (ids.length === 0) {
        return {
          attributable: true,
          ...(axisHint ? { axis: axisHint } : {}),
          axes: axisHint ? [axisHint] : [],
          matchedRecords: 0,
          leakedRecords: 0,
          attributableWithZero: true,
        };
      }
      const per = served.get(identity);
      const axes: ExportAxis[] = [];
      let matched = 0;
      let leaked = 0;
      for (const id of ids) {
        const axis = per?.get(id);
        if (axis === undefined) leaked++;
        else {
          matched++;
          if (!axes.includes(axis)) axes.push(axis);
        }
      }
      return {
        attributable: leaked === 0,
        ...(axes.length === 1 ? { axis: axes[0] as ExportAxis } : {}),
        axes,
        matchedRecords: matched,
        leakedRecords: leaked,
        attributableWithZero: false,
      };
    },
    reset(identity) {
      if (identity === undefined) served.clear();
      else served.delete(identity);
    },
  };
}

export type ExportGuardRejectionKind =
  | "entitlement_required"
  | "export_scope_too_broad"
  | "export_filter_required"
  | "record_budget_exceeded";

export interface ExportGuardRejection {
  kind: ExportGuardRejectionKind;
  identityKey?: string;
  estimatedRows?: number;
  maxRowsPerExport: number;
  /** ISO-8601 timestamp. */
  timestamp: string;
}

export interface ExportGuardResult {
  allowed: boolean;
  /** HTTP status to return: 200 when allowed, 403 for entitlement rejections, 422 for scope/filter rejections, 429 for budget rejections. */
  status: number;
  headers: Record<string, string>;
  body?: Record<string, unknown>;
  /** The row estimate the decision was based on, when one was available. */
  estimatedRows?: number;
  /** Budget identity key the export was charged to, when a budget is wired. */
  identityKey?: string;
  /**
   * Budget units held by the pre-flight reservation
   * (`preflightReservation` option) on an allowed result. The hold
   * is not a charge; release it with `releasePreflight` once the
   * export settles (the Express middleware does this itself).
   */
  preflightReservationUnits?: number;
  /** AC-02 attribution, present only when the `attribution` option is enabled. */
  attribution?: ExportAxisAttribution;
}

export interface ExportGuard {
  checkRequest(req: QuotaRequestLike): Promise<ExportGuardResult>;
  /**
   * Release the pre-flight reservation held on an allowed result.
   * Idempotent per result object, and a no-op for results that
   * carry no hold.
   */
  releasePreflight(result: ExportGuardResult): void;
  readonly maxRowsPerExport: number;
}

type ExportRequestLike = QuotaRequestLike & { antireaExportRows?: unknown };

/**
 * Budget bucket for exports whose identity cannot be resolved at all
 * when a budget is wired (F-14) - the same key the quota guard counts
 * unresolvable requests against. It deliberately does NOT start with
 * `ip:`, so it lives in the record budget's main (account) pool.
 */
const UNRESOLVED_BUDGET_IDENTITY_KEY = "unknown:unresolved";

export function createExportGuard(options: ExportGuardOptions): ExportGuard {
  const maxRows = Math.max(1, Math.floor(options.maxRowsPerExport) || 1);
  const multiplier = Math.max(0, options.budgetMultiplier ?? 2);
  const rejectionFloor = Math.max(0, Math.floor(options.rejectionFloorUnits ?? 1) || 0);
  const requiredFilters = (options.requireFilterParams ?? []).filter(
    (name): name is string => typeof name === "string" && name.length > 0,
  );

  const baseHeaders = (): Record<string, string> => ({
    "X-Export-Max-Rows": String(maxRows),
    ...(options.noStore !== false ? { "Cache-Control": "private, no-store" } : {}),
  });

  const attributionFor = (servedDistinct: number): { attribution?: ExportAxisAttribution } =>
    options.attribution
      ? {
          attribution: {
            axis: "export",
            servedDistinct,
            attributable: true,
            attributableWithZero: servedDistinct === 0,
          },
        }
      : {};

  const emit = async (rejection: ExportGuardRejection): Promise<void> => {
    if (!options.onRejected) return;
    try {
      await options.onRejected(rejection);
    } catch {
      /* Operator logging must never break request handling. */
    }
  };

  const checkRequest = async (rawReq: QuotaRequestLike): Promise<ExportGuardResult> => {
    const req = rawReq as ExportRequestLike;

    // Budget identity, resolved once up front: 422 rejections charge the
    // rejection floor against it, and step 4 prices against it.
    let identityKey: string | undefined;
    if (options.recordBudget) {
      identityKey = await resolveRecordBudgetIdentityKey(req, options);
      if (!identityKey && options.allowUnresolvedIdentity !== true) {
        // F-14: a wired budget with no resolvable identity must not be
        // a silent fail-open (pre-fix, every budget effect below was
        // skipped and the export ran unaccounted). Count it against
        // the shared unknown bucket instead, mirroring the quota
        // guard; the legacy skip remains only as an explicit opt-in.
        identityKey = UNRESOLVED_BUDGET_IDENTITY_KEY;
      }
    }

    const reject = async (
      kind: ExportGuardRejectionKind,
      status: number,
      body: Record<string, unknown>,
      context: { estimatedRows?: number },
    ): Promise<ExportGuardResult> => {
      await emit({
        kind,
        ...(identityKey ? { identityKey } : {}),
        ...(context.estimatedRows !== undefined ? { estimatedRows: context.estimatedRows } : {}),
        maxRowsPerExport: maxRows,
        timestamp: new Date().toISOString(),
      });
      if (status === 422 && options.recordBudget && identityKey && rejectionFloor > 0) {
        // Probing the guard is not a free oracle: price the rejection.
        try {
          options.recordBudget.charge(identityKey, rejectionFloor);
        } catch {
          /* Accounting must never break request handling. */
        }
      }
      return {
        allowed: false,
        status,
        headers: baseHeaders(),
        body,
        ...(context.estimatedRows !== undefined ? { estimatedRows: context.estimatedRows } : {}),
        ...(identityKey ? { identityKey } : {}),
        ...(options.attribution
          ? {
              attribution: {
                axis: "export" as const,
                servedDistinct: 0,
                attributable: true,
                attributableWithZero: true,
              },
            }
          : {}),
      };
    };

    // 0. LAB-B entitlement gate: who may export at all, decided before
    // any metering. A throwing predicate fails closed (see the option's
    // doc): an entitlement check that errors must not become an
    // entitlement grant.
    if (options.resolveEntitlement) {
      let entitled = false;
      try {
        entitled = (await options.resolveEntitlement(req)) === true;
      } catch {
        entitled = false;
      }
      if (!entitled) {
        return reject(
          "entitlement_required",
          403,
          {
            error: "entitlement_required",
            message: "This principal does not hold an export entitlement.",
          },
          {},
        );
      }
    }

    // 1. Filter floor: an export naming no narrowing filter is a dump.
    if (requiredFilters.length > 0) {
      let params = new URLSearchParams();
      try {
        params = new URL(req.url, "http://export.invalid").searchParams;
      } catch {
        params = new URLSearchParams();
      }
      const hasFilter = requiredFilters.some(name => {
        const value = params.get(name);
        return value !== null && value.trim() !== "";
      });
      if (!hasFilter) {
        return reject(
          "export_filter_required",
          422,
          {
            error: "export_filter_required",
            message: `Exports must narrow scope with at least one of: ${requiredFilters.join(", ")}.`,
            requireFilterParams: [...requiredFilters],
          },
          {},
        );
      }
    }

    // 2. Row estimate: host callback first, then a host-stamped property.
    let estimatedRows: number | undefined;
    if (options.estimateRows) {
      const value = await options.estimateRows(req);
      if (typeof value === "number" && Number.isFinite(value)) estimatedRows = Math.max(0, Math.floor(value));
    }
    if (estimatedRows === undefined && typeof req.antireaExportRows === "number" && Number.isFinite(req.antireaExportRows)) {
      estimatedRows = Math.max(0, Math.floor(req.antireaExportRows));
    }

    // 3. Scope cap: the single-call dump stops existing.
    if (estimatedRows !== undefined && estimatedRows > maxRows) {
      return reject(
        "export_scope_too_broad",
        422,
        {
          error: "export_scope_too_broad",
          message: `Export would return about ${estimatedRows} rows; the per-export maximum is ${maxRows}. Narrow the filter and export in slices.`,
          maxRowsPerExport: maxRows,
          estimatedRows,
        },
        { estimatedRows },
      );
    }

    // 4. Budget pricing.
    if (options.recordBudget && identityKey) {
      if (options.extractRecordIds) {
        // Per-record path: exact pricing happens in the middleware's
        // response wrap via consumeExported; pre-flight only refuses an
        // identity that is already at its cap. (The middleware adds a
        // worst-case reservation on top of this gate - see F-03 in the
        // header - so parallel exports cannot burst past the cap
        // between this check and the response.)
        const verdict = options.recordBudget.check(identityKey, 1);
        if (!verdict.allowed) {
          return reject(
            "record_budget_exceeded",
            429,
            {
              error: "record_budget_exceeded",
              message:
                "This identity has received its distinct-record budget for the current window; " +
                "narrow the export or retry after the window resets.",
              used: verdict.used,
              limit: verdict.limit,
            },
            { estimatedRows },
          );
        }
        // Pre-flight reservation (opt-in): take the hold HERE, in
        // the framework-agnostic core, so a host gating on
        // checkRequest directly gets the same reserve-before-serve
        // discipline the middleware's F-03 hold gives the Express
        // wiring - including when no row estimate exists, where
        // F-03 cannot size a hold at all.
        let preflightReservationUnits: number | undefined;
        if (options.preflightReservation) {
          const hold =
            estimatedRows !== undefined && estimatedRows > 0 ? estimatedRows * 2 : verdict.remaining;
          if (hold > 0) {
            if (!options.recordBudget.reserve(identityKey, hold)) {
              const after = options.recordBudget.check(identityKey, 1);
              return reject(
                "record_budget_exceeded",
                429,
                {
                  error: "record_budget_exceeded",
                  message:
                    "This identity has received its distinct-record budget for the current window; " +
                    "narrow the export or retry after the window resets.",
                  used: after.used,
                  limit: after.limit,
                },
                { estimatedRows },
              );
            }
            preflightReservationUnits = hold;
          }
        }
        return {
          allowed: true,
          status: 200,
          headers: {
            ...baseHeaders(),
            "X-RecordBudget-Limit": String(verdict.limit),
            "X-RecordBudget-Used": String(verdict.used),
            "X-RecordBudget-Remaining": String(verdict.remaining),
          },
          ...(estimatedRows !== undefined ? { estimatedRows } : {}),
          identityKey,
          ...(preflightReservationUnits !== undefined ? { preflightReservationUnits } : {}),
          ...attributionFor(estimatedRows ?? 0),
        };
      }
      if (estimatedRows !== undefined) {
        // Flat path: allowed exports pay multiplier x rows, up front.
        const cost = Math.ceil(estimatedRows * multiplier);
        const verdict = options.recordBudget.check(identityKey, cost);
        if (!verdict.allowed) {
          return reject(
            "record_budget_exceeded",
            429,
            {
              error: "record_budget_exceeded",
              message:
                "This identity has received its distinct-record budget for the current window; " +
                "narrow the export or retry after the window resets.",
              used: verdict.used,
              limit: verdict.limit,
            },
            { estimatedRows },
          );
        }
        options.recordBudget.charge(identityKey, cost);
        return {
          allowed: true,
          status: 200,
          headers: {
            ...baseHeaders(),
            "X-RecordBudget-Limit": String(verdict.limit),
            "X-RecordBudget-Used": String(verdict.used + cost),
            "X-RecordBudget-Remaining": String(Math.max(0, verdict.limit - verdict.used - cost)),
          },
          estimatedRows,
          identityKey,
          ...attributionFor(estimatedRows),
        };
      }
    }

    // Fall-through: allowed with no budget pricing on this path
    // (no budget wired, or no extractor and no estimate to price
    // by). With the pre-flight reservation opted in, an unpriced
    // path still takes the hold - an export nobody can size is
    // exactly the drain shape the reservation exists for.
    if (options.preflightReservation && options.recordBudget && identityKey) {
      const usageNow = options.recordBudget.usage(identityKey);
      const hold = usageNow.remaining;
      if (hold > 0) {
        if (!options.recordBudget.reserve(identityKey, hold)) {
          const after = options.recordBudget.check(identityKey, 1);
          return reject(
            "record_budget_exceeded",
            429,
            {
              error: "record_budget_exceeded",
              message:
                "This identity has received its distinct-record budget for the current window; " +
                "narrow the export or retry after the window resets.",
              used: after.used,
              limit: after.limit,
            },
            { estimatedRows },
          );
        }
        return {
          allowed: true,
          status: 200,
          headers: baseHeaders(),
          ...(estimatedRows !== undefined ? { estimatedRows } : {}),
          identityKey,
          preflightReservationUnits: hold,
          ...attributionFor(estimatedRows ?? 0),
        };
      }
    }

    return {
      allowed: true,
      status: 200,
      headers: baseHeaders(),
      ...(estimatedRows !== undefined ? { estimatedRows } : {}),
      ...attributionFor(estimatedRows ?? 0),
    };
  };

  const releasedPreflight = new WeakSet<object>();
  const releasePreflight = (result: ExportGuardResult): void => {
    if (!result || typeof result !== "object") return;
    if (releasedPreflight.has(result)) return;
    releasedPreflight.add(result);
    if (!options.recordBudget || !result.identityKey || !result.preflightReservationUnits) return;
    try {
      options.recordBudget.release(result.identityKey, result.preflightReservationUnits);
    } catch {
      /* Accounting must never break request handling. */
    }
  };

  return { checkRequest, releasePreflight, maxRowsPerExport: maxRows };
}

/** Minimal structural Express-style request for the export middleware. */
export type ExportGuardExpressRequest = QuotaRequestLike & { exportEstimate?: number };

const WRAPPED = Symbol("antirea.exportGuardWrapped");

/**
 * Express/Connect middleware: responds with the guard's rejection
 * (422/429 + JSON body) or calls `next()` for an allowed export. When the
 * guard is wired for per-record pricing (`recordBudget` +
 * `extractRecordIds`), the response is wrapped before `next()` so the ids
 * the export actually contained are priced via `consumeExported` as it
 * completes; the wrap covers `json`, `end` and streamed `write` chunks,
 * and non-JSON bodies fall back to the flat estimate price (F-04). On
 * the same path the middleware first reserves the estimate's worst-case
 * price (F-03) and releases it at settle; a handler that never settles
 * the response (no `json`/`end`) holds its reservation until the
 * budget window rolls, exactly like `reserveUnits` in the record
 * budget's own middleware.
 */
export function createExpressExportGuardMiddleware(options: ExportGuardOptions) {
  const guard = createExportGuard(options);
  return async function exportGuardMiddleware(
    req: ExportGuardExpressRequest,
    res: QuotaExpressResponse,
    next: QuotaExpressNext,
  ): Promise<void> {
    let result: ExportGuardResult;
    try {
      result = await guard.checkRequest(req);
    } catch (err) {
      next(err);
      return;
    }
    // F-03 pre-flight reservation (per-record path only): hold the
    // worst-case price of the estimate (2 units per estimated row -
    // the price of a row this identity has never seen) while the
    // export is in flight, so N parallel exports cannot each pass the
    // at-cap gate at used=0 and jointly blow the ceiling. The
    // reservation is released when the response settles (see the wrap
    // below). A failed reservation refuses exactly like the guard's
    // own budget gate.
    let reservedUnits = 0;
    if (
      result.allowed &&
      result.preflightReservationUnits === undefined &&
      options.recordBudget &&
      options.extractRecordIds &&
      result.identityKey &&
      result.estimatedRows !== undefined &&
      result.estimatedRows > 0
    ) {
      const worstCase = result.estimatedRows * 2;
      if (options.recordBudget.reserve(result.identityKey, worstCase)) {
        reservedUnits = worstCase;
      } else {
        const verdict = options.recordBudget.check(result.identityKey, 1);
        try {
          await options.onRejected?.({
            kind: "record_budget_exceeded",
            identityKey: result.identityKey,
            estimatedRows: result.estimatedRows,
            maxRowsPerExport: guard.maxRowsPerExport,
            timestamp: new Date().toISOString(),
          });
        } catch {
          /* Operator logging must never break request handling. */
        }
        result = {
          allowed: false,
          status: 429,
          headers: result.headers,
          body: {
            error: "record_budget_exceeded",
            message:
              "This identity has received its distinct-record budget for the current window; " +
              "narrow the export or retry after the window resets.",
            used: verdict.used,
            limit: verdict.limit,
          },
          estimatedRows: result.estimatedRows,
          identityKey: result.identityKey,
        };
      }
    }
    for (const [name, value] of Object.entries(result.headers)) {
      res.setHeader(name, value);
    }
    if (result.allowed) {
      if (result.estimatedRows !== undefined) req.exportEstimate = result.estimatedRows;
      if (options.recordBudget && options.extractRecordIds && result.identityKey) {
        const budget = options.recordBudget;
        const identityKey = result.identityKey;
        const multiplier = Math.max(0, options.budgetMultiplier ?? 2);
        const unpricedFloor = Math.max(0, Math.floor(options.unpricedBodyFloorUnits ?? 1) || 0);
        let accounted = false;
        // F-04: streamed bodies are priced too. `res.write` chunks are
        // accumulated (bounded at ~1M chars; beyond that the body is
        // simply remembered as unpriceable) and settled together with
        // the final `end()` body. Before this fix only `json()` and
        // `end(string)` were seen at all, so a CSV delivered by
        // `end(string)`, `send(string)` or `write`+`end()` cost 0.
        const streamedChunks: string[] = [];
        let streamedChars = 0;
        let streamTruncated = false;
        const noteChunk = (chunk: unknown): void => {
          try {
            const text =
              typeof chunk === "string"
                ? chunk
                : chunk instanceof Uint8Array
                  ? new TextDecoder().decode(chunk)
                  : undefined;
            if (text === undefined) return;
            if (streamedChars + text.length > 1_000_000) {
              streamTruncated = true;
              return;
            }
            streamedChunks.push(text);
            streamedChars += text.length;
          } catch {
            /* Chunk capture must never break the host response. */
          }
        };
        const settle = (rawBody: unknown): void => {
          if (accounted) return;
          accounted = true;
          try {
            let ids: readonly string[] | undefined | null;
            let unpriceable = streamTruncated;
            if (
              rawBody !== undefined &&
              rawBody !== null &&
              typeof rawBody === "object" &&
              !(rawBody instanceof Uint8Array)
            ) {
              ids = options.extractRecordIds?.(rawBody, req);
            } else {
              const tail =
                typeof rawBody === "string"
                  ? rawBody
                  : rawBody instanceof Uint8Array
                    ? new TextDecoder().decode(rawBody)
                    : "";
              const text = streamedChunks.join("") + tail;
              if (text.length > 0) {
                try {
                  ids = options.extractRecordIds?.(JSON.parse(text), req);
                } catch {
                  unpriceable = true;
                }
              }
            }
            if (ids && ids.length > 0) {
              budget.consumeExported(identityKey, ids);
            } else if (unpriceable) {
              // F-04: a body the per-record extractor cannot price
              // (CSV, plain text, streamed chunks) is charged the
              // flat estimate price - the same price the estimate-only
              // path would have charged for these rows - or the
              // configured floor when no estimate was wired.
              const est = result.estimatedRows;
              if (est !== undefined && est > 0) budget.charge(identityKey, Math.ceil(est * multiplier));
              else if (unpricedFloor > 0) budget.charge(identityKey, unpricedFloor);
            }
          } catch {
            /* Accounting must never break the host response. */
          } finally {
            // F-03: the in-flight reservation always comes back.
            if (reservedUnits > 0) {
              try {
                budget.release(identityKey, reservedUnits);
              } catch {
                /* Accounting must never break the host response. */
              }
              reservedUnits = 0;
            }
            // The core pre-flight hold (when the guard took one)
            // comes back at the same settle point.
            guard.releasePreflight(result);
          }
        };
        const wrapTarget = (target: QuotaExpressResponse): void => {
          const marked = target as QuotaExpressResponse & { [WRAPPED]?: boolean };
          if (marked[WRAPPED]) return;
          marked[WRAPPED] = true;
          if (typeof target.json === "function") {
            const originalJson = target.json.bind(target);
            target.json = (body: unknown) => {
              settle(body);
              return originalJson(body);
            };
          }
          const writable = target as QuotaExpressResponse & {
            write?: (chunk: unknown, ...rest: unknown[]) => unknown;
          };
          if (typeof writable.write === "function") {
            const originalWrite = writable.write.bind(target);
            writable.write = (chunk: unknown, ...rest: unknown[]) => {
              noteChunk(chunk);
              return originalWrite(chunk, ...rest);
            };
          }
          if (typeof target.end === "function") {
            const originalEnd = target.end.bind(target);
            target.end = (body?: string) => {
              settle(body);
              return originalEnd(body);
            };
          }
        };
        wrapTarget(res);
        if (typeof res.status === "function") {
          const originalStatus = res.status.bind(res);
          res.status = (code: number) => {
            const chained = originalStatus(code);
            if (chained && chained !== res && typeof chained === "object") {
              wrapTarget(chained as QuotaExpressResponse);
              return chained;
            }
            return chained ?? res;
          };
        }
      } else if (result.preflightReservationUnits !== undefined) {
        // Core pre-flight hold without the per-record pricing wrap
        // (no extractor wired): the hold still has to come back
        // when the response settles, so wrap json/end with a
        // release-only settle.
        let released = false;
        const releaseOnce = (): void => {
          if (released) return;
          released = true;
          guard.releasePreflight(result);
        };
        const wrapRelease = (target: QuotaExpressResponse): void => {
          const marked = target as QuotaExpressResponse & { [WRAPPED]?: boolean };
          if (marked[WRAPPED]) return;
          marked[WRAPPED] = true;
          if (typeof target.json === "function") {
            const originalJson = target.json.bind(target);
            target.json = (body: unknown) => {
              releaseOnce();
              return originalJson(body);
            };
          }
          if (typeof target.end === "function") {
            const originalEnd = target.end.bind(target);
            target.end = (body?: string) => {
              releaseOnce();
              return originalEnd(body);
            };
          }
        };
        wrapRelease(res);
        if (typeof res.status === "function") {
          const originalStatus = res.status.bind(res);
          res.status = (code: number) => {
            const chained = originalStatus(code);
            if (chained && chained !== res && typeof chained === "object") {
              wrapRelease(chained as QuotaExpressResponse);
              return chained;
            }
            return chained ?? res;
          };
        }
      }
      next();
      return;
    }
    const body = result.body ?? { error: "export_scope_too_broad" };
    if (typeof res.status === "function") {
      const chained = res.status(result.status);
      if (chained && typeof chained.json === "function") {
        chained.json(body);
        return;
      }
    }
    if (typeof res.json === "function") {
      res.json(body);
      return;
    }
    res.statusCode = result.status;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(body));
  };
}
