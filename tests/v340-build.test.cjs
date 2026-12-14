const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

// antiRea 3.4.0 build coverage. The decisive lab cells for every
// module below are re-measured with fresh seeds in
// tools/recheck-340/ (all PASS, results.json); these tests pin the
// wiring contracts so the suite itself carries the modules.

test('haul guard: yield cap binds novelty, served records stay servable', () => {
  const g = sdk.createHaulGuard({ yieldCap: 3, poolCeiling: 5 });
  const p1 = g.planList('a', ['r1', 'r2', 'r3', 'r4']);
  assert.deepEqual(p1.serve, ['r1', 'r2', 'r3']);
  assert.deepEqual(p1.withheld, ['r4']);
  assert.equal(p1.cappedBy, 'yield');
  const p2 = g.planDetail('a', 'r1');
  assert.deepEqual(p2.serve, ['r1']);
  const p3 = g.planDetail('a', 'r9');
  assert.deepEqual(p3.serve, []);
});

test('haul guard: anonymous pool is shared across rotating identities', () => {
  const g = sdk.createHaulGuard({ yieldCap: 100, poolCeiling: 4 });
  g.planList('anon-1', ['a', 'b'], { anonymous: true });
  g.planList('anon-2', ['c', 'd'], { anonymous: true });
  const p = g.planList('anon-3', ['e'], { anonymous: true });
  assert.deepEqual(p.withheld, ['e']);
  assert.equal(p.cappedBy, 'pool');
  // Account traffic does not debit the pool.
  const acc = g.planList('account-1', ['e']);
  assert.deepEqual(acc.serve, ['e']);
  assert.equal(g.poolUsed(), 4);
});

test('threshold mirror: deterministic, identical for every flagged identity, true for the unflagged', () => {
  const m = sdk.createThresholdMirror({ threshold: 1500000, flagAtDistinct: 2 });
  assert.equal(m.priceFor('x', 1530000), 1530000);
  m.observeServed('x', ['a', 'b']);
  m.observeServed('y', ['a', 'b']);
  assert.equal(m.priceFor('x', 1530000), 1470000);
  assert.equal(m.priceFor('y', 1530000), 1470000);
  assert.equal(sdk.mirrorPrice(1417000, 1500000, 1000), 1583000);
});

test('rank persist: constant high plateau flags, wandering legit does not', () => {
  const sig = sdk.createRankPersistSignal({ windowDays: 28, minDaysPresent: 7 });
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const poisson = (lam) => {
    const l = Math.exp(-lam);
    let k = 0, p = 1;
    do { k++; p *= rnd(); } while (p > l);
    return k - 1;
  };
  for (let d = 0; d < 28; d++) {
    const day = new Map();
    for (let i = 0; i < 300; i++) {
      const r = rnd();
      day.set(`L${i}`, poisson(r < 0.8 ? 3 : r < 0.95 ? 10 : 22));
    }
    day.set('PLATEAU', 20);
    sig.recordDay(d, day);
  }
  const scores = new Map(sig.evaluate().map((s) => [s.identity, s]));
  assert.equal(scores.get('PLATEAU').flagged, true);
  const legitFlagged = [...scores.values()].filter((s) => s.identity.startsWith('L') && s.flagged).length;
  assert.ok(legitFlagged / 300 <= 0.02, `legit flagged ${legitFlagged}/300`);
});

test('fan-in first: RARE herd cell flags, DEEP group is refused', () => {
  const sig = sdk.createFanInFirstSignal([{ name: 'RARE', kind: 'rare' }, { name: 'DEEP', kind: 'deep' }]);
  sig.fitCalibration('RARE', 'day', Array.from({ length: 100 }, (_, i) => 0.05 + (i % 5) * 0.005));
  for (let i = 0; i < 200; i++) sig.observe({ group: 'RARE', novel: true, arrival: i < 180 ? 'direct' : 'path', day: 3 });
  assert.equal(sig.scoreCell('RARE', 'day', 3).flagged, true);
  assert.equal(sig.scoreCell('DEEP', 'day', 3).status, 'dropped_group');
});

test('strata friction: unarmed under legit-shaped load, schedule after arming', () => {
  const f = sdk.createStrataFriction({ armPoolDistinct: 3, armRequests: 2 });
  assert.equal(f.request(['a']), 0);
  assert.equal(f.request(['b']), 0);
  assert.equal(f.request(['c']), 200);
  assert.equal(f.request(['d']), 400);
});

test('client hello buffer: first request takes, close deletes, second take is empty', () => {
  const b = sdk.createClientHelloBuffer({});
  b.put('c1', 'hello');
  assert.equal(b.takeForRequest('c1'), 'hello');
  assert.equal(b.takeForRequest('c1'), undefined);
  b.put('c2', 'hello2');
  assert.equal(b.closeConnection('c2'), true);
  assert.equal(b.size(), 0);
});

test('replay era: repeat hash flags, stale era flags, fresh passes', () => {
  const s = sdk.createReplayEraSignal({ currentMajor: 159 });
  assert.equal(s.observe({ sessionId: 'a', fingerprintHash: 'h', browserMajor: 159 }).replayFlagged, false);
  const v = s.observe({ sessionId: 'b', fingerprintHash: 'h', browserMajor: 157 });
  assert.equal(v.replayFlagged, true);
  assert.equal(v.staleFlagged, true);
  assert.equal(s.hashSessions('h'), 2);
});

test('seed cohort: shared triplet from distinct sources collides', () => {
  const s = sdk.createSeedCohortSignal({});
  const t = { canvasHash: 'c', webglHash: 'w', audioHash: 'a' };
  assert.equal(s.observe({ ...t, sessionId: 's1', source: 'ip1', at: 0 }).inCollision, false);
  assert.equal(s.observe({ ...t, sessionId: 's2', source: 'ip2', at: 1 }).inCollision, true);
  assert.deepEqual(s.tripletSessions(t), { distinctSessions: 2, distinctSources: 2 });
});

test('trace sanitizer: secrets out, shape kept', () => {
  const out = sdk.sanitizeTraceEntry({
    url: 'https://x.test/p?token=abc123&page=1',
    requestHeaders: [
      { name: 'Authorization', value: 'Bearer abc123' },
      { name: 'X-Trace', value: 'keep-me' },
    ],
    requestBody: JSON.stringify({ user: { password: 'abc123' } }),
  });
  const blob = JSON.stringify(out);
  assert.ok(!blob.includes('abc123'));
  assert.ok(blob.includes('keep-me'));
  assert.ok(blob.includes('password'));
});

test('bezier residual: a pure Bezier path fits near-exactly, a tremor path does not', () => {
  const pure = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    pure.push({ x: 100 * u, y: 80 * u * u, t: i * 8 });
  }
  const tremor = pure.map((p, i) => ({ ...p, x: p.x + Math.sin(i * 7.3) * 1.5, y: p.y + Math.cos(i * 5.1) * 1.5 }));
  const rPure = sdk.bezierTrajectoryResidual(pure);
  const rTremor = sdk.bezierTrajectoryResidual(tremor);
  assert.ok(rPure < 0.01, `pure residual ${rPure}`);
  assert.ok(rTremor > 0.5, `tremor residual ${rTremor}`);
});

test('closed shadow decoy: plants, page premise is null, touch reports', () => {
  let handler = null;
  const btn = { addEventListener: (t, fn) => { if (t === 'click') handler = fn; } };
  const root = { set innerHTML(_v) {}, querySelector: () => btn };
  const host = { shadowRoot: null, attachShadow: () => root, remove: () => {} };
  let reported = 0;
  const h = sdk.plantClosedShadowDecoy(host, () => reported++);
  assert.equal(host.shadowRoot, null);
  assert.equal(h.touches(), 0);
  handler();
  assert.equal(h.touches(), 1);
  assert.equal(reported, 1);
});

test('stealth surface audit: native function reads native, JS patch does not', () => {
  const rows = sdk.auditStealthSurface([{ name: 'Math.sin', owner: Math, key: 'sin', nativeHome: 'instance' }]);
  assert.equal(rows[0].nativeLayers.toString, true);
  const patch = sdk.auditSurfaceTarget({ name: 'x.f', owner: { f: function f() { return 1; } }, key: 'f', nativeHome: 'instance' });
  assert.equal(patch.nativeLayers.toString, false);
  const trap = sdk.createSurfaceTrap();
  void trap.probe.secret;
  assert.deepEqual([...trap.reads], ['secret']);
});

test('AX02 windows: honeytoken, canary link and injection canary expire', () => {
  let clock = 0;
  const now = () => clock;
  const plants = sdk.createRspHoneytokenPlants({ secret: 'unit-test-secret-0123456789', ttlMs: 100, now });
  const s = plants.serve('10.0.0.1', '/.env');
  assert.ok(plants.present('db_user', s.password));
  clock = 1000;
  assert.equal(plants.present('db_user', s.password), null);

  clock = 0;
  const links = sdk.createRspCanaryLinks({ secret: 'unit-test-secret-0123456789', ttlMs: 100, now });
  links.issue('10.0.0.2', ['Posts']);
  const tok = links.token('10.0.0.2', 'Posts');
  assert.ok(links.resolve(tok));
  clock = 1000;
  assert.equal(links.resolve(tok), null);

  clock = 0;
  const c = sdk.createRspInjectionCanary({ ttlMs: 100, now });
  const p = c.post('10.0.0.3', 'tok');
  assert.equal(c.view(p.id, '10.0.0.3').status, 200);
  clock = 1000;
  assert.equal(c.view(p.id, '10.0.0.3').status, 404);
});

test('AX03: degenerate secrets throw only under requireStrongSecret', () => {
  assert.throws(() => sdk.mintCursor('change-me', { sessionId: 's', position: 0, requireStrongSecret: true }), /degenerate secret/);
  assert.throws(() => sdk.mintEchoId('secret', { mintedFor: 'a', requireStrongSecret: true }), /degenerate secret/);
  assert.throws(() => sdk.createPowHashcash({ secret: 'x', requireStrongSecret: true }), /degenerate secret/);
  assert.doesNotThrow(() => sdk.mintCursor('change-me', { sessionId: 's', position: 0 }));
  assert.equal(sdk.isDegenerateSecret(''), true);
  assert.equal(sdk.isDegenerateSecret('a-real-server-secret-0123456789'), false);
});
