const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * WX-01 (PASS-lab C1080) regression tests, on the frozen D1+D2 law:
 * flag iff the session's FIRST extraction attempt names the retired
 * field AND no prior response in the session contained the current
 * field name. Advisory only - the verdict carries advisory: true and
 * the module exposes no blocking surface. The lab's negative gates
 * carry the evidentiary weight (Arm A 200/200 is true by
 * construction): fresh explorers, discovery-first sessions and
 * lookalike names must never flag.
 */

const detector = () =>
  sdk.createCrossVersionReuseDetector({
    rotations: [{ retiredField: 'audit_tag', currentField: 'audit_ref' }],
  });

test('WX-01 G1a: a first attempt naming the retired field with no prior discovery flags (advisory)', () => {
  const det = detector();
  const verdict = det.observeExtraction('arm-a', 'audit_tag');
  assert.equal(verdict.reuse, true);
  assert.equal(verdict.advisory, true);
  assert.equal(verdict.firstAttempt, true);
  assert.equal(verdict.retiredField, 'audit_tag');
  assert.equal(verdict.currentField, 'audit_ref');
  assert.equal(verdict.discoverySeen, false);
});

test('WX-01 G1b: a fresh explorer who discovers first never flags', () => {
  const det = detector();
  det.observeResponse('arm-b', '{"docs":[{"audit_ref":"tok1-x"}]}');
  const verdict = det.observeExtraction('arm-b', 'audit_ref');
  assert.equal(verdict.reuse, false);
  assert.equal(verdict.firstAttempt, true);
});

test('WX-01 D2: discovery evidence suppresses the flag even when the retired name is attempted', () => {
  const det = detector();
  det.observeResponse('s', 'listing payload mentioning audit_ref');
  const verdict = det.observeExtraction('s', 'audit_tag');
  assert.equal(verdict.reuse, false);
  assert.equal(verdict.discoverySeen, true);
});

test('WX-01 G2 specificity: lookalike retired names never flag', () => {
  const det = detector();
  assert.equal(det.observeExtraction('s1', 'audit_tag_v0').reuse, false);
  assert.equal(det.observeExtraction('s2', 'audit_taq').reuse, false);
  assert.equal(det.observeExtraction('s3', 'audit_').reuse, false);
});

test('WX-01: only the FIRST extraction attempt is gated - a retry is never flagged by this signal', () => {
  const det = detector();
  det.observeExtraction('s', 'audit_ref'); // first attempt: current name, no flag
  const second = det.observeExtraction('s', 'audit_tag');
  assert.equal(second.firstAttempt, false);
  assert.equal(second.reuse, false);
});

test('WX-01: sessions are independent', () => {
  const det = detector();
  det.observeResponse('learned', 'audit_ref');
  assert.equal(det.observeExtraction('naive', 'audit_tag').reuse, true);
  assert.equal(det.observeExtraction('learned', 'audit_tag').reuse, false);
});
