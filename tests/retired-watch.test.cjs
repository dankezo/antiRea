"use strict";
// RETIRED-WATCH (C1706) - tests pin the retired label and
// stale-copy note, the identical deny shape across states,
// rotation sealing, expiry past maxAgeDays, coverage counting
// only live traps, and the 5-per-10-minutes flood cap with the
// full log retained.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createRetiredWatch,
  RETIRED_WATCH_DENY_SHAPE,
  RETIRED_WATCH_STALE_COPY_NOTE,
} = require("../dist/index.js");
const { createSealedEvidenceLog } = require("../dist/index.js");

const T0 = Date.UTC(2026, 11, 14, 10, 0, 0);
const DAY_MS = 24 * 60 * 60 * 1000;

test("live trip alerts with no stale-copy label and never auto-blocks", () => {
  const watch = createRetiredWatch({ now: () => T0 });
  const registered = watch.registerTrap("trap-1");
  assert.equal(registered.state, "live");
  assert.equal(registered.alreadyRegistered, false);
  assert.equal(watch.registerTrap("trap-1").alreadyRegistered, true);

  const evidence = watch.trip("trap-1", "id-hash-a");
  assert.equal(evidence.state, "live");
  assert.equal(evidence.retired, false);
  assert.equal(evidence.watched, true);
  assert.equal(evidence.alert, true);
  assert.equal(evidence.staleCopyNote, null);
  assert.equal(evidence.autoBlock, false);
  assert.deepEqual(evidence.denyShape, { ...RETIRED_WATCH_DENY_SHAPE });
});

test("rotate seals a trap-retired event and retired trips carry the stale-copy label", () => {
  let clock = T0;
  const sealedLog = createSealedEvidenceLog({ now: () => clock });
  const watch = createRetiredWatch({ sealedLog, now: () => clock });
  watch.registerTrap("trap-1");
  const liveEvidence = watch.trip("trap-1", "id-hash-a");

  clock += DAY_MS;
  const rotated = watch.rotate("trap-1");
  assert.equal(rotated.state, "retired");
  assert.equal(rotated.sealed, true);
  assert.equal(rotated.retryQueued, false);
  assert.equal(rotated.expiresAt, rotated.retiredAt + 180 * DAY_MS);
  assert.equal(sealedLog.records().length, 1);
  assert.equal(sealedLog.records()[0].kind, "trap-retired");
  assert.equal(sealedLog.records()[0].decoyId, "trap-1");
  assert.equal(sealedLog.verify().ok, true);

  // Rotating again is idempotent and does not seal twice.
  assert.equal(watch.rotate("trap-1").alreadyRetired, true);
  assert.equal(sealedLog.records().length, 1);

  const retiredEvidence = watch.trip("trap-1", { identityHash: "id-hash-b" });
  assert.equal(retiredEvidence.state, "retired");
  assert.equal(retiredEvidence.retired, true);
  assert.equal(retiredEvidence.watched, true);
  assert.equal(retiredEvidence.alert, true);
  assert.equal(retiredEvidence.staleCopyNote, RETIRED_WATCH_STALE_COPY_NOTE);
  assert.equal(retiredEvidence.autoBlock, false);
  // The outward deny shape is identical live vs retired.
  assert.deepEqual(retiredEvidence.denyShape, liveEvidence.denyShape);
});

test("post-expiry retired trips are not watched and coverage counts only live traps", () => {
  let clock = T0;
  const watch = createRetiredWatch({ maxAgeDays: 180, now: () => clock });
  watch.registerTrap("trap-live-a");
  watch.registerTrap("trap-live-b");
  watch.registerTrap("trap-retired");
  watch.registerTrap("trap-expired");
  watch.rotate("trap-expired");
  clock += 100 * DAY_MS;
  watch.rotate("trap-retired");
  clock += 100 * DAY_MS; // trap-expired is 200d retired, trap-retired 100d

  const expired = watch.trip("trap-expired", "id-hash-a");
  assert.equal(expired.state, "retired-expired");
  assert.equal(expired.retired, true);
  assert.equal(expired.watched, false);
  assert.equal(expired.alert, false);
  assert.equal(expired.staleCopyNote, RETIRED_WATCH_STALE_COPY_NOTE);
  assert.deepEqual(expired.denyShape, { ...RETIRED_WATCH_DENY_SHAPE });

  const coverage = watch.coverage();
  assert.equal(coverage.liveCount, 2);
  assert.equal(coverage.retiredWatchedCount, 1);
  assert.equal(coverage.retiredExpiredCount, 1);
  assert.equal(coverage.totalCount, 4);
  assert.equal(coverage.coverageCount, 2);
});

test("flood cap allows 5 alerts per 10 minutes per trap + retired, full log retained", () => {
  let clock = T0;
  const watch = createRetiredWatch({ now: () => clock });
  watch.registerTrap("trap-1");
  watch.rotate("trap-1");

  const results = [];
  for (let i = 0; i < 7; i++) {
    results.push(watch.trip("trap-1", "id-hash-" + i));
    clock += 1000;
  }
  assert.deepEqual(
    results.map((r) => r.alert),
    [true, true, true, true, true, false, false],
  );
  assert.equal(results[5].suppressed, true);
  assert.equal(results[6].suppressed, true);
  // Suppressed trips are still in the retained log.
  assert.equal(watch.log().length, 7);
  assert.equal(watch.log().filter((e) => e.suppressed).length, 2);

  // After the sliding window passes, alerts flow again.
  clock += 10 * 60 * 1000;
  const after = watch.trip("trap-1", "id-hash-late");
  assert.equal(after.alert, true);
  assert.equal(after.suppressed, false);
  assert.equal(watch.log().length, 8);
});

test("live and retired flood caps are separate buckets", () => {
  const watch = createRetiredWatch({ now: () => T0 });
  watch.registerTrap("trap-1");
  for (let i = 0; i < 5; i++) assert.equal(watch.trip("trap-1", "id-" + i).alert, true);
  assert.equal(watch.trip("trap-1", "id-extra").alert, false);
  watch.rotate("trap-1");
  // Retired bucket starts fresh despite the exhausted live bucket.
  assert.equal(watch.trip("trap-1", "id-retired").alert, true);
});

test("unknown traps, id reuse and unknown rotation are handled explicitly", () => {
  const watch = createRetiredWatch({ now: () => T0 });
  const unknown = watch.trip("trap-ghost", "id-hash-a");
  assert.equal(unknown.state, "unknown");
  assert.equal(unknown.watched, false);
  assert.equal(unknown.alert, false);
  assert.equal(unknown.autoBlock, false);
  assert.deepEqual(unknown.denyShape, { ...RETIRED_WATCH_DENY_SHAPE });
  assert.equal(watch.state("trap-ghost"), null);
  assert.throws(() => watch.rotate("trap-ghost"), /unknown trap/);

  watch.registerTrap("trap-1");
  watch.rotate("trap-1");
  assert.throws(() => watch.registerTrap("trap-1"), /retired/);
  assert.equal(watch.state("trap-1").state, "retired");
  assert.equal(watch.state("trap-1").watched, true);
});

test("rotate without a sealed log reports sealed: null and still retires", () => {
  const watch = createRetiredWatch({ now: () => T0 });
  watch.registerTrap("trap-1");
  const rotated = watch.rotate("trap-1");
  assert.equal(rotated.sealed, null);
  assert.equal(watch.trip("trap-1", "id-hash-a").retired, true);
});
