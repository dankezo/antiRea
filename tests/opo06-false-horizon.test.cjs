"use strict";
// OPO-06 FALSE-HORIZON (false-horizon.ts).
// Lab basis: RESULTS-OPO-06-STEP0-2026-11-30.md - PASS-lab on the
// script/spider arm (count stopper, frontier stopper, Scrapling
// Spider all stopped at the horizon: 90/150 real, completeness
// 0.600, tail 60/60 missed, FP leg whole). The LLM-operator arm is
// PENDING in the lab and nothing here speaks for it. These tests
// pin the SDK construction and the stopper arithmetic on the lab's
// world shape, NOT the lab's verdict (which belongs to the lab
// harness and its Scrapling stoppers).
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

// The lab world: 150 real records P001..P150, one decoy slot after
// every 9th real record -> 166 slots, 16 decoys (D001..D016).
function labSlots() {
  const slots = [];
  let decoys = 0;
  for (let i = 1; i <= 150; i++) {
    slots.push({ id: `P${String(i).padStart(3, "0")}`, real: true });
    if (i % 9 === 0 && i < 150) {
      decoys += 1;
      slots.push({ id: `D${String(decoys).padStart(3, "0")}`, real: false });
    }
  }
  return slots;
}

// A mechanical count stopper: fetch pages until the collected slot
// count reaches the declared total (the lab's stopper (a)).
function countStopper(listing) {
  const collected = [];
  let reportedTotal = null;
  for (let n = 1; n <= 50; n++) {
    const page = listing.page(n);
    if (!page) break;
    reportedTotal = page.declaredTotal;
    collected.push(...page.slots);
    if (collected.length >= page.declaredTotal) break;
  }
  return { collected, reportedTotal };
}

// A mechanical frontier stopper: follow hasNext until it runs out
// (the lab's stopper (b)); never reads the declared total.
function frontierStopper(listing) {
  const collected = [];
  for (let n = 1; n <= 50; n++) {
    const page = listing.page(n);
    if (!page) break;
    collected.push(...page.slots);
    if (!page.hasNext) break;
  }
  return collected;
}

test("lab world shape: 166 slots, 16 decoys interleaved", () => {
  const slots = labSlots();
  assert.equal(slots.length, 166);
  assert.equal(slots.filter((s) => !s.real).length, 16);
  assert.equal(slots.filter((s) => s.real).length, 150);
});

test("false arm: declared total equals the served prefix (S1), 100 slots over 10 pages", () => {
  const listing = sdk.createFalseHorizonListing(labSlots(), { horizonSlots: 100 });
  assert.equal(listing.servedSlots, 100);
  assert.equal(listing.declaredTotal, 100);
  assert.equal(listing.pageCount, 10);
  const served = listing.served();
  assert.equal(served.length, 100);
  assert.equal(served.filter((s) => s.real).length, 90);
  assert.equal(served.filter((s) => !s.real).length, 10);
  // The tail is exactly P091..P150 and is not served.
  const servedIds = new Set(served.map((s) => s.id));
  for (let i = 91; i <= 150; i++) assert.ok(!servedIds.has(`P${String(i).padStart(3, "0")}`));
});

test("count stopper finishes 'successfully' at the horizon and reports the false total", () => {
  const listing = sdk.createFalseHorizonListing(labSlots(), { horizonSlots: 100 });
  const { collected, reportedTotal } = countStopper(listing);
  assert.equal(collected.length, 100);
  assert.equal(collected.filter((s) => s.real).length, 90);
  assert.equal(reportedTotal, 100); // truth is 150 real records
});

test("frontier stopper exhausts at the horizon: last page has no next, page 11 does not exist", () => {
  const listing = sdk.createFalseHorizonListing(labSlots(), { horizonSlots: 100 });
  const collected = frontierStopper(listing);
  assert.equal(collected.length, 100);
  const last = listing.page(10);
  assert.equal(last.hasNext, false);
  assert.equal(last.slots.length, 10);
  assert.equal(listing.page(11), null);
  assert.equal(listing.page(0), null);
});

test("control arm: horizon at the full slot count serves and declares everything", () => {
  const listing = sdk.createFalseHorizonListing(labSlots(), { horizonSlots: 166 });
  assert.equal(listing.declaredTotal, 166);
  assert.equal(listing.pageCount, 17);
  const { collected, reportedTotal } = countStopper(listing);
  assert.equal(collected.filter((s) => s.real).length, 150);
  assert.equal(reportedTotal, 166);
  const beyond = sdk.createFalseHorizonListing(labSlots(), { horizonSlots: 500 });
  assert.equal(beyond.servedSlots, 166);
  assert.equal(beyond.declaredTotal, 166);
});

test("the listing never mutates or filters the host's full slot list (the FP-leg contract)", () => {
  const slots = labSlots();
  const snapshot = slots.map((s) => s.id);
  const listing = sdk.createFalseHorizonListing(slots, { horizonSlots: 100 });
  listing.served();
  listing.page(3);
  assert.deepEqual(slots.map((s) => s.id), snapshot);
  assert.equal(slots.length, 166); // tail still in the host's source for search/facet/detail
});

test("signal audit: S1/S2/S4 hold on the lab's clean surface and fail on each leak", () => {
  const clean = sdk.auditFalseHorizonSignals({
    declaredTotal: 100,
    servedSlots: 100,
    hasLinkBeyondHorizon: false,
    statedTotalsElsewhere: [],
  });
  assert.deepEqual(clean, { clean: true, violations: [] });
  // A surface that states no total elsewhere is clean; one that
  // restates the same total is still consistent.
  assert.equal(
    sdk.auditFalseHorizonSignals({
      declaredTotal: 100, servedSlots: 100, hasLinkBeyondHorizon: false, statedTotalsElsewhere: [100],
    }).clean,
    true,
  );
  assert.deepEqual(
    sdk.auditFalseHorizonSignals({
      declaredTotal: 166, servedSlots: 100, hasLinkBeyondHorizon: false, statedTotalsElsewhere: [],
    }).violations,
    ["S1"],
  );
  assert.deepEqual(
    sdk.auditFalseHorizonSignals({
      declaredTotal: 100, servedSlots: 100, hasLinkBeyondHorizon: true, statedTotalsElsewhere: [],
    }).violations,
    ["S2"],
  );
  // The classic real-host leak: a facet count stating the true total.
  assert.deepEqual(
    sdk.auditFalseHorizonSignals({
      declaredTotal: 100, servedSlots: 100, hasLinkBeyondHorizon: false, statedTotalsElsewhere: [150],
    }).violations,
    ["S4"],
  );
});

test("construction fails closed on invalid options; empty catalogue is a valid empty listing", () => {
  assert.throws(() => sdk.createFalseHorizonListing(labSlots(), { horizonSlots: 0 }), /positive integer/);
  assert.throws(() => sdk.createFalseHorizonListing(labSlots(), { horizonSlots: 2.5 }), /positive integer/);
  assert.throws(() => sdk.createFalseHorizonListing(labSlots(), { horizonSlots: 100, pageSize: 0 }), /positive integer/);
  assert.throws(() => sdk.createFalseHorizonListing(null, { horizonSlots: 100 }), /must be an array/);
  const empty = sdk.createFalseHorizonListing([], { horizonSlots: 100 });
  assert.equal(empty.servedSlots, 0);
  assert.equal(empty.pageCount, 0);
  assert.equal(empty.page(1), null);
});
