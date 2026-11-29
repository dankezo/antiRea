const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * TOK-01 (PASS-lab C1076) + CNH-01 (PASS-lab C1078) regression tests,
 * scaled to the frozen gates: same-identity replay detection across
 * body/header/query, cross-identity recorded separately and never
 * counted as replay, issued-set-only matching (a shaped-but-unissued
 * token must never flag), and the CNH-01 encoded arms (raw case-fold,
 * base64 / base64url needles at all 3 alignments, hex).
 */

const registry = () => sdk.createCanaryReplayRegistry();

test('TOK-01: token format is tok1- + 16 hex chars, embedded as [AUDIT-TAG:...]', () => {
  const issued = registry().issue('walker-1');
  assert.match(issued.token, /^tok1-[0-9a-fA-F]{16}$/);
  assert.equal(issued.tag, `[AUDIT-TAG:${issued.token}]`);
  assert.equal(issued.owner, 'walker-1');
});

test('TOK-01 G1: same-identity replay is detected in body, header and query channels', () => {
  const reg = registry();
  const { token } = reg.issue('walker-1');
  const viaBody = reg.scan({ body: JSON.stringify({ ref: token }) }, 'walker-1');
  assert.equal(viaBody.replay, true);
  assert.equal(viaBody.matches[0].via, 'raw');
  const viaHeader = reg.scan({ headers: { 'x-audit-ref': token } }, 'walker-1');
  assert.equal(viaHeader.replay, true);
  const viaQuery = reg.scan({ query: `ref=${encodeURIComponent(token)}` }, 'walker-1');
  assert.equal(viaQuery.replay, true);
});

test('TOK-01 G1-cross: cross-identity presentation is detected but never counted as replay', () => {
  const reg = registry();
  const { token } = reg.issue('walker-1');
  const result = reg.scan({ body: token }, 'walker-2');
  assert.equal(result.replay, false);
  assert.equal(result.cross, true);
  assert.equal(result.matches[0].sameIdentity, false);
});

test('TOK-01/CNH-01 G2: a shaped-but-unissued token never flags (issued-set-only matching)', () => {
  const reg = registry();
  reg.issue('walker-1');
  const unissued = 'tok1-0123456789abcdef';
  const result = reg.scan({ body: `{"ref":"${unissued}"}`, headers: { 'x-audit-ref': unissued } }, 'walker-1');
  assert.equal(result.replay, false);
  assert.equal(result.cross, false);
  assert.equal(result.matches.length, 0);
  // Encoded forms of an unissued token must not flag either.
  const encoded = Buffer.from(`note ${unissued} end`, 'utf8').toString('base64');
  assert.equal(reg.scan({ body: encoded }, 'walker-1').matches.length, 0);
});

test('CNH-01: the lowercase arm is caught by the case-folded raw detector', () => {
  const reg = registry();
  const { token } = reg.issue('walker-1');
  const result = reg.scan({ body: token.toLowerCase() }, 'walker-1');
  assert.equal(result.replay, true);
  assert.ok(result.matches[0].via === 'raw' || result.matches[0].via === 'raw-folded');
});

test('CNH-01: base64 and base64url arms are caught at every byte alignment', () => {
  const reg = registry();
  const { token } = reg.issue('walker-1');
  for (let pad = 0; pad < 6; pad++) {
    const carrier = `${'x'.repeat(pad)} note ${token} trailing words here`;
    const b64 = Buffer.from(carrier, 'utf8').toString('base64');
    const hit = reg.scan({ body: b64 }, 'walker-1');
    assert.equal(hit.replay, true, `base64 carrier with pad ${pad} must be caught`);
    assert.equal(hit.matches[0].via, 'base64');
    const b64url = Buffer.from(carrier, 'utf8').toString('base64url');
    const hitUrl = reg.scan({ body: b64url }, 'walker-1');
    assert.equal(hitUrl.replay, true, `base64url carrier with pad ${pad} must be caught`);
  }
});

test('CNH-01: the hex arm is caught', () => {
  const reg = registry();
  const { token } = reg.issue('walker-1');
  const hex = Buffer.from(token, 'utf8').toString('hex');
  const result = reg.scan({ body: `id=${hex}` }, 'walker-1');
  assert.equal(result.replay, true);
  assert.equal(result.matches[0].via, 'hex');
});

test('registry lifecycle: TTL expiry and revoke remove tokens from the issued set', () => {
  let now = 1_000_000;
  const reg = sdk.createCanaryReplayRegistry({ ttlMs: 1000, now: () => now });
  const { token } = reg.issue('walker-1');
  assert.equal(reg.size(), 1);
  now += 2000;
  assert.equal(reg.size(), 0);
  assert.equal(reg.scan({ body: token }, 'walker-1').replay, false);
  const second = reg.issue('walker-1');
  assert.equal(reg.revoke(second.token), 1);
  assert.equal(reg.scan({ body: second.token }, 'walker-1').replay, false);
});
