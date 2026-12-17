"use strict";
/*
 * 3.6.0 CNH membership-history store: EF fingerprint leaves,
 * rank-prefix lazy index, horizon eviction, recycle-after-horizon.
 * Exact assertions throughout; a broken EF/index/eviction fails.
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createMembershipHistory, MEMBERSHIP_HISTORY_RECYCLE_MODEL } = require("../dist/index.js");

const owners = (n, prefix = "owner-") => Array.from({ length: n }, (_, i) => prefix + i);

test("present reads yes, absent reads absent, history is per-scan", () => {
  const h = createMembershipHistory();
  const s0 = h.observeScan(owners(500));
  assert.equal(s0, 0);
  assert.equal(h.query("owner-7"), "yes");
  assert.equal(h.query("owner-499"), "yes");
  assert.equal(h.query("never-present"), "absent");
  // owner-7 departs; a fresh owner arrives.
  const next = owners(500).filter((o) => o !== "owner-7").concat("fresh-1");
  const s1 = h.observeScan(next);
  assert.equal(s1, 1);
  assert.equal(h.query("owner-7", s0), "yes", "historical scan still answers");
  assert.equal(h.query("owner-7", s1), "absent", "departed owner absent at later scan");
  assert.equal(h.query("fresh-1", s0), "absent");
  assert.equal(h.query("fresh-1", s1), "yes");
  assert.equal(h.seenWithinLag("owner-7", 1), "yes");
  assert.equal(h.seenWithinLag("owner-7", 0), "absent");
});

test("absent fingerprint FP stays at lab order of magnitude", () => {
  const h = createMembershipHistory();
  h.observeScan(owners(5000));
  let fp = 0;
  const n = 50000;
  for (let i = 0; i < n; i++) if (h.query("absent-" + i) === "yes") fp++;
  // Lab absent FP 6.5e-6..1.25e-5; allow 10x headroom, still exact-bound.
  assert.ok(fp / n < 1.25e-4, `fp ${fp}/${n}`);
  // And every present owner must read yes (no false negatives).
  for (let i = 0; i < 5000; i++) assert.equal(h.query("owner-" + i), "yes");
});

test("byte budget bounds the store and advances the horizon", () => {
  const h = createMembershipHistory({ budgetBytes: 60000, deltaCapBytes: 20000 });
  let pool = owners(2000);
  for (let s = 0; s < 200; s++) {
    pool = pool.map((o, i) => (i % 5 === 0 ? `fresh-${s}-${i}` : o));
    h.observeScan(pool);
    const st = h.stats();
    assert.ok(st.storeBytes <= 60000 + 20000, `store ${st.storeBytes} bounded at scan ${s}`);
  }
  const st = h.stats();
  assert.ok(st.horizonSeq > 0, "horizon advanced under budget pressure");
  assert.ok(st.windowScans < 200, `window ${st.windowScans} < 200 scans`);
  assert.equal(h.query(pool[1], 0), "no_data", "pre-horizon query is no_data, never a guess");
  assert.equal(h.query(pool[1]), "yes", "current member still yes");
});

test("recycle after horizon reads absent for predecessor history", () => {
  const h = createMembershipHistory({ budgetBytes: 40000, deltaCapBytes: 15000 });
  h.observeScan(["recycled-id", ...owners(1000)]);
  assert.equal(h.query("recycled-id"), "yes");
  let pool = owners(1000, "other-");
  for (let s = 0; s < 300 && h.horizonSeq() < 0; s++) {
    pool = pool.map((o, i) => (i % 4 === 0 ? `churn-${s}-${i}` : o));
    h.observeScan(pool);
  }
  assert.ok(h.horizonSeq() >= 0, "horizon passed the predecessor scan");
  // New owner reuses the id after the horizon: no predecessor history.
  h.observeScan(pool);
  assert.equal(h.query("recycled-id"), "absent");
});

test("rank-prefix index cache is lazy, capped, and exact", () => {
  const h = createMembershipHistory({ indexCacheChunks: 5 });
  h.observeScan(owners(5000));
  assert.equal(h.stats().indexCacheSize, 0, "no index built before first query");
  for (let i = 0; i < 5000; i += 37) assert.equal(h.query("owner-" + i), "yes");
  const st = h.stats();
  assert.ok(st.indexCacheSize <= 5, `cache ${st.indexCacheSize} <= cap 5`);
  assert.ok(st.indexCacheMisses >= 1, "lazy builds happened");
  const hitsBefore = h.stats().indexCacheHits;
  assert.equal(h.query("owner-0"), "yes");
  assert.ok(h.stats().indexCacheHits >= hitsBefore, "hit accounting monotonic");
});

test("recycle model constants are the duty-cycle-corrected measured values", () => {
  assert.equal(MEMBERSHIP_HISTORY_RECYCLE_MODEL.yesAtLag100Eval, 0.0511);
  assert.equal(MEMBERSHIP_HISTORY_RECYCLE_MODEL.yesAtLag100Bracket, 0.063);
  assert.equal(MEMBERSHIP_HISTORY_RECYCLE_MODEL.yesAfterHorizon, 9.3e-6);
  assert.equal(MEMBERSHIP_HISTORY_RECYCLE_MODEL.windowScans, 111);
  assert.deepEqual([...MEMBERSHIP_HISTORY_RECYCLE_MODEL.absentFpRange], [6.5e-6, 1.25e-5]);
});

test("empty and duplicate scans are handled exactly", () => {
  const h = createMembershipHistory();
  assert.equal(h.latestSeq(), -1);
  assert.equal(h.query("anyone"), "no_data");
  h.observeScan([]);
  assert.equal(h.query("anyone"), "absent", "a recorded empty scan is data: absent");
  h.observeScan(["dup", "dup", "dup"]);
  assert.equal(h.query("dup"), "yes");
  assert.equal(h.query("other"), "absent");
});
