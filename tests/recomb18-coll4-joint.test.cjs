"use strict";
// RECOMB-18: collusion-4 under the rotating-joint law (L=512 +
// J-SUM) in chunk-fingerprint.ts - the SAME construction RECOMB-17
// shipped, no retuning; the pin's only new cell is the 4-identity
// mix. Lab basis: recomb18-lab/RESULTS-RECOMB-18.md - PASS-lab
// 11/11 gates, R18-G10 (COLL-4-ROT + J-SUM) 3/4 runs exactly at the
// line, FA 0 over 8,988 innocent sessions, mean Z_joint 4.0625 vs
// the frozen 4.00. Thin margins are part of the record: pin run 2
// failed outright and the thinnest accusation sat +0.125 over the
// line. These tests pin the SDK construction's behaviour on named
// deterministic fixtures (including a no-accusation fixture - the
// ceiling is a band, not a promise), NOT the lab's verdict, which
// belongs to the lab runner and its codebook.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const req = createRequire(__filename);
const sdk = req("../dist/index.js");

const SECRET = "recomb18-test-secret";
const joint = () => sdk.createChunkFingerprint({ secret: SECRET, mode: "rotating-joint" });

// Coll-4 serving rule (the pin's D3 round-robin): 4 identities x 2
// sessions = 8 codes; chunk j is served by code (j mod 8).
function coll4Decoded(fp, contributors) {
  const codes = [];
  for (const id of contributors) for (const s of ["s1", "s2"]) codes.push({ id, s, bits: fp.code(id, s) });
  const decoded = new Map();
  for (let j = 0; j < 512; j++) decoded.set(j, codes[j % 8].bits[j]);
  return decoded;
}

function jointZ(fp, decoded, id) {
  const s1 = fp.scoreCode(decoded, fp.code(id, "s1"));
  const s2 = fp.scoreCode(decoded, fp.code(id, "s2"));
  const A = s1.score + s2.score;
  return (2 * A - 2 * s1.nObs) / Math.sqrt(2 * s1.nObs);
}

test("coll-4 interleave: J-SUM accuses 2 of 4 contributors, exact joint Z pinned", () => {
  const fp = joint();
  const contributors = ["id-08", "id-16", "id-24", "id-40"];
  const decoded = coll4Decoded(fp, contributors);
  const accused = fp.accuse(decoded, contributors.map((id) => ({ identity: id, sessions: ["s1", "s2"] })));
  assert.deepEqual(accused.map((a) => a.identity), ["id-08", "id-16"]);
  assert.ok(Math.abs(jointZ(fp, decoded, "id-08") - 4.75) < 1e-9);
  assert.ok(Math.abs(jointZ(fp, decoded, "id-16") - 6.125) < 1e-9);
  // The other two contributors sit below the line on this fixture -
  // accusation of a non-empty SUBSET is the frozen gate shape.
  assert.ok(jointZ(fp, decoded, "id-24") < 4.5);
  assert.ok(jointZ(fp, decoded, "id-40") < 4.5);
});

test("J-over-M: id-08 is accused by the joint law alone (its per-session max stays under the line)", () => {
  const fp = joint();
  const contributors = ["id-08", "id-16", "id-24", "id-40"];
  const decoded = coll4Decoded(fp, contributors);
  const perSessionMax = Math.max(
    fp.scoreCode(decoded, fp.code("id-08", "s1")).z,
    fp.scoreCode(decoded, fp.code("id-08", "s2")).z,
  );
  assert.ok(perSessionMax < 4.5, `law M would miss id-08 (max per-session z ${perSessionMax})`);
  assert.ok(jointZ(fp, decoded, "id-08") >= 4.5, "law J accuses id-08 on the same leak");
});

test("coll-4: innocents with two sessions each are not accused on the same leak", () => {
  const fp = joint();
  const contributors = ["id-08", "id-16", "id-24", "id-40"];
  const decoded = coll4Decoded(fp, contributors);
  const innocents = ["id-01", "id-02", "id-03", "id-05", "id-06"].map((id) => ({
    identity: id,
    sessions: ["s1", "s2"],
  }));
  assert.deepEqual(fp.accuse(decoded, innocents), []);
  for (const c of innocents) assert.ok(jointZ(fp, decoded, c.identity) < 4.5);
});

test("the ceiling is a band: a second coll-4 fixture accuses nobody (the pin's run-2 shape)", () => {
  const fp = joint();
  const contributors = ["id-16", "id-31", "id-32", "id-47"];
  const decoded = coll4Decoded(fp, contributors);
  assert.deepEqual(fp.accuse(decoded, contributors.map((id) => ({ identity: id, sessions: ["s1", "s2"] }))), []);
  for (const id of contributors) {
    const z = jointZ(fp, decoded, id);
    assert.ok(z > 3.0 && z < 4.5, `${id} joint Z ${z} sits in the bulk just under the line`);
  }
});

test("end-to-end coll-4: serve 512 chunks round-robin over 8 codes, decode, accuse", () => {
  const fp = joint();
  const contributors = ["id-08", "id-16", "id-24", "id-40"];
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
    const owner = codeOwners[j % 8];
    recovered.set(j, fp.serveChunk(owner.id, j, pristine[j], owner.s));
  }
  const decoded = fp.decodeLeak(pristine, recovered);
  assert.equal(decoded.size, 512);
  const accused = fp.accuse(decoded, contributors.map((id) => ({ identity: id, sessions: ["s1", "s2"] })));
  assert.deepEqual(accused.map((a) => a.identity), ["id-08", "id-16"]);
});

test("coll-4 changes no frozen constant: line 4.5, floor 16, L 512", () => {
  assert.equal(sdk.CHUNK_Z_THRESHOLD, 4.5);
  assert.equal(sdk.CHUNK_MIN_OBS, 16);
  assert.equal(sdk.CHUNK_FINGERPRINT_L_JOINT, 512);
});
