const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * C-ABT01 (PASS-lab C1144) regression tests: the lab's arm table with
 * labels pinned. Frozen order: format -> signature -> action match.
 * Arm E (same-action replay passes) is pinned as the DOCUMENTED
 * behaviour of the bare construction, not a bug to fix here.
 */

const SECRET = 'abt01-test-secret-0123456789abcdef';

test('C-ABT01 arm B: a genuine token validates for its own action', () => {
  const token = sdk.issueActionToken(SECRET, 'login');
  const result = sdk.validateActionToken(SECRET, token, 'login');
  assert.equal(result.ok, true);
  assert.equal(result.action, 'login');
  assert.match(result.nonce, /^[0-9a-f]{16}$/);
});

test('C-ABT01 arm A: cross-action replay is rejected as action-mismatch (0 accepted)', () => {
  const token = sdk.issueActionToken(SECRET, 'login');
  const result = sdk.validateActionToken(SECRET, token, 'checkout');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'action-mismatch');
});

test('C-ABT01 arm C: renaming an action invalidates its outstanding tokens (measured operational cost)', () => {
  const token = sdk.issueActionToken(SECRET, 'login');
  const result = sdk.validateActionToken(SECRET, token, 'login_v2');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'action-mismatch');
});

test('C-ABT01 arm D: a forged token is invalid_signature, even with the wrong action too', () => {
  const forged = sdk.issueActionToken('attacker-secret-0123456789abcdef', 'login');
  const atLogin = sdk.validateActionToken(SECRET, forged, 'login');
  assert.equal(atLogin.ok, false);
  assert.equal(atLogin.reason, 'invalid_signature');
  // Signature runs before the action check: never action-mismatch.
  const atCheckout = sdk.validateActionToken(SECRET, forged, 'checkout');
  assert.equal(atCheckout.reason, 'invalid_signature');
});

test('C-ABT01 arm E: same-action replay passes BY DESIGN (no nonce store, no expiry - frozen absences)', () => {
  const token = sdk.issueActionToken(SECRET, 'login');
  assert.equal(sdk.validateActionToken(SECRET, token, 'login').ok, true);
  assert.equal(sdk.validateActionToken(SECRET, token, 'login').ok, true);
});

test('C-ABT01: malformed tokens are invalid_format', () => {
  for (const bad of ['', 'no-dot-here', 'a.b.c', '!!!.abcd', `${Buffer.from('{"x":1}').toString('base64url')}.abcd`]) {
    const result = sdk.validateActionToken(SECRET, bad, 'login');
    assert.equal(result.ok, false, `token ${JSON.stringify(bad)} must not validate`);
    assert.equal(result.reason, 'invalid_format');
  }
});

test('C-ABT01: verification re-signs the PRESENTED payload bytes (a re-serialized payload fails)', () => {
  const token = sdk.issueActionToken(SECRET, 'login', { nonce: 'a1b2c3d4e5f60718' });
  const [payloadPart, signature] = token.split('.');
  const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
  // Same claims, different key order -> different bytes -> the
  // original signature must not verify over the re-serialized form.
  const reserialized = Buffer.from(JSON.stringify({ nonce: payload.nonce, action: payload.action }), 'utf8').toString('base64url');
  const result = sdk.validateActionToken(SECRET, `${reserialized}.${signature}`, 'login');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'invalid_signature');
});

test('C-ABT01 + RC-1: an empty secret throws at issue and validate', () => {
  assert.throws(() => sdk.issueActionToken('', 'login'), /non-empty/);
  const token = sdk.issueActionToken(SECRET, 'login');
  assert.throws(() => sdk.validateActionToken('', token, 'login'), /non-empty/);
});
