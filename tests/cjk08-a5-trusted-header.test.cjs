const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

// C-JK08-F1 patch A5: a configured `trustedIpHeader` no longer means
// "believe the leftmost X-Forwarded-For entry verbatim". Resolution is
// right-counted + validated via resolveTrustedHeaderIp: the LAST chain
// entry is used, and only when it is a valid IP. Default behavior (no
// trustedIpHeader configured) is unchanged and stays pinned by ABS-02.

const VICTIM = '203.0.113.7'; // attacker-written leftmost entry
const EDGE_RECORDED = '198.51.100.99'; // entry the trusted edge appended (last)
const CONNECTION = '198.51.100.9'; // actual connection peer

const headerReq = (xff, fields = {}) => ({
  url: 'https://example.test/api/data',
  method: 'GET',
  headers: { 'x-forwarded-for': xff },
  remoteAddress: CONNECTION,
  ...fields,
});

test('A5 helper: resolveTrustedHeaderIp takes the last entry, validated', () => {
  assert.equal(sdk.resolveTrustedHeaderIp(`${VICTIM}, ${EDGE_RECORDED}`), EDGE_RECORDED);
  assert.equal(sdk.resolveTrustedHeaderIp(VICTIM), VICTIM); // single entry: as before
  assert.equal(sdk.resolveTrustedHeaderIp('deadbeef'), undefined); // garbage is not an IP
  assert.equal(sdk.resolveTrustedHeaderIp(`${VICTIM}, ....`), undefined); // garbage LAST entry: nothing believed
  assert.equal(sdk.resolveTrustedHeaderIp(''), undefined);
  assert.equal(sdk.resolveTrustedHeaderIp(null), undefined);
  assert.equal(sdk.resolveTrustedHeaderIp(undefined), undefined);
  assert.equal(sdk.resolveTrustedHeaderIp('  2001:db8::1 , 192.0.2.1 '), '192.0.2.1');
});

test('A5 record-budget: a forged leftmost XFF entry no longer sets the identity key', async () => {
  const key = await sdk.resolveRecordBudgetIdentityKey(headerReq(`${VICTIM}, ${EDGE_RECORDED}`), {
    trustedIpHeader: 'x-forwarded-for',
  });
  assert.equal(key, `ip:${EDGE_RECORDED}`);
});

test('A5 record-budget: garbage in the trusted header falls back to the connection peer', async () => {
  const key = await sdk.resolveRecordBudgetIdentityKey(headerReq('deadbeef'), {
    trustedIpHeader: 'x-forwarded-for',
  });
  assert.equal(key, `ip:${CONNECTION}`);
  const key2 = await sdk.resolveRecordBudgetIdentityKey(headerReq(`${VICTIM}, ....`), {
    trustedIpHeader: 'x-forwarded-for',
  });
  assert.equal(key2, `ip:${CONNECTION}`);
});

test('A5 quota-guard: requests are bucketed by the last XFF entry, not the forged leftmost one', async () => {
  const guard = sdk.createQuotaGuard({
    trustedIpHeader: 'x-forwarded-for',
    tiers: { anonymous: { maxRequests: 1, windowMs: 60_000, maxPageSize: 20, maxPage: 5 } },
  });
  const req = xff => ({
    url: 'https://example.test/api/items?page=1&limit=10',
    method: 'GET',
    headers: { get: name => (name.toLowerCase() === 'x-forwarded-for' ? xff : null) },
    remoteAddress: CONNECTION,
  });
  const r1 = await guard.checkRequest(req(`${VICTIM}, ${EDGE_RECORDED}`));
  assert.equal(r1.allowed, true);
  // Different forged leftmost entry, same edge-recorded last entry:
  // same bucket, so the second request is over the 1-request quota.
  const r2 = await guard.checkRequest(req(`203.0.113.8, ${EDGE_RECORDED}`));
  assert.equal(r2.allowed, false);
  // A different last entry is a different bucket.
  const r3 = await guard.checkRequest(req('198.51.100.77'));
  assert.equal(r3.allowed, true);
});

test('A5 canary alert: the reported IP is the last XFF entry; garbage reports no IP', async () => {
  const mkReq = xff => ({
    url: 'https://example.test/api/v1/internal/schema-export',
    method: 'GET',
    headers: { get: name => (name === 'x-forwarded-for' ? xff : null) },
  });
  const alerts = [];
  await sdk.handleCanaryTrapRequest(mkReq(`${VICTIM}, ${EDGE_RECORDED}`), {
    trustedIpHeader: 'x-forwarded-for',
    onAlert: a => alerts.push(a),
  });
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].ip, EDGE_RECORDED);
  const garbageAlerts = [];
  await sdk.handleCanaryTrapRequest(mkReq('deadbeef'), {
    trustedIpHeader: 'x-forwarded-for',
    onAlert: a => garbageAlerts.push(a),
  });
  assert.equal(garbageAlerts[0].ip, undefined);
});

test('A5 decoy mirage: hit payload IP is the last XFF entry, never the forged leftmost one', async () => {
  const hits = [];
  const mirage = sdk.createDecoyMirage({
    trustedIpHeader: 'x-forwarded-for',
    onHit: h => hits.push(h),
  });
  const req = {
    url: 'https://example.test/api/v1/internal/schema-export',
    method: 'GET',
    headers: { get: name => (name === 'x-forwarded-for' ? `${VICTIM}, ${EDGE_RECORDED}` : null) },
  };
  const result = await mirage.handle(req);
  assert.equal(result.isDecoy, true);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].ip, EDGE_RECORDED);
});

test('A5 wdn-client-ip F2(a): a malformed entry at the trusted position resolves to the peer, not X-Real-IP', () => {
  const headers = {
    'x-forwarded-for': `${VICTIM}, not-an-ip`,
    'x-real-ip': '203.0.113.200', // client-writable; must NOT be believed here
  };
  const resolved = sdk.resolveClientIp({ headers, peer: CONNECTION, trustProxy: 1 });
  assert.equal(resolved, CONNECTION);
});
