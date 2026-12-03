"use strict";
// Export pre-flight reservation (export-guard.ts,
// `preflightReservation` option) - the banked component of the
// KILLed C-DISCOVERY-LEDGER (DISCOVERY-PHASE1-RESULTS.md T1,
// 2026-12-03): measured standalone-clean on the SPA bench twin
// (export denied 5/5 rotating calls, 0 records served, legit
// untouched). The rest of that candidate (anon pool, tail-only
// ledger, standalone opaque ids, unified ledger, manifest) is
// NOT built - only this component was banked.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const reqFor = (ip) => ({ url: "https://example.test/export?category=tools", method: "GET", ip, headers: {} });
const extractIds = (body) => (body && Array.isArray(body.ids) ? body.ids : undefined);

function makeGuard(overrides = {}) {
  const budget = sdk.createRecordBudget({ maxDistinctPerWindow: 200, windowMs: 3_600_000 });
  const guard = sdk.createExportGuard({
    maxRowsPerExport: 1000,
    recordBudget: budget,
    extractRecordIds: extractIds,
    estimateRows: () => 60,
    preflightReservation: true,
    ...overrides,
  });
  return { budget, guard };
}

test("with an estimate, the hold is 2x the estimate (the F-03 convention), taken before serving", async () => {
  const { budget, guard } = makeGuard();
  const result = await guard.checkRequest(reqFor("203.0.113.9"));
  assert.equal(result.allowed, true);
  assert.equal(result.preflightReservationUnits, 120);
  const key = result.identityKey;
  // While held, the held units count against further reservations.
  assert.equal(budget.check(key, 100).allowed, false); // 0 used + 120 reserved + 100 > 200
  assert.equal(budget.check(key, 80).allowed, true);
  // The hold is not a charge: nothing was consumed.
  assert.equal(budget.usage(key).used, 0);
  // Release restores the full budget, and release is idempotent
  // per result - a stale second release must not eat a later hold.
  guard.releasePreflight(result);
  assert.equal(budget.check(key, 200).allowed, true);
  const second = await guard.checkRequest(reqFor("203.0.113.9"));
  assert.equal(second.preflightReservationUnits, 120);
  guard.releasePreflight(result); // stale release of the FIRST result
  assert.equal(budget.check(key, 100).allowed, false); // second hold intact
  guard.releasePreflight(second);
  assert.equal(budget.check(key, 200).allowed, true);
});

test("without an estimate, the hold is the identity's whole remaining budget - a second export cannot start", async () => {
  const { budget, guard } = makeGuard({ estimateRows: undefined });
  const first = await guard.checkRequest(reqFor("203.0.113.10"));
  assert.equal(first.allowed, true);
  assert.equal(first.preflightReservationUnits, 200);
  const second = await guard.checkRequest(reqFor("203.0.113.10"));
  assert.equal(second.allowed, false);
  assert.equal(second.status, 429);
  assert.equal(second.body.error, "record_budget_exceeded");
  // A different identity is unaffected.
  const other = await guard.checkRequest(reqFor("203.0.113.11"));
  assert.equal(other.allowed, true);
  guard.releasePreflight(first);
  const third = await guard.checkRequest(reqFor("203.0.113.10"));
  assert.equal(third.allowed, true);
  void budget;
});

test("the drain shape: an export whose hold cannot fit is denied before the handler runs", async () => {
  const budget = sdk.createRecordBudget({ maxDistinctPerWindow: 90, windowMs: 3_600_000 });
  const guard = sdk.createExportGuard({
    maxRowsPerExport: 1000,
    recordBudget: budget,
    extractRecordIds: extractIds,
    estimateRows: () => 150, // hold would be 300 > 90
    preflightReservation: true,
  });
  const denied = await guard.checkRequest(reqFor("203.0.113.12"));
  assert.equal(denied.allowed, false);
  assert.equal(denied.status, 429);
  assert.equal(budget.usage(denied.identityKey).used, 0); // nothing served, nothing charged
  // Same wiring with the option OFF (the pre-3.3.6 behaviour):
  // the per-record gate passes and pricing lands after the
  // response - the drain this option exists to close.
  const legacy = sdk.createExportGuard({
    maxRowsPerExport: 1000,
    recordBudget: budget,
    extractRecordIds: extractIds,
    estimateRows: () => 150,
  });
  const allowed = await legacy.checkRequest(reqFor("203.0.113.12"));
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.preflightReservationUnits, undefined);
});

test("default off is byte-identical: no hold, no result field, releasePreflight is a no-op", async () => {
  const { budget, guard } = makeGuard({ preflightReservation: undefined });
  const result = await guard.checkRequest(reqFor("203.0.113.13"));
  assert.equal(result.allowed, true);
  assert.equal("preflightReservationUnits" in result, false);
  guard.releasePreflight(result); // must not throw or touch the budget
  assert.equal(budget.check(result.identityKey, 200).allowed, true);
});

test("middleware: the core hold is released at settle and the response is priced exactly once", async () => {
  const { budget, guard } = makeGuard();
  void guard;
  const middleware = sdk.createExpressExportGuardMiddleware({
    maxRowsPerExport: 1000,
    recordBudget: budget,
    extractRecordIds: extractIds,
    estimateRows: () => 60,
    preflightReservation: true,
  });
  const ids = Array.from({ length: 60 }, (_, i) => `R${String(i + 1).padStart(3, "0")}`);
  let statusCode = 200;
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    end(body) { if (body !== undefined) this.body = body; return this; },
  };
  let nextCalled = false;
  await middleware(reqFor("203.0.113.14"), res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(statusCode, 200);
  res.json({ ids });
  const usage = budget.usage("ip:203.0.113.14");
  assert.equal(usage.used, 120); // priced once via consumeExported: 60 records x 2 units
  assert.equal(budget.check("ip:203.0.113.14", 80).allowed, true); // 120 + 80 = 200: the hold is fully back
  assert.equal(budget.check("ip:203.0.113.14", 81).allowed, false);
});

test("middleware without an extractor: the release-only wrap still returns the hold at settle", async () => {
  const budget = sdk.createRecordBudget({ maxDistinctPerWindow: 50, windowMs: 3_600_000 });
  const middleware = sdk.createExpressExportGuardMiddleware({
    maxRowsPerExport: 1000,
    recordBudget: budget,
    preflightReservation: true,
  });
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; },
  };
  let nextCalled = false;
  await middleware(reqFor("203.0.113.15"), res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  // The whole remaining budget (50) is held while the export runs.
  assert.equal(budget.check("ip:203.0.113.15", 1).allowed, false);
  res.end();
  assert.equal(budget.check("ip:203.0.113.15", 50).allowed, true);
});
