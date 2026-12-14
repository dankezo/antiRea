const { test } = require('node:test');
const assert = require('node:assert/strict');
// Tests import the compiled module directly.
const { createVerifyGate } = require('../dist/index.js');

// ---------------------------------------------------------------------------
// Verify gate (HKS-02, PASS-lab C1671). Invariants pinned:
//   - unverified evidence NEVER enforces, whatever its shape;
//   - a throwing verifier or a truthy non-boolean return is unverified;
//   - the log lane has a hard cap with exact drop counting, first-come
//     retained, and verified items never consume log capacity.
// ---------------------------------------------------------------------------

test('verified evidence enforces, unverified only logs', () => {
  const gate = createVerifyGate({ verify: (e) => e.signed === true });
  assert.deepEqual(gate.submit({ signed: true }), {
    action: 'enforce',
    dropped: false,
    verified: true,
    droppedCount: 0,
  });
  const logged = gate.submit({ signed: false });
  assert.equal(logged.action, 'log');
  assert.equal(logged.dropped, false);
  assert.equal(logged.verified, false);
  assert.deepEqual(gate.stats(), {
    submitted: 2,
    verified: 1,
    unverified: 1,
    enforced: 1,
    logged: 1,
    dropped: 0,
    logCap: 1000,
    logSize: 1,
  });
});

test('unverified evidence never enforces, whatever its shape', () => {
  const gate = createVerifyGate({ verify: () => false });
  const shapes = [null, undefined, 0, 'admin', { admin: true }, [1, 2], { signed: 'yes' }];
  for (const shape of shapes) {
    assert.equal(gate.submit(shape).action, 'log');
  }
  assert.equal(gate.stats().enforced, 0);
});

test('throwing verifier and truthy non-boolean returns are unverified', () => {
  const throwing = createVerifyGate({
    verify: () => {
      throw new Error('verifier down');
    },
  });
  assert.equal(throwing.submit({}).action, 'log');
  assert.equal(throwing.stats().enforced, 0);

  for (const truthy of [1, 'true', {}, []]) {
    const gate = createVerifyGate({ verify: () => truthy });
    assert.equal(gate.submit({}).action, 'log');
    assert.equal(gate.stats().verified, 0);
  }
});

test('hard cap: exact drop counting, first-come retained', () => {
  let tick = 1000;
  const gate = createVerifyGate({
    verify: (e) => e.ok === true,
    logCap: 3,
    now: () => tick++,
  });
  const actions = [];
  for (let i = 0; i < 5; i++) actions.push(gate.submit({ ok: false, i }).action);
  assert.deepEqual(actions, ['log', 'log', 'log', 'drop', 'drop']);

  const stats = gate.stats();
  assert.equal(stats.logged, 3);
  assert.equal(stats.logSize, 3);
  assert.equal(stats.dropped, 2);
  assert.equal(stats.unverified, 5);

  // Retained entries are the first three, with injected timestamps.
  assert.deepEqual(
    gate.log().map((entry) => [entry.evidence.i, entry.at]),
    [
      [0, 1000],
      [1, 1001],
      [2, 1002],
    ],
  );

  // The dropped submissions report the running exact count.
  const sixth = gate.submit({ ok: false, i: 5 });
  assert.equal(sixth.action, 'drop');
  assert.equal(sixth.dropped, true);
  assert.equal(sixth.droppedCount, 3);
});

test('verified items never consume log capacity, even at the cap', () => {
  const gate = createVerifyGate({ verify: (e) => e.ok === true, logCap: 1 });
  assert.equal(gate.submit({ ok: false }).action, 'log');
  assert.equal(gate.submit({ ok: false }).action, 'drop');
  // A junk flood filling the log cannot block the enforce lane.
  assert.equal(gate.submit({ ok: true }).action, 'enforce');
  assert.equal(gate.submit({ ok: true }).action, 'enforce');
  const stats = gate.stats();
  assert.equal(stats.enforced, 2);
  assert.equal(stats.dropped, 1);
  assert.equal(stats.logSize, 1);
});

test('logCap 0 drops and counts every unverified item', () => {
  const gate = createVerifyGate({ verify: () => false, logCap: 0 });
  for (let i = 0; i < 4; i++) {
    const result = gate.submit(i);
    assert.equal(result.action, 'drop');
    assert.equal(result.droppedCount, i + 1);
  }
  assert.equal(gate.stats().dropped, 4);
  assert.equal(gate.log().length, 0);
});

test('default cap is 1000 with exact counting past it', () => {
  const gate = createVerifyGate({ verify: () => false });
  for (let i = 0; i < 1005; i++) gate.submit(i);
  const stats = gate.stats();
  assert.equal(stats.logCap, 1000);
  assert.equal(stats.logged, 1000);
  assert.equal(stats.dropped, 5);
});

test('log snapshot is a copy', () => {
  const gate = createVerifyGate({ verify: () => false });
  gate.submit('a');
  gate.log().push({ evidence: 'forged', at: 0 });
  assert.equal(gate.log().length, 1);
  assert.equal(gate.stats().logSize, 1);
});

test('invalid options throw', () => {
  assert.throws(() => createVerifyGate({}), TypeError);
  assert.throws(() => createVerifyGate({ verify: 'yes' }), TypeError);
  assert.throws(() => createVerifyGate({ verify: () => true, logCap: -1 }), RangeError);
  assert.throws(() => createVerifyGate({ verify: () => true, logCap: 1.5 }), RangeError);
});
