const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const sdk = require('../dist/index.js');
const wba = require('../dist/tier2-active/web-bot-auth.js');

// C-JK03 hard-cap fixes (AUDIT-C-JK03, FINDING-AUDIT F1/F2/F3):
// F1 - web-bot-auth candidate loop capped (MAX_SIGNATURE_CANDIDATES).
// F2 - cursor / cursor-v2 8192 token-length cap pinned (the cap itself
//      already existed in this tree; audit advisory A4 noted no test
//      pinned the boundary).
// F3 - action-cohort population capped (maxIdentities, LRU eviction).

/* ------------------------------ F1 helpers ------------------------------ */

const NOW = 1_800_000_000;
const nowMs = () => NOW * 1000;
const AUTHORITY = 'api.example.test';
const AGENT_URL = 'https://agent.example';

function thumbprint(jwk) {
  const json = JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x });
  return crypto.createHash('sha256').update(json).digest('base64url');
}

function makeAgent() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const jwk = publicKey.export({ format: 'jwk' });
  return { publicKey, privateKey, jwk, keyid: thumbprint(jwk) };
}

function buildSignature(agent, label) {
  const components = ['"@authority"', '"signature-agent";key="sig"'];
  const params = [
    `created=${NOW}`,
    `keyid="${agent.keyid}"`,
    'alg="ed25519"',
    `expires=${NOW + 300}`,
    'tag="web-bot-auth"',
  ];
  const inputValue = `(${components.join(' ')});${params.join(';')}`;
  const values = {
    '"@authority"': AUTHORITY,
    '"signature-agent";key="sig"': `"${AGENT_URL}"`,
  };
  const lines = components.map(c => `${c}: ${values[c]}`);
  lines.push(`"@signature-params": ${inputValue}`);
  const signature = crypto.sign(null, Buffer.from(lines.join('\n'), 'utf8'), agent.privateKey).toString('base64');
  return { inputPair: `${label}=${inputValue}`, signaturePair: `${label}=:${signature}:` };
}

function multiCandidateRequest(pairs) {
  const headers = {
    'signature-agent': `sig="${AGENT_URL}"`,
    'signature-input': pairs.map(p => p.inputPair).join(', '),
    signature: pairs.map(p => p.signaturePair).join(', '),
  };
  const lowered = {};
  for (const [k, v] of Object.entries(headers)) lowered[k.toLowerCase()] = v;
  return {
    url: `https://${AUTHORITY}/data?q=1`,
    method: 'GET',
    headers: { get: name => lowered[name.toLowerCase()] ?? null },
  };
}

/* --------------------------------- F1 ---------------------------------- */

test('F1: MAX_SIGNATURE_CANDIDATES is exported and equals 8', () => {
  assert.equal(wba.MAX_SIGNATURE_CANDIDATES, 8);
});

test('F1: a request naming more tagged candidates than the cap is refused before any verification', async () => {
  const agent = makeAgent();
  const stranger = makeAgent();
  const verifier = wba.createWebBotAuthVerifier({ keys: { keys: [agent.jwk] }, now: nowMs });
  // The VALID candidate comes first: if the cap were applied by
  // truncation after evaluation, this request would verify. Refuse-first
  // means the count alone refuses it.
  const pairs = [buildSignature(agent, 'sig1')];
  for (let i = 2; i <= wba.MAX_SIGNATURE_CANDIDATES + 1; i++) pairs.push(buildSignature(stranger, `sig${i}`));
  const verdict = await verifier.verify(multiCandidateRequest(pairs));
  assert.equal(verdict.verified, false);
  assert.equal(verdict.reason, 'malformed_headers');
  assert.match(verdict.detail, /cap is 8/);
});

test('F1: exactly at the cap, evaluation proceeds and a later valid candidate verifies', async () => {
  const agent = makeAgent();
  const stranger = makeAgent();
  const verifier = wba.createWebBotAuthVerifier({ keys: { keys: [agent.jwk] }, now: nowMs });
  const pairs = [];
  for (let i = 1; i < wba.MAX_SIGNATURE_CANDIDATES; i++) pairs.push(buildSignature(stranger, `sig${i}`));
  pairs.push(buildSignature(agent, `sig${wba.MAX_SIGNATURE_CANDIDATES}`));
  const verdict = await verifier.verify(multiCandidateRequest(pairs));
  assert.equal(verdict.verified, true);
  assert.equal(verdict.label, `sig${wba.MAX_SIGNATURE_CANDIDATES}`);
});

test('F1: an ordinary single-candidate request is unchanged', async () => {
  const agent = makeAgent();
  const verifier = wba.createWebBotAuthVerifier({ keys: { keys: [agent.jwk] }, now: nowMs });
  const verdict = await verifier.verify(multiCandidateRequest([buildSignature(agent, 'sig1')]));
  assert.equal(verdict.verified, true);
});

/* --------------------------------- F2 ---------------------------------- */

const SECRET = 'cjk03-cursor-secret';

test('F2: verifyCursor refuses a token longer than 8192 chars as malformed before decode', () => {
  const token = sdk.mintCursor(SECRET, { sessionId: 'sess-1', position: 50, now: 1_000_000 });
  assert.equal(sdk.verifyCursor(SECRET, token, { sessionId: 'sess-1', now: 1_000_100 }).ok, true);
  const oversized = token + 'A'.repeat(8193 - token.length);
  assert.equal(oversized.length, 8193);
  assert.deepEqual(sdk.verifyCursor(SECRET, oversized, { sessionId: 'sess-1', now: 1_000_100 }), {
    ok: false,
    reason: 'malformed',
  });
  assert.equal(sdk.MAX_CURSOR_TOKEN_LENGTH, 8192);
});

test('F2: verifyCursorV2 refuses a token longer than 8192 chars as malformed before decode', () => {
  const authority = { sequence: 7, ledgerVersion: 3 };
  const binding = { subject: 'account:a', cohortId: 'coh:1', scope: 'records', authority };
  const token = sdk.mintCursorV2(SECRET, { ...binding, position: 50, now: 1_000_000 });
  assert.equal(sdk.verifyCursorV2(SECRET, token, { ...binding, now: 1_000_100 }).ok, true);
  const oversized = token + 'A'.repeat(8193 - token.length);
  assert.equal(oversized.length, 8193);
  assert.deepEqual(sdk.verifyCursorV2(SECRET, oversized, { ...binding, now: 1_000_100 }), {
    ok: false,
    reason: 'malformed',
  });
  assert.equal(sdk.MAX_CURSOR_V2_TOKEN_LENGTH, 8192);
});

/* --------------------------------- F3 ---------------------------------- */
function allMembers(tracker) {
  const names = new Set();
  for (const group of tracker.groups()) for (const m of group.members) names.add(m);
  return names;
}


test('F3: action-cohort caps tracked subjects at maxIdentities with LRU eviction', () => {
  let now = 1_000_000;
  const tracker = sdk.createActionCohortTracker({ maxIdentities: 10, now: () => now, monoNow: () => now });
  // Admit 10 subjects, oldest first.
  for (let i = 0; i < 10; i++) {
    now += 1;
    tracker.observe({ subject: `s${i}`, action: 'read', targetKey: `t${i}`, cost: 1 });
  }
  // Refresh s0 so it is no longer the least recently active.
  now += 1;
  tracker.observe({ subject: 's0', action: 'read', targetKey: 't0', cost: 1 });
  // The 11th distinct subject evicts the LRU subject (s1), not s0.
  now += 1;
  tracker.observe({ subject: 's10', action: 'read', targetKey: 't10', cost: 1 });
  const memberNames = allMembers(tracker);
  assert.ok(memberNames.has('s0'), 'recently active subject survives eviction');
  assert.ok(memberNames.has('s10'), 'the new subject is admitted');
  assert.ok(!memberNames.has('s1'), 'least recently active subject is evicted');
  assert.equal(memberNames.size, 10, 'population stays at the cap');
});

test('F3: at or under the cap nothing is evicted (default-cap tracker keeps every subject)', () => {
  let now = 2_000_000;
  const tracker = sdk.createActionCohortTracker({ now: () => now, monoNow: () => now });
  for (let i = 0; i < 25; i++) {
    now += 1;
    tracker.observe({ subject: `u${i}`, action: 'read', targetKey: `k${i}`, cost: 1 });
  }
  const memberNames = allMembers(tracker);
  assert.equal(memberNames.size, 25);
});

test('F3: an existing subject re-observing at the cap never evicts itself or others', () => {
  let now = 3_000_000;
  const tracker = sdk.createActionCohortTracker({ maxIdentities: 10, now: () => now, monoNow: () => now });
  for (let i = 0; i < 10; i++) {
    now += 1;
    tracker.observe({ subject: `v${i}`, action: 'read', targetKey: `k${i}`, cost: 1 });
  }
  now += 1;
  tracker.observe({ subject: 'v0', action: 'read', targetKey: 'k0', cost: 1 });
  const memberNames = allMembers(tracker);
  assert.equal(memberNames.size, 10);
  assert.ok(memberNames.has('v0'));
  assert.ok(memberNames.has('v9'));
});
