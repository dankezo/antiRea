/**
 * Unified antiRea + U3 guard (next-version candidate, lab build).
 *
 * Danny correction 12/12/2026: U3 combines WITH current antiRea into
 * ONE build against REA/scrapers - they are not competitors.
 *
 * Architecture: current mechanisms (record-budget accounting, herd
 * detector coverage groups, fingerprint cluster) are internal
 * signal/containment only. U3 is the consequence gate: earned trust,
 * own-intent evidence, invisible verification, session-bound canary
 * T3. No visible consequence (friction, data cap, block) ever comes
 * from a current-mechanism signal alone:
 * - Individual cap/friction: U3 rules (own intent, no earned trust).
 *   Verify-pass is NOT a total exemption (C1701, lane A hole 1: a
 *   slow verify-pass herd took 600/600 and 10,000/10,000, export
 *   verify-pass 600/600 because export never counted toward pace).
 *   Verify-pass earns a FINITE allowance (default 600 distinct per
 *   identity + 60/hour refill): a legit chapter reader / heavy
 *   browser / first export fits inside it, a verify-pass bot's
 *   yield is bounded by it. A fast sequential sweep (strong intent
 *   above human pace) does not earn the allowance and falls back
 *   to the U3 budget; coverage-only (shuffled/browsing) intent
 *   with verify-pass keeps it, so legit heavy browsing is not
 *   punished for burst page pace.
 * - Group cap: only partition-profile groups (herd tiling >= 0.5,
 *   the detector's budget_cut_supported band) with material
 *   combined coverage, and only members with their own evidence
 *   (own intent or >= 10 unique-coverage records). Overlapping
 *   NAT/colleague groups (tiling ~ 0) are graduated_only and never
 *   budget-cut (C1701, lane A hole 3: NAT verify-fail lost 91%).
 *   The group cap binds verify-pass members too, at a larger
 *   allowance (300 vs 150), because a partitioning herd is herd
 *   evidence no member's verify can erase. Earned trust exempt.
 * - Pace anchors at the first batch (C1701): counting the first
 *   batch against elapsed-since-first halved the effective pace
 *   limit at session start (chapter wall was ~3000/min, not the
 *   nominal 6000/min).
 * - T3 block: only the session that itself used a canary.
 * Mode toggle opt-in, default shadow. Zero dependencies, server-side.
 */
import { createU3Guard, U3GuardOptions, U3PageDecision, U3VerifyEvidence } from "./u3-guard";
import { createRecordBudget } from "./record-budget";
import { createHerdDetector, herdScaleOptions } from "./herd-detector";
import { createFingerprintCohort } from "./fingerprint-cohort";

export interface UnifiedGuardOptions extends U3GuardOptions {
  /** Records/min above which a verify-pass sequential sweep is still capped. Lab parameter; shadow must calibrate. Default 6000. */
  humanPaceRecordsPerMin?: number;
  /** Distinct real records a partition group may receive in total (non-verify members). Default = budgetRecords. */
  groupBudgetRecords?: number;
  /** Group allowance for verify-pass members of a partition group. Default 300. */
  verifyGroupBudgetRecords?: number;
  /** Group allowance refill per minute. Default 1 (was 6: slow herd filled 600 in ~76 min). */
  groupRefillPerMin?: number;
  /** Finite distinct-record allowance for verify-pass identities. Default 600. */
  verifyAllowanceRecords?: number;
  /** Verify allowance refill per minute (60/hour). Default 1. */
  verifyRefillPerMin?: number;
  /** Dataset size so the herd detector scales its coverage thresholds. */
  datasetSize?: number;
  /** HPM-02 cohort accelerator (big-version loop): when a fingerprint
   * cohort is flagged (>=5 sharing measured fingerprint, >=3 tripped,
   * trust-exempt), partition evidence forms at lower combined
   * coverage (60 vs 150), because tripped-cluster evidence breaks
   * the herd vs disjoint-NAT tie that coverage alone cannot.
   * Default true inside enforce mode (enforce itself is opt-in);
   * set false to disable. Cohort alone never caps: partition,
   * member evidence and NAT-population checks still apply. */
  cohortAccelerator?: boolean;
  /**
   * Bound tracked-identity state (3.6.0). Default 0 = unbounded,
   * exactly the pre-3.6.0 behavior: served/verify state is retained
   * for every identity ever seen (~2.75 KB/session retained heap
   * measured at 100k sessions), so a 1M-identity single instance
   * needs an estimated ~2.8 GB and is NOT claimed. Set a positive
   * cap to LRU-evict the least-recently-active identities' unified
   * state (served sets, fingerprint/cohort record, herd membership,
   * accounting, sessions) once the cap is exceeded. TRADEOFF, stated
   * plainly: an evicted identity that returns starts fresh - its
   * verify allowance and already-served exemption reset. That is
   * why this is opt-in and off by default; size the cap so eviction
   * only reaches identities inactive past the refill horizon, or
   * shard by identity at the host instead.
   */
  maxTrackedIdentities?: number;
}

interface SessionMeta {
  verifyPass: boolean;
  firstRecordAt: number | null;
  firstBatch: number;
  recordsRequested: number;
  ip: string;
}

export function createUnifiedGuard(options: UnifiedGuardOptions = {}) {
  const mode = options.mode ?? "shadow";
  const enforce = mode === "enforce";
  const budget = options.budgetRecords ?? 150;
  const groupBudget = options.groupBudgetRecords ?? budget;
  const verifyGroupBudget = options.verifyGroupBudgetRecords ?? 300;
  const groupRefill = options.groupRefillPerMin ?? 1;
  const verifyAllowance = options.verifyAllowanceRecords ?? 600;
  const verifyRefill = options.verifyRefillPerMin ?? 1;
  const paceLimit = options.humanPaceRecordsPerMin ?? 6000;
  const now = options.now ?? Date.now;

  const u3 = createU3Guard(options);
  const accounting = createRecordBudget({ maxDistinctPerWindow: budget, windowMs: 24 * 60 * 60 * 1000 });
  // Large datasets: tighten the detector's link gates so a partition
  // group forms before it has already served thousands (standard
  // calibration flagged the stress herd only at 4,000 served).
  // Small datasets keep their measured calibration untouched.
  const herd = createHerdDetector(
    options.datasetSize
      ? {
          ...herdScaleOptions(options.datasetSize),
          ...(options.datasetSize > 4500
            ? { minOwnRecords: 10, unionFloor: 40, recheckGrowth: 10 }
            : {}),
        }
      : {},
  );
  const cohort = createFingerprintCohort({ now });
  const cohortOn = options.cohortAccelerator ?? true;
  const fpByUid = new Map<string, string>();
  const sessions = new Map<string, SessionMeta>();
  const groupServed = new Map<string, Set<string>>(); // group key -> distinct real ids
  const groupFirstAt = new Map<string, number>();
  const trustedIds = new Set<string>();
  const identityServed = new Map<string, Set<string>>();
  const ipIdentities = new Map<string, Set<string>>();
  const identityFirstServedAt = new Map<string, number>();
  const maxTracked = Math.max(0, Math.floor(options.maxTrackedIdentities ?? 0) || 0);
  /** LRU order of tracked identities when maxTracked > 0 (insertion = activity). */
  const trackedOrder = new Map<string, true>();
  /** Bounded-mode aux indexes so eviction is O(identity), not O(all state). */
  const sessionKeysByUid = new Map<string, Set<string>>();
  const ipsByUid = new Map<string, Set<string>>();
  function touchIdentity(uid: string): void {
    if (maxTracked <= 0) return;
    trackedOrder.delete(uid);
    trackedOrder.set(uid, true);
    while (trackedOrder.size > maxTracked) {
      const oldest = trackedOrder.keys().next().value as string;
      trackedOrder.delete(oldest);
      if (oldest === uid) break;
      identityServed.delete(oldest);
      identityFirstServedAt.delete(oldest);
      fpByUid.delete(oldest);
      trustedIds.delete(oldest);
      for (const k of sessionKeysByUid.get(oldest) ?? []) sessions.delete(k);
      sessionKeysByUid.delete(oldest);
      for (const ip of ipsByUid.get(oldest) ?? []) {
        const set = ipIdentities.get(ip);
        if (set && set.delete(oldest) && set.size === 0) ipIdentities.delete(ip);
      }
      ipsByUid.delete(oldest);
      herd.reset(oldest);
      cohort.forget(oldest);
      accounting.reset(oldest);
    }
  }

  const key = (uid: string, sid: string) => uid + "\n" + sid;
  function meta(uid: string, sid: string): SessionMeta {
    let m = sessions.get(key(uid, sid));
    if (!m) {
      m = { verifyPass: false, firstRecordAt: null, firstBatch: 0, recordsRequested: 0, ip: "" };
      sessions.set(key(uid, sid), m);
      if (maxTracked > 0) {
        let set = sessionKeysByUid.get(uid);
        if (!set) { set = new Set(); sessionKeysByUid.set(uid, set); }
        set.add(key(uid, sid));
      }
    }
    return m;
  }
  function noteRequest(m: SessionMeta, count: number): void {
    if (m.firstRecordAt === null) { m.firstRecordAt = now(); m.firstBatch = count; }
    m.recordsRequested += count;
  }
  function paceOk(m: SessionMeta): boolean {
    if (m.firstRecordAt === null || m.recordsRequested <= m.firstBatch) return true;
    const elapsedMs = now() - m.firstRecordAt;
    if (elapsedMs <= 0) return false; // second batch in the same instant
    return (m.recordsRequested - m.firstBatch) / (elapsedMs / 60000) <= paceLimit * (1 + 1e-9);
  }
  function servedSet(uid: string): Set<string> {
    let s = identityServed.get(uid);
    if (!s) { s = new Set(); identityServed.set(uid, s); }
    return s;
  }
  function noteAdmitted(uid: string, id: string): void {
    const s = servedSet(uid);
    if (!s.has(id) && !identityFirstServedAt.has(uid)) identityFirstServedAt.set(uid, now());
    s.add(id);
  }
  interface GroupInfo {
    groupKey: string; flagged: boolean; combinedCoverage: number;
    tiling: number; members: string[]; partition: boolean;
  }
  function herdGroupOf(uid: string): GroupInfo | null {
    let best: GroupInfo | null = null;
    // 3.6.0: indexed groupsOf(uid) instead of materializing every herd
    // group per admission; cohort flag computed once per call.
    const cohortFlag = cohortOn ? cohort.flag(uid) : null;
    for (const g of herd.groupsOf(uid)) {
      const tiling = g.features?.tiling ?? 0;
      const info: GroupInfo = {
        groupKey: g.mechanism + ":" + g.groupId, flagged: g.flagged,
        combinedCoverage: g.combinedCoverage, tiling, members: g.members,
        // Partition evidence strong enough to cut a budget: tiling in
        // the budget_cut_supported band, material combined coverage,
        // and a group too large (or coverage too deep) to be a
        // coincidental NAT subgroup - the first three disjoint NAT
        // readers are indistinguishable from a 3-identity herd, and
        // 0% legit wins that tie. The detector flag alone also
        // arrives too late for a slow herd (flag at 310/600 served).
        partition: tiling >= 0.5 && g.members.length >= 3 && (g.members.length >= 5 || g.combinedCoverage >= 300) &&
          (g.combinedCoverage >= 150 || (cohortOn && g.combinedCoverage >= 60 && cohortFlag?.cohort === true)),
      };
      if (!best || (info.partition && !best.partition) || (info.partition === best.partition && info.tiling > best.tiling)) best = info;
    }
    // HPM-02 accelerator: herd-detector grouping lags (partition
    // formed only at 300/600 served in the loop probe). A flagged
    // fingerprint cohort supplies its own member list; tiling is
    // computed from served sets directly. Tripped-cluster evidence
    // is what distinguishes this from disjoint NAT readers.
    if (cohortOn && cohortFlag?.cohort === true) {
      const members = cohort.members(uid);
      let sum = 0; const union = new Set<string>();
      for (const member of members) {
        const set = servedSet(member); sum += set.size;
        for (const id of set) union.add(id);
      }
      const tiling = sum === 0 ? 0 : 1 - Math.min(1, 3 * ((sum - union.size) / sum));
      if (tiling >= 0.5 && union.size >= 60 && members.length >= 5) {
        const info: GroupInfo = {
          groupKey: "cohort:" + (fpByUid.get(uid) ?? uid), flagged: true,
          combinedCoverage: union.size, tiling, members, partition: true,
        };
        if (!best || !best.partition) best = info;
      }
    }
    return best;
  }
  /**
   * NAT population context: a tiling subgroup can occur by chance
   * inside a large overlapping same-IP population (50 NAT users
   * contain 3-user tiling subgroups). If the whole IP population
   * overlaps (tiling < 0.5), it is a NAT/colleague population, not
   * a partitioning herd, and no group budget is cut on that IP.
   * A same-IP herd's population tiling stays ~1 and is still cut.
   */
  function natPopulation(ip: string): boolean {
    if (!ip) return false;
    const ids = ipIdentities.get(ip);
    if (!ids || ids.size < 3) return false;
    let sum = 0;
    const union = new Set<string>();
    for (const uid of ids) {
      const set = servedSet(uid);
      sum += set.size;
      for (const id of set) union.add(id);
    }
    if (sum === 0) return false;
    const tiling = 1 - Math.min(1, 3 * ((sum - union.size) / sum));
    return tiling < 0.5;
  }
  /** Member's own evidence: own intent, or material unique coverage. */
  function memberEvidence(uid: string, g: GroupInfo, batchIds: string[], ownIntent: boolean): boolean {
    if (ownIntent) return true;
    const others = new Set<string>();
    for (const member of g.members) {
      if (member === uid) continue;
      for (const id of servedSet(member)) others.add(id);
    }
    let unique = 0;
    for (const id of servedSet(uid)) if (!others.has(id)) unique++;
    for (const id of batchIds) if (!others.has(id) && !servedSet(uid).has(id)) unique++;
    // A partitioning member's coverage is almost entirely unique to
    // them; a NAT user in a coincidentally tiling subgroup still
    // overlaps the group on most of what they read.
    const ownDistinct = new Set([...servedSet(uid), ...batchIds]).size;
    return unique >= 10 && unique >= 0.8 * ownDistinct;
  }

  return {
    mode,
    setTrustDays(uid: string, days: number): void {
      touchIdentity(uid);
      u3.setTrustDays(uid, days);
      if (days >= (options.trustDays ?? 7)) trustedIds.add(uid);
    },
    observeFingerprint(uid: string, fp: string, tripped = false) {
      touchIdentity(uid);
      fpByUid.set(uid, fp);
      cohort.observe(uid, fp, tripped, trustedIds.has(uid) ? (options.trustDays ?? 7) : 0);
      return u3.observeFingerprint(uid, fp);
    },
    /** Host reports this identity tripped a decoy/tripwire (HPM-02). */
    observeDecoyTrip(uid: string): void {
      const fp = fpByUid.get(uid);
      if (fp) cohort.observe(uid, fp, true, trustedIds.has(uid) ? (options.trustDays ?? 7) : 0);
    },
    verify(uid: string, sid: string, ev: U3VerifyEvidence) {
      const r = u3.verify(uid, sid, ev);
      meta(uid, sid).verifyPass = r.pass;
      return r;
    },
    observePage(uid: string, sid: string, page: number): U3PageDecision {
      return u3.observePage(uid, sid, page);
    },
    observeRecords(uid: string, sid: string, offset: number, count: number, ip = ""): U3PageDecision {
      const m = meta(uid, sid);
      if (ip) m.ip = ip;
      noteRequest(m, count);
      return u3.observeRecords(uid, sid, offset, count);
    },
    observeExport(uid: string, sid: string, ip = "", count?: number): U3PageDecision {
      const m = meta(uid, sid);
      if (ip) m.ip = ip;
      // Export counts toward pace/requested volume (C1701): default
      // size is the whole dataset when the host declares it.
      const n = count ?? options.datasetSize ?? budget;
      noteRequest(m, n);
      return u3.observeExport(uid, sid, n);
    },
    /**
     * Unified admission. Host calls observe* first, then this.
     * Current-mechanism accounting/herd observation always runs
     * (internal containment); visible capping passes the U3 gate.
     */
    admitRecords(uid: string, sid: string, recordIds: Array<string | number>): boolean[] {
      touchIdentity(uid);
      const m = meta(uid, sid);
      const ids = recordIds.map(String);
      accounting.consume(uid, ids);
      herd.observe({ type: "list", identity: uid, ip: m.ip || undefined, recordIds: ids, budgetLimit: budget });
      if (!enforce) { ids.forEach((id) => noteAdmitted(uid, id)); return ids.map(() => true); }
      if (trustedIds.has(uid)) {
        const base = u3.admitRecords(uid, sid, ids);
        ids.forEach((id) => noteAdmitted(uid, id));
        return base.map(() => true);
      }
      const st = u3.state(uid, sid);
      // Finite verify allowance: earned by verify-pass at human pace,
      // by coverage-only intent (browsing), or by export (a legit
      // feature bounded by the same allowance). A fast sequential
      // sweep earns none of it.
      const verifyExpanded = m.verifyPass && (paceOk(m) || !st.strongIntent || st.exported);
      const firstServed = identityFirstServedAt.get(uid);
      const verifyAllowanceNow = Math.floor(
        verifyAllowance + verifyRefill * (firstServed === undefined ? 0 : Math.max(0, (now() - firstServed) / 60000)),
      );
      if (m.ip) {
        let set = ipIdentities.get(m.ip);
        if (!set) { set = new Set(); ipIdentities.set(m.ip, set); }
        set.add(uid);
        if (maxTracked > 0) {
          let ips = ipsByUid.get(uid);
          if (!ips) { ips = new Set(); ipsByUid.set(uid, ips); }
          ips.add(m.ip);
        }
      }
      const g = herdGroupOf(uid);
      const groupApplies = !!g && g.partition && !natPopulation(m.ip) && memberEvidence(uid, g, ids, st.ownIntent);
      let served: Set<string> | null = null;
      let groupAllowanceNow = Infinity;
      if (groupApplies && g) {
        served = groupServed.get(g.groupKey) ?? null;
        if (!served) {
          // Retroactive: distinct records members already received
          // before partition evidence formed count against the budget.
          served = new Set<string>();
          for (const member of g.members) for (const id of servedSet(member)) served.add(id);
          groupServed.set(g.groupKey, served);
          groupFirstAt.set(g.groupKey, now());
        }
        const groupMins = Math.max(0, (now() - (groupFirstAt.get(g.groupKey) ?? now())) / 60000);
        groupAllowanceNow = Math.floor((m.verifyPass ? verifyGroupBudget : groupBudget) + groupRefill * groupMins);
      }
      return ids.map((id) => {
        if (served && !served.has(id) && served.size >= groupAllowanceNow) return false;
        let ok: boolean;
        if (verifyExpanded) {
          ok = servedSet(uid).has(id) || servedSet(uid).size < verifyAllowanceNow;
          if (ok) u3.noteServed(uid, sid, [id]);
        } else {
          ok = u3.admitRecords(uid, sid, [id])[0] ?? false;
        }
        if (ok) {
          noteAdmitted(uid, id);
          if (served) served.add(id);
        }
        return ok;
      });
    },
    useCanary(uid: string, sid: string, token: string) { return u3.useCanary(uid, sid, token); },
    /**
     * Diagnostic state sizes for scale/memory measurement (3.6.0).
     * The served-state maps are deliberately unbounded: evicting them
     * would reset verify allowances and served exemptions, so memory
     * grows with distinct identities - measure it here, shard/TTL at
     * the host if needed. No 1M-identity single-instance claim.
     */
    _debugStats() {
      let identityServedEntries = 0;
      for (const set of identityServed.values()) identityServedEntries += set.size;
      let groupServedEntries = 0;
      for (const set of groupServed.values()) groupServedEntries += set.size;
      return {
        sessions: sessions.size, identityServedIds: identityServed.size,
        identityServedEntries, ipIdentities: ipIdentities.size,
        groupServedGroups: groupServed.size, groupServedEntries,
        fpByUid: fpByUid.size, trustedIds: trustedIds.size,
        trackedIdentities: trackedOrder.size, maxTrackedIdentities: maxTracked,
        herd: herd._debugStats(),
      };
    },
    state(uid: string, sid: string) {
      const m = meta(uid, sid);
      const g = herdGroupOf(uid);
      return {
        ...u3.state(uid, sid),
        verifyPass: m.verifyPass, paceOk: paceOk(m),
        recordsRequested: m.recordsRequested,
        identityServed: servedSet(uid).size,
        herdFlagged: !!g?.flagged,
        herdTiling: g ? g.tiling : null,
        herdPartition: !!g?.partition,
        groupServed: g ? (groupServed.get(g.groupKey)?.size ?? 0) : 0,
        accountingUsed: accounting.check(uid, 0).used,
      };
    },
  };
}

export type UnifiedGuard = ReturnType<typeof createUnifiedGuard>;
