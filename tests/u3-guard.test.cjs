"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createU3Guard } = require("../dist/index.js");

function sweep(g, uid, sid, pages) {
  let d;
  for (let p = 0; p < pages; p++) d = g.observePage(uid, sid, p);
  return d;
}

test("U3 default mode is shadow: decisions reported, nothing enforced", () => {
  const g = createU3Guard();
  g.verify("bot", "s1", { webdriver: true });
  const d = sweep(g, "bot", "s1", 30);
  assert.equal(d.shadow, true);
  assert.equal(d.ownIntent, true);
  assert.equal(d.frictionMs, 0);
  assert.equal(d.capped, false);
  assert.equal(g.admitRecords("bot", "s1", [1, 2, 3]).every(Boolean), true);
});

test("U3 legit browsing: no intent, no friction, no cap", () => {
  const g = createU3Guard({ mode: "enforce" });
  g.verify("alice", "s1", { mouse: 9, scroll: 2, keys: 1, dwellMs: 2000 });
  for (const p of [3, 1, 7, 2]) {
    const d = g.observePage("alice", "s1", p);
    assert.equal(d.frictionMs, 0);
    assert.equal(d.capped, false);
  }
  assert.equal(g.admitRecords("alice", "s1", Array.from({ length: 500 }, (_, i) => i)).every(Boolean), true);
});

test("U3 cluster alone never punishes legit sharing a fingerprint", () => {
  const g = createU3Guard({ mode: "enforce" });
  for (const bot of ["b1", "b2", "b3"]) {
    g.observeFingerprint(bot, "same-device");
    sweep(g, bot, "s", 10); // own intent -> decoy touch joins cluster
  }
  g.observeFingerprint("alice", "same-device");
  const d = g.observePage("alice", "s1", 0);
  assert.equal(d.t1Soft, true);
  assert.equal(d.frictionMs, 0);
  assert.equal(d.capped, false);
  assert.equal(g.admitRecords("alice", "s1", Array.from({ length: 400 }, (_, i) => i)).every(Boolean), true);
});

test("U3 intent session is budget-capped at 150 distinct records", () => {
  const g = createU3Guard({ mode: "enforce" });
  sweep(g, "bot", "s1", 30);
  let admitted = 0;
  for (let p = 0; p < 30; p++) {
    admitted += g.admitRecords("bot", "s1", Array.from({ length: 20 }, (_, i) => p * 20 + i)).filter(Boolean).length;
  }
  assert.equal(admitted, 150);
});

test("U3 earned trust exempts budget and friction", () => {
  const g = createU3Guard({ mode: "enforce" });
  g.setTrustDays("reader", 30);
  g.verify("reader", "s1", { webdriver: true });
  const d = sweep(g, "reader", "s1", 30);
  assert.equal(d.frictionMs, 0);
  assert.equal(d.capped, false);
  assert.equal(g.admitRecords("reader", "s1", Array.from({ length: 600 }, (_, i) => i)).every(Boolean), true);
});

test("U3 verify is accumulated evidence, no single-signal gate", () => {
  const g = createU3Guard({ mode: "enforce" });
  // No scroll at all (short page layout) but mouse+dwell+keys passes.
  assert.equal(g.verify("a", "s", { mouse: 5, keys: 1, dwellMs: 900, scroll: 0 }).pass, true);
  // One signal only fails.
  assert.equal(g.verify("b", "s", { mouse: 5 }).pass, false);
  // Webdriver never passes on signals alone.
  assert.equal(g.verify("c", "s", { mouse: 9, scroll: 3, keys: 2, dwellMs: 5000, webdriver: true }).pass, false);
});

test("U3 friction only intent + untrusted + verify-failed", () => {
  const g = createU3Guard({ mode: "enforce" });
  g.verify("bot", "s1", { webdriver: true });
  const d = sweep(g, "bot", "s1", 10);
  assert.equal(d.frictionMs, 100);
  assert.equal(d.tier, 2);
  const g2 = createU3Guard({ mode: "enforce" });
  g2.verify("human", "s1", { mouse: 9, scroll: 1, dwellMs: 2000 });
  assert.equal(sweep(g2, "human", "s1", 10).frictionMs, 0);
});

test("U3 canary T3 is session-bound and shared identity recovers", () => {
  const g = createU3Guard({ mode: "enforce" });
  const d = sweep(g, "shared", "bot-sid", 10);
  assert.ok(d.decoyCanaryToken);
  assert.equal(g.useCanary("shared", "bot-sid", d.decoyCanaryToken).blocked, true);
  assert.equal(g.state("shared", "bot-sid").t3, true);
  // Legit returns on a new session, same identity: clean + recovery.
  g.verify("shared", "legit-sid", { mouse: 9, scroll: 1, keys: 1, dwellMs: 2000 });
  const st = g.state("shared", "legit-sid");
  assert.equal(st.t3, false);
  assert.equal(st.recovery, 1);
  assert.equal(g.observePage("shared", "legit-sid", 0).frictionMs, 0);
});

test("U3 forged or foreign canary token does not trigger T3", () => {
  const g = createU3Guard({ mode: "enforce" });
  sweep(g, "victim", "s1", 10);
  assert.equal(g.useCanary("victim", "s1", "u3c-0-attacker").blocked, false);
  assert.equal(g.state("victim", "s1").t3, false);
});

test("U3 canary token rotates per epoch, previous epoch still attributes", () => {
  let t = 0;
  const g = createU3Guard({ mode: "enforce", canaryEpochMs: 1000, now: () => t });
  const d1 = sweep(g, "bot", "s1", 10);
  t = 1500;
  const d2 = g.observePage("bot", "s1", 11);
  assert.notEqual(d1.decoyCanaryToken, d2.decoyCanaryToken);
  assert.equal(g.useCanary("bot", "s1", d1.decoyCanaryToken).blocked, true);
  t = 10000;
  assert.equal(g.useCanary("bot", "s2", d1.decoyCanaryToken).blocked, false);
});

test("U3 export is intent+budget: fresh identity never gets full dataset (C1691 hole 1)", () => {
  const g = createU3Guard({ mode: "enforce" });
  const d = g.observeExport("fresh", "s1");
  assert.equal(d.ownIntent, true);
  assert.equal(d.capped, true);
  const admitted = g.admitRecords("fresh", "s1", Array.from({ length: 600 }, (_, i) => i)).filter(Boolean).length;
  assert.equal(admitted, 150);
});

test("U3 export earned trust exempt, shadow export not enforced", () => {
  const g = createU3Guard({ mode: "enforce" });
  g.setTrustDays("reader", 30);
  assert.equal(g.observeExport("reader", "s1").capped, false);
  assert.equal(g.admitRecords("reader", "s1", Array.from({ length: 600 }, (_, i) => i)).every(Boolean), true);
  const gs = createU3Guard();
  assert.equal(gs.observeExport("x", "s").shadow, true);
  assert.equal(gs.admitRecords("x", "s", Array.from({ length: 600 }, (_, i) => i)).every(Boolean), true);
});

test("U3 intent by records served: limit=50 sweep capped at 150, not 400 (C1691 hole 2)", () => {
  const g = createU3Guard({ mode: "enforce" });
  let admitted = 0;
  for (let off = 0; off < 600; off += 50) {
    g.observeRecords("bot", "s1", off, 50);
    admitted += g.admitRecords("bot", "s1", Array.from({ length: 50 }, (_, i) => off + i)).filter(Boolean).length;
  }
  assert.equal(admitted, 150);
  assert.equal(g.state("bot", "s1").seqRecords, 600);
});

test("U3 shuffled coverage fires weak intent, no friction when verified (C1701)", () => {
  // Lane A hole 2: shuffled order used to take 600/600 with no intent.
  // Distinct coverage >= 150 in any order is now weak intent. The
  // unified gate keeps verify-pass browsing inside its finite
  // allowance (see unified tests); U3 alone caps at budget.
  const g = createU3Guard({ mode: "enforce" });
  g.verify("heavy", "s1", { mouse: 9, scroll: 2, keys: 1, dwellMs: 2000 });
  let admitted = 0;
  for (const p of [7, 2, 11, 0, 5, 13, 3, 9, 1, 12, 4, 10, 6, 8]) {
    const d = g.observeRecords("heavy", "s1", p * 20, 20);
    assert.equal(d.frictionMs, 0);
    admitted += g.admitRecords("heavy", "s1", Array.from({ length: 20 }, (_, i) => p * 20 + i)).filter(Boolean).length;
  }
  const st = g.state("heavy", "s1");
  assert.equal(st.ownIntent, true);
  assert.equal(st.intentKind, "coverage");
  assert.equal(admitted, 150);
});

test("U3 shuffled bot capped at 150, export counts toward requested (C1701)", () => {
  const g = createU3Guard({ mode: "enforce" });
  g.verify("bot", "s1", { mouse: 0, scroll: 0, keys: 0, dwellMs: 100 });
  let admitted = 0;
  const offs = [300, 0, 500, 100, 400, 200, 550, 50, 450, 150, 350, 250];
  for (const off of offs) {
    g.observeRecords("bot", "s1", off, 50);
    admitted += g.admitRecords("bot", "s1", Array.from({ length: 50 }, (_, i) => off + i)).filter(Boolean).length;
  }
  assert.equal(admitted, 150);
  const g2 = createU3Guard({ mode: "enforce" });
  g2.observeExport("exp", "s1", 600);
  assert.equal(g2.state("exp", "s1").totalRequested, 600);
});

test("U3 windowed budget refills over time, fast sweep stays capped (C1695)", () => {
  let clock = 1_000_000;
  const g = createU3Guard({ mode: "enforce", now: () => clock });
  let admitted = 0;
  for (let off = 0; off < 600; off += 50) {
    g.observeRecords("bot", "s1", off, 50);
    admitted += g.admitRecords("bot", "s1", Array.from({ length: 50 }, (_, i) => off + i)).filter(Boolean).length;
  }
  assert.equal(admitted, 150);
  clock += 60 * 60000; // 1h later: +360 allowance
  let admitted2 = 0;
  for (let off = 600; off < 750; off += 50) {
    g.observeRecords("bot", "s2", off, 50);
    admitted2 += g.admitRecords("bot", "s2", Array.from({ length: 50 }, (_, i) => off + i)).filter(Boolean).length;
  }
  assert.equal(admitted2, 150);
});

test("U3 pace-proven session expands burst to 500, export never expands (C1695)", () => {
  let clock = 2_000_000;
  const g = createU3Guard({ mode: "enforce", now: () => clock });
  // heavy legit: 500 distinct over 30s = 1000/min sustained
  let admitted = 0;
  for (let off = 0; off < 500; off += 50) {
    clock += 3000;
    g.observeRecords("heavy", "s1", off, 50);
    admitted += g.admitRecords("heavy", "s1", Array.from({ length: 50 }, (_, i) => off + i)).filter(Boolean).length;
  }
  assert.equal(g.state("heavy", "s1").paceProven, true);
  // legit re-reads denied records once pace is proven (farm trace pattern)
  clock += 3000;
  admitted += g.admitRecords("heavy", "s1", Array.from({ length: 500 }, (_, i) => i)).filter(Boolean).length - admitted;
  assert.equal(admitted, 500);
  const g2 = createU3Guard({ mode: "enforce", now: () => clock });
  g2.observeExport("exp", "s1");
  clock += 60000;
  assert.equal(g2.state("exp", "s1").paceProven, false);
  assert.equal(g2.admitRecords("exp", "s1", Array.from({ length: 600 }, (_, i) => i)).filter(Boolean).length, 150);
});
