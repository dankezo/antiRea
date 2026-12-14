const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * TOK-01 delta on canary-replay: echo-source labelling with
 * strongCross never upgraded for echo, retired classification after
 * expiry (retention default 30 d past expiry), alert flood cap
 * (default 5 per 10 min per decoy token plus presenter, full
 * matches still returned), autoBlock always false, and the 24 h
 * default TTL kept for compatibility (TOK-01 lab 30 d via ttlMs).
 */

test('TOK-01 delta: echo presenter is labelled and never upgraded to strongCross', () => {
  const reg = sdk.createCanaryReplayRegistry({ echoSources: ['preview-bot'] });
  const { token } = reg.issue('walker-1');
  const echo = reg.scan({ body: token }, 'preview-bot');
  assert.equal(echo.cross, true);
  assert.equal(echo.replay, false);
  assert.equal(echo.strongCross, false);
  assert.equal(echo.matches[0].echoSource, true);
  assert.equal(echo.matches[0].retired, false);
  assert.equal(echo.alerts, 1);
  assert.equal(echo.autoBlock, false);
  // Same token from an unknown cross-identity presenter is strong.
  const strong = reg.scan({ body: token }, 'walker-2');
  assert.equal(strong.cross, true);
  assert.equal(strong.strongCross, true);
  assert.equal(strong.matches[0].echoSource, false);
});

test('TOK-01 delta: echo label does not suppress same-identity replay', () => {
  const reg = sdk.createCanaryReplayRegistry({ echoSources: ['walker-1'] });
  const { token } = reg.issue('walker-1');
  const result = reg.scan({ body: token }, 'walker-1');
  assert.equal(result.replay, true);
  assert.equal(result.cross, false);
  assert.equal(result.strongCross, false);
  assert.equal(result.matches[0].echoSource, true);
});

test('TOK-01 delta: expired token matches as retired, never replay or cross', () => {
  let now = 1_000_000;
  const reg = sdk.createCanaryReplayRegistry({
    ttlMs: 1000,
    retiredRetentionMs: 10_000,
    now: () => now,
  });
  const { token } = reg.issue('walker-1');
  now += 2000;
  assert.equal(reg.size(), 0);
  const same = reg.scan({ body: token }, 'walker-1');
  assert.equal(same.replay, false);
  assert.equal(same.cross, false);
  assert.equal(same.strongCross, false);
  assert.equal(same.matches.length, 1);
  assert.equal(same.matches[0].retired, true);
  assert.equal(same.matches[0].echoSource, false);
  assert.equal(same.alerts, 1);
  assert.equal(same.autoBlock, false);
  const cross = reg.scan({ body: token }, 'walker-2');
  assert.equal(cross.replay, false);
  assert.equal(cross.cross, false);
  assert.equal(cross.strongCross, false);
  assert.equal(cross.matches[0].retired, true);
  assert.equal(cross.matches[0].sameIdentity, false);
  // Past expiry plus retention the entry is dropped entirely.
  now = 1_000_000 + 1000 + 10_000;
  const gone = reg.scan({ body: token }, 'walker-1');
  assert.equal(gone.matches.length, 0);
  assert.equal(gone.alerts, 0);
});

test('TOK-01 delta: retiredRetentionMs 0 disables retired matching, revoke forgets retired', () => {
  let now = 0;
  const noRetain = sdk.createCanaryReplayRegistry({
    ttlMs: 1000,
    retiredRetentionMs: 0,
    now: () => now,
  });
  const a = noRetain.issue('walker-1');
  now += 2000;
  assert.equal(noRetain.scan({ body: a.token }, 'walker-1').matches.length, 0);

  let now2 = 0;
  const reg = sdk.createCanaryReplayRegistry({ ttlMs: 1000, now: () => now2 });
  const b = reg.issue('walker-1');
  now2 += 2000;
  assert.equal(reg.scan({ body: b.token }, 'walker-1').matches[0].retired, true);
  assert.equal(reg.revoke(b.token), 1);
  assert.equal(reg.scan({ body: b.token }, 'walker-1').matches.length, 0);
});

test('TOK-01 delta: default TTL stays 24 h, TOK-01 lab 30 d is opt-in via ttlMs', () => {
  let now = 5_000_000;
  const reg = sdk.createCanaryReplayRegistry({ now: () => now });
  const { token } = reg.issue('walker-1');
  now += 86_400_000 - 1;
  assert.equal(reg.scan({ body: token }, 'walker-1').replay, true);
  now += 1;
  const expired = reg.scan({ body: token }, 'walker-1');
  assert.equal(expired.replay, false);
  assert.equal(expired.matches[0].retired, true);

  let labNow = 5_000_000;
  const lab = sdk.createCanaryReplayRegistry({
    ttlMs: 30 * 24 * 60 * 60 * 1000,
    now: () => labNow,
  });
  const labToken = lab.issue('walker-1').token;
  labNow += 86_400_000;
  assert.equal(lab.scan({ body: labToken }, 'walker-1').replay, true);
});

test('TOK-01 delta: flood cap is 5 alerts per 10 min per decoy plus presenter, matches stay full', () => {
  let now = 1_000_000;
  const reg = sdk.createCanaryReplayRegistry({ now: () => now });
  const { token } = reg.issue('walker-1');
  const alerts = [];
  for (let i = 0; i < 7; i++) {
    const result = reg.scan({ body: token }, 'walker-1');
    assert.equal(result.replay, true);
    assert.equal(result.matches.length, 1, 'full matches returned past the cap');
    alerts.push(result.alerts);
  }
  assert.deepEqual(alerts, [1, 1, 1, 1, 1, 0, 0]);
  // A different presenter has its own budget for the same decoy.
  assert.equal(reg.scan({ body: token }, 'walker-2').alerts, 1);
  // A different decoy token has its own budget for the same presenter.
  const second = reg.issue('walker-1');
  assert.equal(reg.scan({ body: second.token }, 'walker-1').alerts, 1);
  // After the rolling window passes, the first pair alerts again.
  now += 600_001;
  assert.equal(reg.scan({ body: token }, 'walker-1').alerts, 1);
});

test('TOK-01 delta: floodCapPerWindow overrides the default cap', () => {
  const reg = sdk.createCanaryReplayRegistry({ floodCapPerWindow: 2 });
  const { token } = reg.issue('walker-1');
  assert.equal(reg.scan({ body: token }, 'walker-1').alerts, 1);
  assert.equal(reg.scan({ body: token }, 'walker-1').alerts, 1);
  const capped = reg.scan({ body: token }, 'walker-1');
  assert.equal(capped.alerts, 0);
  assert.equal(capped.matches.length, 1);
  assert.equal(capped.replay, true);

  const silent = sdk.createCanaryReplayRegistry({ floodCapPerWindow: 0 });
  const silentToken = silent.issue('walker-1').token;
  const result = silent.scan({ body: silentToken }, 'walker-1');
  assert.equal(result.alerts, 0);
  assert.equal(result.matches.length, 1);
});

test('TOK-01 delta: autoBlock is false on replay, strong cross, echo, retired and clean scans', () => {
  let now = 0;
  const reg = sdk.createCanaryReplayRegistry({
    ttlMs: 1000,
    echoSources: ['preview-bot'],
    now: () => now,
  });
  const { token } = reg.issue('walker-1');
  assert.equal(reg.scan({ body: token }, 'walker-1').autoBlock, false);
  assert.equal(reg.scan({ body: token }, 'walker-2').autoBlock, false);
  assert.equal(reg.scan({ body: token }, 'preview-bot').autoBlock, false);
  const clean = reg.scan({ body: 'nothing here' }, 'walker-1');
  assert.equal(clean.autoBlock, false);
  assert.equal(clean.alerts, 0);
  assert.equal(clean.strongCross, false);
  assert.equal(clean.matches.length, 0);
  now += 2000;
  assert.equal(reg.scan({ body: token }, 'walker-1').autoBlock, false);
});

test('TOK-01 delta: new fields carry no token material', () => {
  const reg = sdk.createCanaryReplayRegistry({ echoSources: ['preview-bot'] });
  const { token } = reg.issue('walker-1');
  const result = reg.scan({ body: token }, 'preview-bot');
  const newFields = JSON.stringify({
    echoSource: result.matches[0].echoSource,
    retired: result.matches[0].retired,
    strongCross: result.strongCross,
    alerts: result.alerts,
    autoBlock: result.autoBlock,
  });
  assert.equal(newFields.includes(token), false);
  assert.equal(typeof result.matches[0].echoSource, 'boolean');
  assert.equal(typeof result.matches[0].retired, 'boolean');
  assert.equal(typeof result.strongCross, 'boolean');
  assert.equal(typeof result.alerts, 'number');
});
