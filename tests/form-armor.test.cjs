const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * C-JK01 (PASS-lab C1127) regression tests: the lab's arm table with
 * the LABEL DISTRIBUTION pinned, not just acceptance - the kills
 * must land on `unvalidated` (the prefix/binding step), proving the
 * frozen validation order prefix -> HMAC -> timing window.
 */

const SECRET = 'jk01-test-secret-0123456789abcdef';
const F1 = ['honeypot', 'hmac', 'timing'];
const F2 = ['honeypot', 'hmac', 'timing', 'duplicate'];
const NOW = 1_760_000_000;

const issue = (session, validators) =>
  sdk.issueFormArmor(SECRET, session, validators, { timestamp: NOW - 10, unique: 'a1b2c3d4e5f60718' });
const validate = (armor, session, validators, now = NOW) =>
  sdk.validateFormArmor(SECRET, session, validators, armor, { now });

test('C-JK01: the parameter name is bound to secret + session + config', () => {
  const name = sdk.armorParameterName(SECRET, 'session-1', F1);
  assert.match(name, /^antibot_[0-9a-f]{40}$/);
  assert.notEqual(name, sdk.armorParameterName(SECRET, 'session-2', F1));
  assert.notEqual(name, sdk.armorParameterName(SECRET, 'session-1', F2));
  assert.equal(issue('session-1', F1).prefix, name);
});

test('C-JK01 arm A: cross-session replay is unvalidated (0 accepted)', () => {
  assert.equal(validate(issue('session-1', F1), 'session-2', F1).label, 'unvalidated');
});

test('C-JK01 arm B: cross-form/config replay is unvalidated', () => {
  assert.equal(validate(issue('session-1', F1), 'session-1', F2).label, 'unvalidated');
});

test('C-JK01 arm C: genuine armor in-window is valid', () => {
  const result = validate(issue('session-1', F1), 'session-1', F1);
  assert.equal(result.label, 'valid');
  assert.equal(result.ok, true);
});

test('C-JK01 arm D: armor presented under an attacker-invented session is unvalidated', () => {
  assert.equal(validate(issue('session-1', F1), 'session-9', F1).label, 'unvalidated');
});

test('C-JK01 arm E: cross-session + cross-form replay is unvalidated', () => {
  assert.equal(validate(issue('session-1', F1), 'session-2', F2).label, 'unvalidated');
});

test('C-JK01: a tampered value under the right binding is invalid_hmac, never unvalidated/stale', () => {
  const armor = issue('session-1', F1);
  const tampered = { ...armor, unique: 'ffffffffffffffff' };
  assert.equal(validate(tampered, 'session-1', F1).label, 'invalid_hmac');
});

test('C-JK01 N6 order: only genuine armor can be stale - a forgery with an old timestamp is invalid_hmac', () => {
  const armor = issue('session-1', F1);
  // Genuine but too old -> stale.
  assert.equal(validate(armor, 'session-1', F1, NOW + 7200).label, 'stale');
  // Genuine but impossibly fresh (age < 3 s) -> stale.
  const fresh = sdk.issueFormArmor(SECRET, 'session-1', F1, { timestamp: NOW - 1, unique: 'a1b2c3d4e5f60718' });
  assert.equal(validate(fresh, 'session-1', F1).label, 'stale');
  // Forged HMAC + old timestamp -> invalid_hmac, never stale.
  const forged = { ...armor, hmac: '0'.repeat(40) };
  assert.equal(validate(forged, 'session-1', F1, NOW + 7200).label, 'invalid_hmac');
});

test('C-JK01 + RC-1: an empty secret throws at issue and validate', () => {
  assert.throws(() => sdk.issueFormArmor('', 'session-1', F1), /non-empty/);
  assert.throws(() => sdk.validateFormArmor('', 'session-1', F1, issue('session-1', F1)), /non-empty/);
});
