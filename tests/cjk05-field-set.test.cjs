"use strict";
// C-JK05 field-set matching (N13) in form-armor.ts: the lab's 10
// frozen arms (c-jk05-lab/step0.cjs, seed 20315002, PASS-lab C1156)
// replayed against the shipped checkFormFieldSet. Advisory/weak vs
// REA by frozen value ceiling: an REA submitting exactly the issued
// set passes; this catches kit form-fillers that add/drop fields.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const ISSUED = ["name", "email", "address[city]", "address[zip]", "comment"];
const STRICT = { frameworkFields: ["__state"] };
const TOLERATE = { frameworkFields: ["__state"], tolerateUnexpected: true };
const check = (issued, names, opts) => sdk.checkFormFieldSet(issued, names, opts);

test("arm A: genuine exact issued set + 1 own param passes", () => {
  assert.deepEqual(check(ISSUED, [...ISSUED, "antibot_hmac"], STRICT), { verdict: "pass", reason: "ok" });
});

test("arm B: an added strange field is unexpected_field", () => {
  assert.deepEqual(check(ISSUED, [...ISSUED, "extra_field"], STRICT), {
    verdict: "unexpected_field",
    reason: "unexpected:extra_field",
  });
});

test("arm C: a dropped required field is missing_field", () => {
  assert.deepEqual(check(ISSUED, ISSUED.filter(n => n !== "email"), STRICT), {
    verdict: "missing_field",
    reason: "missing:email",
  });
});

test("arm D: a framework field declared in advance passes", () => {
  assert.deepEqual(check(ISSUED, [...ISSUED, "__state"], STRICT), { verdict: "pass", reason: "ok" });
  // Undeclared, the same field is unexpected: declarations are in advance or not at all.
  assert.equal(check(ISSUED, [...ISSUED, "__state"], {}).verdict, "unexpected_field");
});

test("arm E: a parent declaration covers its bracketed children (path law)", () => {
  assert.deepEqual(check(["name", "email", "address", "comment"], ISSUED, STRICT), { verdict: "pass", reason: "ok" });
});

test("arm F: a child declaration does not cover a sibling child", () => {
  assert.deepEqual(check(["name", "email", "address[city]", "comment"], ISSUED, STRICT), {
    verdict: "unexpected_field",
    reason: "unexpected:address[zip]",
  });
});

test("arm G: a missing own (honeypot) field passes - the frozen blind spot", () => {
  assert.deepEqual(check([...ISSUED, "antibot_hp"], ISSUED, STRICT), { verdict: "pass", reason: "ok" });
});

test("arm H1: tolerateUnexpected tolerates the extra field", () => {
  assert.deepEqual(check(ISSUED, [...ISSUED, "extra_field"], TOLERATE), { verdict: "pass", reason: "ok" });
});

test("arm H2: tolerateUnexpected still flags a missing field", () => {
  assert.deepEqual(check(ISSUED, ISSUED.filter(n => n !== "email"), TOLERATE), {
    verdict: "missing_field",
    reason: "missing:email",
  });
});

test("arm I: no submission in scope passes as not_a_submission", () => {
  assert.deepEqual(check(ISSUED, null, STRICT), { verdict: "pass", reason: "not_a_submission" });
});

test("frozen order: unexpected is reported before missing when both are wrong", () => {
  const names = [...ISSUED.filter(n => n !== "email"), "extra_field"];
  assert.equal(check(ISSUED, names, STRICT).verdict, "unexpected_field");
});

test("requireComplete off: a dropped field passes, an added field still flags", () => {
  const lax = { frameworkFields: ["__state"], requireComplete: false };
  assert.deepEqual(check(ISSUED, ISSUED.filter(n => n !== "email"), lax), { verdict: "pass", reason: "ok" });
  assert.equal(check(ISSUED, [...ISSUED, "extra_field"], lax).verdict, "unexpected_field");
});
