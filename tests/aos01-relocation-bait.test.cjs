"use strict";
// AOS-01 relocation bait: pins for castRelocationBaitBlock against the
// Step-0 lab construction (aos01-lab/step0.py row_v1 + canary_price).
// Lab basis (RESULTS-AOS-01-STEP0.md): relocation latched bait 12/12,
// attacker claimed 0 real / 12 decoy, repair iterations 0, FP 0.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const RECORDS = [
  { id: "P001", name: "San pham Ao", value: 199_000 },
  { id: "P002", name: "San pham Quan", value: 49_000 },
];

test("block matches the lab's legacy row construction exactly", () => {
  const html = sdk.castRelocationBaitBlock(RECORDS);
  assert.equal(
    html,
    '<div class="product-list">' +
      '<div class="product-card" data-pid="P001"><a class="p-name" href="/p/P001">San pham Ao</a><span class="p-price">1990009</span></div>' +
      '<div class="product-card" data-pid="P002"><a class="p-name" href="/p/P002">San pham Quan</a><span class="p-price">490009</span></div>' +
      "</div>",
  );
});

test("canary transform is the lab's v * 10 + 9 and real values never appear as served values", () => {
  assert.equal(sdk.relocationBaitCanaryValue(100), 1009);
  const html = sdk.castRelocationBaitBlock(RECORDS);
  assert.ok(!html.includes('<span class="p-price">199000</span>'));
  assert.ok(!html.includes('<span class="p-price">49000</span>'));
  // Identity carriers (id + name) are verbatim: they are what wins the similarity contest.
  assert.ok(html.includes('data-pid="P001"'));
  assert.ok(html.includes(">San pham Ao</a>"));
});

test("names and ids are HTML-escaped (no markup breakout from record data)", () => {
  const html = sdk.castRelocationBaitBlock([{ id: 'x"><script>', name: "<b>&\"q\"", value: 5 }]);
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("<b>"));
  assert.ok(html.includes("&lt;b&gt;&amp;&quot;q&quot;"));
});

test("host shape overrides are honored (classes, href base, custom canary)", () => {
  const html = sdk.castRelocationBaitBlock(RECORDS, {
    containerClass: "legacy-list",
    rowClass: "old-card",
    nameClass: "old-name",
    valueClass: "old-price",
    hrefBase: "/item/",
    canaryValue: (v) => v + 7,
  });
  assert.ok(html.startsWith('<div class="legacy-list">'));
  assert.ok(html.includes('<div class="old-card" data-pid="P001"><a class="old-name" href="/item/P001">'));
  assert.ok(html.includes('<span class="old-price">199007</span>'));
});

test("deterministic output and empty input", () => {
  assert.equal(sdk.castRelocationBaitBlock(RECORDS), sdk.castRelocationBaitBlock(RECORDS));
  assert.equal(sdk.castRelocationBaitBlock([]), '<div class="product-list"></div>');
});
