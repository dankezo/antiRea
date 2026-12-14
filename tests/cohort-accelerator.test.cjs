"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createUnifiedGuard } = require("../dist/index.js");
const evFail = { mouse: 0, scroll: 0, keys: 0, dwellMs: 100 };
function herd({ fpMode, tripped, ipMode, accel }) {
  let t = 0;
  const g = createUnifiedGuard({ mode: "enforce", datasetSize: 600, now: () => t, cohortAccelerator: accel });
  const got = new Set();
  for (let h = 0; h < 10; h++) {
    g.verify("id" + h, "s", evFail);
    g.observeFingerprint("id" + h, fpMode === "same" ? "fp-herd" : "fp-" + h, tripped && h < 3);
  }
  for (let r = 0; r < 6; r++) for (let h = 0; h < 10; h++) {
    const off = h * 60 + r * 10;
    g.observeRecords("id" + h, "s", off, 10, ipMode === "same" ? "1.2.3.4" : "10.0.0." + h);
    g.admitRecords("id" + h, "s", Array.from({ length: 10 }, (_, k) => off + k))
      .forEach((ok, k) => { if (ok) got.add(off + k); });
  }
  return got.size;
}
test("tripped fingerprint cohort herd caps at group budget 150", () => {
  assert.equal(herd({ fpMode: "same", tripped: true, accel: true }), 150);
});
test("accelerator off keeps baseline herd yield 300", () => {
  assert.equal(herd({ fpMode: "same", tripped: true, accel: false }), 300);
});
test("shared fingerprint without trips does not accelerate", () => {
  assert.equal(herd({ fpMode: "same", tripped: false, accel: true }), 300);
});
test("legit NAT diverse fingerprints unchanged", () => {
  assert.equal(herd({ fpMode: "diff", tripped: false, ipMode: "same", accel: true }), 300);
});
test("observeDecoyTrip feeds cohort after fingerprint", () => {
  let t = 0;
  const g = createUnifiedGuard({ mode: "enforce", datasetSize: 600, now: () => t });
  const got = new Set();
  for (let h = 0; h < 10; h++) { g.verify("id" + h, "s", evFail); g.observeFingerprint("id" + h, "fp-herd"); }
  for (let h = 0; h < 3; h++) g.observeDecoyTrip("id" + h);
  for (let r = 0; r < 6; r++) for (let h = 0; h < 10; h++) {
    const off = h * 60 + r * 10;
    g.observeRecords("id" + h, "s", off, 10, "10.0.0." + h);
    g.admitRecords("id" + h, "s", Array.from({ length: 10 }, (_, k) => off + k))
      .forEach((ok, k) => { if (ok) got.add(off + k); });
  }
  assert.equal(got.size, 150);
});
