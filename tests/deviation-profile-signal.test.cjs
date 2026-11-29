const { test } = require('node:test');
const assert = require('node:assert/strict');
const sdk = require('../dist/index.js');

/**
 * RECOMB-01 arm A regression tests (synthetic fixtures in the lab's
 * shape; the lab's own farm-trace windows are not shipped in the
 * repo, so these pin the CONSTRUCTION - reference, eligibility,
 * C-LAW fallback, the three calibration modes - not the lab's exact
 * holdout numbers). Seeded PRNG: deterministic.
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

const L = 48;
const baseGap = i => 5 + (i % 5) * 1.5;

function calibrationDays(rand, days = 40) {
  const out = [];
  for (let d = 0; d < days; d++) {
    const day = [];
    for (let i = 0; i < L; i++) day.push(baseGap(i) + (rand() * 4 - 2));
    out.push(day);
  }
  return out;
}

function feedCalibration(signal, rand, identities = 4, daysPerIdentity = 10) {
  for (let k = 0; k < identities; k++) {
    for (const day of calibrationDays(rand, daysPerIdentity)) {
      signal.observeCalibrationDay({ stratum: 'reader', gapsSeconds: day, identity: `cal-${k}` });
    }
  }
}

test('RECOMB-01: default mode is winsorise-z; a near-identical-days identity scores high and flags', () => {
  const rand = mulberry32(20369101);
  const signal = sdk.createDeviationProfileSignal();
  feedCalibration(signal, rand);
  // Replay-like: the same deviation pattern every day.
  const pattern = Array.from({ length: L }, (_, i) => Math.sin(i * 1.7) * 3);
  for (let d = 0; d < 3; d++) {
    signal.observeDay({
      identity: 'replay-bot',
      stratum: 'reader',
      gapsSeconds: pattern.map((p, i) => baseGap(i) + p + (rand() * 0.2 - 0.1)),
    });
  }
  const result = signal.evaluate('replay-bot');
  assert.equal(result.status, 'scored');
  assert.equal(result.mode, 'winsorise-z');
  assert.equal(result.enforcement, 'none');
  assert.ok(result.score > 0.9, `expected a near-1 score, got ${result.score}`);
  assert.equal(result.flagged, true);
  // C-LAW fallback: only 4 calibration identities (< 20), so tau is the frozen floor.
  assert.equal(result.tau, 0.25);
});

test('RECOMB-01: independently-varying days score low and do not flag', () => {
  const rand = mulberry32(20369102);
  const signal = sdk.createDeviationProfileSignal();
  feedCalibration(signal, rand);
  for (let d = 0; d < 4; d++) {
    signal.observeDay({
      identity: 'human',
      stratum: 'reader',
      gapsSeconds: Array.from({ length: L }, (_, i) => baseGap(i) + (rand() * 4 - 2)),
    });
  }
  const result = signal.evaluate('human');
  assert.equal(result.status, 'scored');
  assert.ok(result.score < 0.25, `expected a sub-tau score, got ${result.score}`);
  assert.equal(result.flagged, false);
});

/**
 * The lab's degenerate-position shape (C1071 diagnosis): calibration
 * has one nearly-constant position (sigma ~ 0.001); the scored
 * identity's days deviate by seconds at exactly that position, and -
 * like the lab's drifted holdout days - deviate broadly at the
 * healthy positions too, independently per day. Raw Pearson lets the
 * one position own both profiles (z in the tens of thousands); each
 * calibration exists to break exactly that grip.
 */
function degenerateFixture(signal, rand) {
  for (let d = 0; d < 40; d++) {
    const day = [];
    for (let i = 0; i < L; i++) day.push(i === 0 ? 10 + (rand() * 0.002 - 0.001) : baseGap(i) + (rand() * 4 - 2));
    signal.observeCalibrationDay({ stratum: 'reader', gapsSeconds: day });
  }
  for (let d = 0; d < 2; d++) {
    const day = [];
    for (let i = 0; i < L; i++) day.push(i === 0 ? 25 : baseGap(i) + (rand() * 28 - 14));
    signal.observeDay({ identity: 'victim', stratum: 'reader', gapsSeconds: day });
  }
  return signal.evaluate('victim');
}

test('RECOMB-01: the degenerate-position failure the calibrations answer - winsorise bounds what raw Pearson flags', () => {
  const rand = mulberry32(20369103);
  const build = mode => {
    const signal = sdk.createDeviationProfileSignal({ mode });
    return degenerateFixture(signal, rand);
  };
  const pearson = build('pearson');
  const winsorised = build('winsorise-z');
  assert.equal(pearson.flagged, true, `raw Pearson must flag the degenerate case, got ${pearson.score}`);
  assert.ok(
    winsorised.score < pearson.score,
    `winsorise-z (${winsorised.score}) must bound the degenerate position's grip vs Pearson (${pearson.score})`,
  );
  assert.equal(winsorised.flagged, false, `winsorise-z must not flag here, got ${winsorised.score}`);
});

test('RECOMB-01: drop-position and sd-floor modes score the same fixtures without flagging the degenerate case', () => {
  const rand = mulberry32(20369104);
  for (const mode of ['drop-position', 'sd-floor']) {
    const signal = sdk.createDeviationProfileSignal({ mode });
    const result = degenerateFixture(signal, rand);
    assert.equal(result.status, 'scored');
    assert.equal(result.mode, mode);
    assert.equal(result.flagged, false, `${mode} must not flag the degenerate case, got ${result.score}`);
  }
});

test('RECOMB-01 eligibility: too few days -> insufficient-days; no calibration -> no-reference; unknown -> null', () => {
  const rand = mulberry32(20369105);
  const signal = sdk.createDeviationProfileSignal();
  feedCalibration(signal, rand);
  signal.observeDay({ identity: 'one-day', stratum: 'reader', gapsSeconds: calibrationDays(rand, 1)[0] });
  assert.equal(signal.evaluate('one-day').status, 'insufficient-days');
  assert.equal(signal.evaluate('one-day').score, null);

  const bare = sdk.createDeviationProfileSignal();
  for (const day of calibrationDays(rand, 3)) {
    bare.observeDay({ identity: 'orphan', stratum: 'reader', gapsSeconds: day });
  }
  assert.equal(bare.evaluate('orphan').status, 'no-reference');
  assert.equal(bare.evaluate('never-seen'), null);
});
