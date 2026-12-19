"use strict";
/*
 * HKS-01 wait-cursor candidate: V-OVERFLOW (C1842) + V-BIND-NET
 * (C1846) behavior tests. Exact assertions; removing the overflow
 * issuance, bucket binding, or rebind-auth gate fails these.
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createWaitCursorStreamGuard, waitCursorBucketOf } = require("../dist/index.js");

const SECRET = "test-secret-at-least-16-chars";
const MAX = 100;
const mk = (mode = "enforce") => createWaitCursorStreamGuard({ secret: SECRET, mode });

// Slot tab helper mirroring the lab pin client.
function slotTab(open) {
  return { sess: open.sessionId, cur: open.cursor, resume: open.resume, seen: new Set(), dup: 0, done: false };
}
function stepSlot(g, id, tab, ip = "203.0.113.20") {
  let r = g.pollSlot(id, tab.sess, tab.cur, MAX, ip);
  if (r.rejected && r.reason === "no-slot" && tab.resume) {
    const open = g.resume(id, tab.resume, ip);
    if (open && open.kind === "slot") {
      tab.sess = open.sessionId; tab.cur = open.cursor; tab.resume = open.resume;
      r = g.pollSlot(id, tab.sess, tab.cur, MAX, ip);
    } else if (open && open.kind === "overflow") {
      tab.overflow = open.token;
      return stepOverflow(g, id, tab, ip);
    }
  }
  if (r.rejected) { tab.done = true; tab.reason = r.reason; return r; }
  for (let s = r.from; s < r.to; s++) { if (tab.seen.has(s)) tab.dup++; tab.seen.add(s); }
  tab.resume = r.resume;
  if (r.to === r.from) { tab.done = true; return r; }
  tab.cur = r.nextCursor;
  return r;
}
function stepOverflow(g, id, tab, ip) {
  const r = g.pollOverflow(id, tab.overflow, ip, MAX);
  if (r.rejected) { tab.done = true; tab.reason = r.reason; return r; }
  for (let s = r.from; s < r.to; s++) { if (tab.seen.has(s)) tab.dup++; tab.seen.add(s); }
  tab.overflow = r.pending;
  if (r.to === r.from) tab.done = true;
  return r;
}
function drainOverflow(g, id, tab, ip) {
  for (let i = 0; i < 1000 && !tab.done; i++) stepOverflow(g, id, tab, ip);
}
function prefillAcked(g, id, ip = "203.0.113.20") {
  for (let i = 0; i < 8; i++) {
    const tab = slotTab(g.openSession(id, ip));
    stepSlot(g, id, tab, ip); stepSlot(g, id, tab, ip); // ACK one batch
  }
}
function overflowTab(g, id, ip = "203.0.113.20") {
  const open = g.openSession(id, ip);
  assert.equal(open.kind, "overflow", "full cap with ACKed victim issues overflow, not eviction");
  return { overflow: open.token, seen: new Set(), dup: 0, done: false };
}

test("bucket: IPv4 /24, IPv6 /56, invalid is unknown", () => {
  assert.equal(waitCursorBucketOf("203.0.113.99"), "v4-203.0.113");
  assert.equal(waitCursorBucketOf("2001:db8:85a3:1::1"), waitCursorBucketOf("2001:0db8:85a3:00ff:0:0:0:1"));
  assert.notEqual(waitCursorBucketOf("2001:db8:85a4::1"), waitCursorBucketOf("2001:db8:85a3::1"));
  assert.equal(waitCursorBucketOf("not-an-ip"), "unknown");
  assert.equal(waitCursorBucketOf("999.1.1.1"), "unknown");
});

test("legit overflow reader completes, lost 0 dup 0, across epoch rotation", () => {
  const g = mk();
  prefillAcked(g, "A");
  const tab = overflowTab(g, "A");
  for (let i = 0; i < 5; i++) stepOverflow(g, "A", tab, "203.0.113.20");
  g.rotateEpoch();
  drainOverflow(g, "A", tab, "203.0.113.20");
  assert.equal(tab.seen.size, 100);
  assert.equal(tab.dup, 0);
});

test("ACK-all refill spam never evicts legit overflow reader (dup/resume 0)", () => {
  const g = mk();
  prefillAcked(g, "C");
  const tab = overflowTab(g, "C");
  let attempts = 0;
  while (!tab.done && attempts < 100) {
    // Attacker refill: open + ACK everything it can, each legit step.
    const atk = g.openSession("C", "192.0.2.7");
    if (atk && atk.kind === "overflow") {
      const at = { overflow: atk.token, seen: new Set(), dup: 0, done: false };
      drainOverflow(g, "C", at, "192.0.2.7");
    } else if (atk) {
      const at = slotTab(atk);
      for (let i = 0; i < 20 && !at.done; i++) stepSlot(g, "C", at);
    }
    stepOverflow(g, "C", tab, "203.0.113.20");
    attempts++;
  }
  assert.equal(tab.seen.size, 100, "legit completes during refill");
  assert.equal(tab.dup, 0);
  assert.ok(attempts < 100, `completed in ${attempts} attempts`);
});

test("burst 20 creations all immediate, no quota tax", () => {
  const g = mk();
  let created = 0;
  for (let i = 0; i < 20; i++) if (g.openSession("E", "203.0.113." + (10 + i))) created++;
  assert.equal(created, 20);
  assert.equal(g.stats("E").invariantViolations, 0);
});

test("cross-/24 leaked token: 400/400 rejected, 0 leaked, legit unaffected", () => {
  const g = mk();
  prefillAcked(g, "C");
  const tab = overflowTab(g, "C");
  stepOverflow(g, "C", tab, "203.0.113.20");
  stepOverflow(g, "C", tab, "203.0.113.20");
  let rejected = 0;
  let leaked = 0;
  for (let i = 0; i < 400; i++) {
    const r = g.pollOverflow("C", tab.overflow, "192.0.2.99", MAX);
    if (r.rejected) rejected++;
    leaked += Math.max(0, r.to - r.from);
  }
  assert.equal(rejected, 400);
  assert.equal(leaked, 0);
  drainOverflow(g, "C", tab, "203.0.113.20");
  assert.equal(tab.seen.size, 100);
  assert.equal(tab.dup, 0);
});

test("LIMITATION same-/24 leaked token still works (documented, not harmless)", () => {
  const g = mk();
  prefillAcked(g, "D");
  const tab = overflowTab(g, "D");
  const r = g.pollOverflow("D", tab.overflow, "203.0.113.99", MAX);
  assert.equal(r.rejected, false, "same bucket leak succeeds until expiry - known limit");
  assert.equal(r.to - r.from, 10);
});

test("bucket change: reject first, token-only rebind rejected, auth rebind recovers lost 0", () => {
  for (let k = 0; k < 20; k++) {
    const g = mk();
    const id = "B2-" + k;
    prefillAcked(g, id);
    const tab = overflowTab(g, id);
    for (let i = 0; i < 5; i++) stepOverflow(g, id, tab, "203.0.113.20");
    const ip2 = k % 2 === 0 ? "192.0.2.55" : "2001:db8:85a3::7334";
    const r = g.pollOverflow(id, tab.overflow, ip2, MAX);
    assert.equal(r.rejected, true, "first poll from new bucket rejected");
    assert.equal(g.rebind(id, tab.overflow, ip2, false), null, "token-only rebind rejected");
    const nt = g.rebind(id, tab.overflow, ip2, true);
    assert.ok(nt, "authenticated rebind issues token");
    tab.overflow = nt;
    tab.done = false;
    drainOverflow(g, id, tab, ip2);
    assert.equal(tab.seen.size, 100, `recovered session ${k} lost 0`);
    assert.equal(tab.dup, 0);
  }
});

test("rotation inside same /24 keeps working 20/20", () => {
  for (let k = 0; k < 20; k++) {
    const g = mk();
    const id = "B" + k;
    prefillAcked(g, id, "198.51.100.10");
    const tab = overflowTab(g, id, "198.51.100.10");
    for (let i = 0; i < 5; i++) stepOverflow(g, id, tab, "198.51.100.10");
    drainOverflow(g, id, tab, "198.51.100.200");
    assert.equal(tab.seen.size, 100);
    assert.equal(tab.dup, 0);
  }
});

test("replay of old overflow token bounded to one batch; forged bucket rejected", () => {
  const g = mk();
  prefillAcked(g, "G");
  const tab = overflowTab(g, "G");
  const chain = [tab.overflow];
  while (!tab.done) { stepOverflow(g, "G", tab, "203.0.113.20"); chain.push(tab.overflow); }
  for (const back of [1, 5, 10]) {
    const tok = chain[Math.max(0, chain.length - 2 - back)];
    const r = g.pollOverflow("G", tok, "203.0.113.20", MAX);
    assert.ok(r.to - r.from <= 10, `replay dup bound ${r.to - r.from} <= 10`);
  }
  // Forged bucket field, original signature kept.
  const [body, sig] = chain[2].split(".");
  const fields = Buffer.from(body, "base64url").toString().split(":");
  fields[4] = "v4-192.0.2";
  const forged = Buffer.from(fields.join(":")).toString("base64url") + "." + sig;
  const r = g.pollOverflow("G", forged, "192.0.2.7", MAX);
  assert.equal(r.rejected, true);
  assert.equal(r.to - r.from, 0);
});

test("spam 100k creations: server state capped and unchanged", () => {
  const g = mk();
  prefillAcked(g, "F");
  const before = g.stats("F");
  for (let i = 0; i < 100000; i++) g.openSession("F", "203.0.113.30");
  const after = g.stats("F");
  assert.equal(after.sessions, 8);
  assert.equal(after.stateBytes, before.stateBytes);
  assert.equal(after.invariantViolations, 0);
});

test("shadow default: bucket mismatch delivered with wouldReject signal, no rebind", () => {
  const g = mk("shadow");
  prefillAcked(g, "S");
  const tab = overflowTab(g, "S");
  const r = g.pollOverflow("S", tab.overflow, "192.0.2.99", MAX);
  assert.equal(r.rejected, false, "shadow never blocks delivery");
  assert.equal(r.wouldReject, "bucket-mismatch");
  assert.equal(r.to - r.from, 10);
  // Pending token stays bound to the original bucket.
  const r2 = g.pollOverflow("S", r.pending, "203.0.113.20", MAX);
  assert.equal(r2.wouldReject, undefined);
});

test("slot ACK semantics: gap rejected, cross-identity token rejected, secret required", () => {
  assert.throws(() => createWaitCursorStreamGuard({ secret: "short" }));
  const g = mk();
  const open = g.openSession("X", "203.0.113.20");
  const r1 = g.pollSlot("X", open.sessionId, open.cursor, MAX, "203.0.113.20");
  assert.deepEqual([r1.from, r1.to], [0, 10]);
  // Re-presenting the initial cursor after ACK progress is empty, not dup.
  const r2 = g.pollSlot("X", open.sessionId, r1.nextCursor, MAX, "203.0.113.20");
  assert.deepEqual([r2.from, r2.to], [10, 20]);
  const r3 = g.pollSlot("X", open.sessionId, open.cursor, MAX, "203.0.113.20");
  assert.equal(r3.to - r3.from, 0, "stale cursor yields no duplicate batch");
  const cross = g.pollSlot("Y", open.sessionId, r2.nextCursor, MAX, "203.0.113.20");
  assert.equal(cross.rejected, true);
});

test("bucket normalization: mapped IPv4, zone id, leading zeros", () => {
  assert.equal(waitCursorBucketOf("::ffff:203.0.113.9"), "v4-203.0.113");
  assert.equal(waitCursorBucketOf("::ffff:cb00:7109"), "v4-203.0.113");
  assert.equal(waitCursorBucketOf("fe80::1%eth0"), waitCursorBucketOf("fe80::2"));
  assert.equal(waitCursorBucketOf("010.0.0.1"), waitCursorBucketOf("10.0.0.1"));
});

test("slot cursor and resume are bucket-bound; unknown bucket fails closed in enforce", () => {
  const g = mk();
  const open = g.openSession("B", "203.0.113.20");
  const cross = g.pollSlot("B", open.sessionId, open.cursor, MAX, "198.51.100.7");
  assert.equal(cross.rejected, true);
  assert.equal(cross.reason, "bucket-mismatch");
  const unknown = g.pollSlot("B", open.sessionId, open.cursor, MAX, "garbage");
  assert.equal(unknown.rejected, true);
  assert.equal(unknown.reason, "bucket-unknown");
  // Leaked old resume token cannot re-open from another network.
  let cur = open.cursor;
  for (let i = 0; i < 3; i++) cur = g.pollSlot("B", open.sessionId, cur, MAX, "203.0.113.20").nextCursor;
  assert.equal(g.resume("B", open.resume, "198.51.100.7"), null);
  assert.equal(g.resume("B", open.resume, "garbage"), null);
  const sameNet = g.resume("B", open.resume, "203.0.113.99");
  assert.ok(sameNet && sameNet.kind === "slot", "same /24 resume still works");
});

test("shadow slot poll signals bucket mismatch without blocking", () => {
  const g = mk("shadow");
  const open = g.openSession("S2", "203.0.113.20");
  const r = g.pollSlot("S2", open.sessionId, open.cursor, MAX, "198.51.100.7");
  assert.equal(r.rejected, false);
  assert.equal(r.wouldReject, "bucket-mismatch");
  assert.deepEqual([r.from, r.to], [0, 10]);
});
