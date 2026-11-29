"use strict";
// C-JK07 fixes (AUDIT-C-JK07-stale-data-2026-11-29.md, FINDING-AUDIT):
// F1 LOW - V1 cursor session_mismatch lumped genuine session-binding
// rotation with cross-session replay; fixed with the host-declared
// previousSessionIds rotation window: rotation gets the expired-style
// re-mint recovery (reason session_rotated, authentic fields carried),
// replay still fails bare. Zero change when the option is omitted.
// F2 LOW - canary-echo rotation window: ALREADY PRESENT in this tree
// (previousSecrets/secretGeneration, suite canary-echo-rotation.test.cjs);
// folded in here as boundary pins per the audit's acceptance criteria.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const SECRET = "cjk07-test-secret";
const NOW = 1_700_000_000_000;

test("F1: genuine rotation is session_rotated WITH fields, and the re-minted chain continues", () => {
  const old = sdk.mintCursor(SECRET, { sessionId: "sess-old", position: 40, filterHash: "fh1", now: NOW });
  const rotated = sdk.verifyCursor(SECRET, old, {
    sessionId: "sess-new",
    previousSessionIds: ["sess-old"],
    now: NOW,
  });
  assert.equal(rotated.ok, false);
  assert.equal(rotated.reason, "session_rotated");
  assert.equal(rotated.sessionId, "sess-old"); // the OLD id from the payload
  assert.equal(rotated.position, 40);
  assert.equal(rotated.filterHash, "fh1");
  // Host re-mints at the carried position bound to the CURRENT id: chain continues.
  const fresh = sdk.mintCursor(SECRET, {
    sessionId: "sess-new",
    position: rotated.position,
    filterHash: rotated.filterHash,
    now: NOW,
  });
  assert.equal(sdk.verifyCursor(SECRET, fresh, { sessionId: "sess-new", now: NOW }).ok, true);
});

test("F1: true cross-session replay still fails as bare session_mismatch (no fields)", () => {
  const foreign = sdk.mintCursor(SECRET, { sessionId: "sess-attacker", position: 40, now: NOW });
  const r = sdk.verifyCursor(SECRET, foreign, {
    sessionId: "sess-new",
    previousSessionIds: ["sess-old"],
    now: NOW,
  });
  assert.deepEqual(r, { ok: false, reason: "session_mismatch" });
});

test("F1: without previousSessionIds, behavior is byte-identical to before (rotation = session_mismatch)", () => {
  const old = sdk.mintCursor(SECRET, { sessionId: "sess-old", position: 40, now: NOW });
  assert.deepEqual(sdk.verifyCursor(SECRET, old, { sessionId: "sess-new", now: NOW }), {
    ok: false,
    reason: "session_mismatch",
  });
  // An empty list is the same as omitting the option.
  assert.deepEqual(sdk.verifyCursor(SECRET, old, { sessionId: "sess-new", previousSessionIds: [], now: NOW }), {
    ok: false,
    reason: "session_mismatch",
  });
});

test("F1: rotation recovery never outranks forgery or poison - bad signature and BLOCKED keep their reasons", () => {
  const old = sdk.mintCursor(SECRET, { sessionId: "sess-old", position: 40, now: NOW });
  assert.deepEqual(
    sdk.verifyCursor("wrong-secret", old, { sessionId: "sess-new", previousSessionIds: ["sess-old"], now: NOW }),
    { ok: false, reason: "bad_signature" },
  );
  const poisoned = sdk.mintCursor(SECRET, { sessionId: "sess-old", position: 40, poisoned: true, now: NOW });
  assert.deepEqual(
    sdk.verifyCursor(SECRET, poisoned, { sessionId: "sess-new", previousSessionIds: ["sess-old"], now: NOW }),
    { ok: false, reason: "BLOCKED" },
  );
});

test("F1: an expired rotated cursor reports expired (the older re-mint path), not session_rotated", () => {
  const old = sdk.mintCursor(SECRET, { sessionId: "sess-old", position: 40, ttlMs: 1_000, now: NOW });
  const r = sdk.verifyCursor(SECRET, old, {
    sessionId: "sess-new",
    previousSessionIds: ["sess-old"],
    now: NOW + 60_000,
  });
  assert.equal(r.reason, "expired");
});

test("F2 boundary: echo id under a retired secret verifies inside the window and reports the previous generation", () => {
  const id = sdk.mintEchoId("cjk07-echo-old", { mintedFor: "account:a", now: NOW, ttlMs: 60_000 });
  const v = sdk.verifyEchoId("cjk07-echo-new", id, { now: NOW + 1_000, previousSecrets: ["cjk07-echo-old"] });
  assert.equal(v.ok, true);
  assert.equal(v.secretGeneration, "previous");
  assert.equal(v.previousSecretIndex, 0);
});

test("F2 boundary: outside the window (secret not listed / removed) the same id fails as bad_signature", () => {
  const id = sdk.mintEchoId("cjk07-echo-old", { mintedFor: "account:a", now: NOW, ttlMs: 60_000 });
  assert.deepEqual(sdk.verifyEchoId("cjk07-echo-new", id, { now: NOW + 1_000 }), {
    ok: false,
    reason: "bad_signature",
  });
  assert.deepEqual(sdk.verifyEchoId("cjk07-echo-new", id, { now: NOW + 1_000, previousSecrets: ["some-other-secret"] }), {
    ok: false,
    reason: "bad_signature",
  });
  // And resolveEchoFrom treats it as an ordinary unknown id (feeds nothing).
  assert.equal(sdk.resolveEchoFrom("cjk07-echo-new", id, { now: NOW + 1_000 }), undefined);
});
