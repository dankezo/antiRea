"use strict";
// C-JK04 poisoned armor: the design's 10 test pins
// (DESIGN-C-JK04-poisoned-armor-2026-11-29.md Q8) as real tests.
// Build gate: the FP-compensation measurement ran FIRST under the
// frozen registration REGISTRATION-C-JK04-FP-MEASURE-2026-11-30.md
// (raw FP 9/2000 = 0.45%, compensation 9/9, attackers 200/200,
// double run byte-identical) - verdict BUILD.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const SECRET = "cjk04-test-secret";
const NOW = 1_700_000_000_000;

// Hand-craft a token with an arbitrary payload signed by an arbitrary key.
function craftToken(secret, payload) {
  const crypto = require("node:crypto");
  const part = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(part).digest();
  return `${part}.${Buffer.from(sig).toString("base64url")}`;
}

const v1Opts = { sessionId: "sess-A", position: 40, now: NOW };
const v2Auth = { ledgerVersion: 3, sequence: 7 };
const v2Opts = { subject: "user-1", scope: "catalog", position: 40, authority: v2Auth, now: NOW };
const v2Verify = { subject: "user-1", scope: "catalog", authority: v2Auth, now: NOW };

test("pin 1: poisoned armor never validates with the correct secret (V1 + V2)", () => {
  const p1 = sdk.mintCursor(SECRET, { ...v1Opts, poisoned: true });
  assert.deepEqual(sdk.verifyCursor(SECRET, p1, { sessionId: "sess-A", now: NOW }), { ok: false, reason: "BLOCKED" });
  const p2 = sdk.mintCursorV2(SECRET, { ...v2Opts, poisoned: true });
  assert.deepEqual(sdk.verifyCursorV2(SECRET, p2, v2Verify), { ok: false, reason: "BLOCKED" });
});

test("pin 2: poisoned armor presented cross-session is BLOCKED, not session/binding mismatch", () => {
  const p1 = sdk.mintCursor(SECRET, { ...v1Opts, poisoned: true });
  assert.deepEqual(sdk.verifyCursor(SECRET, p1, { sessionId: "sess-B", now: NOW }), { ok: false, reason: "BLOCKED" });
  const p2 = sdk.mintCursorV2(SECRET, { ...v2Opts, poisoned: true });
  assert.deepEqual(sdk.verifyCursorV2(SECRET, p2, { ...v2Verify, subject: "user-2" }), { ok: false, reason: "BLOCKED" });
});

test("pin 3: new armor minted after clean validates (V1 + V2)", () => {
  const c1 = sdk.mintCursor(SECRET, v1Opts);
  assert.equal(sdk.verifyCursor(SECRET, c1, { sessionId: "sess-A", now: NOW }).ok, true);
  const c2 = sdk.mintCursorV2(SECRET, v2Opts);
  assert.equal(sdk.verifyCursorV2(SECRET, c2, v2Verify).ok, true);
});

test("pin 4: expired poisoned armor is BLOCKED, never expired (no re-mint leak)", () => {
  const p1 = sdk.mintCursor(SECRET, { ...v1Opts, poisoned: true, ttlMs: 1_000 });
  const r1 = sdk.verifyCursor(SECRET, p1, { sessionId: "sess-A", now: NOW + 60_000 });
  assert.deepEqual(r1, { ok: false, reason: "BLOCKED" }); // no payload fields carried
  const p2 = sdk.mintCursorV2(SECRET, { ...v2Opts, poisoned: true, ttlMs: 1_000 });
  assert.deepEqual(sdk.verifyCursorV2(SECRET, p2, { ...v2Verify, now: NOW + 60_000 }), { ok: false, reason: "BLOCKED" });
});

test("pin 5: secret rotation does not resurrect poisoned armor (label degrades to bad_signature, still refused)", () => {
  const p1 = sdk.mintCursor(SECRET, { ...v1Opts, poisoned: true });
  assert.deepEqual(sdk.verifyCursor("rotated-secret", p1, { sessionId: "sess-A", now: NOW }), {
    ok: false,
    reason: "bad_signature",
  });
});

test("pin 6: step-up self-resolution path - new armor after pass validates; re-touch re-poisons", () => {
  // Host gate model: mint poisoned while flagged; after a verified
  // step-up pass the identity is self-resolved and the host mints clean.
  const flagged = sdk.mintCursor(SECRET, { ...v1Opts, poisoned: true });
  assert.equal(sdk.verifyCursor(SECRET, flagged, { sessionId: "sess-A", now: NOW }).reason, "BLOCKED");
  const afterPass = sdk.mintCursor(SECRET, { ...v1Opts, position: 41 });
  assert.equal(sdk.verifyCursor(SECRET, afterPass, { sessionId: "sess-A", now: NOW }).ok, true);
  const repoisoned = sdk.mintCursor(SECRET, { ...v1Opts, position: 42, poisoned: true });
  assert.equal(sdk.verifyCursor(SECRET, repoisoned, { sessionId: "sess-A", now: NOW }).reason, "BLOCKED");
  // The originally held poisoned cursor stays dead throughout.
  assert.equal(sdk.verifyCursor(SECRET, flagged, { sessionId: "sess-A", now: NOW }).reason, "BLOCKED");
});

test("pin 7: forgery carrying the marker with a garbage signature is bad_signature, never BLOCKED", () => {
  const forged = craftToken("attacker-secret", { v: 1, sid: "sess-A", pos: 40, iat: NOW, exp: NOW + 300_000, blk: 1 });
  assert.deepEqual(sdk.verifyCursor(SECRET, forged, { sessionId: "sess-A", now: NOW }), {
    ok: false,
    reason: "bad_signature",
  });
});

test("pin 8: V2 allowlist boundary - unknown key is unexpected_fields; the blk key itself is admitted", () => {
  const unknown = craftToken(SECRET, {
    v: 2, sub: "user-1", scope: "catalog", pos: 40, seq: 7, lv: 3, iat: NOW, exp: NOW + 300_000, zzz: 1,
  });
  assert.deepEqual(sdk.verifyCursorV2(SECRET, unknown, v2Verify), { ok: false, reason: "unexpected_fields" });
  // blk admitted by the allowlist: a correctly signed poisoned token
  // reaches the BLOCKED check instead of dying at the allowlist.
  const poisoned = sdk.mintCursorV2(SECRET, { ...v2Opts, poisoned: true });
  assert.deepEqual(sdk.verifyCursorV2(SECRET, poisoned, v2Verify), { ok: false, reason: "BLOCKED" });
});

test("pin 9: bystander - an unflagged identity's armor is unaffected by another identity's poisoned armor", () => {
  const bystander = sdk.mintCursor(SECRET, { sessionId: "sess-bystander", position: 40, now: NOW });
  assert.equal(sdk.verifyCursor(SECRET, bystander, { sessionId: "sess-bystander", now: NOW }).ok, true);
});

test("pin 10: trigger discipline via the shipped corroboration tracker - 1 hit mints clean, corroboration mints poisoned", () => {
  const tracker = sdk.createTrapCorroborationTracker({ windowMs: 3_600_000 });
  const hostMint = (identity, ts) => {
    const state = tracker.check(identity, ts);
    const poisoned = state.taint === "corroborated";
    return sdk.mintCursor(SECRET, { sessionId: identity, position: 1, now: ts, poisoned });
  };
  // One hit: uncorroborated, never eligible - armor must be clean.
  tracker.recordHit({ identity: "id-single", ts: NOW, path: "/canary/x" });
  const single = hostMint("id-single", NOW + 1_000);
  assert.equal(sdk.verifyCursor(SECRET, single, { sessionId: "id-single", now: NOW + 1_000 }).ok, true);
  // Two hits inside the window: corroborated - armor is poisoned.
  tracker.recordHit({ identity: "id-double", ts: NOW, path: "/canary/x" });
  tracker.recordHit({ identity: "id-double", ts: NOW + 60_000, path: "/canary/y" });
  const dbl = hostMint("id-double", NOW + 61_000);
  assert.equal(sdk.verifyCursor(SECRET, dbl, { sessionId: "id-double", now: NOW + 61_000 }).reason, "BLOCKED");
});
