const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * LAB-B (anti-Scrapling panel, PASS-lab 29/11/2026) regression tests:
 * the export entitlement gate on createExportGuard. Lab criteria:
 * an unauthorised export yields 0 records (403 entitlement_required)
 * while non-export behaviour is unaffected; the cap form yields
 * exactly the capped rows (already covered by the existing
 * maxRowsPerExport tests). The bench had no entitled principal, so
 * "entitled users can still export" was UNMEASURED there; here the
 * entitled path is pinned only to the guard's own pre-existing
 * allow logic, nothing more.
 */

const mockReq = (url, fields = {}) => ({
  url,
  method: 'GET',
  headers: { get: () => null },
  ...fields,
});

test('LAB-B: an unentitled principal is rejected 403 entitlement_required before any metering', async () => {
  const rejections = [];
  const guard = sdk.createExportGuard({
    maxRowsPerExport: 25,
    estimateRows: () => 10,
    resolveEntitlement: () => false,
    onRejected: e => rejections.push(e),
  });
  const result = await guard.checkRequest(mockReq('https://example.test/api/export'));
  assert.equal(result.allowed, false);
  assert.equal(result.status, 403);
  assert.equal(result.body.error, 'entitlement_required');
  assert.equal(rejections.length, 1);
  assert.equal(rejections[0].kind, 'entitlement_required');
});

test('LAB-B: the entitlement gate runs FIRST - it fires even when the export would also fail the filter floor', async () => {
  const guard = sdk.createExportGuard({
    maxRowsPerExport: 25,
    requireFilterParams: ['region'],
    resolveEntitlement: () => false,
  });
  const result = await guard.checkRequest(mockReq('https://example.test/api/export'));
  assert.equal(result.status, 403);
  assert.equal(result.body.error, 'entitlement_required');
});

test('LAB-B: an entitled principal flows into the normal guard logic', async () => {
  const guard = sdk.createExportGuard({
    maxRowsPerExport: 25,
    estimateRows: () => 10,
    resolveEntitlement: req => req.headers['x-entitled'] === 'yes',
  });
  const entitled = await guard.checkRequest(
    mockReq('https://example.test/api/export', { headers: { 'x-entitled': 'yes' } }),
  );
  assert.equal(entitled.allowed, true);
  assert.equal(entitled.status, 200);
  const guest = await guard.checkRequest(mockReq('https://example.test/api/export'));
  assert.equal(guest.allowed, false);
  assert.equal(guest.status, 403);
});

test('LAB-B: a throwing entitlement predicate fails CLOSED (denied, never granted)', async () => {
  const guard = sdk.createExportGuard({
    maxRowsPerExport: 25,
    estimateRows: () => 10,
    resolveEntitlement: () => {
      throw new Error('entitlement service exploded');
    },
  });
  const result = await guard.checkRequest(mockReq('https://example.test/api/export'));
  assert.equal(result.allowed, false);
  assert.equal(result.status, 403);
  assert.equal(result.body.error, 'entitlement_required');
});

test('LAB-B: without resolveEntitlement the guard behaves exactly as before', async () => {
  const guard = sdk.createExportGuard({ maxRowsPerExport: 25, estimateRows: () => 10 });
  const result = await guard.checkRequest(mockReq('https://example.test/api/export'));
  assert.equal(result.allowed, true);
  assert.equal(result.status, 200);
});

test('LAB-B: an async entitlement predicate is awaited', async () => {
  const guard = sdk.createExportGuard({
    maxRowsPerExport: 25,
    estimateRows: () => 10,
    resolveEntitlement: async () => false,
  });
  const result = await guard.checkRequest(mockReq('https://example.test/api/export'));
  assert.equal(result.status, 403);
});
