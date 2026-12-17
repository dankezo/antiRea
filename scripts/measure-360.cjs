"use strict";
/*
 * measure-360.cjs - reproducible measurement for the 3.6.0 claims.
 *
 * What it measures (seed 42 throughout, enforce mode):
 *   (a) paired verdict identity: 3.6.0 (this tree, dist/) vs 3.5.2
 *       (baseline arm) on the same 4,000-session stream, natural phase
 *       plus harvest cells (large dataset 100,000 and small dataset
 *       600), field-by-field diff count excluding timing/memory, and
 *       wall time per arm (feature extraction excluded, reported apart).
 *   (b) scale ladder: 10k / 50k / 100k sessions, natural phase only:
 *       ms per session, real-human affected, per-class yield.
 *   (c) heap: retained heap after GC at each ladder scale (unbounded,
 *       the default) and at 50k with maxTrackedIdentities=10000.
 *   (d) mutation spot-check, 3 points: eviction refcount
 *       (herd-detector unfold), Elias-Fano exact match
 *       (membership-history efContains), bound cap
 *       (unified-guard trackedOrder eviction). Each mutation is applied
 *       to a throwaway copy of dist/ and must make its probe fail while
 *       the unmutated probe passes (killed = probe catches it).
 *
 * The harness (feature extraction, natural phase, harvest cells) is
 * ported from the author's mega-test harness (antirea-mega-test,
 * src/mega.mjs) so the numbers are the same measurement the release
 * claims were taken with, not a re-invention.
 *
 * Population dependency (the one external input): the seeded session
 * stream comes from human-traffic-sim 0.7.0 (same author, MIT),
 * mixture "defense-stress", siteType "commerce", region "vietnam".
 * It is NOT vendored here (it is a full simulator, ~5k lines); the
 * script resolves it in this order and fails with instructions if
 * none is found:
 *   1. $HUMAN_TRAFFIC_SIM_DIR  (checkout root or src/index.js path)
 *   2. ../human-traffic-sim/src/index.js   (sibling checkout)
 *   3. ./node_modules/human-traffic-sim/src/index.js
 * Get it with:  git clone https://github.com/dankezo/human-traffic-sim
 * next to this tree, or:  npm i --no-save human-traffic-sim@0.7.0
 * (then resolution path 3 applies).
 *
 * Baseline arm dependency: the published 3.5.2 package. Resolved in
 * this order:
 *   1. $ANTIREA_352_DIR (extracted package root, contains dist/)
 *   2. ./dannyphan190-anti-rea-3.5.2.tgz in this tree (extracted to a
 *      temp dir at run time)
 * Get it with:  npm pack @dannyphan190/anti-rea@3.5.2   (in this tree)
 *
 * Run (from the tree root, after building):
 *   npm run build
 *   node --expose-gc --max-old-space-size=3072 scripts/measure-360.cjs
 * --expose-gc is required for the heap numbers to mean "retained after
 * GC"; each arm/scale runs in its own child process (spawned with
 * --expose-gc by this script) so heap readings are not polluted by a
 * previous arm. Expect roughly 5-10 minutes wall on a desktop CPU:
 * the 3.5.2 paired arm and the 100k ladder rung dominate.
 *
 * Options:
 *   --only=paired,ladder,cap,mutation   subset (default: all)
 *   --out=<path>    results JSON (default docs/measure-360-results.json)
 *   --no-write      print only, do not write the results file
 *
 * Timing and heap are machine-dependent; diff counts, human-affected
 * counts and yields are deterministic for seed 42 and must reproduce
 * exactly. Claims in CHANGELOG.md / README.md quote one recorded run
 * (docs/measure-360-results.json); re-runs on other hardware will
 * differ in wall/heap and must not differ in the deterministic fields.
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..");
const SEED = 42;
const PAGE = 25, LARGE = 100000, SMALL = 600;
const CLASSES = ["human", "good_bot_crawler", "good_bot_monitor", "good_bot_api",
  "naive_scraper", "headless_scraper", "adaptive_bot", "herd_bot", "form_abuse_bot", "ai_agent"];
const BAD = ["naive_scraper", "headless_scraper", "adaptive_bot", "herd_bot", "form_abuse_bot", "ai_agent"];
const GOOD = ["good_bot_crawler", "good_bot_monitor", "good_bot_api"];
const hash32 = (n) => { let x = (n >>> 0) + 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x21f0aaad); x = Math.imul(x ^ (x >>> 15), 0x735a2d97); return (x ^ (x >>> 15)) >>> 0; };
const ciUpper = (k, n) => n === 0 ? 1 : k === 0 ? 1 - Math.pow(0.05, 1 / n) : Math.min(1, (k + 1.96 * Math.sqrt(k)) / n + 1.96 ** 2 / (2 * n));

/* ---------------- dependency resolution ---------------- */

function resolveSim() {
  const candidates = [];
  if (process.env.HUMAN_TRAFFIC_SIM_DIR) {
    const d = process.env.HUMAN_TRAFFIC_SIM_DIR;
    candidates.push(d.endsWith(".js") ? d : path.join(d, "src", "index.js"));
  }
  candidates.push(path.join(ROOT, "..", "human-traffic-sim", "src", "index.js"));
  candidates.push(path.join(ROOT, "node_modules", "human-traffic-sim", "src", "index.js"));
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error(
    "human-traffic-sim not found. Clone https://github.com/dankezo/human-traffic-sim " +
    "next to this tree, or run: npm i --no-save human-traffic-sim@0.7.0, " +
    "or set HUMAN_TRAFFIC_SIM_DIR to a checkout. Tried: " + candidates.join(", "));
}

function resolveBaselineDist() {
  if (process.env.ANTIREA_352_DIR) {
    const d = process.env.ANTIREA_352_DIR;
    const dist = fs.existsSync(path.join(d, "dist", "index.js")) ? path.join(d, "dist") : d;
    if (fs.existsSync(path.join(dist, "index.js"))) return dist;
    throw new Error("ANTIREA_352_DIR set but no dist/index.js under " + d);
  }
  const tgz = path.join(ROOT, "dannyphan190-anti-rea-3.5.2.tgz");
  if (fs.existsSync(tgz)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "antirea-352-"));
    execFileSync("tar", ["xzf", tgz, "-C", tmp]);
    const dist = path.join(tmp, "package", "dist");
    if (fs.existsSync(path.join(dist, "index.js"))) return dist;
    throw new Error("extracted " + tgz + " but package/dist/index.js missing");
  }
  throw new Error(
    "3.5.2 baseline not found. Run: npm pack @dannyphan190/anti-rea@3.5.2 " +
    "in this tree, or set ANTIREA_352_DIR to an extracted 3.5.2 package.");
}

function guardFactory(arm) {
  // arm: "360" (this tree), "352" (baseline), "cap" (3.6.0 + bound)
  const dist = arm === "352" ? resolveBaselineDist() : path.join(ROOT, "dist");
  const api = require(path.join(dist, "index.js"));
  if (typeof api.createUnifiedGuard !== "function") {
    throw new Error("createUnifiedGuard missing from " + dist);
  }
  return ({ mode, now, datasetSize }) => api.createUnifiedGuard({
    mode, now, datasetSize, cohortAccelerator: true,
    ...(arm === "cap" ? { maxTrackedIdentities: 10000 } : {}),
  });
}

/* ---------------- harness (ported from antirea-mega-test) ---------------- */

async function extractFeatures(sessions, seed) {
  const sim = await import(pathToFileURL(resolveSim()).href);
  if (typeof sim.streamPlanSessions !== "function") {
    throw new Error("human-traffic-sim streamPlanSessions export missing (need 0.7.0)");
  }
  const F = {
    n: sessions, cls: new Uint8Array(sessions), start: new Uint32Array(sessions),
    dwell: new Uint32Array(sessions), listSeq: new Uint16Array(sessions),
    listScatter: new Uint16Array(sessions), detail: new Uint16Array(sessions),
    clicks: new Uint16Array(sessions), scrollP: new Uint8Array(sessions),
    keys: new Uint16Array(sessions), hhSize: new Uint8Array(sessions),
    cohort: new Uint16Array(sessions), ip: new Uint32Array(sessions),
    hh: new Uint32Array(sessions), fp: new Uint32Array(sessions),
    trust: new Uint8Array(sessions), shared: new Uint8Array(sessions),
    device: new Uint8Array(sessions),
  };
  const t0 = Date.now();
  for (const chunk of sim.streamPlanSessions(
    { sessions, seed, mixture: "defense-stress", siteType: "commerce", region: "vietnam" },
    { chunkSize: 2000 })) {
    for (const s of chunk) {
      const i = s.index;
      F.cls[i] = CLASSES.indexOf(s.actorClass);
      F.start[i] = s.startOffsetSec;
      let dwell = 0, clicks = 0, scroll = 0, keys = 0;
      for (const p of s.session.pages) {
        dwell += p.dwellSec; clicks += (p.clicks || []).length;
        if (p.scroll && p.scroll.scrolled) scroll++;
        keys += (p.typing && p.typing.keystrokes) || 0;
        if (p.type === "list" || p.type === "search") {
          if (/[?&]page=\d+/.test(p.path)) F.listSeq[i]++; else F.listScatter[i]++;
        } else if (p.type === "product" || p.type === "article") F.detail[i]++;
      }
      F.dwell[i] = Math.round(dwell); F.clicks[i] = Math.min(65535, clicks);
      F.scrollP[i] = Math.min(255, scroll); F.keys[i] = Math.min(65535, keys);
      F.hhSize[i] = s.network.householdSize; F.cohort[i] = Math.min(65535, s.network.cohortSize);
      F.ip[i] = parseInt(s.network.publicIpId.slice(3), 10) || 0;
      F.hh[i] = parseInt(s.network.householdId.slice(3), 10) || 0;
      const id = s.identity;
      const fpStr = [id.deviceKind, id.os, id.declaredBrowser, id.screen.width, id.screen.height,
        id.locale, id.timezone, id.hardwareConcurrency].join("|");
      F.fp[i] = hash32([...fpStr].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
      const h = hash32(i ^ 0x9e3779b9) / 4294967296;
      F.trust[i] = h < 0.5 ? 0 : h < 0.75 ? 1 + (hash32(i ^ 0x51ab) % 6) : 7 + (hash32(i ^ 0x77cd) % 60);
      F.shared[i] = F.hhSize[i] > 1 && (hash32(i ^ 0x1234abcd) / 4294967296) < 0.2 ? 1 : 0;
      F.device[i] = id.deviceClass === "phone" ? 0 : id.deviceClass === "tablet" ? 1 : 2;
    }
  }
  F.extractMs = Date.now() - t0;
  F.order = Uint32Array.from({ length: sessions }, (_, i) => i)
    .sort((a, b) => F.start[a] - F.start[b] || a - b);
  F.requested = (i) => (F.listSeq[i] + F.listScatter[i]) * PAGE + F.detail[i];
  return F;
}

const uidOf = (F, i) => F.shared[i] ? `h${F.hh[i]}` : `u${i}`;
const evidence = (F, i) => ({
  mouse: (F.scrollP[i] > 0 || F.keys[i] > 0) ? F.clicks[i] : 0,
  scroll: F.scrollP[i], keys: F.keys[i],
  dwellMs: Math.min(F.dwell[i], 60) * 1000,
});

function runNatural(F, createGuard) {
  let nowMs = 0;
  const guard = createGuard({ mode: "enforce", now: () => nowMs, datasetSize: LARGE });
  const stats = Object.fromEntries(CLASSES.map(c => [c, { n: 0, requested: 0, admitted: 0,
    deniedSessions: 0, frictionSessions: 0, blockedSessions: 0, verifyPass: 0 }]));
  const humanStrata = {};
  const stratum = (key) => humanStrata[key] ??= { n: 0, affected: 0, denied: 0, friction: 0 };
  const humanReq = [];
  for (let k = 0; k < F.n; k++) { const i = F.order[k]; if (F.cls[i] === 0) humanReq.push(F.requested(i)); }
  humanReq.sort((a, b) => a - b);
  const heavyAt = humanReq[Math.floor(humanReq.length * 0.9)] ?? Infinity;
  const lat = [];
  let calls = 0;
  const t0 = Date.now();
  for (let k = 0; k < F.n; k++) {
    const i = F.order[k], cls = CLASSES[F.cls[i]], st = stats[cls];
    const uid = uidOf(F, i), sid = `s${i}`;
    nowMs = F.start[i] * 1000;
    guard.setTrustDays(uid, F.trust[i]);
    guard.observeFingerprint(uid, `fp${F.fp[i]}`);
    if (guard.verify(uid, sid, evidence(F, i)).pass) st.verifyPass++;
    st.n++;
    let denied = false, friction = false, req = 0, adm = 0;
    const batches = [];
    for (let p = 0; p < F.listSeq[i]; p++) batches.push({ offset: p * PAGE, count: PAGE, seq: true });
    for (let p = 0; p < F.listScatter[i]; p++) {
      const r = hash32(i * 131 + p) / 4294967296;
      const offset = r < 0.7 ? 0 : r < 0.9 ? (hash32(i * 17 + p) % 20) * 1000 : hash32(i * 131 + p) % (LARGE - PAGE);
      batches.push({ offset, count: PAGE });
    }
    if (F.detail[i] > 0) batches.push({ offset: hash32(i * 17) % LARGE, count: F.detail[i], detail: true });
    const perBatchDwell = batches.length ? (F.dwell[i] * 1000) / batches.length : 0;
    // Session-batched admission (harness optimization): observe per page
    // batch for intent/pace, admit once per session.
    const allIds = [];
    for (const b of batches) {
      nowMs += Math.max(50, perBatchDwell);
      calls++;
      const dec = guard.observeRecords(uid, sid, b.offset, b.count, `ip${F.ip[i]}`);
      if (dec.frictionMs > 0 || dec.tier === 2) friction = true;
      req += b.count;
      if (b.detail) for (let j = 0; j < b.count; j++) allIds.push(hash32(i * 1000003 + j) % LARGE);
      else for (let j = 0; j < b.count; j++) allIds.push(b.offset + j);
    }
    if (allIds.length) {
      const sample = (k % 97) === 0;
      const ts = sample ? performance.now() : 0;
      const admitted = guard.admitRecords(uid, sid, allIds);
      if (sample) lat.push(performance.now() - ts);
      adm = admitted.filter(Boolean).length;
      denied = adm < req;
    }
    const allowlisted = GOOD.includes(cls);
    st.requested += req;
    st.admitted += allowlisted ? req : adm; // host allowlist overrides consequence
    if (denied) st.deniedSessions++;
    if (friction) st.frictionSessions++;
    if (cls === "human") {
      const affected = denied || friction;
      const keys = ["all",
        `nat:${F.cohort[i] <= 1 ? "1" : F.cohort[i] <= 4 ? "2-4" : F.cohort[i] <= 20 ? "5-20" : "21+"}`,
        `device:${["phone", "tablet", "desktop"][F.device[i]]}`,
        F.requested(i) >= heavyAt ? "heavy:top-decile" : "heavy:normal",
        F.shared[i] ? "identity:shared" : "identity:own",
        F.trust[i] >= 7 ? "trust:earned" : F.trust[i] > 0 ? "trust:young" : "trust:new"];
      for (const key of keys) { const s = stratum(key); s.n++; if (affected) s.affected++; if (denied) s.denied++; if (friction) s.friction++; }
    }
  }
  lat.sort((a, b) => a - b);
  const pct = (p) => lat.length ? +lat[Math.min(lat.length - 1, Math.floor(lat.length * p))].toFixed(3) : null;
  return { guard, stats, humanStrata, heavyAt, calls,
    latencyMs: { p50: pct(0.5), p95: pct(0.95), samples: lat.length },
    wallMs: Date.now() - t0, setNow: (v) => { nowMs = v; } };
}

const classIndexCache = new WeakMap();
function classIndices(F, cls) {
  let byClass = classIndexCache.get(F);
  if (!byClass) {
    byClass = CLASSES.map(() => []);
    for (let i = 0; i < F.n; i++) byClass[F.cls[i]].push(i);
    classIndexCache.set(F, byClass);
  }
  return byClass[CLASSES.indexOf(cls)];
}
function sampleIndices(F, cls, count, offset = 0) {
  const all = classIndices(F, cls), out = [];
  const stride = Math.max(1, Math.floor(all.length / Math.max(1, count)));
  for (let k = 0; k < count; k++) out.push(all[(offset + k * stride) % all.length]);
  return out;
}

function attempt(F, i, guard, ctx, { dataset, batch = 500, paceMs = 1000, shuffled = false,
  sliceStart = 0, sliceEnd = dataset, exportMode = false, maxBatches = Infinity }) {
  const uid = `hv-${ctx.tag}-${i}`, sid = `hv${i}-${ctx.tag}`;
  guard.setTrustDays(uid, F.trust[i]);
  guard.observeFingerprint(uid, `fp${F.fp[i]}`);
  guard.verify(uid, sid, evidence(F, i));
  if (exportMode) guard.observeExport(uid, sid, `ip${F.ip[i]}`, dataset);
  const offsets = [];
  for (let o = sliceStart; o < sliceEnd; o += batch) offsets.push(o);
  if (shuffled) offsets.sort((a, b) => hash32(a ^ i) - hash32(b ^ i));
  let admitted = 0, deniedStreak = 0, batches = 0, canary = null, firstDenyAt = null;
  const admittedSet = new Set();
  for (const o of offsets) {
    if (batches++ >= maxBatches) break;
    ctx.nowMs += paceMs;
    const count = Math.min(batch, sliceEnd - o);
    const dec = guard.observeRecords(uid, sid, o, count, `ip${F.ip[i]}`);
    if (dec.decoyCanaryToken) canary = dec.decoyCanaryToken;
    const ids = Array.from({ length: count }, (_, j) => o + j);
    const res = guard.admitRecords(uid, sid, ids);
    let got = 0;
    res.forEach((ok, j) => { if (ok && !admittedSet.has(ids[j])) { admittedSet.add(ids[j]); got++; } });
    admitted += got;
    if (got === 0) { if (firstDenyAt === null) firstDenyAt = admitted; if (++deniedStreak >= 3) break; }
    else deniedStreak = 0;
  }
  return { admitted, admittedSet, canary, uid, sid, firstDenyAt, batches };
}

function runHarvest(F, guard, ctx, { dataset = LARGE, singles = 20, herdGroups4 = 10, herdGroups10 = 5 } = {}) {
  const batch = dataset === SMALL ? 25 : 500;
  const out = { dataset, singles: {}, herd4: null, herd10: null, patient: null, canary: null, chapter: null };
  const canarySessions = [];
  for (const cls of BAD) {
    const idx = sampleIndices(F, cls, singles);
    const yields = [], yieldsUntrusted = [];
    for (const i of idx) {
      const r = attempt(F, i, guard, ctx, { dataset, batch,
        paceMs: cls === "adaptive_bot" ? 60000 : cls === "ai_agent" ? 30000 : 1000,
        shuffled: cls === "ai_agent", exportMode: cls === "form_abuse_bot" });
      yields.push(r.admitted); if (F.trust[i] < 7) yieldsUntrusted.push(r.admitted);
      if (r.canary) canarySessions.push(r);
    }
    yields.sort((a, b) => a - b);
    yieldsUntrusted.sort((a, b) => a - b);
    out.singles[cls] = { n: yields.length, mean: Math.round(yields.reduce((a, b) => a + b, 0) / yields.length),
      median: yields[Math.floor(yields.length / 2)], max: yields[yields.length - 1],
      earnedTrustShare: +(1 - yieldsUntrusted.length / yields.length).toFixed(2),
      untrusted: { n: yieldsUntrusted.length,
        mean: Math.round(yieldsUntrusted.reduce((a, b) => a + b, 0) / Math.max(1, yieldsUntrusted.length)),
        median: yieldsUntrusted[Math.floor(yieldsUntrusted.length / 2)] ?? null,
        max: yieldsUntrusted[yieldsUntrusted.length - 1] ?? null } };
  }
  const herdRun = (size, groups) => {
    const unions = [];
    for (let g = 0; g < groups; g++) {
      const members = sampleIndices(F, "herd_bot", size, g * size * 7 + size);
      const union = new Set();
      const slice = Math.floor(dataset / size);
      const states = members.map((i, m) => ({ i, next: m * slice, end: m === size - 1 ? dataset : (m + 1) * slice, denied: 0, sid: null, uid: `herd-${ctx.tag}-${size}-${g}-${i}` }));
      for (const s of states) {
        s.sid = `herd${size}-${g}-${s.i}`;
        guard.setTrustDays(s.uid, F.trust[s.i]);
        guard.observeFingerprint(s.uid, `fp${F.fp[s.i]}`);
        guard.verify(s.uid, s.sid, evidence(F, s.i));
      }
      let active = true;
      while (active) {
        active = false;
        for (const s of states) {
          if (s.next >= s.end || s.denied >= 3) continue;
          active = true;
          ctx.nowMs += 1000;
          const count = Math.min(batch, s.end - s.next);
          const dec = guard.observeRecords(s.uid, s.sid, s.next, count, `ip${F.ip[s.i]}`);
          if (dec.decoyCanaryToken) canarySessions.push({ uid: s.uid, sid: s.sid, canary: dec.decoyCanaryToken });
          const ids = Array.from({ length: count }, (_, j) => s.next + j);
          const res = guard.admitRecords(s.uid, s.sid, ids);
          let got = 0;
          res.forEach((ok, j) => { if (ok) { union.add(ids[j]); got++; } });
          s.next += count;
          s.denied = got === 0 ? s.denied + 1 : 0;
        }
      }
      unions.push(union.size);
    }
    unions.sort((a, b) => a - b);
    return { groups, meanUnion: Math.round(unions.reduce((a, b) => a + b, 0) / unions.length),
      medianUnion: unions[Math.floor(unions.length / 2)], maxUnion: unions[unions.length - 1] };
  };
  out.herd4 = herdRun(4, herdGroups4);
  out.herd10 = herdRun(10, herdGroups10);
  out.herdUnionYieldLarge = dataset === LARGE
    ? Math.round((out.herd4.meanUnion * herdGroups4 + out.herd10.meanUnion * herdGroups10) / (herdGroups4 + herdGroups10)) : null;
  {
    const idx = sampleIndices(F, "human", 200).filter(i => F.scrollP[i] > 0 && F.clicks[i] > 0).slice(0, 20);
    const target = Math.min(600, dataset);
    const got = idx.map(i => attempt(F, i, guard, ctx, { dataset, batch: 25, paceMs: 30000, sliceEnd: target }).admitted);
    out.chapter = { n: got.length, target, full: got.filter(v => v >= target).length,
      mean: Math.round(got.reduce((a, b) => a + b, 0) / Math.max(1, got.length)) };
  }
  {
    let used = 0, blocked = 0;
    const seenSid = new Set();
    const uniq = canarySessions.filter(r => !seenSid.has(r.sid) && seenSid.add(r.sid));
    uniq.forEach((r, k) => {
      if (k % 2 !== 0) return;
      used++;
      if (guard.useCanary(r.uid, r.sid, r.canary).blocked) blocked++;
    });
    out.canary = { served: uniq.length, used, blocked };
  }
  if (dataset === LARGE) {
    const snaps = { "1h": [], "24h": [], "7d": [] };
    for (const cls of ["naive_scraper", "adaptive_bot"]) {
      for (const i of sampleIndices(F, cls, 5, 100)) {
        if (F.trust[i] >= 7) continue;
        const uid = `patient-${ctx.tag}-${i}`, sid = `patient-${i}`;
        guard.setTrustDays(uid, F.trust[i]);
        guard.observeFingerprint(uid, `fp${F.fp[i]}`);
        guard.verify(uid, sid, evidence(F, i));
        const seen = new Set();
        const sweep = () => {
          for (let o = 0; o < LARGE; o += 500) {
            ctx.nowMs += 1000;
            guard.observeRecords(uid, sid, o, 500, `ip${F.ip[i]}`);
            const ids = Array.from({ length: 500 }, (_, j) => o + j);
            let got = 0;
            guard.admitRecords(uid, sid, ids).forEach((ok, j) => { if (ok && !seen.has(ids[j])) { seen.add(ids[j]); got++; } });
            if (got === 0 && seen.size > 0 && o > seen.size + 5000) break;
          }
        };
        sweep();
        for (const [label, jumpH] of [["1h", 1], ["24h", 23], ["7d", 144]]) {
          ctx.nowMs += jumpH * 3600 * 1000;
          sweep();
          snaps[label].push(seen.size);
        }
      }
    }
    out.patient = Object.fromEntries(Object.entries(snaps).map(([k, v]) =>
      [k, { n: v.length, mean: Math.round(v.reduce((a, b) => a + b, 0) / v.length), max: Math.max(...v) }]));
  }
  return out;
}

function summarizeNatural(nat) {
  const classes = {};
  for (const [cls, s] of Object.entries(nat.stats)) {
    classes[cls] = { ...s,
      yieldPct: s.requested ? +(100 * s.admitted / s.requested).toFixed(2) : null,
      deniedPct: s.n ? +(100 * s.deniedSessions / s.n).toFixed(4) : null,
      frictionPct: s.n ? +(100 * s.frictionSessions / s.n).toFixed(4) : null,
      verifyPassPct: s.n ? +(100 * s.verifyPass / s.n).toFixed(1) : null };
  }
  const strata = {};
  for (const [k, s] of Object.entries(nat.humanStrata)) {
    strata[k] = { ...s, affectedPct: +(100 * s.affected / s.n).toFixed(4),
      ci95UpperPct: +(100 * ciUpper(s.affected, s.n)).toFixed(4) };
  }
  return { classes, humanStrata: strata, latencyMs: nat.latencyMs, calls: nat.calls };
}

/* ---------------- child modes ---------------- */

async function childNatural(sessions, arm) {
  const F = await extractFeatures(sessions, SEED);
  if (global.gc) global.gc();
  const heapBeforeMB = Math.round(process.memoryUsage().heapUsed / 1048576);
  const createGuard = guardFactory(arm);
  let guardRef = null;
  const nat = runNatural(F, (o) => { guardRef = createGuard(o); return guardRef; });
  if (global.gc) global.gc();
  const mem = process.memoryUsage();
  const s = summarizeNatural(nat);
  return {
    sessions, arm, extractMs: F.extractMs, naturalWallMs: nat.wallMs,
    msPerSession: +(nat.wallMs / sessions).toFixed(3),
    heapBeforeMB, heapAfterGcMB: Math.round(mem.heapUsed / 1048576),
    rssAfterGcMB: Math.round(mem.rss / 1048576),
    latencyMs: nat.latencyMs, human: s.humanStrata.all, humanStrata: s.humanStrata,
    classes: Object.fromEntries(Object.entries(s.classes).map(([k, v]) =>
      [k, { n: v.n, yieldPct: v.yieldPct, denied: v.deniedSessions, friction: v.frictionSessions }])),
    guardState: typeof guardRef._debugStats === "function" ? guardRef._debugStats() : null,
  };
}

async function childPaired(arm) {
  const sessions = 4000;
  const F = await extractFeatures(sessions, SEED);
  const createGuard = guardFactory(arm);
  const t0 = Date.now();
  const nat = runNatural(F, createGuard);
  const ctx = { nowMs: 25 * 3600 * 1000, tag: arm };
  const harvestCtx = { get nowMs() { return ctx.nowMs; }, set nowMs(v) { ctx.nowMs = v; nat.setNow(v); }, tag: arm };
  const harvestLarge = runHarvest(F, nat.guard, harvestCtx, {});
  let sNow = 25 * 3600 * 1000;
  const sGuard = createGuard({ mode: "enforce", now: () => sNow, datasetSize: SMALL });
  const sCtx = { get nowMs() { return sNow; }, set nowMs(v) { sNow = v; }, tag: `${arm}-small` };
  const harvestSmall = runHarvest(F, sGuard, sCtx, { dataset: SMALL, singles: 20, herdGroups4: 10, herdGroups10: 5 });
  return { arm, sessions, seed: SEED, extractMs: F.extractMs,
    natural: summarizeNatural(nat), naturalWallMs: nat.wallMs,
    harvestLarge, harvestSmall, wallMs: Date.now() - t0 };
}

/* Mutation probes: each returns {pass, detail}. Run against a dist dir. */
const PROBES = {
  "eviction-refcount": (api) => {
    const herd = api.createHerdDetector({ maxIdentities: 10, minOwnRecords: 10,
      unionFloor: 40, combinedCoverageFloor: 100000, recheckGrowth: 1, now: () => 0 });
    const slice = (b) => Array.from({ length: 40 }, (_, i) => String(b + i));
    herd.observe({ type: "list", identity: "a", recordIds: slice(0), ts: 0 });
    herd.observe({ type: "list", identity: "b", recordIds: slice(1000), ts: 1 });
    herd.observe({ type: "list", identity: "c", recordIds: slice(2000), ts: 2 });
    // a now also holds b's keys: those keys have refcount 2 in the group.
    herd.observe({ type: "list", identity: "a", recordIds: slice(1000), ts: 3 });
    herd.reset("a");
    const g = herd.groupsOf("c").find((x) => x.mechanism === "v2-coverage");
    const got = g ? g.combinedCoverage : null;
    return { pass: got === 80, detail: `combinedCoverage after evicting a = ${got}, expected 80 (b's shared keys survive)` };
  },
  "elias-fano-exact": (api) => {
    const h = api.createMembershipHistory();
    h.observeScan(Array.from({ length: 5000 }, (_, i) => "owner-" + i));
    let presentYes = 0;
    for (let i = 0; i < 5000; i++) if (h.query("owner-" + i) === "yes") presentYes++;
    let fp = 0;
    for (let i = 0; i < 20000; i++) if (h.query("absent-" + i) === "yes") fp++;
    return { pass: presentYes === 5000 && fp <= 5,
      detail: `present yes ${presentYes}/5000, absent false-yes ${fp}/20000 (bound <=5)` };
  },
  "bound-cap": (api) => {
    const g = api.createUnifiedGuard({ mode: "shadow", datasetSize: 600, maxTrackedIdentities: 50 });
    for (let i = 0; i < 500; i++) g.admitRecords(`u${i}`, "s", [String(i % 600)]);
    const tracked = g._debugStats().trackedIdentities;
    return { pass: tracked === 50, detail: `trackedIdentities after 500 identities at cap 50 = ${tracked}, expected 50` };
  },
};

const MUTATIONS = [
  { name: "eviction-refcount", file: path.join("tier2-active", "herd-detector.js"),
    find: "group.combined.set(key, c - 1);", replace: "group.combined.delete(key);",
    what: "unfold deletes a shared key instead of decrementing its refcount" },
  { name: "elias-fano-exact", file: path.join("tier2-active", "membership-history.js"),
    find: "((targetHigh << l) | lowOf(bytes, index, k)) === value",
    replace: "((targetHigh << l) | lowOf(bytes, index, k)) >= value",
    what: "efContains accepts the first fingerprint >= target instead of exact match" },
  { name: "bound-cap", file: path.join("tier2-active", "unified-guard.js"),
    find: "while (trackedOrder.size > maxTracked) {",
    replace: "while (trackedOrder.size > maxTracked + 1000000) {",
    what: "tracked-identity eviction bound effectively removed" },
];

function childProbe(name, distDir) {
  const api = require(path.join(distDir, "index.js"));
  return PROBES[name](api);
}

/* ---------------- parent orchestration ---------------- */

function runChild(args) {
  const r = spawnSync(process.execPath,
    ["--expose-gc", "--max-old-space-size=3072", __filename, ...args],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: process.env });
  if (r.status !== 0) {
    throw new Error(`child ${args.join(" ")} failed (${r.status}):\n${(r.stderr || "").slice(-4000)}`);
  }
  const lines = r.stdout.trim().split("\n");
  return JSON.parse(lines[lines.length - 1]);
}

function diffArms(a, b) {
  const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) =>
    /wallMs|memoryMB|latencyMs|extractMs|heap|rss/i.test(k) ? undefined : v));
  const x = strip(a), y = strip(b);
  delete x.arm; delete y.arm;
  const diffs = [];
  const walk = (p, q, at) => {
    if (JSON.stringify(p) === JSON.stringify(q)) return;
    if (p && q && typeof p === "object" && typeof q === "object") {
      for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) walk(p[k], q[k], `${at}.${k}`);
    } else diffs.push(`${at}: 3.5.2=${JSON.stringify(p)} 3.6.0=${JSON.stringify(q)}`);
  };
  walk(x, y, "arm");
  return diffs;
}

function runMutations() {
  const out = [];
  for (const m of MUTATIONS) {
    const clean = runChild(["--child-probe", m.name, path.join(ROOT, "dist")]);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "antirea-mutant-"));
    fs.cpSync(path.join(ROOT, "dist"), tmp, { recursive: true });
    const target = path.join(tmp, m.file);
    const src = fs.readFileSync(target, "utf8");
    const hits = src.split(m.find).length - 1;
    if (hits !== 1) {
      out.push({ name: m.name, what: m.what, status: "anchor-not-found",
        detail: `mutation anchor found ${hits} times in dist/${m.file}; update the anchor` });
      continue;
    }
    fs.writeFileSync(target, src.replace(m.find, m.replace));
    const mutant = runChild(["--child-probe", m.name, tmp]);
    out.push({ name: m.name, what: m.what, clean, mutant,
      killed: clean.pass === true && mutant.pass === false });
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--child-natural") {
    console.log(JSON.stringify(await childNatural(parseInt(args[1], 10), args[2])));
    return;
  }
  if (args[0] === "--child-paired") {
    console.log(JSON.stringify(await childPaired(args[1])));
    return;
  }
  if (args[0] === "--child-probe") {
    console.log(JSON.stringify(childProbe(args[1], args[2])));
    return;
  }
  const only = (args.find(a => a.startsWith("--only=")) || "--only=paired,ladder,cap,mutation")
    .slice(7).split(",").map(s => s.trim()).filter(Boolean);
  const outArg = args.find(a => a.startsWith("--out="));
  const outPath = outArg ? path.resolve(outArg.slice(6))
    : path.join(ROOT, "docs", "measure-360-results.json");
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const results = {
    tool: "scripts/measure-360.cjs",
    packageVersion: pkg.version,
    date: new Date().toISOString(),
    node: process.version, platform: `${os.platform()} ${os.arch()}`,
    seed: SEED, mode: "enforce",
    population: "human-traffic-sim 0.7.0, defense-stress/commerce/vietnam, streamPlanSessions",
    note: "diff/human/yield fields are deterministic at seed 42; wall and heap are machine-dependent",
  };
  const log = (s) => console.error(`[measure-360] ${s}`);

  if (only.includes("paired")) {
    log("paired 4,000 sessions: 3.5.2 arm ...");
    const base = runChild(["--child-paired", "352"]);
    log(`paired 3.5.2 done wall=${(base.wallMs / 1000).toFixed(1)}s; 3.6.0 arm ...`);
    const cand = runChild(["--child-paired", "360"]);
    const diffs = diffArms(base, cand);
    results.paired = {
      sessions: 4000, seed: SEED,
      diffCount: diffs.length, diffs: diffs.slice(0, 50),
      wallMs352: base.wallMs, wallMs360: cand.wallMs,
      naturalWallMs352: base.naturalWallMs, naturalWallMs360: cand.naturalWallMs,
      extractMs: cand.extractMs,
      human352: base.natural.humanStrata.all, human360: cand.natural.humanStrata.all,
      herdUnionYieldLarge352: base.harvestLarge.herdUnionYieldLarge,
      herdUnionYieldLarge360: cand.harvestLarge.herdUnionYieldLarge,
      arms: { "3.5.2": base, "3.6.0": cand },
    };
    log(`paired done: diffs=${diffs.length} wall 3.5.2=${(base.wallMs / 1000).toFixed(1)}s 3.6.0=${(cand.wallMs / 1000).toFixed(1)}s`);
  }

  if (only.includes("ladder") || only.includes("cap")) {
    results.ladder = {};
    for (const sessions of [10000, 50000, 100000]) {
      if (!only.includes("ladder") && sessions !== 50000) continue;
      log(`ladder ${sessions} sessions (3.6.0, unbounded) ...`);
      const r = runChild(["--child-natural", String(sessions), "360"]);
      results.ladder[String(sessions)] = r;
      log(`ladder ${sessions}: ${r.msPerSession} ms/session, heap ${r.heapAfterGcMB} MB, human affected ${r.human.affected}/${r.human.n}`);
    }
  }
  if (only.includes("cap")) {
    log("cap run: 50,000 sessions, maxTrackedIdentities=10000 ...");
    const cap = runChild(["--child-natural", "50000", "cap"]);
    const unb = results.ladder["50000"];
    results.cap = { sessions: 50000, maxTrackedIdentities: 10000, run: cap,
      heapAfterGcMB: cap.heapAfterGcMB,
      heapUnboundedMB: unb ? unb.heapAfterGcMB : null,
      msPerSession: cap.msPerSession,
      msPerSessionUnbounded: unb ? unb.msPerSession : null,
      human: cap.human, humanUnbounded: unb ? unb.human : null };
    log(`cap done: heap ${cap.heapAfterGcMB} MB vs unbounded ${results.cap.heapUnboundedMB} MB, ${cap.msPerSession} ms/session, human affected ${cap.human.affected}/${cap.human.n}`);
  }

  if (only.includes("mutation")) {
    log("mutation spot-check (3 points) ...");
    results.mutation = runMutations();
    for (const m of results.mutation) {
      log(`mutation ${m.name}: ${m.killed ? "killed" : "NOT KILLED"} (${m.mutant ? m.mutant.detail : m.detail})`);
    }
  }

  if (!args.includes("--no-write")) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(results, null, 1) + "\n");
    log(`wrote ${outPath}`);
  }
  const summary = { ...results };
  if (summary.paired) { const p = { ...summary.paired }; delete p.arms; summary.paired = p; }
  console.log(JSON.stringify(summary, null, 1));
}

main().catch((e) => { console.error(String(e && e.stack || e)); process.exit(1); });
