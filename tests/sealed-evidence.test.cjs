"use strict";
// SEALED-TRIGGER (C1704) sealed evidence log - tests pin
// seal-before-alert (the store sees the record before any alert
// exists, and a store failure emits no alert at all), dedup
// coalescing, tamper detection on exports, tail-cut detection
// against an anchored tip, and the retry queue.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {
  createSealedEvidenceLog,
  verifySealedEvidenceRecords,
  SEALED_EVIDENCE_GENESIS_SEED,
} = require("../dist/index.js");

const T0 = Date.UTC(2026, 11, 14, 10, 0, 30);
const GENESIS_PREV_HASH = crypto
  .createHash("sha256")
  .update(SEALED_EVIDENCE_GENESIS_SEED, "utf8")
  .digest("hex");

function trip(overrides = {}) {
  return {
    identityHash: "id-hash-a",
    decoyId: "decoy-1",
    scopeVerdict: "in-scope",
    kind: "decoy-trip",
    ...overrides,
  };
}

test("seals into the store before any alert exists, alert references the sealed record", () => {
  let clock = T0;
  const stored = [];
  let alertSeenDuringAppend = "not-called";
  const log = createSealedEvidenceLog({
    now: () => clock,
    store: {
      append(record) {
        stored.push(record);
        // The record is already sealed and chained at append time.
        assert.equal(record.seq, 0);
        assert.equal(record.prevHash, GENESIS_PREV_HASH);
        assert.match(record.contentHash, /^[0-9a-f]{64}$/);
        alertSeenDuringAppend = null;
      },
    },
  });
  const result = log.sealTrip(trip());
  assert.equal(alertSeenDuringAppend, null);
  assert.equal(stored.length, 1);
  assert.equal(result.sealed, true);
  assert.equal(result.deduped, false);
  assert.equal(result.autoBlock, false);
  assert.equal(result.alert.seq, stored[0].seq);
  assert.equal(result.alert.contentHash, stored[0].contentHash);
  assert.equal(result.alert.autoBlock, false);
  // Trip time is coarsened to a 60s bucket, never stored exactly.
  assert.equal(result.record.tsBucket, Math.floor(T0 / 60000) * 60000);
  assert.equal(log.verify().ok, true);
  assert.deepEqual(log.tip(), { seq: 0, contentHash: stored[0].contentHash, count: 1 });
});

test("dedup coalesces same identity + decoy in the window into repeatCount", () => {
  let clock = T0;
  const log = createSealedEvidenceLog({ now: () => clock, dedupWindowMs: 60000 });
  const first = log.sealTrip(trip());
  clock += 10000;
  const second = log.sealTrip(trip());
  clock += 10000;
  const third = log.sealTrip(trip());
  assert.ok(first.alert);
  assert.equal(second.deduped, true);
  assert.equal(second.alert, null);
  assert.equal(third.deduped, true);
  assert.equal(third.repeatCount, 3);
  assert.equal(log.records().length, 1);
  assert.equal(log.records()[0].repeatCount, 3);
  assert.equal(log.verify().ok, true);

  // A different identity or decoy is a new sealed record.
  const otherIdentity = log.sealTrip(trip({ identityHash: "id-hash-b" }));
  const otherDecoy = log.sealTrip(trip({ decoyId: "decoy-2" }));
  assert.equal(otherIdentity.record.seq, 1);
  assert.equal(otherDecoy.record.seq, 2);
  assert.equal(log.verify().ok, true);
});

test("a repeat after the dedup window seals a new record chained to the tip", () => {
  let clock = T0;
  const log = createSealedEvidenceLog({ now: () => clock, dedupWindowMs: 60000 });
  const first = log.sealTrip(trip());
  clock += 61000;
  const again = log.sealTrip(trip());
  assert.equal(again.deduped, false);
  assert.equal(again.record.seq, 1);
  assert.equal(again.record.prevHash, first.record.contentHash);
  assert.equal(again.record.repeatCount, 1);
  assert.ok(again.alert);
  assert.equal(log.verify().ok, true);
});

test("tampering with an exported record breaks verification at that seq", () => {
  let clock = T0;
  const log = createSealedEvidenceLog({ now: () => clock });
  log.sealTrip(trip());
  clock += 1000;
  log.sealTrip(trip({ identityHash: "id-hash-b" }));
  clock += 1000;
  log.sealTrip(trip({ identityHash: "id-hash-c" }));

  const exported = JSON.parse(log.export());
  assert.equal(exported.format, "antiRea-sealed-evidence-log");
  assert.deepEqual(exported.tip, log.tip());
  assert.equal(verifySealedEvidenceRecords(exported.records, exported.tip).ok, true);

  const tampered = JSON.parse(log.export());
  tampered.records[1].decoyId = "decoy-forged";
  const verdict = verifySealedEvidenceRecords(tampered.records, tampered.tip);
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, "tampered");
  assert.equal(verdict.firstBadSeq, 1);
});

test("tail cut is detected against an anchored tip; appending past it stays valid", () => {
  let clock = T0;
  const log = createSealedEvidenceLog({ now: () => clock });
  log.sealTrip(trip());
  clock += 1000;
  log.sealTrip(trip({ identityHash: "id-hash-b" }));
  const anchoredTip = log.tip();
  clock += 1000;
  log.sealTrip(trip({ identityHash: "id-hash-c" }));

  // The anchored record is now an ancestor: still valid.
  assert.equal(log.verify(anchoredTip).ok, true);
  assert.equal(log.verify(log.tip()).ok, true);

  // A truncated export is a valid prefix chain on its own...
  const truncated = log.records().slice(0, 1);
  assert.equal(verifySealedEvidenceRecords(truncated).ok, true);
  // ...but not against the anchored tip.
  const cut = verifySealedEvidenceRecords(truncated, anchoredTip);
  assert.equal(cut.ok, false);
  assert.equal(cut.reason, "tail-cut");

  const forgedTip = { seq: anchoredTip.seq, contentHash: "0".repeat(64), count: anchoredTip.count };
  const mismatch = log.verify(forgedTip);
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.reason, "tip-mismatch");
});

test("store failure queues the trip, emits no unsealed alert, retry flushes in order", () => {
  let clock = T0;
  let failing = true;
  const stored = [];
  const log = createSealedEvidenceLog({
    now: () => clock,
    store: {
      append(record) {
        if (failing) throw new Error("store unavailable");
        stored.push(record);
      },
    },
  });

  const failed = log.sealTrip(trip());
  assert.equal(failed.sealed, false);
  assert.equal(failed.retryQueued, true);
  assert.equal(failed.alert, null);
  assert.equal(failed.record, null);
  assert.equal(failed.autoBlock, false);
  assert.equal(log.pendingCount(), 1);
  assert.equal(log.records().length, 0);
  assert.equal(log.tip(), null);

  // A repeat inside the window coalesces into the queued trip.
  clock += 5000;
  const repeat = log.sealTrip(trip());
  assert.equal(repeat.sealed, false);
  assert.equal(repeat.deduped, true);
  assert.equal(repeat.repeatCount, 2);
  assert.equal(log.pendingCount(), 1);

  // Retry while still failing flushes nothing and keeps order.
  const stillDown = log.retryPending();
  assert.equal(stillDown.flushed, 0);
  assert.equal(stillDown.remaining, 1);
  assert.equal(stillDown.alerts.length, 0);

  failing = false;
  const flushed = log.retryPending();
  assert.equal(flushed.flushed, 1);
  assert.equal(flushed.remaining, 0);
  assert.equal(flushed.records[0].seq, 0);
  assert.equal(flushed.records[0].repeatCount, 2);
  assert.equal(flushed.alerts.length, 1);
  assert.equal(flushed.alerts[0].contentHash, stored[0].contentHash);
  assert.equal(log.pendingCount(), 0);
  assert.equal(log.verify().ok, true);
});

test("invalid trip input is a programmer error, not a queued retry", () => {
  const log = createSealedEvidenceLog({ now: () => T0 });
  assert.throws(() => log.sealTrip(trip({ identityHash: "" })), TypeError);
  assert.throws(() => log.sealTrip(trip({ decoyId: "" })), TypeError);
  assert.equal(log.pendingCount(), 0);
  assert.equal(log.records().length, 0);
});
