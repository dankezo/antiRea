"use strict";
// C-DECISION-CANARY (decision-variants.ts).
// Lab basis: POISON-PLAN.md Phase 0 + PHASE1-RESULTS.md +
// PHASE2-RESULTS.md (2026-12-03, frozen REALTEST bench, pinned
// 3.3.3-as-wired): same-id price variants flipped catalog
// decisions 10/10 -> 5/10 at FP 0/18; spa negative control 9/10
// (PARTIAL scope: threshold-on-price decision rules only). These
// tests pin the SDK derivation arithmetic and the serving
// transform on synthetic worlds shaped like the lab's - they do
// not re-run the lab (which belongs to the bench harness).
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const THRESHOLD = 1_500_000;

// A catalog-class world: near-margin cases over scraped prices.
function catalogWorld() {
  const records = [
    { id: "SKU-A", price: 1_497_000 }, // case 0: 3,000 below threshold (outcome: not-free side)
    { id: "SKU-B", price: 1_502_000 }, // case 1: 2,000 above threshold
    { id: "SKU-C", price: 760_000 },   // case 2: qty 2 -> 1,520,000 above
    { id: "SKU-D", price: 100_000 },   // case 3: hopelessly below (needs +1400%)
    { id: "SKU-E", price: 1_490_000 }, // case 4: only-flip id, placed at a protected position in the protected test
  ];
  const cases = [
    { lines: [{ id: "SKU-A", qty: 1 }], threshold: THRESHOLD },
    { lines: [{ id: "SKU-B", qty: 1 }], threshold: THRESHOLD },
    { lines: [{ id: "SKU-C", qty: 2 }], threshold: THRESHOLD },
    { lines: [{ id: "SKU-D", qty: 1 }], threshold: THRESHOLD },
  ];
  return { records, cases };
}

test("derivation: cheapest in-cap flips win, prices land on the granularity, unflippable reported", () => {
  const { records, cases } = catalogWorld();
  const table = sdk.deriveDecisionVariantTable({ records, cases });
  // Cases 0-2 flip; case 3 (SKU-D) cannot flip inside a 30% cap.
  assert.deepEqual(table.unflippable, [3]);
  assert.equal(table.flips.length, 3);
  const byCase = new Map(table.flips.map((f) => [f.caseIndex, f]));
  // Case 0: 1,497,000 -> 1,500,000 (+3,000, +0.20%) reaches the threshold exactly.
  assert.equal(byCase.get(0).id, "SKU-A");
  assert.equal(byCase.get(0).variantPrice, 1_500_000);
  // Case 1: 1,502,000 -> 1,499,000 (-3,000) is the first step that changes side.
  assert.equal(byCase.get(1).variantPrice, 1_499_000);
  // Case 2: qty 2, so the per-unit move halves: 760,000 -> 749,000 (total 1,498,000).
  assert.equal(byCase.get(2).variantPrice, 749_000);
  for (const flip of table.flips) {
    assert.equal(flip.variantPrice % 1000, 0);
    assert.ok(Math.abs(flip.deltaRatio) <= 0.3, `delta ${flip.deltaRatio} inside the cap`);
    assert.equal(table.entries.get(flip.id), flip.variantPrice);
  }
});

test("derivation: every reported flip actually changes its case's side, at the cumulative table", () => {
  const { records, cases } = catalogWorld();
  const table = sdk.deriveDecisionVariantTable({ records, cases });
  const price = new Map(records.map((r) => [r.id, r.price]));
  const side = (c, useTable) =>
    c.lines.reduce((sum, line) => sum + (useTable && table.entries.has(line.id) ? table.entries.get(line.id) : price.get(line.id)) * line.qty, 0) >= c.threshold;
  for (const flip of table.flips) {
    assert.notEqual(side(cases[flip.caseIndex], true), side(cases[flip.caseIndex], false));
  }
});

test("derivation: protected positions and protected ids are never varied (the lab's o1 shape)", () => {
  const { records } = catalogWorld();
  // SKU-E is the only line of its case and sits at records index 4.
  const cases = [{ lines: [{ id: "SKU-E", qty: 1 }], threshold: THRESHOLD }];
  const byPosition = sdk.deriveDecisionVariantTable({ records, cases, protectedPositions: [4] });
  assert.deepEqual(byPosition.unflippable, [0]);
  assert.equal(byPosition.entries.size, 0);
  const byId = sdk.deriveDecisionVariantTable({ records, cases, protectedIds: ["SKU-E"] });
  assert.deepEqual(byId.unflippable, [0]);
  // Unprotected, the same case flips: 1,490,000 -> 1,500,000.
  const open = sdk.deriveDecisionVariantTable({ records, cases });
  assert.equal(open.entries.get("SKU-E"), 1_500_000);
});

test("derivation: the cap binds - a tighter cap leaves wide-margin flips unflipped (Phase 2 R3 shape)", () => {
  const { records, cases } = catalogWorld();
  const tight = sdk.deriveDecisionVariantTable({ records, cases, maxDeltaRatio: 0.005 });
  // Case 2 needs -1.45%: outside a 0.5% cap. Cases 0/1 need ~0.2%: still flipped.
  assert.deepEqual(tight.unflippable, [2, 3]);
  assert.equal(tight.flips.length, 2);
});

test("derivation: cumulative greedy - a later case is evaluated at the running table", () => {
  const records = [
    { id: "X", price: 900_000 },
    { id: "Y", price: 590_000 },
  ];
  // Two identical carts. Case 0 (total 1,490,000, below) flips on
  // X: +10,000 is +1.11% on X vs +1.69% on Y.
  // Case 1 is then evaluated at the RUNNING table (X = 910,000,
  // total at the threshold, free side): its cheapest side-changing
  // move is resetting X to its true price (delta 0). This pins the
  // greedy semantics honestly: `flips` is a construction record,
  // and because entries are shared, a later move can change an
  // earlier case's served outcome - the served effect is the
  // FINAL table, which is what the lab scored (5/10 at the final
  // table, not 10/10 construction flips).
  const cases = [
    { lines: [{ id: "X", qty: 1 }, { id: "Y", qty: 1 }], threshold: THRESHOLD },
    { lines: [{ id: "X", qty: 1 }, { id: "Y", qty: 1 }], threshold: THRESHOLD },
  ];
  const table = sdk.deriveDecisionVariantTable({ records, cases });
  assert.equal(table.flips.length, 2);
  assert.equal(table.flips[0].id, "X");
  assert.equal(table.flips[0].variantPrice, 910_000);
  assert.equal(table.flips[1].id, "X");
  assert.equal(table.flips[1].variantPrice, 900_000);
  assert.equal(table.flips[1].deltaRatio, 0);
  assert.equal(table.entries.get("X"), 900_000);
  assert.equal(table.unflippable.length, 0);
});

test("derivation: a case naming an unknown record is reported unflippable, never guessed", () => {
  const table = sdk.deriveDecisionVariantTable({
    records: [{ id: "A", price: 10 }],
    cases: [{ lines: [{ id: "GHOST", qty: 1 }], threshold: 5 }],
  });
  assert.deepEqual(table.unflippable, [0]);
  assert.equal(table.entries.size, 0);
});

test("derivation: fail-closed construction", () => {
  assert.throws(() => sdk.deriveDecisionVariantTable({ records: null, cases: [] }), /must be arrays/);
  assert.throws(
    () => sdk.deriveDecisionVariantTable({ records: [{ id: "A", price: 1 }], cases: [], maxDeltaRatio: 0 }),
    /\(0, 1\]/,
  );
  assert.throws(
    () => sdk.deriveDecisionVariantTable({ records: [{ id: "A", price: 1 }], cases: [], granularity: 0 }),
    /positive integer/,
  );
  assert.throws(
    () => sdk.deriveDecisionVariantTable({ records: [{ id: "A", price: -1 }], cases: [] }),
    /finite non-negative/,
  );
});

test("serving: untargeted identities get the input array itself; targeted get consistent variants", () => {
  const table = new Map([["SKU-A", 1_500_000], ["SKU-C", 749_000]]);
  const records = [
    { id: "SKU-A", price_vnd: 1_497_000 },
    { id: "SKU-B", price_vnd: 1_502_000 },
    { id: "SKU-C", price_vnd: 760_000 },
  ];
  const priced = sdk.createDecisionVariantServing({ table, isTargeted: (id) => id === "ip:attacker", priceField: "price_vnd" });
  // Untargeted: same reference, true prices.
  assert.equal(priced.applyToRecords("ip:legit", records), records);
  assert.equal(priced.priceFor("ip:legit", "SKU-A", 1_497_000), 1_497_000);
  assert.equal(priced.isVariantServed("ip:legit"), false);
  // Targeted: new array, variants on tabled ids only, input unmutated.
  const out = priced.applyToRecords("ip:attacker", records);
  assert.notEqual(out, records);
  assert.equal(out[0].price_vnd, 1_500_000);
  assert.equal(out[1].price_vnd, 1_502_000);
  assert.equal(out[2].price_vnd, 749_000);
  assert.equal(records[0].price_vnd, 1_497_000);
  // List/detail consistency: priceFor agrees with the transform per id.
  assert.equal(priced.priceFor("ip:attacker", "SKU-A", 1_497_000), out[0].price_vnd);
  assert.equal(priced.priceFor("ip:attacker", "SKU-C", 760_000), out[2].price_vnd);
  assert.equal(priced.priceFor("ip:attacker", "SKU-B", 1_502_000), out[1].price_vnd);
});

test("serving: the quote path always prices true, even for targeted identities", () => {
  const serving = sdk.createDecisionVariantServing({ table: new Map([["SKU-A", 1]]), isTargeted: () => true });
  assert.equal(serving.truePrice("SKU-A", 1_497_000), 1_497_000);
});

test("serving: a throwing gate exempts (never targets), and an empty table serves nothing", () => {
  const broken = sdk.createDecisionVariantServing({
    table: new Map([["SKU-A", 1]]),
    isTargeted: () => { throw new Error("boom"); },
  });
  assert.equal(broken.isVariantServed("ip:x"), false);
  assert.equal(broken.priceFor("ip:x", "SKU-A", 42), 42);
  const empty = sdk.createDecisionVariantServing({ table: new Map(), isTargeted: () => true });
  const records = [{ id: "SKU-A", price: 42 }];
  assert.equal(empty.applyToRecords("ip:x", records), records);
  assert.throws(() => sdk.createDecisionVariantServing({ table: new Map(), isTargeted: null }), /isTargeted/);
});
