const { test } = require('node:test');
const assert = require('node:assert/strict');
// Tests import the compiled module directly.
const {
  createFingerprintCohort,
} = require('../dist/index.js');

// ---------------------------------------------------------------------------
// Fingerprint cohort signal (HPM-02). Invariants pinned:
//   - cohort requires BOTH floors: cluster >= 5 AND tripped >= 3;
//   - cluster alone never flags (and the output is signal only,
//     consequence "none" - never friction);
//   - earned trust (>= 7 days) exempts an identity and its trips do
//     not count toward the tripped floor.
// ---------------------------------------------------------------------------

const FP = 'fp-shared-device';

function feed(cohort, count, trippedCount, fingerprint = FP, trustDays) {
  for (let i = 0; i < count; i++) {
    cohort.observe(`id-${fingerprint}-${i}`, fingerprint, i < trippedCount, trustDays);
  }
}

test('below the cluster floor: no cohort even with 3 tripped', () => {
  const cohort = createFingerprintCohort();
  feed(cohort, 4, 3);
  const flag = cohort.flag(`id-${FP}-0`);
  assert.equal(flag.cohort, false);
  assert.equal(flag.clusterSize, 4);
  assert.equal(flag.trippedCount, 3);
  assert.equal(flag.consequence, 'none');
});

test('cluster alone never flags: 5 sharing, only 2 tripped', () => {
  const cohort = createFingerprintCohort();
  feed(cohort, 5, 2);
  for (let i = 0; i < 5; i++) {
    const flag = cohort.flag(`id-${FP}-${i}`);
    assert.equal(flag.cohort, false);
    assert.equal(flag.clusterSize, 5);
    assert.equal(flag.trippedCount, 2);
    assert.equal(flag.consequence, 'none');
  }
  // A large untripped cluster (office fleet) is equally silent.
  const fleet = createFingerprintCohort();
  feed(fleet, 50, 0);
  assert.equal(fleet.flag(`id-${FP}-0`).cohort, false);
});

test('both floors met: cohort signal for cluster members, signal only', () => {
  const cohort = createFingerprintCohort();
  feed(cohort, 5, 3);
  // Tripped and untripped members alike get the cohort signal.
  for (const i of [0, 4]) {
    const flag = cohort.flag(`id-${FP}-${i}`);
    assert.equal(flag.cohort, true);
    assert.equal(flag.clusterSize, 5);
    assert.equal(flag.trippedCount, 3);
    assert.equal(flag.exempt, false);
    assert.equal(flag.consequence, 'none');
  }
  // A different fingerprint is a different cluster.
  cohort.observe('outsider', 'fp-other', true);
  const outsider = cohort.flag('outsider');
  assert.equal(outsider.cohort, false);
  assert.equal(outsider.clusterSize, 1);
  assert.equal(outsider.trippedCount, 1);
});

test('earned trust exempts: at 7 days exempt, below it not', () => {
  const cohort = createFingerprintCohort();
  feed(cohort, 5, 3);
  cohort.observe(`id-${FP}-4`, FP, false, 7);
  const exempt = cohort.flag(`id-${FP}-4`);
  assert.equal(exempt.exempt, true);
  assert.equal(exempt.cohort, false);
  // The rest of the cluster still flags.
  assert.equal(cohort.flag(`id-${FP}-0`).cohort, true);

  cohort.observe(`id-${FP}-4`, FP, false, 6.9);
  const notExempt = cohort.flag(`id-${FP}-4`);
  assert.equal(notExempt.exempt, false);
  assert.equal(notExempt.cohort, true);
});

test('exempt trips do not count toward the tripped floor', () => {
  const cohort = createFingerprintCohort();
  // 5 in cluster: 2 ordinary tripped + 1 trust-exempt tripped.
  cohort.observe('a', FP, true, 0);
  cohort.observe('b', FP, true, 0);
  cohort.observe('trusted', FP, true, 30);
  cohort.observe('c', FP, false, 0);
  cohort.observe('d', FP, false, 0);
  const flag = cohort.flag('c');
  assert.equal(flag.clusterSize, 5);
  assert.equal(flag.trippedCount, 2);
  assert.equal(flag.cohort, false);
  assert.equal(cohort.flag('trusted').exempt, true);
});

test('unknown identity reports all-zero, never cohort', () => {
  const cohort = createFingerprintCohort();
  assert.deepEqual(cohort.flag('nobody'), {
    cohort: false,
    clusterSize: 0,
    trippedCount: 0,
    exempt: false,
    consequence: 'none',
  });
});

test('tripped is sticky and re-observing moves clusters', () => {
  const cohort = createFingerprintCohort();
  feed(cohort, 5, 3);
  // Re-observe a tripped identity as not tripped: trip sticks.
  cohort.observe(`id-${FP}-0`, FP, false, 0);
  assert.equal(cohort.flag(`id-${FP}-1`).trippedCount, 3);
  // Moving one identity out shrinks the cluster below the floor.
  cohort.observe(`id-${FP}-4`, 'fp-elsewhere', false, 0);
  const flag = cohort.flag(`id-${FP}-1`);
  assert.equal(flag.clusterSize, 4);
  assert.equal(flag.cohort, false);
  assert.equal(cohort.flag(`id-${FP}-4`).clusterSize, 1);
});

test('trust can derive from instance age via the injected clock', () => {
  let now = 1_700_000_000_000;
  const cohort = createFingerprintCohort({ now: () => now });
  feed(cohort, 5, 3);
  assert.equal(cohort.flag(`id-${FP}-4`).exempt, false);
  now += 7 * 86_400_000;
  const aged = cohort.flag(`id-${FP}-4`);
  assert.equal(aged.exempt, true);
  assert.equal(aged.cohort, false);
});

test('custom floors are honored', () => {
  const cohort = createFingerprintCohort({ minCluster: 3, minTripped: 2 });
  feed(cohort, 3, 1);
  assert.equal(cohort.flag(`id-${FP}-0`).cohort, false);
  cohort.observe(`id-${FP}-1`, FP, true, 0);
  assert.equal(cohort.flag(`id-${FP}-0`).cohort, true);
});

test('stats counts identities, clusters, tripped and exempt', () => {
  const cohort = createFingerprintCohort();
  cohort.observe('a', FP, true, 0);
  cohort.observe('b', FP, false, 30);
  cohort.observe('c', 'fp-2', true, 0);
  assert.deepEqual(cohort.stats(), {
    identities: 3,
    clusters: 2,
    trippedIdentities: 2,
    exemptIdentities: 1,
  });
});

test('invalid inputs throw', () => {
  assert.throws(() => createFingerprintCohort({ minCluster: 0 }), RangeError);
  assert.throws(() => createFingerprintCohort({ minTripped: 1.5 }), RangeError);
  assert.throws(() => createFingerprintCohort({ trustDays: -1 }), RangeError);
  const cohort = createFingerprintCohort();
  assert.throws(() => cohort.observe('', FP, false), TypeError);
  assert.throws(() => cohort.observe('a', '', false), TypeError);
  assert.throws(() => cohort.observe('a', FP, false, -1), RangeError);
});
