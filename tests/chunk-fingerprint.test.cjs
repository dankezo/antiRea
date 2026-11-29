const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * RECOMB-13R (PASS-lab C1099) + RECOMB-15 (PASS-lab C1101)
 * regression tests on a synthetic flat asset in the lab's shape
 * (256 chunks x 20 records). These pin the construction - serving
 * laws, carrier marking, majority decode, the z accusation law and
 * its n_obs floor - and reproduce the lab's qualitative cells
 * (full leak, quantize, delete-25, collusion-3 interleave, temporal
 * rotation). The lab's exact seed-family numbers belong to its
 * Python runners and are cited in the module header, not re-derived
 * here.
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CHUNKS = 256;
const PER_CHUNK = 20;

function buildAsset() {
  const chunks = [];
  for (let j = 0; j < CHUNKS; j++) {
    const records = [];
    for (let i = 0; i < PER_CHUNK; i++) {
      const n = j * PER_CHUNK + i;
      records.push({
        id: `rec-${n}`,
        price: 600_000 + (n % 50) * 1000,
        stock: 100,
        category: 'tools',
        title: `tools item ${n}`,
      });
    }
    chunks.push(records);
  }
  return chunks;
}

function serveAll(fp, asset, identity, session) {
  const leak = new Map();
  for (let j = 0; j < CHUNKS; j++) leak.set(j, fp.serveChunk(identity, j, asset[j], session));
  return leak;
}

const SECRET = 'chunk-fingerprint-test-secret';

test('RECOMB-13R: carrier plan is 3 price carriers per chunk; variants perturb by exactly the frozen deltas', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'static' });
  const asset = buildAsset();
  const carriers = fp.planCarriers(0, asset[0]);
  assert.equal(carriers.length, 3);
  assert.ok(carriers.every(c => c.field === 'price'));
  const v0 = fp.variantChunk(0, asset[0], 0);
  const v1 = fp.variantChunk(0, asset[0], 1);
  for (const carrier of carriers) {
    const base = asset[0][carrier.index].price;
    assert.equal(v0[carrier.index].price, base - 10_000);
    assert.equal(v1[carrier.index].price, base + 10_000);
  }
  const carrierIdx = new Set(carriers.map(c => c.index));
  for (let i = 0; i < PER_CHUNK; i++) {
    if (!carrierIdx.has(i)) assert.equal(v1[i].price, asset[0][i].price);
  }
});

test('RECOMB-13R SINGLE-FULL: a full leak accuses exactly its source at z = 16', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'static' });
  const asset = buildAsset();
  const decoded = fp.decodeLeak(asset, serveAll(fp, asset, 'id-a'));
  assert.equal(decoded.size, 256);
  const accused = fp.accuse(decoded, [{ identity: 'id-a' }, { identity: 'id-b' }, { identity: 'id-c' }]);
  assert.deepEqual(accused.map(a => a.identity), ['id-a']);
  assert.equal(accused[0].score, 256);
  assert.equal(accused[0].nObs, 256);
  assert.equal(accused[0].z, 16);
});

test('RECOMB-13R QUANTIZE: re-rounding prices to the 10,000 grid preserves every carrier mark', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'static' });
  const asset = buildAsset();
  const leak = serveAll(fp, asset, 'id-a');
  for (const records of leak.values()) {
    for (const record of records) record.price = Math.round(record.price / 10_000) * 10_000;
  }
  const decoded = fp.decodeLeak(asset, leak);
  assert.equal(decoded.size, 256);
  const accused = fp.accuse(decoded, [{ identity: 'id-a' }, { identity: 'id-b' }]);
  assert.deepEqual(accused.map(a => a.identity), ['id-a']);
  assert.equal(accused[0].z, 16);
});

test('RECOMB-13R DELETE-25: deleting every 4th record still accuses the source', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'static' });
  const asset = buildAsset();
  const leak = serveAll(fp, asset, 'id-a');
  for (const [j, records] of leak) {
    leak.set(j, records.filter((_, i) => i % 4 !== 3));
  }
  const decoded = fp.decodeLeak(asset, leak);
  assert.ok(decoded.size >= 16, `expected enough surviving chunks, got ${decoded.size}`);
  const accused = fp.accuse(decoded, [{ identity: 'id-a' }, { identity: 'id-b' }]);
  assert.deepEqual(accused.map(a => a.identity), ['id-a']);
});

test('RECOMB-13R COLL-3-INTERLEAVE (the deciding cell): all 3 contributors are accused, no innocent', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'static' });
  const asset = buildAsset();
  const rand = mulberry32(20371108);
  const served = ['id-a', 'id-b', 'id-c'].map(id => serveAll(fp, asset, id));
  const leak = new Map();
  for (let j = 0; j < CHUNKS; j++) {
    // Interleave per record: each carrier is held by a random contributor.
    const mixed = asset[j].map((record, i) => {
      const holder = Math.floor(rand() * 3);
      return served[holder].get(j)[i];
    });
    leak.set(j, mixed);
  }
  const decoded = fp.decodeLeak(asset, leak);
  const accused = fp.accuse(decoded, [
    { identity: 'id-a' },
    { identity: 'id-b' },
    { identity: 'id-c' },
    { identity: 'id-innocent' },
  ]);
  assert.deepEqual(accused.map(a => a.identity).sort(), ['id-a', 'id-b', 'id-c']);
});

test('RECOMB-13R: the n_obs floor - fewer than 16 decoded chunks accuse nobody', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'static' });
  const asset = buildAsset();
  const leak = serveAll(fp, asset, 'id-a');
  const partial = new Map([...leak.entries()].slice(0, 10));
  const decoded = fp.decodeLeak(asset, partial);
  assert.equal(decoded.size, 10);
  assert.deepEqual(fp.accuse(decoded, [{ identity: 'id-a' }]), []);
});

test('RECOMB-15: session codes are independent across sessions and deterministic on re-call', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'rotating' });
  const s1 = fp.code('id-a', 's1');
  const s2 = fp.code('id-a', 's2');
  assert.equal(s1.length, 256);
  assert.notDeepEqual(s1, s2);
  assert.deepEqual(fp.code('id-a', 's1'), s1);
  const hamming = s1.reduce((acc, bit, j) => acc + (bit !== s2[j] ? 1 : 0), 0);
  assert.ok(hamming > 64 && hamming < 192, `expected independent codes (hamming ~128), got ${hamming}`);
});

test('RECOMB-15: a full single-session leak accuses on z_max via that session', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'rotating' });
  const asset = buildAsset();
  const decoded = fp.decodeLeak(asset, serveAll(fp, asset, 'id-a', 's1'));
  const accused = fp.accuse(decoded, [
    { identity: 'id-a', sessions: ['s1', 's2'] },
    { identity: 'id-b', sessions: ['s1', 's2'] },
  ]);
  assert.deepEqual(accused.map(a => a.identity), ['id-a']);
  assert.equal(accused[0].session, 's1');
  assert.equal(accused[0].zMax, 16);
});

test('RECOMB-15 TEMPORAL: a leak interleaved across 2 sessions of one identity still accuses that identity', () => {
  const fp = sdk.createChunkFingerprint({ secret: SECRET, mode: 'rotating' });
  const asset = buildAsset();
  const s1 = serveAll(fp, asset, 'id-a', 's1');
  const s2 = serveAll(fp, asset, 'id-a', 's2');
  const leak = new Map();
  for (let j = 0; j < CHUNKS; j++) leak.set(j, j % 2 === 0 ? s1.get(j) : s2.get(j));
  const decoded = fp.decodeLeak(asset, leak);
  assert.equal(decoded.size, 256);
  const accused = fp.accuse(decoded, [
    { identity: 'id-a', sessions: ['s1', 's2'] },
    { identity: 'id-b', sessions: ['s1', 's2'] },
  ]);
  assert.deepEqual(accused.map(a => a.identity), ['id-a']);
  // Whole-leak z_max for a half-and-half mix is ~8 (the lab measured
  // 8.0-9.0); the per-half 11.31 figure is a different scoring and
  // must not be what this detector reports.
  assert.ok(accused[0].zMax > 6 && accused[0].zMax < 10, `expected z_max ~8, got ${accused[0].zMax}`);
});

test('chunk-fingerprint: an empty secret throws (RC-1 discipline)', () => {
  assert.throws(() => sdk.createChunkFingerprint({ secret: '', mode: 'static' }), /non-empty/);
});
