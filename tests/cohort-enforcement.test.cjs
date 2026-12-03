"use strict";
// C-COHORT-ENF (cohort-enforcement.ts + herd-detector.ts scale
// presets). Lab basis: COHORT-PLAN.md + COHORT-PHASE1-RESULTS.md +
// COHORT-A5-RERUN.md (2026-12-03, frozen REALTEST bench, catalog
// app, pinned 3.3.3-as-wired with the detector at the
// small-dataset scale preset): rotating attacker capped at the
// single-identity outcome (90 claimed real at budget 100 / ceiling
// 90), legit arms 0 broken on both sides. These tests pin the SDK
// wiring on a synthetic 200-record world shaped like the lab's -
// the feature mix differs by construction (one fixed clock), so
// the flag lands at a different coverage point than the bench's;
// what is pinned is the enforcement mechanics and their order.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const NOW = 1_700_000_000_000;
const rid = (n) => `R${String(n).padStart(3, "0")}`;
const page = (start, count) => Array.from({ length: count }, (_, i) => rid(start + i));
const indexOf = (id) => Number(id.slice(1));

function makeWorld(overrides = {}) {
  const budget = sdk.createRecordBudget({ maxDistinctPerWindow: 100, windowMs: 3_600_000 });
  const enf = sdk.createCohortEnforcement({
    budget,
    groupCeiling: 90,
    recordIndex: indexOf,
    detectorOptions: {
      ...sdk.herdScaleOptions(200),
      now: () => NOW,
      getLimit: (identity) => budget.limitFor(identity),
    },
    ...overrides,
  });
  // The host serving path: funnel first (it may flag + freeze),
  // then the per-identity budget charge, exactly the bench order.
  const serve = (identity, ids) => {
    enf.noteServed(identity, ids, { kind: "list" });
    budget.consume(identity, ids);
  };
  return { budget, enf, serve };
}

test("scale presets: standard equals the shipped detector defaults; small-dataset equals the bench rescale", () => {
  assert.deepEqual(sdk.HERD_SCALE_STANDARD.options, {
    combinedCoverageFloor: 300,
    coverageRampDenominator: 4000,
    flagThreshold: 60,
    minOwnRecords: 50,
    unionFloor: 300,
    lateJoinerMinUniqueRecords: 25,
  });
  assert.equal(sdk.HERD_SCALE_STANDARD.calibratedAtRecords, 10_000);
  assert.deepEqual(sdk.HERD_SCALE_SMALL_DATASET.options, {
    combinedCoverageFloor: 50,
    coverageRampDenominator: 200,
    flagThreshold: 45,
    minOwnRecords: 10,
    unionFloor: 40,
    lateJoinerMinUniqueRecords: 10,
  });
  assert.equal(sdk.HERD_SCALE_SMALL_DATASET.calibratedAtRecords, 2_000);
  assert.equal(sdk.herdScalePresetFor(2_000).name, "small-dataset");
  assert.equal(sdk.herdScalePresetFor(4_500).name, "small-dataset");
  assert.equal(sdk.herdScalePresetFor(4_501).name, "standard");
  assert.equal(sdk.herdScalePresetFor(10_000).name, "standard");
  assert.deepEqual(sdk.herdScaleOptions(200), sdk.HERD_SCALE_SMALL_DATASET.options);
  assert.throws(() => sdk.herdScalePresetFor(0), /positive finite/);
  assert.throws(() => sdk.herdScalePresetFor(Number.NaN), /positive finite/);
});

test("rotation: disjoint paginators flag, freeze at consumed usage, and cap at the group ceiling", () => {
  const { budget, enf, serve } = makeWorld();
  serve("ip:a", page(1, 25));
  serve("ip:b", page(26, 25));
  // Two members cannot cut (band policy needs >= 3): nothing enrolled yet.
  assert.equal(enf.groupOf("ip:a"), undefined);
  serve("ip:c", page(51, 25));
  const groupId = enf.groupOf("ip:a");
  assert.notEqual(groupId, undefined);
  assert.equal(enf.groupOf("ip:b"), groupId);
  assert.equal(enf.groupOf("ip:c"), groupId);
  const info = enf.groups().find((g) => g.groupId === groupId);
  assert.equal(info.enrolled, true);
  assert.equal(info.band, "budget_cut_supported");
  assert.equal(info.groupRealUsed, 75); // seeded with everything served so far
  assert.equal(info.groupCeiling, 90);
  // Freeze: each member's own cap dropped to what it had consumed
  // when the flag landed (c's own charge lands after the funnel,
  // so c froze at 0 - the funnel order is the bench's order).
  assert.equal(budget.usage("ip:a").limit, 25);
  assert.equal(budget.usage("ip:b").limit, 25);
  assert.equal(budget.check("ip:a", 1).allowed, false);
  assert.equal(budget.check("ip:c", 1).allowed, false);
  // Group not yet spent (75 < 90): members still serve new records.
  assert.deepEqual(enf.listGate("ip:a", { startIndex: 76, pageSize: 25 }), { action: "serve" });
  assert.deepEqual(enf.detailGate("ip:a", rid(150)), { action: "serve" });
  // Push the group to its ceiling: 15 more distinct real records.
  serve("ip:a", page(76, 15));
  assert.equal(enf.groups().find((g) => g.groupId === groupId).groupRealUsed, 90);
  // Spent: list degrades to the echo window, unseen detail and
  // export deny, seen detail still serves.
  assert.deepEqual(enf.listGate("ip:a", { startIndex: 91, pageSize: 25 }), { action: "degrade", groupId });
  assert.deepEqual(enf.echoPage("ip:a", 1, 25), page(1, 25));
  assert.deepEqual(enf.echoPage("ip:a", 2, 25), page(26, 25));
  assert.deepEqual(enf.detailGate("ip:a", rid(150)), { action: "deny", groupId });
  assert.deepEqual(enf.detailGate("ip:a", rid(10)), { action: "serve" });
  assert.deepEqual(enf.exportGate("ip:a"), { action: "deny", groupId });
  // The ceiling binds through the gates: a compliant host
  // degrades b's next list to the echo window, whose ids are
  // already the group's, so the group accounting does not move.
  // (The budget ledger itself counts whatever is actually served,
  // truthfully - enforcement lives in the gates, by design.)
  assert.deepEqual(enf.listGate("ip:b", { startIndex: 91, pageSize: 25 }), { action: "degrade", groupId });
  serve("ip:b", enf.echoPage("ip:b", 1, 25));
  assert.equal(enf.groups().find((g) => g.groupId === groupId).groupRealUsed, 90);
});

test("frontier-provisional: a fresh identity continuing at the frontier degrades; covered pages serve", () => {
  const { enf, serve } = makeWorld();
  serve("ip:a", page(1, 25));
  serve("ip:b", page(26, 25));
  serve("ip:c", page(51, 25));
  serve("ip:a", page(76, 15)); // group spent at 90, covered positions 1..90
  const groupId = enf.groupOf("ip:a");
  // The rotation's next identity asks for the next uncovered page.
  assert.deepEqual(enf.listGate("ip:e", { startIndex: 91, pageSize: 25 }), {
    action: "degrade",
    groupId,
    provisional: true,
  });
  // ...and gets the group's echo window by id (it has no membership).
  assert.deepEqual(enf.echoPageForGroupId(groupId, 1, 25), page(1, 25));
  assert.equal(enf.echoPage("ip:e", 1, 25), undefined);
  // A legit reader re-asking a covered page: mostly covered -> serve.
  assert.deepEqual(enf.listGate("ip:e", { startIndex: 1, pageSize: 25 }), { action: "serve" });
  // A page far beyond the frontier: serve.
  assert.deepEqual(enf.listGate("ip:e", { startIndex: 176, pageSize: 25 }), { action: "serve" });
  // No pagination context: the frontier gate cannot bind.
  assert.deepEqual(enf.listGate("ip:e", { pageSize: 25 }), { action: "serve" });
});

test("legit shape: overlapping readers of the same page never cluster, never enroll, never degrade", () => {
  const { enf, serve } = makeWorld();
  for (const id of ["ip:l1", "ip:l2", "ip:l3", "ip:l4", "ip:l5", "ip:l6"]) {
    serve(id, page(1, 25));
    serve(id, page(1, 25));
  }
  for (const id of ["ip:l1", "ip:l2", "ip:l3", "ip:l4", "ip:l5", "ip:l6"]) {
    assert.equal(enf.groupOf(id), undefined);
    assert.deepEqual(enf.listGate(id, { startIndex: 26, pageSize: 25 }), { action: "serve" });
    assert.deepEqual(enf.detailGate(id, rid(7)), { action: "serve" });
    assert.deepEqual(enf.exportGate(id), { action: "serve" });
  }
  assert.equal(enf.groups().filter((g) => g.enrolled).length, 0);
});

test("abstention: graduated_only is never enrolled; observe mode freezes nothing", () => {
  const { budget, enf } = makeWorld();
  enf.handleFlag({ groupId: 900, band: "graduated_only", members: ["ip:x", "ip:y", "ip:z"] });
  assert.equal(enf.groupOf("ip:x"), undefined);
  const tracked = enf.groups().find((g) => g.groupId === 900);
  assert.equal(tracked.enrolled, false);
  assert.equal(budget.usage("ip:x").limit, 100); // no freeze

  const observed = makeWorld({ mode: "observe" });
  observed.enf.handleFlag({ groupId: 901, band: "budget_cut_supported", members: ["ip:x", "ip:y", "ip:z"] });
  assert.equal(observed.enf.groupOf("ip:x"), undefined);
  assert.equal(observed.enf.groups().find((g) => g.groupId === 901).enrolled, false);
  assert.deepEqual(observed.enf.listGate("ip:x", { startIndex: 1, pageSize: 25 }), { action: "serve" });
});

test("bystander spare: a member duplicating the rest of the group is not frozen or enrolled", () => {
  const { budget, enf, serve } = makeWorld();
  // m1 and m2 read the same 50 records (overlapping readers); m3
  // partitions 10 fresh ones. A fabricated cut flag names all 3.
  serve("ip:m1", page(1, 50));
  serve("ip:m2", page(1, 50));
  serve("ip:m3", page(101, 10));
  enf.handleFlag({ groupId: 902, band: "budget_cut_supported", members: ["ip:m1", "ip:m2", "ip:m3"] });
  assert.equal(enf.groupOf("ip:m1"), undefined); // spared: Jaccard vs rest = 50/60 > 0.10
  assert.equal(enf.groupOf("ip:m2"), undefined); // spared
  assert.equal(enf.groupOf("ip:m3"), 902); // partition member: enrolled
  assert.equal(budget.usage("ip:m1").limit, 100); // not frozen
  assert.equal(budget.usage("ip:m3").limit, 10); // frozen at consumed usage
  // The group budget seeded from the enrolled member only.
  assert.equal(enf.groups().find((g) => g.groupId === 902).groupRealUsed, 10);
});

test("construction is fail-closed", () => {
  assert.throws(() => sdk.createCohortEnforcement({ groupCeiling: 90 }), /budget is required/);
  const budget = sdk.createRecordBudget({ maxDistinctPerWindow: 100, windowMs: 1000 });
  assert.throws(() => sdk.createCohortEnforcement({ budget, groupCeiling: 0 }), /positive integer/);
  assert.throws(() => sdk.createCohortEnforcement({ budget, groupCeiling: 2.5 }), /positive integer/);
});
