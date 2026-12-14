"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createUnifiedGuard } = require("../dist/index.js");

test("unified shadow default: nothing enforced", () => {
  const g = createUnifiedGuard();
  g.observeExport("bot", "s");
  assert.equal(g.admitRecords("bot", "s", Array.from({length:600},(_,i)=>i)).every(Boolean), true);
});

test("unified export capped 150, earned trust exempt", () => {
  const g = createUnifiedGuard({ mode: "enforce" });
  g.observeExport("bot", "s");
  assert.equal(g.admitRecords("bot", "s", Array.from({length:600},(_,i)=>i)).filter(Boolean).length, 150);
  g.setTrustDays("alice", 30); g.observeExport("alice", "s");
  assert.equal(g.admitRecords("alice", "s", Array.from({length:600},(_,i)=>i)).every(Boolean), true);
});

test("unified chapter reader verify+human pace uncapped, fast bot capped", () => {
  let t = 0;
  const g = createUnifiedGuard({ mode: "enforce", now: () => t });
  g.verify("reader", "s", { mouse: 9, scroll: 2, keys: 1, dwellMs: 5000 });
  let got = 0;
  for (let p = 0; p < 10; p++) { t += 2000; g.observePage("reader", "s", p); g.observeRecords("reader", "s", p*20, 20);
    got += g.admitRecords("reader", "s", Array.from({length:20},(_,i)=>p*20+i)).filter(Boolean).length; }
  assert.equal(got, 200);
  g.verify("bot", "s", { mouse: 9, scroll: 2, keys: 1, dwellMs: 5000 });
  got = 0;
  for (let p = 0; p < 30; p++) { t += 10; g.observePage("bot", "s", p); g.observeRecords("bot", "s", p*20, 20);
    got += g.admitRecords("bot", "s", Array.from({length:20},(_,i)=>p*20+i)).filter(Boolean).length; }
  assert.equal(got, 150);
});

test("unified herd signal alone never caps verified legit", () => {
  const g = createUnifiedGuard({ mode: "enforce" });
  g.verify("alice", "s", { mouse: 9, scroll: 2, keys: 1, dwellMs: 5000 });
  const ids = Array.from({length:60},(_,i)=>i);
  g.observeRecords("alice", "s", 0, 60, "1.2.3.4");
  assert.equal(g.admitRecords("alice", "s", ids).every(Boolean), true);
});

test("unified canary T3 session-bound, shared identity recovers", () => {
  const g = createUnifiedGuard({ mode: "enforce" });
  const d = g.observeExport("shared", "bot-sid");
  assert.equal(g.useCanary("shared", "bot-sid", d.decoyCanaryToken).blocked, true);
  g.verify("shared", "legit-sid", { mouse: 9, scroll: 2, keys: 1, dwellMs: 5000 });
  assert.equal(g.state("shared", "legit-sid").t3, false);
});

test("unified herd partition group-capped, verified legit exempt", () => {
  const g = createUnifiedGuard({ mode: "enforce", datasetSize: 600 });
  let got = 0;
  for (let h = 0; h < 10; h++) for (const [off, lim] of [[h*60,50],[h*60+50,10]]) {
    g.observeRecords("herd-"+h, "s", off, lim, "127.0.0.1");
    got += g.admitRecords("herd-"+h, "s", Array.from({length:lim},(_,k)=>off+k)).filter(Boolean).length;
  }
  // Sequential-arrival herd: partition evidence needs >= 5 members
  // (or >= 300 combined) so disjoint NAT readers are not swept;
  // yield is bounded at 240 here, 150 for round-robin arrival.
  assert.ok(got <= 240, "herd yield " + got);
});

const evPass = { mouse: 9, scroll: 2, keys: 1, dwellMs: 5000 };
const evFail = { mouse: 0, scroll: 0, keys: 0, dwellMs: 100 };

test("unified verify allowance is finite: stress export/shuffled capped 600 (C1701 hole 1)", () => {
  const g = createUnifiedGuard({ mode: "enforce", datasetSize: 10000 });
  g.verify("bot", "s", evPass);
  g.observeExport("bot", "s");
  assert.equal(g.admitRecords("bot", "s", Array.from({ length: 10000 }, (_, i) => i)).filter(Boolean).length, 600);
  assert.equal(g.state("bot", "s").recordsRequested, 10000);
});

test("unified verify herd partition group-capped at 300 (C1701 hole 1)", () => {
  let t = 0;
  const g = createUnifiedGuard({ mode: "enforce", datasetSize: 600, now: () => t });
  for (let h = 0; h < 10; h++) g.verify("herd" + h, "s", evPass);
  const got = new Set();
  for (let round = 0; round < 6; round++) {
    for (let h = 0; h < 10; h++) {
      const off = h * 60 + round * 10;
      g.observeRecords("herd" + h, "s", off, 10, "10.0.0." + h);
      g.admitRecords("herd" + h, "s", Array.from({ length: 10 }, (_, k) => off + k))
        .forEach((ok, k) => { if (ok) got.add(off + k); });
    }
    t += 6000; // 100/min/id human pace
  }
  assert.ok(got.size <= 300, "verify herd yield " + got.size);
});

test("unified shuffled bot capped 150, shuffled verify heavy browsing kept (C1701 hole 2)", () => {
  let t = 0;
  const g = createUnifiedGuard({ mode: "enforce", datasetSize: 600, now: () => t });
  g.verify("bot", "s", evFail);
  let got = 0;
  for (const off of [300, 0, 500, 100, 400, 200, 550, 50, 450, 150, 350, 250]) {
    t += 500;
    g.observeRecords("bot", "s", off, 50, "10.1.0.1");
    got += g.admitRecords("bot", "s", Array.from({ length: 50 }, (_, k) => off + k)).filter(Boolean).length;
  }
  assert.equal(got, 150);
  // Legit heavy shuffled browsing, verify-pass, burst page pace: kept.
  const g2 = createUnifiedGuard({ mode: "enforce", datasetSize: 600, now: () => t });
  g2.verify("heavy", "s", evPass);
  let got2 = 0;
  for (const p of [7, 2, 11, 0, 5, 13, 3, 9, 1, 12, 4, 10, 6, 8]) {
    t += 80;
    g2.observeRecords("heavy", "s", p * 20, 20, "192.0.2.5");
    got2 += g2.admitRecords("heavy", "s", Array.from({ length: 20 }, (_, k) => p * 20 + k)).filter(Boolean).length;
  }
  assert.equal(got2, 280);
});

test("unified NAT verify-fail overlapping users not group-swept (C1701 hole 3)", () => {
  let t = 0;
  const g = createUnifiedGuard({ mode: "enforce", datasetSize: 600, now: () => t });
  let want = 0, got = 0;
  for (let u = 0; u < 50; u++) {
    const n = u < 40 ? 60 : 300;
    const start = (u * 37) % 200;
    g.verify("nat" + u, "s" + u, evFail);
    for (let off = 0; off < n; off += 20) {
      t += 2000;
      g.observeRecords("nat" + u, "s" + u, start + off, 20, "203.0.113.7");
      got += g.admitRecords("nat" + u, "s" + u, Array.from({ length: 20 }, (_, k) => start + off + k)).filter(Boolean).length;
    }
    want += n;
  }
  assert.equal(got, want);
});

test("unified chapter pace wall is the nominal 6000/min (C1701 hole 3)", () => {
  for (const [pace, expect] of [[5900, 600], [6000, 600], [6100, 150]]) {
    let t = 0;
    const g = createUnifiedGuard({ mode: "enforce", datasetSize: 600, now: () => t });
    g.verify("reader", "s", evPass);
    let got = 0;
    for (let off = 0; off < 600; off += 20) {
      t += 20 / pace * 60000;
      g.observeRecords("reader", "s", off, 20, "192.0.2.1");
      got += g.admitRecords("reader", "s", Array.from({ length: 20 }, (_, k) => off + k)).filter(Boolean).length;
    }
    assert.equal(got, expect, "pace " + pace);
  }
});
