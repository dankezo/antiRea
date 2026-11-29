"use strict";
// RECOMB-17 rotating-joint mode (L=512 + J-SUM) in chunk-fingerprint.ts.
// Lab basis: recomb17-lab/RESULTS-RECOMB-17.md - PASS-lab 11/11 gates,
// COLL-3-ROT 4/4 with FA 0 over 8,992 innocent sessions, mean Z_joint
// 5.3281; thin margin recorded in the module header (run 1 accused
// only 2/3, thinnest accusation +0.0625 over the line). These tests
// pin the SDK construction and the joint law's arithmetic, NOT the
// lab's verdict (which belongs to the lab runner and its codebook).
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const SECRET = "recomb17-test-secret";
const joint = () => sdk.createChunkFingerprint({ secret: SECRET, mode: "rotating-joint" });

function hmacBits(message) {
  const digest = crypto.createHmac("sha256", SECRET).update(message, "utf8").digest();
  const bits = [];
  for (let j = 0; j < 256; j++) bits.push((digest[j >> 3] >> (7 - (j & 7))) & 1);
  return bits;
}

test("joint code is 512 bits = HMAC block :0 followed by block :1 (pin reading D2')", () => {
  const fp = joint();
  const code = fp.code("id-07", "s1");
  assert.equal(code.length, 512);
  assert.equal(sdk.CHUNK_FINGERPRINT_L_JOINT, 512);
  assert.deepEqual(code.slice(0, 256), hmacBits("id-07:s1:0"));
  assert.deepEqual(code.slice(256, 512), hmacBits("id-07:s1:1"));
  // codeBit agrees with code() across the block boundary.
  for (const j of [0, 255, 256, 511]) assert.equal(fp.codeBit("id-07", j, "s1"), code[j]);
});

test("joint codes are deterministic and session-separated", () => {
  const fp = joint();
  assert.deepEqual(fp.code("id-07", "s1"), fp.code("id-07", "s1"));
  const a = fp.code("id-07", "s1");
  const b = fp.code("id-07", "s2");
  const hamming = a.reduce((acc, bit, j) => acc + (bit !== b[j] ? 1 : 0), 0);
  assert.ok(hamming > 150 && hamming < 362, `hamming ${hamming} should be near 256`);
  assert.throws(() => fp.code("id-07"), /session nonce/);
});

test("J-SUM arithmetic: joint Z exceeds every per-session z on a session-split leak, and accuses", () => {
  const fp = joint();
  const contributors = ["id-16", "id-31", "id-32"];
  const codes = [];
  for (const id of contributors) for (const s of ["s1", "s2"]) codes.push({ id, s, bits: fp.code(id, s) });
  // Frozen lab serving rule: chunk j is served by code (j mod 6).
  const decoded = new Map();
  for (let j = 0; j < 512; j++) decoded.set(j, codes[j % 6].bits[j]);
  const candidates = contributors.map(id => ({ identity: id, sessions: ["s1", "s2"] }));
  const accused = fp.accuse(decoded, candidates);
  assert.ok(accused.length >= 1, "at least one true contributor accused (the frozen gate shape)");
  for (const a of accused) assert.ok(contributors.includes(a.identity), "no false accusation");
  // The joint statistic beats the per-session max for an accused contributor.
  const first = accused[0];
  const perSession = ["s1", "s2"].map(s => fp.scoreCode(decoded, fp.code(first.identity, s)).z);
  assert.ok(first.z > Math.max(...perSession), `joint ${first.z} > per-session max ${Math.max(...perSession)}`);
  assert.equal(first.zMax, first.z);
  assert.equal(first.nObs, 512);
});

test("J-SUM: innocents with two sessions each are not accused on the same leak", () => {
  const fp = joint();
  const contributors = ["id-16", "id-31", "id-32"];
  const codes = [];
  for (const id of contributors) for (const s of ["s1", "s2"]) codes.push(fp.code(id, s));
  const decoded = new Map();
  for (let j = 0; j < 512; j++) decoded.set(j, codes[j % 6][j]);
  const innocents = ["id-01", "id-02", "id-03", "id-04", "id-05"].map(id => ({ identity: id, sessions: ["s1", "s2"] }));
  assert.deepEqual(fp.accuse(decoded, innocents), []);
});

test("end-to-end: serve 512 chunks round-robin over 6 codes, decode, accuse", () => {
  const fp = joint();
  const contributors = ["id-16", "id-31", "id-32"];
  const codeOwners = [];
  for (const id of contributors) for (const s of ["s1", "s2"]) codeOwners.push({ id, s });
  const pristine = [];
  for (let j = 0; j < 512; j++) {
    const chunk = [];
    for (let r = 0; r < 20; r++) chunk.push({ id: `c${j}r${r}`, price: 600_000 + r * 1_000, stock: 100 });
    pristine.push(chunk);
  }
  const recovered = new Map();
  for (let j = 0; j < 512; j++) {
    const owner = codeOwners[j % 6];
    recovered.set(j, fp.serveChunk(owner.id, j, pristine[j], owner.s));
  }
  const decoded = fp.decodeLeak(pristine, recovered);
  assert.equal(decoded.size, 512);
  const accused = fp.accuse(decoded, contributors.map(id => ({ identity: id, sessions: ["s1", "s2"] })));
  assert.ok(accused.length >= 1);
  for (const a of accused) assert.ok(contributors.includes(a.identity));
});

test("joint mode keeps the frozen line and observation floor (no retuning)", () => {
  assert.equal(sdk.CHUNK_Z_THRESHOLD, 4.5);
  assert.equal(sdk.CHUNK_MIN_OBS, 16);
  const fp = joint();
  const tiny = new Map();
  const bits = fp.code("id-16", "s1");
  for (let j = 0; j < 8; j++) tiny.set(j, bits[j]); // perfect but below the floor
  assert.deepEqual(fp.accuse(tiny, [{ identity: "id-16", sessions: ["s1", "s2"] }]), []);
  assert.throws(() => sdk.createChunkFingerprint({ secret: SECRET, mode: "bogus" }), /rotating-joint/);
});
