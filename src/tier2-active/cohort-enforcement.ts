/**
 * Cohort enforcement (C-COHORT-ENF, PASS-lab 2026-12-03 under a
 * corrected re-registration - see the verdict record below).
 *
 * THE GAP THIS CLOSES. `createHerdDetector` correlates across
 * identities and flags a herd, but it never alters a response, and
 * the one encoded consequence (`applyHerdLadder`) only lowers each
 * member's OWN budget - a fresh identity still starts with a full
 * budget, so rotation keeps buying new ceilings. The bench audit
 * (COHORT-PLAN.md) found the enforcement seam is wiring-level: a
 * SECOND record budget keyed by the herd group, a member freeze at
 * flag time, and gate-time enrollment of fresh identities that
 * continue a flagged group's pagination frontier. This module is
 * that wiring, packaged: it consumes the shipped detector and
 * budget primitives and changes no detector law.
 *
 * THE MECHANISM (exactly the lab's Part 2 design):
 * - Feed: the host funnels every served response through
 *   `noteServed` (and signups through `noteSignup`), which forwards
 *   to the herd detector and keeps the per-identity served sets
 *   the seeding and abstention rules need.
 * - Flag: on a `budget_cut_supported` flag (initial or
 *   supplementary), each member is FROZEN - its per-identity
 *   budget override drops to what it has already consumed
 *   (`setOverride(member, usage(member).used)`) - and ENROLLED in
 *   a group budget (`createRecordBudget` keyed `herd:<groupId>`)
 *   seeded with the group's already-served distinct real records,
 *   so the ceiling binds the group TOTAL, not just post-flag
 *   serves. The group budget's ceiling is the host's declaration
 *   (`groupCeiling`); in the lab it was 90, exact parity with the
 *   measured single-identity outcome under the same per-identity
 *   budget.
 * - Gates: `listGate` degrades an enrolled identity's list
 *   response once the group budget is spent - the host serves the
 *   echo window (`echoPage`: records already served to the group,
 *   true total, real prices - degraded responses never falsify
 *   data) instead of new records. `detailGate` denies a detail for
 *   a record never served to the group (a record the group HAS
 *   seen serves normally); `exportGate` denies export outright
 *   past the ceiling (an "echo export" would be a dataset-shaped
 *   lie). A NON-member whose list request continues a flagged
 *   group's pagination frontier (its slice starts inside the
 *   group's covered range extended by one page, and overlaps the
 *   group's covered positions by less than half) is PROVISIONALLY
 *   enrolled for that request's gate: the group budget decides.
 * - Abstention (the FP discipline): a `graduated_only` group is
 *   NEVER enrolled - no freeze, no group budget, log only; the
 *   library's band policy applied as wiring law. A member whose
 *   own served set overlaps the REST of the group's union with
 *   Jaccard > 0.10 is spared enrollment as a bystander (a
 *   pre-existing overlapping reader absorbed by grouping is not a
 *   partition member; v2 partition members sit at ~0 by
 *   construction, so the spare cannot rescue the measured herd).
 *   Ambiguity always resolves to normal serving.
 *
 * WHAT THE LAB MEASURED (frozen bench, catalog app, FULL-DECOY,
 * per-identity budget 100, pinned antiRea 3.3.3-AS-WIRED with the
 * detector at the small-dataset scale preset - NOT the shipped
 * defaults; COHORT-PHASE1-RESULTS.md + COHORT-A5-RERUN.md):
 * - Controls replicated exactly: single-IP 90 real, rotating 108
 *   real (mission success) with enforcement off.
 * - Enforcement on: single-IP unchanged at 90; the rotating
 *   attacker was capped at 90 claimed real (92 served including 2
 *   detail lookups from unenrolled identities - the detail surface
 *   is outside frontier enrollment by design), mission FAIL - the
 *   flag fired at combined coverage 100, score 47.9, band
 *   `budget_cut_supported`, group seeded at 90.
 * - A randomized variant (shuffled page order, mixed page sizes,
 *   delays, interleaved detail reads) landed at 76/87/90 claimed
 *   real across 3 seeds, all under 100: the signature keys on
 *   extraction, not on the frozen script's habits.
 * - FP: the 18-session legit corpus ran 0 broken / 54 with zero
 *   herd or cohort events of any kind, and - after Danny approved
 *   removing the bench's own pre-existing IP-quota confound (the
 *   Phase 1 A5 break reproduced identically with the candidate
 *   OFF) - the shared-IP legit arm ran 0 broken / 18 on BOTH the
 *   control and the enforcement side. Latency p50 2 ms in every
 *   arm; no measurable host-cost change.
 * - Verdict record, kept whole: Phase 1's pre-registered verdict
 *   was KILL, triggered solely by the quota-confounded A5 arm;
 *   the corrected re-run under Danny's approved re-registration
 *   re-judged the FP criterion clean and the candidate PASSed.
 *   Both records stand (research-bag sections 208/209).
 *
 * CLAIM BOUNDARY (frozen with the verdict): "under the frozen
 * bench, a flagged partition-profile cohort is capped at the
 * single-identity outcome; rotation bought nothing." Bench scope
 * is the catalog app only - the SPA app was out of scope and is
 * unmeasured for this mechanism. The bench's identity substrate
 * is harness-injected headers behind a cooperative edge; the
 * mechanism keys on behavior and coverage, which transfer, but a
 * PASS here is not a measurement of any real network's identity
 * layer. The detector configuration the PASS was measured under
 * is the small-dataset scale preset (`herdScaleOptions`), not
 * the shipped standard calibration - see the preset's own doc.
 *
 * TOGGLE DISCIPLINE: this module is opt-in by construction - a
 * host that never creates it gets the detector's observe-only
 * behaviour exactly as before. `mode: "observe"` dry-runs the
 * wiring (flags tracked, nothing frozen or degraded). Nothing in
 * this module engages on unflagged traffic, ever.
 */

import {
  createHerdDetector,
  type HerdDetector,
  type HerdDetectorOptions,
  type HerdEvent,
  type HerdFlagSnapshot,
} from "./herd-detector";
import { createRecordBudget, type RecordBudget } from "./record-budget";

export type CohortEnforcementMode = "enforce" | "observe";

export type CohortServedKind = "list" | "detail" | "export";

export interface CohortEnforcementEvent {
  type:
    | "flag"
    | "enroll"
    | "freeze"
    | "bystander_spared"
    | "degrade_list"
    | "deny_detail"
    | "deny_export";
  groupId: number;
  identity?: string;
  band?: string;
  /** Group distinct-real usage after the event, when relevant. */
  groupRealUsed?: number;
  /** ISO-8601 timestamp. */
  timestamp: string;
}

export interface CreateCohortEnforcementOptions {
  /**
   * The per-identity record budget the freeze writes to (the same
   * instance the host's serving path enforces). Required.
   */
  budget: RecordBudget;
  /**
   * The group ceiling: maximum DISTINCT REAL records one flagged
   * group may receive per window, across all its identities and
   * surfaces. Required - there is no honest default: the lab's 90
   * was parity with ITS per-identity budget (100) on ITS bench;
   * the host must declare the parity point for its own budget.
   */
  groupCeiling: number;
  /**
   * A pre-built herd detector. When supplied, the host must call
   * `handleFlag` from its own `onFlag` wiring. When omitted, one
   * is created from `detectorOptions` with the enforcement
   * handler chained ahead of any host `onFlag` there.
   */
  detector?: HerdDetector;
  /** Options for the internally created detector (ignored when `detector` is supplied). */
  detectorOptions?: HerdDetectorOptions;
  /** `"enforce"` (default) applies freezes and gate consequences; `"observe"` tracks flags only. */
  mode?: CohortEnforcementMode;
  /**
   * Map a record id to its ordinal position in the dataset.
   * Enables gate-time frontier enrollment (and is forwarded to an
   * internally created detector for its contiguity feature).
   * Without it, frontier enrollment is disabled: fresh identities
   * are then bound only once the detector links them.
   */
  recordIndex?: (recordId: string) => number | undefined;
  /**
   * Which served ids count as REAL records for the group budget,
   * the seeding and the echo window (the host knows its canary id
   * set, as the bench scorer did). Defaults to every id being
   * real. A throwing predicate is treated as "real" - the
   * conservative side for a ceiling.
   */
  isRealRecord?: (recordId: string) => boolean;
  /** Group budget window. Defaults to the per-identity budget's `windowMs`. */
  windowMs?: number;
  /** Cap on identities whose served sets are tracked for seeding/abstention (LRU). Defaults to 2,000. */
  maxTrackedIdentities?: number;
  /** Cap on stored served ids per tracked identity. Defaults to 4,096 (the detector's own cap). */
  maxServedPerIdentity?: number;
  /** Operator sink for enforcement events. Errors thrown here are swallowed. */
  onEnforce?: (event: CohortEnforcementEvent) => Promise<void> | void;
}

export interface CohortListGateResult {
  action: "serve" | "degrade";
  groupId?: number;
  /** True when the identity is not a member and was bound by frontier-provisional enrollment for this request. */
  provisional?: boolean;
}

export interface CohortPointGateResult {
  action: "serve" | "deny";
  groupId?: number;
}

export interface CohortGroupInfo {
  groupId: number;
  band: string;
  members: string[];
  /** Distinct real records charged to the group budget so far. */
  groupRealUsed: number;
  groupCeiling: number;
  /** False for `graduated_only` groups and in observe mode: tracked, never enforced. */
  enrolled: boolean;
}

export interface CohortEnforcement {
  /** The herd detector in use (the supplied one, or the internally created one). */
  readonly detector: HerdDetector;
  /**
   * The flag entry point. With an internally created detector this
   * is already wired; with a supplied detector the host calls it
   * from `onFlag`.
   */
  handleFlag(snapshot: HerdFlagSnapshot): void;
  /** Feed a signup event (guest-session creation) to the detector. */
  noteSignup(identity: string, opts?: { ip?: string; ts?: number }): void;
  /**
   * The single funnel for served responses: forwards the event to
   * the detector (which may flag and enroll), tracks the served
   * set, and charges the group budget when the identity is
   * enrolled. Call AFTER the response is known, with the ids it
   * actually contained and its status (ids on non-200 responses
   * are not counted as served, matching the detector).
   */
  noteServed(
    identity: string,
    recordIds: readonly string[],
    opts?: { kind?: CohortServedKind; ip?: string; ts?: number; status?: number },
  ): void;
  /**
   * Pre-handler list gate. `startIndex` is the ordinal position of
   * the requested slice's first record (from the host's
   * pagination + `recordIndex` space); `pageSize` its length.
   * Returns `degrade` when the identity is enrolled (or
   * frontier-provisional) and the group budget is spent: serve
   * `echoPage` instead of the real slice.
   */
  listGate(identity: string, req: { startIndex?: number; pageSize: number }): CohortListGateResult;
  /**
   * The echo window for a degraded list response: the group's
   * already-served REAL record ids, in first-served order,
   * windowed by the 1-based `page`/`pageSize`. The host serves
   * those records with the TRUE total and real prices. Returns
   * undefined when the identity is not enrolled.
   */
  echoPage(identity: string, page: number, pageSize: number): string[] | undefined;
  /**
   * The echo window for a group by id - the form a host needs for
   * a frontier-provisional identity, which has no membership:
   * `listGate` names the group in its degrade result.
   */
  echoPageForGroupId(groupId: number, page: number, pageSize: number): string[] | undefined;
  /** Pre-handler detail gate: deny only a never-served-to-the-group record once the group budget is spent. */
  detailGate(identity: string, recordId: string): CohortPointGateResult;
  /** Pre-handler export gate: deny export outright once the group budget is spent. */
  exportGate(identity: string): CohortPointGateResult;
  /** The group an identity is enrolled in, when any. */
  groupOf(identity: string): number | undefined;
  /** Diagnostic listing of tracked groups. */
  groups(): CohortGroupInfo[];
  /** Clear all enforcement state (membership, served sets, group budget). The detector and the per-identity budget are the host's and are NOT reset. */
  reset(): void;
}

interface TrackedIdentity {
  /** All served ids in first-served order (bounded by maxServedPerIdentity). */
  order: string[];
  /** Global first-served stamp per `order` entry (parallel array): lets seeding merge members chronologically. */
  seq: number[];
  set: Set<string>;
  realSet: Set<string>;
}

interface GroupState {
  groupId: number;
  band: string;
  members: Set<string>;
  enrolled: boolean;
  /** Real ids served to the group, first-served order + membership set. */
  realOrder: string[];
  realSet: Set<string>;
  /** Every id served to the group (detail gate's served check). */
  allSet: Set<string>;
  /** Ordinal positions covered (frontier enrollment). */
  coveredPositions: Set<number>;
}

const DEFAULT_MAX_TRACKED_IDENTITIES = 2_000;
const DEFAULT_MAX_SERVED_PER_IDENTITY = 4_096;
/** Jaccard above which a flagged member is spared as an overlapping bystander (plan 2.6; the detector's link ceiling). */
const BYSTANDER_JACCARD_CEILING = 0.1;

export function createCohortEnforcement(options: CreateCohortEnforcementOptions): CohortEnforcement {
  if (!options || !options.budget || typeof options.budget.setOverride !== "function") {
    throw new Error("cohort-enforcement: a record budget is required (fail-closed, C-ABT03R RC-1).");
  }
  if (!Number.isInteger(options.groupCeiling) || options.groupCeiling <= 0) {
    throw new Error("cohort-enforcement: groupCeiling must be a positive integer (fail-closed, C-ABT03R RC-1).");
  }
  const budget = options.budget;
  const groupCeiling = options.groupCeiling;
  const mode: CohortEnforcementMode = options.mode ?? "enforce";
  const maxTracked = Math.max(100, Math.floor(options.maxTrackedIdentities ?? DEFAULT_MAX_TRACKED_IDENTITIES) || DEFAULT_MAX_TRACKED_IDENTITIES);
  const maxServedPerIdentity = Math.max(16, Math.floor(options.maxServedPerIdentity ?? DEFAULT_MAX_SERVED_PER_IDENTITY) || DEFAULT_MAX_SERVED_PER_IDENTITY);

  const groupBudget: RecordBudget = createRecordBudget({
    maxDistinctPerWindow: groupCeiling,
    windowMs: options.windowMs ?? budget.windowMs,
  });
  const groupKey = (groupId: number): string => `herd:${groupId}`;

  const tracked = new Map<string, TrackedIdentity>();
  const membership = new Map<string, number>();
  const groupsById = new Map<number, GroupState>();
  /** Monotonic stamp for first-served ordering across identities. */
  let serveSeq = 0;

  const emit = (event: Omit<CohortEnforcementEvent, "timestamp">): void => {
    if (!options.onEnforce) return;
    try {
      const result = options.onEnforce({ ...event, timestamp: new Date().toISOString() });
      if (result instanceof Promise) result.catch(() => undefined);
    } catch {
      /* Operator logging must never break request handling. */
    }
  };

  const isReal = (id: string): boolean => {
    if (!options.isRealRecord) return true;
    try {
      return options.isRealRecord(id) === true;
    } catch {
      return true;
    }
  };

  const indexOf = (id: string): number | undefined => {
    if (!options.recordIndex) return undefined;
    try {
      const value = options.recordIndex(id);
      return typeof value === "number" && Number.isFinite(value) ? value : undefined;
    } catch {
      return undefined;
    }
  };

  const trackedFor = (identity: string, create: boolean): TrackedIdentity | undefined => {
    let entry = tracked.get(identity);
    if (entry) {
      tracked.delete(identity);
      tracked.set(identity, entry);
      return entry;
    }
    if (!create) return undefined;
    if (tracked.size >= maxTracked) {
      const oldest = tracked.keys().next().value;
      if (oldest !== undefined) tracked.delete(oldest);
    }
    entry = { order: [], seq: [], set: new Set(), realSet: new Set() };
    tracked.set(identity, entry);
    return entry;
  };

  const groupServedUnionExcept = (snapshot: HerdFlagSnapshot, except: string): Set<string> => {
    const union = new Set<string>();
    for (const member of snapshot.members) {
      if (member === except) continue;
      const entry = trackedFor(member, false);
      if (entry) for (const id of entry.set) union.add(id);
    }
    return union;
  };

  const enrollGroup = (snapshot: HerdFlagSnapshot): GroupState => {
    let group = groupsById.get(snapshot.groupId);
    if (!group) {
      group = {
        groupId: snapshot.groupId,
        band: snapshot.band,
        members: new Set(),
        enrolled: false,
        realOrder: [],
        realSet: new Set(),
        allSet: new Set(),
        coveredPositions: new Set(),
      };
      groupsById.set(snapshot.groupId, group);
    }
    group.band = snapshot.band;
    return group;
  };

  const chargeGroupServed = (group: GroupState, recordIds: readonly string[], exported: boolean): void => {
    const realIds: string[] = [];
    for (const id of recordIds) {
      if (typeof id !== "string" || id.length === 0) continue;
      group.allSet.add(id);
      const position = indexOf(id);
      if (position !== undefined) group.coveredPositions.add(position);
      if (isReal(id)) {
        if (!group.realSet.has(id)) {
          group.realSet.add(id);
          group.realOrder.push(id);
        }
        realIds.push(id);
      }
    }
    if (realIds.length > 0) {
      if (exported) groupBudget.consumeExported(groupKey(group.groupId), realIds);
      else groupBudget.consume(groupKey(group.groupId), realIds);
    }
  };

  const handleFlag = (snapshot: HerdFlagSnapshot): void => {
    const group = enrollGroup(snapshot);
    emit({ type: "flag", groupId: snapshot.groupId, band: snapshot.band });
    if (mode !== "enforce" || snapshot.band !== "budget_cut_supported") {
      // Abstention: graduated_only groups (and every group in
      // observe mode) are tracked, never enrolled.
      return;
    }
    group.enrolled = true;
    const seedEntries: TrackedIdentity[] = [];
    for (const member of snapshot.members) {
      // Bystander spare: a member whose coverage mostly duplicates
      // the rest of the group is an overlapping reader absorbed by
      // grouping, not a partition member.
      const entry = trackedFor(member, false);
      if (entry && entry.set.size > 0) {
        const others = groupServedUnionExcept(snapshot, member);
        let intersection = 0;
        for (const id of entry.set) if (others.has(id)) intersection++;
        const unionSize = entry.set.size + others.size - intersection;
        const jaccard = unionSize > 0 ? intersection / unionSize : 0;
        if (jaccard > BYSTANDER_JACCARD_CEILING) {
          emit({ type: "bystander_spared", groupId: snapshot.groupId, identity: member, band: snapshot.band });
          continue;
        }
      }
      if (!group.members.has(member)) {
        group.members.add(member);
        membership.set(member, snapshot.groupId);
        emit({ type: "enroll", groupId: snapshot.groupId, identity: member, band: snapshot.band });
      }
      // Layer 1 freeze: the member's own cap drops to what it has
      // already consumed. Idempotent across supplementary flags.
      const used = budget.usage(member).used;
      budget.setOverride(member, used);
      emit({ type: "freeze", groupId: snapshot.groupId, identity: member, band: snapshot.band, groupRealUsed: groupBudget.usage(groupKey(snapshot.groupId)).used });
      // Collect for seeding below: the group budget is charged
      // with everything this member has already been served.
      // consume is idempotent per record, so re-seeding on a
      // supplementary flag costs 0 for records already charged.
      if (entry && entry.order.length > 0) seedEntries.push(entry);
    }
    // Seed in true first-served order across members (the
    // detector's member order is its own, not chronological), so
    // the echo window replays the group's history as it happened.
    if (seedEntries.length === 1) {
      const only = seedEntries[0];
      if (only) chargeGroupServed(group, only.order, false);
    } else if (seedEntries.length > 1) {
      const stamped: { id: string; seq: number }[] = [];
      for (const entry of seedEntries) {
        entry.order.forEach((id, i) => stamped.push({ id, seq: entry.seq[i] ?? 0 }));
      }
      stamped.sort((x, y) => x.seq - y.seq);
      chargeGroupServed(group, stamped.map((s) => s.id), false);
    }
  };

  let detector: HerdDetector;
  if (options.detector) {
    detector = options.detector;
  } else {
    const { onFlag: hostOnFlag, ...rest } = options.detectorOptions ?? {};
    detector = createHerdDetector({
      ...rest,
      ...(options.recordIndex && !rest.recordIndex ? { recordIndex: options.recordIndex } : {}),
      onFlag: (snapshot) => {
        handleFlag(snapshot);
        if (hostOnFlag) {
          try {
            const result = hostOnFlag(snapshot);
            if (result instanceof Promise) result.catch(() => undefined);
          } catch {
            /* Host observer must never break enforcement. */
          }
        }
      },
    });
  }

  const noteSignup = (identity: string, opts?: { ip?: string; ts?: number }): void => {
    const event: HerdEvent = { type: "signup", identity, ...(opts?.ip ? { ip: opts.ip } : {}), ...(opts?.ts !== undefined ? { ts: opts.ts } : {}) };
    detector.observe(event);
  };

  const noteServed = (
    identity: string,
    recordIds: readonly string[],
    opts?: { kind?: CohortServedKind; ip?: string; ts?: number; status?: number },
  ): void => {
    const kind = opts?.kind ?? "list";
    const counted = opts?.status === undefined || opts.status === 200;
    // Track BEFORE observing: when this very response trips the
    // flag, the seeding inside handleFlag must already include it
    // (the bench funnel counted the flag-triggering page in the
    // group's served set).
    if (counted && recordIds && recordIds.length > 0) {
      const entry = trackedFor(identity, true) as TrackedIdentity;
      for (const id of recordIds) {
        if (typeof id !== "string" || id.length === 0) continue;
        if (!entry.set.has(id) && entry.order.length < maxServedPerIdentity) {
          entry.set.add(id);
          entry.order.push(id);
          entry.seq.push(++serveSeq);
          if (isReal(id)) entry.realSet.add(id);
        }
      }
    }
    detector.observe({
      type: kind,
      identity,
      recordIds,
      ...(opts?.ip ? { ip: opts.ip } : {}),
      ...(opts?.ts !== undefined ? { ts: opts.ts } : {}),
      ...(opts?.status !== undefined ? { status: opts.status } : {}),
    });
    if (!counted || !recordIds || recordIds.length === 0) return;
    const groupId = membership.get(identity);
    if (groupId !== undefined) {
      const group = groupsById.get(groupId);
      if (group && group.enrolled) chargeGroupServed(group, recordIds, kind === "export");
    }
  };

  const groupGateSpent = (group: GroupState): boolean => !groupBudget.check(groupKey(group.groupId), 1).allowed;

  const listGate = (identity: string, req: { startIndex?: number; pageSize: number }): CohortListGateResult => {
    if (mode !== "enforce") return { action: "serve" };
    const groupId = membership.get(identity);
    if (groupId !== undefined) {
      const group = groupsById.get(groupId);
      if (group && group.enrolled && groupGateSpent(group)) {
        emit({ type: "degrade_list", groupId, identity, groupRealUsed: groupBudget.usage(groupKey(groupId)).used });
        return { action: "degrade", groupId };
      }
      return { action: "serve" };
    }
    // Frontier-provisional enrollment for fresh identities.
    if (options.recordIndex && req.startIndex !== undefined && Number.isFinite(req.startIndex)) {
      const size = Math.max(1, Math.floor(req.pageSize) || 1);
      const start = Math.floor(req.startIndex);
      for (const group of groupsById.values()) {
        if (!group.enrolled || group.coveredPositions.size === 0) continue;
        let min = Infinity;
        let max = -Infinity;
        let overlap = 0;
        for (const position of group.coveredPositions) {
          if (position < min) min = position;
          if (position > max) max = position;
          if (position >= start && position < start + size) overlap++;
        }
        const startsInFrontier = start >= min && start <= max + size;
        const overlapFraction = overlap / size;
        if (startsInFrontier && overlapFraction < 0.5 && groupGateSpent(group)) {
          emit({ type: "degrade_list", groupId: group.groupId, identity, groupRealUsed: groupBudget.usage(groupKey(group.groupId)).used });
          return { action: "degrade", groupId: group.groupId, provisional: true };
        }
      }
    }
    return { action: "serve" };
  };

  const echoPage = (identity: string, page: number, pageSize: number): string[] | undefined => {
    const groupId = membership.get(identity);
    if (groupId === undefined) return undefined;
    const group = groupsById.get(groupId);
    if (!group) return undefined;
    return echoPageForGroup(group, page, pageSize);
  };

  const echoPageForGroupId = (groupId: number, page: number, pageSize: number): string[] | undefined => {
    const group = groupsById.get(groupId);
    if (!group) return undefined;
    return echoPageForGroup(group, page, pageSize);
  };

  const echoPageForGroup = (group: GroupState, page: number, pageSize: number): string[] => {
    const size = Math.max(1, Math.floor(pageSize) || 1);
    const pageNumber = Math.max(1, Math.floor(page) || 1);
    const start = (pageNumber - 1) * size;
    return group.realOrder.slice(start, start + size);
  };

  const detailGate = (identity: string, recordId: string): CohortPointGateResult => {
    if (mode !== "enforce") return { action: "serve" };
    const groupId = membership.get(identity);
    if (groupId === undefined) return { action: "serve" };
    const group = groupsById.get(groupId);
    if (!group || !group.enrolled) return { action: "serve" };
    if (group.allSet.has(recordId)) return { action: "serve" };
    if (groupGateSpent(group)) {
      emit({ type: "deny_detail", groupId, identity, groupRealUsed: groupBudget.usage(groupKey(groupId)).used });
      return { action: "deny", groupId };
    }
    return { action: "serve" };
  };

  const exportGate = (identity: string): CohortPointGateResult => {
    if (mode !== "enforce") return { action: "serve" };
    const groupId = membership.get(identity);
    if (groupId === undefined) return { action: "serve" };
    const group = groupsById.get(groupId);
    if (!group || !group.enrolled) return { action: "serve" };
    if (groupGateSpent(group)) {
      emit({ type: "deny_export", groupId, identity, groupRealUsed: groupBudget.usage(groupKey(groupId)).used });
      return { action: "deny", groupId };
    }
    return { action: "serve" };
  };

  return {
    detector,
    handleFlag,
    noteSignup,
    noteServed,
    listGate,
    echoPage,
    echoPageForGroupId,
    detailGate,
    exportGate,
    groupOf: (identity) => membership.get(identity),
    groups: () =>
      [...groupsById.values()].map((group) => ({
        groupId: group.groupId,
        band: group.band,
        members: [...group.members],
        groupRealUsed: groupBudget.usage(groupKey(group.groupId)).used,
        groupCeiling,
        enrolled: group.enrolled,
      })),
    reset: () => {
      tracked.clear();
      membership.clear();
      groupsById.clear();
      groupBudget.reset();
    },
  };
}
