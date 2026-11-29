"use strict";
// C-ABT02R step-up consumer: the frozen taxonomy table (C1150,
// taxonomy-classification.md section 4) as routing pins, plus the FP
// leg Danny's build conditions require: a legit user hitting a deny
// point can complete step-up and proceed (no dead ends); a flagged
// session that never steps up stays denied.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const SECRET = "cabt02r-test-secret";
const T0 = 1_700_000_000_000;

test("classification pins the frozen taxonomy table", () => {
  for (const r of ["EXPIRED", "NOT_YET_VALID", "SUBJECT_MISMATCH", "CONFIG_MISMATCH", "CHALLENGE_MISMATCH", "REPLAY", "unknown_action", "export_filter_required", "action-mismatch"]) {
    assert.equal(sdk.classifyDenyReason(r), "action-like", r);
  }
  for (const r of ["RATE_LIMITED", "rate_limit_exceeded", "page_size_exceeded", "max_page_exceeded", "record_budget_exceeded", "export_scope_too_broad"]) {
    assert.equal(sdk.classifyDenyReason(r), "score-like", r);
  }
  for (const r of ["MALFORMED", "UNKNOWN_KEY", "BAD_SIGNATURE", "store_conflict", "store_unavailable", "store_capacity_exceeded", "anything_unlisted"]) {
    assert.equal(sdk.classifyDenyReason(r), "generic-only", r);
  }
  assert.equal(sdk.routeDenyReason(null), "allow");
  assert.equal(sdk.routeDenyReason("SUBJECT_MISMATCH"), "step_up");
  assert.equal(sdk.routeDenyReason("record_budget_exceeded"), "deny");
  assert.equal(sdk.routeDenyReason("store_conflict"), "deny");
});

test("FP leg: a legit user hits an action-like deny, completes step-up, and proceeds (no dead end)", () => {
  let now = T0;
  const consumer = sdk.createStepUpConsumer({ secret: SECRET, now: () => now });
  const hit = consumer.evaluate({ identity: "legit-1", denyPoint: "export", reason: "export_filter_required" });
  assert.equal(hit.decision, "step_up");
  assert.equal(hit.reasonClass, "action-like");
  assert.ok(typeof hit.challenge.token === "string" && hit.challenge.token.length > 0);
  // While the challenge is pending, the user is NOT yet allowed.
  assert.equal(consumer.hasClearance("legit-1", "export"), false);
  const done = consumer.completeStepUp({ identity: "legit-1", denyPoint: "export", token: hit.challenge.token });
  assert.deepEqual(done, { ok: true });
  const after = consumer.evaluate({ identity: "legit-1", denyPoint: "export", reason: "export_filter_required" });
  assert.deepEqual(after, { decision: "allow", viaStepUp: true });
  // Clearance is TTL-bound: after it lapses the deny routes to step_up again.
  now += 901_000;
  assert.equal(consumer.evaluate({ identity: "legit-1", denyPoint: "export", reason: "export_filter_required" }).decision, "step_up");
});

test("a flagged session that never steps up stays denied (step_up forever, never allow)", () => {
  const consumer = sdk.createStepUpConsumer({ secret: SECRET, now: () => T0 });
  for (let i = 0; i < 3; i++) {
    assert.equal(consumer.evaluate({ identity: "flagged-1", denyPoint: "export", reason: "REPLAY" }).decision, "step_up");
  }
  assert.equal(consumer.hasClearance("flagged-1", "export"), false);
});

test("score-like and generic denies stay deny; a step-up clearance never converts them and never crosses deny points", () => {
  const consumer = sdk.createStepUpConsumer({ secret: SECRET, now: () => T0 });
  assert.deepEqual(consumer.evaluate({ identity: "u", denyPoint: "export", reason: "record_budget_exceeded" }), {
    decision: "deny",
    reasonClass: "score-like",
  });
  assert.deepEqual(consumer.evaluate({ identity: "u", denyPoint: "export", reason: "store_conflict" }), {
    decision: "deny",
    reasonClass: "generic-only",
  });
  // Earn a clearance on the action-like export_filter_required deny...
  const hit = consumer.evaluate({ identity: "u", denyPoint: "export", reason: "export_filter_required" });
  consumer.completeStepUp({ identity: "u", denyPoint: "export", token: hit.challenge.token });
  // ...it does not clear a different deny point.
  assert.equal(consumer.evaluate({ identity: "u", denyPoint: "checkout", reason: "SUBJECT_MISMATCH" }).decision, "step_up");
});

test("completion is single-use and bound to the issued challenge, identity and deny point", () => {
  const consumer = sdk.createStepUpConsumer({ secret: SECRET, now: () => T0 });
  const hit = consumer.evaluate({ identity: "a", denyPoint: "export", reason: "EXPIRED" });
  // Another identity cannot complete it.
  assert.deepEqual(consumer.completeStepUp({ identity: "b", denyPoint: "export", token: hit.challenge.token }), {
    ok: false,
    reason: "no_pending_challenge",
  });
  // A valid action token for a DIFFERENT deny point is an action mismatch.
  const other = sdk.issueActionToken(SECRET, "step-up:checkout");
  assert.deepEqual(consumer.completeStepUp({ identity: "a", denyPoint: "export", token: other }), {
    ok: false,
    reason: "action-mismatch",
  });
  // A self-minted token for the right action but not the issued nonce is a challenge mismatch.
  const selfMinted = sdk.issueActionToken(SECRET, "step-up:export");
  assert.deepEqual(consumer.completeStepUp({ identity: "a", denyPoint: "export", token: selfMinted }), {
    ok: false,
    reason: "challenge_mismatch",
  });
  // The real completion works exactly once.
  assert.deepEqual(consumer.completeStepUp({ identity: "a", denyPoint: "export", token: hit.challenge.token }), { ok: true });
  assert.deepEqual(consumer.completeStepUp({ identity: "a", denyPoint: "export", token: hit.challenge.token }), {
    ok: false,
    reason: "no_pending_challenge",
  });
  // Forged token: invalid_signature.
  const hit2 = consumer.evaluate({ identity: "c", denyPoint: "export", reason: "EXPIRED" });
  const forged = sdk.issueActionToken("wrong-secret", "step-up:export");
  assert.deepEqual(consumer.completeStepUp({ identity: "c", denyPoint: "export", token: forged }), {
    ok: false,
    reason: "invalid_signature",
  });
  assert.ok(hit2.challenge.token.length > 0);
});

test("an expired challenge cannot be completed; evaluate issues a fresh one", () => {
  let now = T0;
  const consumer = sdk.createStepUpConsumer({ secret: SECRET, now: () => now, challengeTtlMs: 60_000 });
  const hit = consumer.evaluate({ identity: "a", denyPoint: "export", reason: "EXPIRED" });
  now += 61_000;
  assert.deepEqual(consumer.completeStepUp({ identity: "a", denyPoint: "export", token: hit.challenge.token }), {
    ok: false,
    reason: "challenge_expired",
  });
  const fresh = consumer.evaluate({ identity: "a", denyPoint: "export", reason: "EXPIRED" });
  assert.equal(fresh.decision, "step_up");
  assert.notEqual(fresh.challenge.token, hit.challenge.token);
  assert.deepEqual(consumer.completeStepUp({ identity: "a", denyPoint: "export", token: fresh.challenge.token }), { ok: true });
});

test("no deny routes to allow; construction fails closed on an empty secret", () => {
  const consumer = sdk.createStepUpConsumer({ secret: SECRET, now: () => T0 });
  assert.deepEqual(consumer.evaluate({ identity: "a", denyPoint: "export", reason: null }), { decision: "allow" });
  assert.throws(() => sdk.createStepUpConsumer({ secret: "" }), /non-empty secret/);
});
