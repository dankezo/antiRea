"use strict";
/*
 * 3.6.0 scale mechanisms: indexed herd lookup, incremental eviction,
 * fingerprint-cohort index + forget, opt-in bounded tracked state.
 * Every assertion pins an exact value so a broken mechanism fails.
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHerdDetector, createFingerprintCohort, createUnifiedGuard } = require("../dist/index.js");

const rng = (seed) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

test("groupsOf equals groups() filtered to the identity, under eviction churn", () => {
  const herd = createHerdDetector({
    maxIdentities: 30, minOwnRecords: 10, unionFloor: 40,
    combinedCoverageFloor: 50, coverageRampDenominator: 200,
    flagThreshold: 45, recheckGrowth: 10, now: () => 0,
  });
  const r = rng(42);
  let ts = 0;
  for (let step = 0; step < 2000; step++) {
    ts += Math.floor(r() * 60000);
    const id = `u${Math.floor(r() * 60)}`;
    if (r() < 0.15) {
      herd.observe({ type: "signup", identity: id, ip: `ip${Math.floor(r() * 5)}`, ts });
    } else {
      const band = Math.floor(r() * 60) * 100;
      const ids = Array.from({ length: 5 + Math.floor(r() * 20) }, (_, j) => String(r() < 0.3 ? j : band + j));
      herd.observe({ type: "list", identity: id, ip: `ip${Math.floor(r() * 5)}`, recordIds: ids, budgetLimit: 150, ts });
    }
    if (step % 250 === 0) {
      for (const probe of ["u0", "u7", "u33", "never-seen"]) {
        const expected = herd.groups().filter((g) => g.members.includes(probe));
        const got = herd.groupsOf(probe);
        assert.deepEqual(
          got.map((g) => [g.mechanism, g.groupId, g.combinedCoverage, g.flagged]),
          expected.map((g) => [g.mechanism, g.groupId, g.combinedCoverage, g.flagged]),
          `groupsOf(${probe}) at step ${step}`,
        );
      }
    }
  }
  assert.deepEqual(herd.groupsOf("never-seen"), []);
});

test("incremental eviction keeps combined coverage exact", () => {
  // Two identities share 40 records; a third adds 40 disjoint. Evicting
  // the first (LRU past maxIdentities) must drop exactly its unique
  // contribution: combined goes 80 -> 80 (shared survive via member 2)
  // for coverage, and sumSizes drops by the evicted stored set.
  const herd = createHerdDetector({
    maxIdentities: 10, minOwnRecords: 10, unionFloor: 40,
    combinedCoverageFloor: 100000, recheckGrowth: 1, now: () => 0,
  });
  const slice = (base) => Array.from({ length: 40 }, (_, i) => String(base + i));
  herd.observe({ type: "list", identity: "a", recordIds: slice(0), ts: 0 });
  herd.observe({ type: "list", identity: "b", recordIds: slice(1000), ts: 1 });
  herd.observe({ type: "list", identity: "c", recordIds: slice(2000), ts: 2 });
  const before = herd.groupsOf("c").find((g) => g.mechanism === "v2-coverage");
  assert.ok(before, "coverage group exists");
  assert.equal(before.combinedCoverage, 120);
  herd.reset("a");
  const after = herd.groupsOf("c").find((g) => g.mechanism === "v2-coverage");
  assert.ok(after, "coverage group survives eviction of a");
  assert.equal(after.combinedCoverage, 80, "exactly a's 40 unique keys removed");
  assert.ok(!after.members.includes("a"));
  herd.reset("b");
  const afterB = herd.groupsOf("c").find((g) => g.mechanism === "v2-coverage");
  assert.equal(afterB.combinedCoverage, 40, "only c's disjoint set remains");
});

test("cohort index: flag counts exact across fp change, trust flip, forget", () => {
  let now = 0;
  const cohort = createFingerprintCohort({ minCluster: 3, minTripped: 2, trustDays: 7, now: () => now });
  cohort.observe("a", "fp1", true, 0);
  cohort.observe("b", "fp1", true, 0);
  cohort.observe("c", "fp1", false, 0);
  let f = cohort.flag("c");
  assert.equal(f.clusterSize, 3);
  assert.equal(f.trippedCount, 2);
  assert.equal(f.cohort, true);
  // a moves fingerprint: cluster shrinks, tripped drops.
  cohort.observe("a", "fp2", true, 0);
  f = cohort.flag("c");
  assert.equal(f.clusterSize, 2);
  assert.equal(f.trippedCount, 1);
  assert.equal(f.cohort, false);
  assert.deepEqual(cohort.members("c"), ["b", "c"], "first-observation order kept");
  // b earns trust: its trip stops counting.
  cohort.observe("b", "fp1", true, 30);
  f = cohort.flag("c");
  assert.equal(f.trippedCount, 0);
  // forget removes entirely.
  cohort.forget("b");
  f = cohort.flag("c");
  assert.equal(f.clusterSize, 1);
  assert.deepEqual(cohort.members("c"), ["c"]);
  assert.equal(cohort.stats().identities, 2);
  cohort.forget("never-seen"); // no-op, must not throw
  assert.equal(cohort.stats().identities, 2);
});

test("cohort age-derived exemption boundary is exact", () => {
  let now = 0;
  const DAY = 86_400_000;
  const cohort = createFingerprintCohort({ minCluster: 2, minTripped: 1, trustDays: 7, now: () => now });
  cohort.observe("old", "fp", true); // no explicit trust: age-derived
  now = 7 * DAY - 1;
  cohort.observe("new", "fp", false);
  assert.equal(cohort.flag("new").trippedCount, 1, "one ms before trust horizon the trip still counts");
  now = 7 * DAY;
  assert.equal(cohort.flag("new").trippedCount, 0, "at the trust horizon the trip is exempt");
});

test("maxTrackedIdentities bounds unified state; default is unbounded", () => {
  const bounded = createUnifiedGuard({ mode: "shadow", datasetSize: 600, maxTrackedIdentities: 50 });
  for (let i = 0; i < 500; i++) {
    bounded.admitRecords(`u${i}`, "s", [String(i % 600)]);
  }
  const stats = bounded._debugStats();
  assert.equal(stats.trackedIdentities, 50);
  assert.ok(stats.identityServedIds <= 50, `identityServedIds ${stats.identityServedIds} <= 50`);
  assert.ok(stats.sessions <= 50, `sessions ${stats.sessions} <= 50`);
  assert.ok(stats.herd.identities <= 50, `herd identities ${stats.herd.identities} <= 50`);

  const unbounded = createUnifiedGuard({ mode: "shadow", datasetSize: 600 });
  for (let i = 0; i < 200; i++) unbounded.admitRecords(`u${i}`, "s", [String(i % 600)]);
  const ustats = unbounded._debugStats();
  assert.equal(ustats.identityServedIds, 200, "default retains every identity (pre-3.6.0 behavior)");
  assert.equal(ustats.maxTrackedIdentities, 0);
});

test("evicted identity returns fresh (documented tradeoff), recent identity keeps state", () => {
  const guard = createUnifiedGuard({ mode: "shadow", datasetSize: 600, maxTrackedIdentities: 10 });
  guard.admitRecords("victim", "s", ["1", "2", "3"]);
  assert.equal(guard.state("victim", "s").identityServed, 3);
  for (let i = 0; i < 20; i++) guard.admitRecords(`other${i}`, "s", [String(100 + i)]);
  // victim was LRU-evicted: served state reset (the stated tradeoff).
  assert.equal(guard._debugStats().identityServedIds, 10);
  guard.admitRecords("victim", "s", ["1"]);
  assert.equal(guard.state("victim", "s").identityServed, 1, "evicted identity starts fresh");
  // most recent other keeps its served record.
  assert.equal(guard.state("other19", "s").identityServed, 1);
});
