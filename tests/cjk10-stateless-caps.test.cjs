const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

// C-JK10 code-level gaps (DESIGN-C-JK10, PASS-design):
// GAP-1 - decoy-tripwire touches/seenIdentities were uncapped with no
//         reset; now maxIdentities (default 2000) + LRU eviction + reset().
// GAP-2 - canary-credential storeMax 4,096 was a SOFT cap (prune expired,
//         then set unconditionally); now a HARD cap that refuses new keys
//         with the distinct store_capacity_exceeded reason.
// O1/O2 - sweepExpired already exists in this tree's quota-guard and
//         record-budget stores (pinned by tests/abp06-ttl-sweep.test.cjs);
//         nothing to add.

/* -------------------------------- GAP-1 -------------------------------- */

test('GAP-1: decoy tripwire caps tracked identities at maxIdentities with LRU eviction', () => {
  const tw = sdk.createDecoyTripwire({ decoyResourceIds: ['decoy-1'], maxIdentities: 10 });
  let ts = 1_000_000;
  for (let i = 0; i < 10; i++) tw.observe({ identity: `id-${i}`, resourceId: 'decoy-1', ts: ts++ });
  // Refresh id-0 so id-1 becomes the least recently active.
  tw.observe({ identity: 'id-0', resourceId: 'decoy-1', ts: ts++ });
  tw.observe({ identity: 'id-10', resourceId: 'decoy-1', ts: ts++ });
  const snap = tw.snapshot();
  assert.equal(snap.identitiesSeen, 10);
  assert.equal(snap.identitiesTouched, 10);
  assert.equal(tw.evaluateIdentity('id-0').touched, true, 'recently active identity survives');
  assert.equal(tw.evaluateIdentity('id-10').touched, true, 'new identity admitted');
  assert.equal(tw.evaluateIdentity('id-1').status, 'unknown_identity', 'eldest identity evicted whole');
});

test('GAP-1: at or under the cap nothing is evicted', () => {
  const tw = sdk.createDecoyTripwire({ decoyResourceIds: ['decoy-1'], maxIdentities: 10 });
  let ts = 2_000_000;
  for (let i = 0; i < 10; i++) tw.observe({ identity: `u-${i}`, resourceId: 'real-1', ts: ts++ });
  assert.equal(tw.snapshot().identitiesSeen, 10);
  assert.equal(tw.evaluateIdentity('u-0').status, 'scored');
});

test('GAP-1: reset() drops all tracked state (the reset discipline that was missing)', () => {
  const tw = sdk.createDecoyTripwire({ decoyResourceIds: ['decoy-1'] });
  tw.observe({ identity: 'a', resourceId: 'decoy-1', ts: 3_000_000 });
  tw.observe({ identity: 'b', resourceId: 'real-1', ts: 3_000_001 });
  assert.equal(tw.snapshot().identitiesSeen, 2);
  tw.reset();
  const snap = tw.snapshot();
  assert.equal(snap.identitiesSeen, 0);
  assert.equal(snap.identitiesTouched, 0);
  assert.equal(snap.totalDecoyTouches, 0);
  assert.equal(snap.totalRequestsSeen, 0);
  assert.equal(tw.evaluateIdentity('a').status, 'unknown_identity');
  // And the instance keeps working after a reset.
  tw.observe({ identity: 'a', resourceId: 'decoy-1', ts: 3_000_002 });
  assert.equal(tw.evaluateIdentity('a').touched, true);
});

/* -------------------------------- GAP-2 -------------------------------- */

test('GAP-2: honey credential storeMax is a HARD cap - a new key at capacity is refused, live keys are never evicted', () => {
  const auth = sdk.createHoneyCredentialAuthority('cjk10-gap2-secret', { storeMax: 2, ttlMs: 7_200_000 });
  const t0 = 1_700_000_000_000;
  const keyA = auth.issueKey('owner-a', t0);
  auth.issueKey('owner-b', t0);
  assert.equal(auth.storedKeys(), 2);
  assert.throws(() => auth.issueKey('owner-c', t0), /store_capacity_exceeded/);
  assert.equal(auth.storedKeys(), 2, 'the store never grows past the cap');
  // Re-issuing an already-stored key (same owner, same hour bucket) is
  // not growth and still succeeds at capacity.
  assert.equal(auth.issueKey('owner-a', t0), keyA);
  // The refused owner's key was never stored; the live keys still resolve.
  const presented = auth.presentKey({
    key: keyA,
    presenterIdentity: 'someone-else',
    presenter: { userAgent: 'curl/8', ipTier: 'datacenter', ja4: 't13d1516h2_8daaf6152771_02713d6af862' },
    nowMs: t0 + 1_000,
  });
  assert.equal(presented.keyOwner, 'owner-a');
});

test('GAP-2: expired keys are pruned first, so issuance recovers after the TTL passes', () => {
  const auth = sdk.createHoneyCredentialAuthority('cjk10-gap2-secret-2', { storeMax: 2, ttlMs: 60_000 });
  const t0 = 1_700_000_000_000;
  auth.issueKey('owner-a', t0);
  auth.issueKey('owner-b', t0);
  assert.throws(() => auth.issueKey('owner-c', t0), /store_capacity_exceeded/);
  const keyC = auth.issueKey('owner-c', t0 + 61_000);
  assert.equal(typeof keyC, 'string');
  assert.ok(auth.storedKeys() <= 2);
});
