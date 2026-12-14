"use strict";
// PLACEMENT-VERIFY (C1708) - tests pin hysteresis (one failed
// cycle never alerts, two consecutive same-state failures do),
// UNREACHABLE kept distinct from MISSING, recommendDisarm only
// for a confirmed LEAKED-SCOPE, the probe identity exclusion
// note, and the hourly probe cap.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createPlacementVerifier,
  PLACEMENT_PROBE_IDENTITY_NOTE,
} = require("../dist/index.js");

const T0 = Date.UTC(2026, 11, 14, 10, 0, 0);
const MANIFEST = [
  { decoyId: "decoy-1", surfaceId: "surface-a", version: "v3", markerFingerprint: "marker-aaa" },
];

const OK = { present: true, version: "v3", markerFingerprint: "marker-aaa", leakedToLegit: false, reachable: true };
const MISSING = { present: false, version: null, markerFingerprint: null, leakedToLegit: false, reachable: true };
const STALE = { present: true, version: "v2", markerFingerprint: "marker-aaa", leakedToLegit: false, reachable: true };
const LEAKED = { present: true, version: "v3", markerFingerprint: "marker-aaa", leakedToLegit: true, reachable: true };
const UNREACHABLE = { present: false, version: null, markerFingerprint: null, leakedToLegit: false, reachable: false };

function verifierReturning(sequence, options = {}) {
  let index = 0;
  const seenContexts = [];
  const verifier = createPlacementVerifier({
    manifest: MANIFEST,
    now: () => T0,
    probe: async (entry, context) => {
      seenContexts.push({ entry, context });
      const result = sequence[Math.min(index, sequence.length - 1)];
      index++;
      if (result instanceof Error) throw result;
      return result;
    },
    ...options,
  });
  return { verifier, seenContexts };
}

test("healthy placement is OK, carries the probe identity exclusion note, never auto-acts", async () => {
  const { verifier, seenContexts } = verifierReturning([OK]);
  const cycle = await verifier.runCycle();
  assert.equal(cycle.results[0].state, "OK");
  assert.equal(cycle.results[0].alert, false);
  assert.equal(cycle.results[0].recommendDisarm, false);
  assert.equal(cycle.results[0].autoDisarm, false);
  assert.equal(cycle.results[0].autoBlock, false);
  assert.equal(cycle.alerts.length, 0);
  assert.equal(cycle.summary.OK, 1);
  assert.equal(cycle.probeIdentityExcluded, true);
  assert.equal(cycle.probeIdentityNote, PLACEMENT_PROBE_IDENTITY_NOTE);
  assert.equal(seenContexts[0].context.probeIdentity, cycle.probeIdentity);
  assert.equal(seenContexts[0].entry.decoyId, "decoy-1");
});

test("hysteresis: one MISSING cycle does not alert, two consecutive do, OK resets", async () => {
  const { verifier } = verifierReturning([MISSING, MISSING, MISSING, OK, MISSING]);
  const c1 = await verifier.runCycle();
  assert.equal(c1.results[0].state, "MISSING");
  assert.equal(c1.results[0].consecutiveSameState, 1);
  assert.equal(c1.results[0].alert, false);
  assert.equal(c1.alerts.length, 0);

  const c2 = await verifier.runCycle();
  assert.equal(c2.results[0].consecutiveSameState, 2);
  assert.equal(c2.results[0].alert, true);
  assert.equal(c2.results[0].alertEpisodeStart, true);
  assert.equal(c2.alerts.length, 1);
  // MISSING never recommends disarming.
  assert.equal(c2.results[0].recommendDisarm, false);

  const c3 = await verifier.runCycle();
  assert.equal(c3.results[0].alert, true);
  assert.equal(c3.results[0].alertEpisodeStart, false);

  const c4 = await verifier.runCycle();
  assert.equal(c4.results[0].state, "OK");
  assert.equal(c4.results[0].consecutiveSameState, 0);

  const c5 = await verifier.runCycle();
  assert.equal(c5.results[0].state, "MISSING");
  assert.equal(c5.results[0].alert, false);
});

test("a different failure state resets the hysteresis run", async () => {
  const { verifier } = verifierReturning([MISSING, STALE, STALE]);
  assert.equal((await verifier.runCycle()).results[0].alert, false);
  const stale1 = await verifier.runCycle();
  assert.equal(stale1.results[0].state, "STALE");
  assert.equal(stale1.results[0].consecutiveSameState, 1);
  assert.equal(stale1.results[0].alert, false);
  const stale2 = await verifier.runCycle();
  assert.equal(stale2.results[0].alert, true);
  assert.equal(stale2.results[0].recommendDisarm, false);
});

test("UNREACHABLE is never MISSING, including thrown and empty probes", async () => {
  const { verifier } = verifierReturning([UNREACHABLE, new Error("connect timeout"), null]);
  const c1 = await verifier.runCycle();
  assert.equal(c1.results[0].state, "UNREACHABLE");
  assert.notEqual(c1.results[0].state, "MISSING");
  assert.equal(c1.results[0].alert, false);

  const c2 = await verifier.runCycle();
  assert.equal(c2.results[0].state, "UNREACHABLE");
  assert.equal(c2.results[0].alert, true);
  assert.match(c2.results[0].detail, /connect timeout/);
  assert.equal(c2.results[0].recommendDisarm, false);

  const c3 = await verifier.runCycle();
  assert.equal(c3.results[0].state, "UNREACHABLE");
  assert.equal(c3.summary.UNREACHABLE, 1);
  assert.equal(c3.summary.MISSING, 0);
});

test("recommendDisarm only for confirmed LEAKED-SCOPE, and never auto-disarm", async () => {
  const { verifier } = verifierReturning([LEAKED, LEAKED, LEAKED]);
  const c1 = await verifier.runCycle();
  assert.equal(c1.results[0].state, "LEAKED-SCOPE");
  assert.equal(c1.results[0].alert, false);
  assert.equal(c1.results[0].recommendDisarm, false);

  const c2 = await verifier.runCycle();
  assert.equal(c2.results[0].alert, true);
  assert.equal(c2.results[0].recommendDisarm, true);
  assert.equal(c2.results[0].autoDisarm, false);
  assert.equal(c2.autoDisarm, false);

  const c3 = await verifier.runCycle();
  assert.equal(c3.results[0].recommendDisarm, true);
  assert.equal(verifier.snapshot()[0].alerting, true);
});

test("LEAKED-SCOPE outranks MISSING and STALE in classification", async () => {
  const leakedAndStale = { present: true, version: "v1", markerFingerprint: "marker-old", leakedToLegit: true, reachable: true };
  const { verifier } = verifierReturning([leakedAndStale]);
  const cycle = await verifier.runCycle();
  assert.equal(cycle.results[0].state, "LEAKED-SCOPE");
});

test("hourly probe cap skips entries without touching hysteresis, then recovers", async () => {
  let clock = T0;
  const verifier = createPlacementVerifier({
    manifest: MANIFEST,
    probesPerHourCap: 2,
    now: () => clock,
    probe: () => MISSING,
  });
  assert.equal((await verifier.runCycle()).results[0].alert, false);
  assert.equal((await verifier.runCycle()).results[0].alert, true);

  const capped = await verifier.runCycle();
  assert.equal(capped.results[0].state, "SKIPPED-CAP");
  assert.equal(capped.results[0].skipped, true);
  assert.equal(capped.results[0].alert, false);
  assert.equal(capped.probesUsed, 0);
  assert.equal(capped.probesSkippedCap, 1);
  // The run is preserved, not reset and not advanced.
  assert.equal(capped.results[0].consecutiveSameState, 2);

  clock += 60 * 60 * 1000 + 1;
  const recovered = await verifier.runCycle();
  assert.equal(recovered.results[0].state, "MISSING");
  assert.equal(recovered.results[0].consecutiveSameState, 3);
  assert.equal(recovered.results[0].alert, true);
});

test("sync probes and multi-entry manifests classify independently", async () => {
  const verifier = createPlacementVerifier({
    manifest: [
      { decoyId: "decoy-1", surfaceId: "surface-a", version: "v3", markerFingerprint: "marker-aaa" },
      { decoyId: "decoy-2", surfaceId: "surface-b", version: "v1", markerFingerprint: "marker-bbb" },
    ],
    now: () => T0,
    probe: (entry) =>
      entry.decoyId === "decoy-1"
        ? OK
        : { present: true, version: "v1", markerFingerprint: "marker-WRONG", leakedToLegit: false, reachable: true },
  });
  await verifier.runCycle();
  const cycle = await verifier.runCycle();
  assert.equal(cycle.results[0].state, "OK");
  assert.equal(cycle.results[1].state, "STALE");
  assert.equal(cycle.results[1].alert, true);
  assert.equal(cycle.alerts.length, 1);
  assert.equal(cycle.probesUsed, 2);
  assert.throws(
    () =>
      createPlacementVerifier({
        manifest: [MANIFEST[0], MANIFEST[0]],
        probe: () => OK,
      }),
    /duplicate decoyId/,
  );
});
