/**
 * U3 three-tier guard (next-version candidate, lab build - not shipped).
 *
 * Goal (Danny, 12/12/2026): 0% real users affected.
 *
 * T1 internal, invisible: fingerprint-cluster and harvest-intent signals
 * are recorded only. Cluster membership NEVER causes friction or data
 * loss by itself (C1688 realistic harness proved cluster budgets punish
 * legit users who merely share a device class).
 * T2 visible friction: only when THIS session shows harvest intent
 * (sequential records >= intentRecords via observeRecords, sequential
 * sweep >= sequentialPages, > maxPages distinct pages, or an export
 * via observeExport - C1691 REALTEST holes: export leaked the whole
 * dataset and page-count intent let limit=50 take 400 records),
 * the identity has no earned trust, AND invisible verification failed.
 * Verification is accumulated multi-signal evidence (mouse/keys/scroll/
 * dwell/non-sequential order, >= 2 points) plus clean-history and
 * earned-trust fast paths - no single signal is a gate (C1688 layout
 * failure). Verification only fast-passes legit users; it does not
 * classify humanness and does not stop humanlike bots (C1685).
 * Data budget: distinct real records per identity are capped ONLY for
 * sessions with their own intent evidence; earned trust (>= trustDays
 * clean) exempts both friction and budget. Beyond the cap the host
 * pads with decoys, so yield is bounded without a hard block.
 * T3 hard block: only when a session itself uses a canary credential
 * issued in a decoy to this identity. T3 is bound to that session;
 * a later session on the same (shared) identity that passes
 * verification recovers clean (C1689). Canary tokens rotate per epoch;
 * the previous epoch stays valid so in-flight decoys still attribute.
 *
 * Mode toggle (house law: enforcement locks are opt-in): default
 * "shadow" observes and reports decisions without friction/capping/
 * blocking; "enforce" applies them; "off" is a no-op. Zero
 * dependencies, server-side, bounded in-memory stores.
 */

export type U3Mode = "off" | "shadow" | "enforce";

export interface U3GuardOptions {
  mode?: U3Mode;
  /** Burst distinct real records an intent session may receive. Default 150. */
  budgetRecords?: number;
  /** Budget recovery per minute since first served (C1695 windowed budget). Default 6. */
  budgetRefillPerMin?: number;
  /** Sustained pace at/below which burst expands (records/min). Default 1200. */
  humanPaceRecordsPerMin?: number;
  /** Expanded burst for pace-proven non-export sessions. Default 500. */
  paceExpandRecords?: number;
  /** Sustained-pace proof window, ms. Default 5000. */
  paceProveMs?: number;
  /** Sequential page run that counts as harvest intent. Default 8. */
  sequentialPages?: number;
  /** Distinct pages above which intent fires regardless of order. Default 20. */
  maxPages?: number;
  /** Sequential records served that count as harvest intent. Default = budgetRecords. */
  intentRecords?: number;
  /** Clean identity age (days) that earns trust exemption. Default 7. */
  trustDays?: number;
  /** Distinct decoy-touching identities in a fingerprint cluster for T1-soft. Default 3. */
  clusterDecoyIdentities?: number;
  /** T2 friction delay the host should apply, ms. Default 100. */
  frictionMs?: number;
  /** Canary rotation epoch length, ms. Default 24h. */
  canaryEpochMs?: number;
  /** Bound on tracked identities. Default 10000. */
  maxIdentities?: number;
  now?: () => number;
}

export interface U3VerifyEvidence {
  mouse?: number;
  scroll?: number;
  keys?: number;
  dwellMs?: number;
  webdriver?: boolean;
}

export interface U3PageDecision {
  tier: 0 | 1 | 2 | 3;
  t1Soft: boolean;
  ownIntent: boolean;
  capped: boolean;
  frictionMs: number;
  decoyCanaryToken: string | null;
  shadow: boolean;
}

interface SessionState {
  pages: Set<number>;
  order: number[];
  seqRecords: number;
  lastOffsetEnd: number | null;
  totalRequested: number;
  ownIntent: boolean;
  /** Strong intent: sequential sweep or export. Coverage-only intent is weak. */
  strongIntent: boolean;
  /** Distinct record offsets requested, capped at intentRecords (C1701). */
  coverage: Set<number>;
  firstRequestAt: number | null;
  firstBatch: number;
  verify: boolean | null;
  verifyScore: number;
  t2Count: number;
  t3: boolean;
  firstAt: number | null;
  exported: boolean;
}

interface IdentityState {
  sessions: Map<string, SessionState>;
  servedReal: Set<string>;
  trustDays: number;
  cleanHistory: number;
  canaryHistory: boolean;
  recovery: number;
  fingerprint: string | null;
  decoyServed: number;
  lastSeen: number;
  firstServedAt: number | null;
}

function seqRun(order: number[]): number {
  let best = order.length ? 1 : 0;
  let cur = 1;
  for (let i = 1; i < order.length; i++) {
    cur = order[i] === (order[i - 1] ?? -999) + 1 ? cur + 1 : 1;
    if (cur > best) best = cur;
  }
  return best;
}

export function createU3Guard(options: U3GuardOptions = {}) {
  const mode: U3Mode = options.mode ?? "shadow";
  const budget = options.budgetRecords ?? 150;
  const refillPerMin = options.budgetRefillPerMin ?? 6;
  const humanPace = options.humanPaceRecordsPerMin ?? 1200;
  const paceExpand = options.paceExpandRecords ?? 500;
  const paceProveMs = options.paceProveMs ?? 5000;
  const seqPages = options.sequentialPages ?? 8;
  const maxPages = options.maxPages ?? 20;
  const intentRecords = options.intentRecords ?? budget;
  const trustDaysNeeded = options.trustDays ?? 7;
  const clusterMin = options.clusterDecoyIdentities ?? 3;
  const frictionMs = options.frictionMs ?? 100;
  const epochMs = options.canaryEpochMs ?? 24 * 60 * 60 * 1000;
  const maxIdentities = options.maxIdentities ?? 10000;
  const now = options.now ?? Date.now;
  const enforce = mode === "enforce";

  const identities = new Map<string, IdentityState>();
  const clusters = new Map<string, Set<string>>(); // fingerprint -> decoy-touching identities

  function identity(id: string): IdentityState {
    let s = identities.get(id);
    if (!s) {
      if (identities.size >= maxIdentities) {
        const oldest = identities.keys().next().value;
        if (oldest !== undefined) identities.delete(oldest);
      }
      s = {
        sessions: new Map(), servedReal: new Set(), trustDays: 0,
        cleanHistory: 0, canaryHistory: false, recovery: 0,
        fingerprint: null, decoyServed: 0, lastSeen: now(), firstServedAt: null,
      };
      identities.set(id, s);
    }
    s.lastSeen = now();
    return s;
  }

  function session(s: IdentityState, sid: string): SessionState {
    let sub = s.sessions.get(sid);
    if (!sub) {
      sub = { pages: new Set(), order: [], seqRecords: 0, lastOffsetEnd: null, totalRequested: 0, ownIntent: false, strongIntent: false, coverage: new Set(), firstRequestAt: null, firstBatch: 0, verify: null, verifyScore: 0, t2Count: 0, t3: false, firstAt: now(), exported: false };
      s.sessions.set(sid, sub);
    }
    return sub;
  }

  const trusted = (s: IdentityState) => s.trustDays >= trustDaysNeeded;
  const epoch = () => Math.floor(now() / epochMs);
  const canaryToken = (id: string, ep: number) => `u3c-${ep}-${id}`;


  function paceProven(sub: SessionState): boolean {
    if (sub.exported || sub.firstRequestAt === null) return false;
    const elapsed = now() - sub.firstRequestAt;
    if (elapsed < paceProveMs) return false;
    // C1701: pace anchors at the first batch; counting that batch
    // against elapsed-since-first double-counts session start and
    // halves the effective pace limit for early batches.
    const afterFirst = sub.totalRequested - sub.firstBatch;
    if (afterFirst <= 0) return false;
    return afterFirst / Math.max(elapsed / 60000, 1 / 60000) <= humanPace;
  }
  function allowance(s: IdentityState, sub: SessionState): number {
    const burst = paceProven(sub) ? Math.max(budget, paceExpand) : budget;
    const mins = s.firstServedAt === null ? 0 : Math.max(0, (now() - s.firstServedAt) / 60000);
    return Math.floor(burst + refillPerMin * mins);
  }

  function decide(identityId: string, s: IdentityState, sub: SessionState): U3PageDecision {
    const cluster = s.fingerprint ? clusters.get(s.fingerprint) : undefined;
    const t1Soft = !!cluster && cluster.size >= clusterMin;
    const capped = sub.ownIntent && !trusted(s);
    let friction = 0;
    if (sub.ownIntent && !trusted(s) && sub.verify === false) {
      friction = frictionMs;
      if (enforce) sub.t2Count++;
    }
    let token: string | null = null;
    if (sub.ownIntent) {
      token = canaryToken(identityId, epoch());
      s.decoyServed += 4;
      if (s.fingerprint) {
        let set = clusters.get(s.fingerprint);
        if (!set) { set = new Set(); clusters.set(s.fingerprint, set); }
        set.add(identityId);
      }
    }
    const tier = sub.t3 ? 3 : friction > 0 ? 2 : t1Soft || sub.ownIntent ? 1 : 0;
    return {
      tier: tier as U3PageDecision["tier"], t1Soft, ownIntent: sub.ownIntent,
      capped: enforce && capped,
      frictionMs: enforce ? friction : 0,
      decoyCanaryToken: token, shadow: !enforce,
    };
  }

  return {
    mode,

    /** Host supplies identity age from its own account/session records. */
    setTrustDays(identityId: string, days: number): void {
      identity(identityId).trustDays = days;
    },

    /** Fingerprint is a soft cluster signal only; never enforced alone. */
    observeFingerprint(identityId: string, fingerprint: string): { t1Soft: boolean } {
      const s = identity(identityId);
      s.fingerprint = fingerprint;
      const set = clusters.get(fingerprint);
      return { t1Soft: !!set && set.size >= clusterMin };
    },

    verify(identityId: string, sessionId: string, ev: U3VerifyEvidence) {
      const s = identity(identityId);
      const sub = session(s, sessionId);
      let score = 0;
      if ((ev.mouse ?? 0) >= 3) score++;
      if ((ev.scroll ?? 0) >= 1) score++;
      if ((ev.keys ?? 0) >= 1) score++;
      if ((ev.dwellMs ?? 0) >= 800) score++;
      if (sub.order.length >= 3 && seqRun(sub.order) < sub.order.length) score++;
      sub.verifyScore = score;
      sub.verify = !ev.webdriver && (score >= 2 || s.cleanHistory >= 2 || trusted(s));
      if (sub.verify && score >= 2) s.cleanHistory++;
      let recovery = false;
      if (s.canaryHistory && !sub.t3 && sub.verify) { s.recovery++; recovery = true; }
      return { pass: sub.verify, score, cleanHistory: s.cleanHistory, recovery };
    },

    observePage(identityId: string, sessionId: string, page: number): U3PageDecision {
      const s = identity(identityId);
      const sub = session(s, sessionId);
      if (mode === "off") {
        return { tier: 0, t1Soft: false, ownIntent: false, capped: false, frictionMs: 0, decoyCanaryToken: null, shadow: false };
      }
      sub.pages.add(page);
      sub.order.push(page);
      if (sub.pages.size >= seqPages && seqRun(sub.order) >= seqPages) {
        sub.ownIntent = true;
        sub.strongIntent = true;
      } else if (sub.pages.size > maxPages) {
        sub.ownIntent = true; // coverage-only (weak) intent
      }
      return decide(identityId, s, sub);
    },

    /**
     * Records-served intent (C1691 hole 2, C1701 coverage): host MUST
     * call this before admitRecords for paginated record responses. A
     * sequential run of >= intentRecords records fires strong intent
     * in this same response, so a limit=50 sweep is capped at budget
     * total, not 400. Distinct coverage of >= intentRecords records
     * in ANY order fires weak (coverage-only) intent: a shuffled bot
     * covering the dataset is intent too (lane A hole 2: shuffled
     * single identity took 600/600 with no intent at all). Weak vs
     * strong matters at the consequence gate: verify-pass browsing
     * with weak intent keeps the finite verify allowance, while a
     * fast sequential sweep does not.
     */
    observeRecords(identityId: string, sessionId: string, offset: number, count: number): U3PageDecision {
      const s = identity(identityId);
      const sub = session(s, sessionId);
      if (mode === "off") {
        return { tier: 0, t1Soft: false, ownIntent: false, capped: false, frictionMs: 0, decoyCanaryToken: null, shadow: false };
      }
      sub.seqRecords = sub.lastOffsetEnd === offset ? sub.seqRecords + count : count;
      sub.lastOffsetEnd = offset + count;
      if (sub.firstRequestAt === null) { sub.firstRequestAt = now(); sub.firstBatch = count; }
      sub.totalRequested += count;
      if (sub.coverage.size < intentRecords) {
        for (let i = 0; i < count && sub.coverage.size < intentRecords; i++) sub.coverage.add(offset + i);
      }
      if (sub.seqRecords >= intentRecords) { sub.ownIntent = true; sub.strongIntent = true; }
      else if (sub.coverage.size >= intentRecords) sub.ownIntent = true;
      return decide(identityId, s, sub);
    },

    /**
     * Export intent (C1691 hole 1): host MUST call this before
     * admitRecords for export/bulk responses. Export is itself a
     * harvest-intent + budget event: a non-earned-trust identity can
     * never receive more than budgetRecords distinct real records via
     * export; the host pads the rest with decoys. Earned trust exempt.
     */
    observeExport(identityId: string, sessionId: string, count?: number): U3PageDecision {
      const s = identity(identityId);
      const sub = session(s, sessionId);
      if (mode === "off") {
        return { tier: 0, t1Soft: false, ownIntent: false, capped: false, frictionMs: 0, decoyCanaryToken: null, shadow: false };
      }
      sub.ownIntent = true;
      sub.strongIntent = true;
      sub.exported = true;
      // C1701: export counts toward requested volume / pace. Before,
      // an export-only session had totalRequested=0 and pace was
      // trivially "human" no matter how much it took.
      const n = count ?? budget;
      if (sub.firstRequestAt === null) { sub.firstRequestAt = now(); sub.firstBatch = n; }
      sub.totalRequested += n;
      return decide(identityId, s, sub);
    },

    /**
     * Admit real records for this response. Returns one boolean per id:
     * false means pad with a decoy instead. Only intent sessions without
     * earned trust are capped; everyone else always admits.
     */
    admitRecords(identityId: string, sessionId: string, recordIds: Array<string | number>): boolean[] {
      const s = identity(identityId);
      const sub = session(s, sessionId);
      const capped = enforce && sub.ownIntent && !trusted(s);
      return recordIds.map((rid) => {
        const key = String(rid);
        if (capped && !s.servedReal.has(key) && s.servedReal.size >= allowance(s, sub)) return false;
        if (!s.servedReal.has(key) && s.firstServedAt === null) s.firstServedAt = now();
        s.servedReal.add(key);
        return true;
      });
    },

    /**
     * Record records the unified gate admitted under its own finite
     * verify allowance, so this identity's served set stays truthful
     * if a later session falls back to the U3 budget.
     */
    noteServed(identityId: string, sessionId: string, recordIds: Array<string | number>): void {
      const s = identity(identityId);
      session(s, sessionId);
      for (const rid of recordIds) {
        const key = String(rid);
        if (!s.servedReal.has(key) && s.firstServedAt === null) s.firstServedAt = now();
        s.servedReal.add(key);
      }
    },

    /** T3: session itself used a canary issued to this identity (current or previous epoch). */
    useCanary(identityId: string, sessionId: string, token: string) {
      const s = identity(identityId);
      const sub = session(s, sessionId);
      const valid = token === canaryToken(identityId, epoch()) || token === canaryToken(identityId, epoch() - 1);
      if (!valid || mode === "off") return { blocked: false, tier: 0 as const, shadow: !enforce };
      sub.t3 = true;
      s.canaryHistory = true;
      return { blocked: enforce, tier: 3 as const, shadow: !enforce };
    },

    state(identityId: string, sessionId: string) {
      const s = identity(identityId);
      const sub = session(s, sessionId);
      const cluster = s.fingerprint ? clusters.get(s.fingerprint) : undefined;
      return {
        t1Soft: !!cluster && cluster.size >= clusterMin,
        ownIntent: sub.ownIntent, strongIntent: sub.strongIntent,
        intentKind: sub.strongIntent ? "strong" : sub.ownIntent ? "coverage" : "none",
        coverageDistinct: sub.coverage.size, exported: sub.exported,
        t2Count: sub.t2Count, t3: sub.t3,
        servedReal: s.servedReal.size, pages: sub.pages.size,
        seqRecords: sub.seqRecords, totalRequested: sub.totalRequested,
        verify: sub.verify, verifyScore: sub.verifyScore,
        cleanHistory: s.cleanHistory, recovery: s.recovery,
        trusted: trusted(s), canaryHistory: s.canaryHistory, allowance: Math.floor(allowance(s, sub)), paceProven: paceProven(sub),
      };
    },
  };
}

export type U3Guard = ReturnType<typeof createU3Guard>;
