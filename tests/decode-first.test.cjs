const { test } = require('node:test');
const assert = require('node:assert/strict');
// Tests import the compiled module directly.
const { createDecodeFirst } = require('../dist/index.js');

// ---------------------------------------------------------------------------
// Decode-first inspection (PHS-02, PASS-lab C1683). Invariants pinned:
//   - an encoded pattern is detected after decoding, per decoder;
//   - effortFlag needs >= 2 undeclared layers; consequence is "none";
//   - negative controls: canonical single URL-encoding counts 0
//     layers, and base64 at a declared-format endpoint counts 0
//     effort but is still content-decoded;
//   - input/output capped at 8192 bytes, at most 3 decode rounds.
// ---------------------------------------------------------------------------

const PATTERN = 'union select';
const make = (extra = {}) =>
  createDecodeFirst({ patterns: [PATTERN, /drop\s+table/i], ...extra });
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const hex = (s) => Buffer.from(s, 'utf8').toString('hex');
const rot13 = (s) =>
  s.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(base + ((c.charCodeAt(0) - base + 13) % 26));
  });

test('plain pattern matches with zero effort', () => {
  const result = make().inspect(`1 ${PATTERN} password`);
  assert.equal(result.contentMatch, true);
  assert.deepEqual(result.matchedPatternIndexes, [0]);
  assert.equal(result.effortLayers, 0);
  assert.equal(result.effortFlag, false);
  assert.equal(result.consequence, 'none');
});

test('benign text: no match, no layers', () => {
  const result = make().inspect(
    'hello world, order 12345 confirmed, mp3 file for user@example.com',
  );
  assert.equal(result.contentMatch, false);
  assert.equal(result.effortLayers, 0);
  assert.deepEqual(result.layers, []);
  assert.equal(result.effortFlag, false);
});

test('benign lookalikes do not count as layers', () => {
  const inspector = make();
  // Hex-shaped order id decoding to latin1 noise, and a uuid whose
  // segments are leet-shaped by accident.
  for (const input of [
    'order #A1B2C3D4 confirmed',
    'uuid 550e8400-e29b-41d4-a716-446655440000',
    'Meeting at 10:30, room B204, version 3.10.0',
  ]) {
    const result = inspector.inspect(input);
    assert.equal(result.effortLayers, 0, input);
    assert.equal(result.contentMatch, false, input);
    assert.equal(result.decoded, input, input);
  }
});

test('negative control: canonical single URL-encoding counts 0 layers', () => {
  const inspector = make();
  for (const input of [
    encodeURIComponent(PATTERN),
    [...PATTERN].map((c) => `%${c.charCodeAt(0).toString(16)}`).join(''),
  ]) {
    const result = inspector.inspect(input);
    assert.equal(result.decoded, PATTERN);
    assert.equal(result.contentMatch, true);
    assert.equal(result.effortLayers, 0);
    assert.equal(result.effortFlag, false);
    assert.deepEqual(result.layers, [
      { format: 'url', round: 1, counted: false, reason: 'canonical-url' },
    ]);
  }
});

test('extra URL layers count: double is 1, triple flags', () => {
  const inspector = make();
  const once = encodeURIComponent(PATTERN);
  const twice = encodeURIComponent(once);
  const thrice = encodeURIComponent(twice);

  const double = inspector.inspect(twice);
  assert.equal(double.contentMatch, true);
  assert.equal(double.effortLayers, 1);
  assert.equal(double.effortFlag, false);

  const triple = inspector.inspect(thrice);
  assert.equal(triple.decoded, PATTERN);
  assert.equal(triple.contentMatch, true);
  assert.equal(triple.effortLayers, 2);
  assert.equal(triple.effortFlag, true);
  assert.equal(triple.consequence, 'none');
});

test('declared URL format: even double encoding counts 0 effort', () => {
  const inspector = make({ declaredFormats: ['url'] });
  const twice = encodeURIComponent(encodeURIComponent(PATTERN));
  const result = inspector.inspect(twice);
  assert.equal(result.contentMatch, true);
  assert.equal(result.effortLayers, 0);
  assert.equal(result.effortFlag, false);
});

test('base64 pattern detected after decode, 1 effort layer', () => {
  const result = make().inspect(b64(PATTERN));
  assert.equal(result.decoded, PATTERN);
  assert.equal(result.contentMatch, true);
  assert.equal(result.effortLayers, 1);
  assert.equal(result.effortFlag, false);
});

test('negative control: base64 at a declared-format endpoint counts 0', () => {
  const declared = make({ declaredFormats: ['base64'] });
  const result = declared.inspect(b64(PATTERN), '/upload');
  // Still content-decoded and matched; only the effort is zeroed.
  assert.equal(result.decoded, PATTERN);
  assert.equal(result.contentMatch, true);
  assert.equal(result.effortLayers, 0);
  assert.equal(result.effortFlag, false);
  assert.equal(result.endpoint, '/upload');
  assert.deepEqual(result.layers, [
    { format: 'base64', round: 1, counted: false, reason: 'declared' },
  ]);

  // Per-endpoint declaration works without a factory declaration.
  const perEndpoint = make().inspect(b64(PATTERN), {
    name: '/upload',
    declaredFormats: ['b64'],
  });
  assert.equal(perEndpoint.contentMatch, true);
  assert.equal(perEndpoint.effortLayers, 0);
});

test('nested base64 is 2 undeclared layers and flags', () => {
  const result = make().inspect(b64(b64(PATTERN)));
  assert.equal(result.decoded, PATTERN);
  assert.equal(result.contentMatch, true);
  assert.equal(result.effortLayers, 2);
  assert.equal(result.effortFlag, true);
});

test('each remaining decoder reveals the pattern at 1 layer', () => {
  const inspector = make();
  const cases = {
    'html-entity': '&#117;nion &#x73;elect',
    hex: hex(PATTERN),
    'hex-escape': [...PATTERN]
      .map((c) => `\\x${c.charCodeAt(0).toString(16)}`)
      .join(''),
    rot13: rot13(PATTERN),
    leetspeak: 'un10n s3l3ct',
    despaced: 'u n i o n  s e l e c t',
    'despaced-dotted': 'u.n.i.o.n.s.e.l.e.c.t',
    'unicode-lookalike': 'uni\u043en select',
    'unicode-fullwidth': [...PATTERN]
      .map((c) => (c === ' ' ? ' ' : String.fromCharCode(c.charCodeAt(0) + 0xfee0)))
      .join(''),
    'unicode-zero-width': 'uni\u200bon select',
  };
  for (const [name, input] of Object.entries(cases)) {
    const result = inspector.inspect(input);
    assert.equal(result.contentMatch, true, `${name}: decoded=${result.decoded}`);
    assert.equal(result.effortLayers, 1, `${name}: layers=${JSON.stringify(result.layers)}`);
    assert.equal(result.effortFlag, false, name);
    assert.equal(result.consequence, 'none', name);
  }
});

test('chained leetspeak + ROT13 reaches the flag', () => {
  // leet(rot13("union select")): round 1 un-leets, round 2 un-rotates.
  const result = make().inspect('h4vb4 fryrpg');
  assert.equal(result.decoded, PATTERN);
  assert.equal(result.contentMatch, true);
  assert.equal(result.effortLayers, 2);
  assert.equal(result.effortFlag, true);
});

test('RegExp patterns match and global-flag state never leaks', () => {
  const inspector = createDecodeFirst({ patterns: [/drop\s+table/gi] });
  assert.equal(inspector.inspect('DROP TABLE users').contentMatch, true);
  // A leaked lastIndex would make the second identical call miss.
  assert.equal(inspector.inspect('DROP TABLE users').contentMatch, true);
  assert.equal(inspector.inspect(b64('drop table users')).contentMatch, true);
});

test('pure NFKC normalization is applied but never counts as effort', () => {
  const result = make().inspect('\uFB01le'); // "ﬁle" ligature
  assert.equal(result.decoded, 'file');
  assert.equal(result.effortLayers, 0);
  assert.deepEqual(result.layers, [
    { format: 'unicode', round: 1, counted: false, reason: 'normalization' },
  ]);
});

test('8192-byte cap truncates input and output', () => {
  const inspector = make();
  const big = inspector.inspect('a'.repeat(9000));
  assert.equal(big.truncated, true);
  assert.ok(Buffer.byteLength(big.decoded, 'utf8') <= 8192);

  // A pattern past the cap is cut, not matched.
  const buried = inspector.inspect(`${'a'.repeat(8200)} ${PATTERN}`);
  assert.equal(buried.truncated, true);
  assert.equal(buried.contentMatch, false);

  // Multibyte input caps on a code-point boundary.
  const multibyte = inspector.inspect('é'.repeat(5000));
  assert.equal(multibyte.truncated, true);
  assert.ok(Buffer.byteLength(multibyte.decoded, 'utf8') <= 8192);
});

test('at most 3 decode rounds: quadruple URL-encoding stays wrapped', () => {
  let input = PATTERN;
  for (let i = 0; i < 4; i++) input = encodeURIComponent(input);
  const result = make().inspect(input);
  assert.equal(result.roundsUsed, 3);
  assert.equal(result.contentMatch, false);
  assert.equal(result.decoded, encodeURIComponent(PATTERN));
  // 3 URL layers removed: first canonical, next two counted.
  assert.equal(result.effortLayers, 2);
  assert.equal(result.effortFlag, true);
});

test('invalid options and inputs throw', () => {
  assert.throws(() => createDecodeFirst({ patterns: 'union' }), TypeError);
  assert.throws(() => createDecodeFirst({ patterns: [42] }), TypeError);
  assert.throws(
    () => createDecodeFirst({ patterns: [], declaredFormats: ['base65'] }),
    RangeError,
  );
  assert.throws(() => make().inspect(42), TypeError);
  assert.throws(
    () => make().inspect('x', { declaredFormats: ['nope'] }),
    RangeError,
  );
});
