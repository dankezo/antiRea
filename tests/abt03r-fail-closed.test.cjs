const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * C-ABT03R regression tests (FINDING-AUDIT C1147, count corrected
 * C1149: 147/943 fail-open sites, 3 root causes). Each test proves a
 * fail-open that the audit demonstrated is now fail-closed.
 *
 * RC-1: HMAC mint/verify paths accepted an EMPTY secret. With an
 * empty key the HMAC is publicly computable, so the audit's step-0
 * proof forged a valid token from public knowledge alone. The fix
 * rejects an empty (or non-string/non-bytes) secret at mint/verify
 * entry in canary-echo, cursor and cursor-v2.
 * RC-2: a throwing host isCanaryTarget predicate in the action
 * cohort tracker silently became `false`, dropping a detection
 * input. The fix treats a throw as "canary" (the fail-closed side
 * for a detection input; the exemption predicate isProtected keeps
 * catch -> false, which is fail-closed for an exemption).
 * RC-3: flow-scorer collapsed every page-size-less attempt to the
 * rejected attempt's signature, so post-429 persistence never
 * accrued for them. The fix gives such attempts a never-equal
 * sentinel signature.
 */

const SECRET = 'abt03r-test-secret';

test('RC-1: canary-echo mint/verify throw on an empty secret (the step-0 forge case)', () => {
  assert.throws(() => sdk.mintEchoId('', { mintedFor: 'account:1' }), /non-empty/);
  assert.throws(() => sdk.mintEchoId(new Uint8Array(0), { mintedFor: 'account:1' }), /non-empty/);
  const id = sdk.mintEchoId(SECRET, { mintedFor: 'account:1' });
  assert.throws(() => sdk.verifyEchoId('', id), /non-empty/);
  // A retired-secret list carrying an empty entry is rejected too.
  assert.throws(() => sdk.verifyEchoId(SECRET, id, { previousSecrets: [''] }), /non-empty/);
  // Real secret still works end to end; a wrong secret fails closed.
  const ok = sdk.verifyEchoId(SECRET, id);
  assert.equal(ok.ok, true);
  assert.equal(ok.mintedFor, 'account:1');
  const wrong = sdk.verifyEchoId('abt03r-other-secret', id);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, 'bad_signature');
});

test('RC-1: cursor mint/verify throw on an empty secret', () => {
  assert.throws(() => sdk.mintCursor('', { sessionId: 's1', position: 0 }), /non-empty/);
  const cursor = sdk.mintCursor(SECRET, { sessionId: 's1', position: 7 });
  assert.throws(() => sdk.verifyCursor('', cursor, { sessionId: 's1' }), /non-empty/);
  const ok = sdk.verifyCursor(SECRET, cursor, { sessionId: 's1' });
  assert.equal(ok.ok, true);
  assert.equal(ok.position, 7);
  const wrong = sdk.verifyCursor('abt03r-other-secret', cursor, { sessionId: 's1' });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, 'bad_signature');
});

test('RC-1: cursor-v2 mint/verify throw on an empty secret', () => {
  const authority = { ledgerVersion: 1, sequence: 0 };
  const mintOpts = { subject: 'account:1', scope: 'export', position: 0, authority };
  assert.throws(() => sdk.mintCursorV2('', mintOpts), /non-empty/);
  const token = sdk.mintCursorV2(SECRET, mintOpts);
  const verifyOpts = { subject: 'account:1', scope: 'export', authority };
  assert.throws(() => sdk.verifyCursorV2('', token, verifyOpts), /non-empty/);
  const ok = sdk.verifyCursorV2(SECRET, token, verifyOpts);
  assert.equal(ok.ok, true);
  const wrong = sdk.verifyCursorV2('abt03r-other-secret', token, verifyOpts);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, 'bad_signature');
});

test('RC-2: a throwing isCanaryTarget predicate records canary taint instead of dropping it', () => {
  const tracker = sdk.createActionCohortTracker({
    isCanaryTarget: () => {
      throw new Error('host predicate exploded');
    },
  });
  tracker.observe({ subject: 'account:mallory', action: 'export', targetKey: 'slice-1' });
  const taints = tracker.taints();
  assert.equal(taints.length, 1);
  assert.equal(taints[0].subject, 'account:mallory');
  assert.equal(taints[0].action, 'export');
  assert.equal(taints[0].targetKey, 'slice-1');
});

test('RC-2: a non-throwing false predicate records no taint (behaviour unchanged)', () => {
  const tracker = sdk.createActionCohortTracker({ isCanaryTarget: () => false });
  tracker.observe({ subject: 'account:mallory', action: 'export', targetKey: 'slice-1' });
  assert.equal(tracker.taints().length, 0);
});

test('RC-3: page-size-less attempts after a 429 accrue post-429 persistence', () => {
  const scorer = sdk.createFlowScorer({});
  scorer.observe('s', { routeClass: 'list', status: 429, pageSizeRequested: 500 }); // probe: +10
  scorer.observe('s', { routeClass: 'list', status: 200, recordsReturned: 4 }); // persists: +25
  scorer.observe('s', { routeClass: 'list', status: 200, recordsReturned: 4 }); // persists: +25
  assert.equal(scorer.score('s'), 60);
  assert.ok(scorer.reasons('s').some(r => r.includes('post_429_persistence')));
});

test('RC-3: a same-size retry of the rejected attempt still accrues nothing', () => {
  const scorer = sdk.createFlowScorer({});
  scorer.observe('s', { routeClass: 'list', status: 429, pageSizeRequested: 500 }); // probe: +10
  scorer.observe('s', { routeClass: 'list', status: 200, pageSizeRequested: 500, recordsReturned: 4 });
  assert.equal(scorer.score('s'), 10);
});
