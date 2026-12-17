/**
 * Fingerprint cohort signal (candidate HPM-02).
 *
 * MECHANISM. Identities are grouped by their exact measured
 * fingerprint string (whatever the host measures: a device
 * fingerprint hash, a JA4-style tuple, a canvas digest). A shared
 * fingerprint alone means almost nothing: office fleets, school
 * labs, NAT households and popular device models all share
 * fingerprints legitimately. The cohort signal therefore requires
 * BOTH halves before it reports anything:
 *   1. cluster size at least `minCluster` (default 5) identities
 *      sharing one measured fingerprint, AND
 *   2. at least `minTripped` (default 3) non-exempt identities in
 *      that cluster have independently tripped a host tripwire.
 * Cluster alone NEVER produces friction, and even a full cohort
 * report is signal only (`consequence: "none"`): it says "this
 * fingerprint is shared by a group in which several members
 * tripped", which is a reason to look, not a verdict on any
 * member. Identities with earned trust (`trustDaysOfIdentity` at
 * least `trustDays`, default 7) are exempt: they are never
 * reported as cohort members, and their trips do not count toward
 * `minTripped`, so a long-trusted identity sharing a fingerprint
 * with strangers cannot be dragged in, nor drag others in.
 *
 * LAB RECORD. HPM-02 is the fingerprint-cohort candidate in the
 * HPM line; the structural invariants above (cluster floor,
 * tripped floor, earned-trust exemption, signal-only output) are
 * the contract pinned by the behavior tests. No real-traffic
 * false-positive rate is claimed: shared-fingerprint populations
 * in the wild (corporate fleets, carrier NAT, identical devices)
 * are exactly the population this signal must not punish, which
 * is why it carries no consequence of its own.
 *
 * LIMITS.
 * - Exact string match only. Near-identical fingerprints (one
 *   field rotated) form separate clusters; a herd that randomizes
 *   its fingerprint per identity is invisible here by design.
 * - `tripped` is host-supplied and sticky: once an identity is
 *   observed tripped it stays tripped for this instance. Feed a
 *   fresh instance (or a decayed tripwire upstream) if trips must
 *   expire; this module does not second-guess the tripwire.
 * - Trust is host-supplied (`trustDaysOfIdentity`) or, when
 *   omitted, derived from how long this instance has known the
 *   identity via the injectable `now`. Instance age is a weak
 *   proxy for earned trust; hosts with real account age should
 *   pass it explicitly.
 * - State is in-memory and unbounded by identity count; hosts
 *   with unbounded identity streams should shard or expire
 *   instances. Re-observing an identity with a new fingerprint
 *   moves it to the new cluster.
 *
 * Zero dependencies. `now` is injectable for deterministic tests.
 */

export interface CreateFingerprintCohortOptions {
  /** Minimum identities sharing one fingerprint. Default 5. */
  minCluster?: number;
  /** Minimum tripped non-exempt identities in the cluster. Default 3. */
  minTripped?: number;
  /** Earned-trust threshold in days; at or above it, exempt. Default 7. */
  trustDays?: number;
  /** Injectable clock, milliseconds. Default `Date.now`. */
  now?: () => number;
}

export interface FingerprintCohortFlag {
  /**
   * True only when the identity's cluster meets BOTH floors and
   * the identity itself is not trust-exempt. Signal only.
   */
  cohort: boolean;
  /** Identities currently sharing this identity's fingerprint. */
  clusterSize: number;
  /** Tripped, non-exempt identities in the cluster. */
  trippedCount: number;
  /** True when this identity's earned trust exempts it. */
  exempt: boolean;
  /** Always "none": this module never applies friction. */
  consequence: "none";
}

export interface FingerprintCohortStats {
  identities: number;
  clusters: number;
  trippedIdentities: number;
  exemptIdentities: number;
}

export interface FingerprintCohort {
  /**
   * Record (or update) an identity. `tripped` is sticky. Returns
   * the identity's current flag snapshot.
   */
  observe(
    identityId: string,
    measuredFingerprint: string,
    tripped: boolean,
    trustDaysOfIdentity?: number,
  ): FingerprintCohortFlag;
  /** Current flag for an identity; unknown ids report all-zero. */
  flag(identityId: string): FingerprintCohortFlag;
  /** Identity ids sharing this identity's fingerprint (empty if unknown). */
  members(identityId: string): string[];
  /**
   * Forget one identity entirely (3.6.0): removes it from its cluster
   * and from tripped counts. For hosts bounding state; forgetting a
   * tripped identity lowers its cluster's tripped count, so this is a
   * deliberate host decision, never automatic inside this module.
   */
  forget(identityId: string): void;
  stats(): FingerprintCohortStats;
}

const DAY_MS = 86_400_000;
const DEFAULT_MIN_CLUSTER = 5;
const DEFAULT_MIN_TRIPPED = 3;
const DEFAULT_TRUST_DAYS = 7;

interface CohortIdentityRecord {
  fingerprint: string;
  tripped: boolean;
  /** Explicit host-supplied trust days, when ever provided. */
  trustDaysOfIdentity: number | undefined;
  firstSeenAt: number;
  /** First-observation sequence; restores shipped members() order (3.6.0). */
  seq: number;
}

interface FingerprintBucket {
  members: Set<string>;
  /** Tripped, non-exempt count whose exemption is explicit-trust based. */
  trippedExplicit: number;
  /** Sorted firstSeenAt of tripped records whose exemption is age-derived. */
  trippedAge: number[];
}

function requirePositiveInt(name: string, value: number): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(
      `createFingerprintCohort: ${name} must be a positive integer`,
    );
  }
  return value;
}

export function createFingerprintCohort(
  options: CreateFingerprintCohortOptions = {},
): FingerprintCohort {
  const minCluster = requirePositiveInt(
    "minCluster",
    options.minCluster ?? DEFAULT_MIN_CLUSTER,
  );
  const minTripped = requirePositiveInt(
    "minTripped",
    options.minTripped ?? DEFAULT_MIN_TRIPPED,
  );
  const trustDays = options.trustDays ?? DEFAULT_TRUST_DAYS;
  if (!Number.isFinite(trustDays) || trustDays < 0) {
    throw new RangeError(
      "createFingerprintCohort: trustDays must be a non-negative number",
    );
  }
  const now = options.now ?? Date.now;
  if (typeof now !== "function") {
    throw new TypeError("createFingerprintCohort: now must be a function");
  }

  const identities = new Map<string, CohortIdentityRecord>();
  /*
   * Fingerprint -> member-set index (3.6.0): flag()/members() touch
   * only the identity's own cluster, not every identity ever observed
   * (the pre-3.6.0 flag() was O(all identities) per admission, O(N^2)
   * at population scale). Tripped counts are maintained incrementally
   * split by exemption source, so flag() is O(log n) in cluster size.
   */
  const byFingerprint = new Map<string, FingerprintBucket>();
  let seq = 0;
  const bucketOf = (fp: string): FingerprintBucket => {
    let b = byFingerprint.get(fp);
    if (!b) {
      b = { members: new Set<string>(), trippedExplicit: 0, trippedAge: [] };
      byFingerprint.set(fp, b);
    }
    return b;
  };
  const contribution = (record: CohortIdentityRecord): "explicit" | "age" | null => {
    if (!record.tripped) return null;
    if (record.trustDaysOfIdentity !== undefined) {
      return record.trustDaysOfIdentity >= trustDays ? null : "explicit";
    }
    return "age";
  };
  const addContribution = (fp: string, record: CohortIdentityRecord): void => {
    const c = contribution(record);
    if (c === "explicit") bucketOf(fp).trippedExplicit++;
    else if (c === "age") {
      const arr = bucketOf(fp).trippedAge;
      let lo = 0;
      let hi = arr.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if ((arr[mid] as number) < record.firstSeenAt) lo = mid + 1;
        else hi = mid;
      }
      arr.splice(lo, 0, record.firstSeenAt);
    }
  };
  const removeContribution = (fp: string, record: CohortIdentityRecord): void => {
    const c = contribution(record);
    const b = byFingerprint.get(fp);
    if (!b || c === null) return;
    if (c === "explicit") b.trippedExplicit--;
    else {
      const i = b.trippedAge.indexOf(record.firstSeenAt);
      if (i >= 0) b.trippedAge.splice(i, 1);
    }
  };

  function isExempt(record: CohortIdentityRecord): boolean {
    if (record.trustDaysOfIdentity !== undefined) {
      return record.trustDaysOfIdentity >= trustDays;
    }
    // Fallback proxy: age within this instance, via injected clock.
    return (now() - record.firstSeenAt) / DAY_MS >= trustDays;
  }

  function flag(identityId: string): FingerprintCohortFlag {
    const record = identities.get(identityId);
    if (!record) {
      return {
        cohort: false,
        clusterSize: 0,
        trippedCount: 0,
        exempt: false,
        consequence: "none",
      };
    }
    const bucket = byFingerprint.get(record.fingerprint);
    const clusterSize = bucket ? bucket.members.size : 0;
    let trippedCount = bucket ? bucket.trippedExplicit : 0;
    if (bucket && bucket.trippedAge.length) {
      // Age-exempt once now - firstSeenAt >= trustDays; count the rest.
      const cutoff = now() - trustDays * DAY_MS;
      const arr = bucket.trippedAge;
      let lo = 0;
      let hi = arr.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if ((arr[mid] as number) <= cutoff) lo = mid + 1;
        else hi = mid;
      }
      trippedCount += arr.length - lo;
    }
    const exempt = isExempt(record);
    return {
      // Both floors, and never for an exempt identity. A big
      // cluster with too few trips reports cohort: false; cluster
      // membership alone is not a signal and never friction.
      cohort:
        !exempt && clusterSize >= minCluster && trippedCount >= minTripped,
      clusterSize,
      trippedCount,
      exempt,
      consequence: "none",
    };
  }

  return {
    observe(
      identityId: string,
      measuredFingerprint: string,
      tripped: boolean,
      trustDaysOfIdentity?: number,
    ): FingerprintCohortFlag {
      if (typeof identityId !== "string" || identityId.length === 0) {
        throw new TypeError(
          "fingerprintCohort.observe: identityId must be a non-empty string",
        );
      }
      if (
        typeof measuredFingerprint !== "string" ||
        measuredFingerprint.length === 0
      ) {
        throw new TypeError(
          "fingerprintCohort.observe: measuredFingerprint must be a non-empty string",
        );
      }
      if (
        trustDaysOfIdentity !== undefined &&
        (!Number.isFinite(trustDaysOfIdentity) || trustDaysOfIdentity < 0)
      ) {
        throw new RangeError(
          "fingerprintCohort.observe: trustDaysOfIdentity must be a non-negative number",
        );
      }
      const existing = identities.get(identityId);
      if (existing) {
        // Withdraw the old contribution, mutate, re-add under the
        // (possibly new) fingerprint: counts stay exact across
        // fingerprint changes, trip flips and trust updates.
        removeContribution(existing.fingerprint, existing);
        if (existing.fingerprint !== measuredFingerprint) {
          byFingerprint.get(existing.fingerprint)?.members.delete(identityId);
          bucketOf(measuredFingerprint).members.add(identityId);
        }
        existing.fingerprint = measuredFingerprint;
        existing.tripped = existing.tripped || tripped === true;
        if (trustDaysOfIdentity !== undefined) {
          existing.trustDaysOfIdentity = trustDaysOfIdentity;
        }
        addContribution(measuredFingerprint, existing);
      } else {
        const record: CohortIdentityRecord = {
          fingerprint: measuredFingerprint,
          tripped: tripped === true,
          trustDaysOfIdentity,
          firstSeenAt: now(),
          seq: seq++,
        };
        identities.set(identityId, record);
        bucketOf(measuredFingerprint).members.add(identityId);
        addContribution(measuredFingerprint, record);
      }
      return flag(identityId);
    },
    flag,
    members(identityId: string): string[] {
      const record = identities.get(identityId);
      if (!record) return [];
      // Cluster-only scan, restored to first-observation order.
      return [...(byFingerprint.get(record.fingerprint)?.members ?? [])].sort(
        (a, b) => (identities.get(a)?.seq ?? 0) - (identities.get(b)?.seq ?? 0),
      );
    },
    forget(identityId: string): void {
      const record = identities.get(identityId);
      if (!record) return;
      removeContribution(record.fingerprint, record);
      const bucket = byFingerprint.get(record.fingerprint);
      if (bucket) {
        bucket.members.delete(identityId);
        if (bucket.members.size === 0) byFingerprint.delete(record.fingerprint);
      }
      identities.delete(identityId);
    },
    stats(): FingerprintCohortStats {
      const fingerprints = new Set<string>();
      let trippedIdentities = 0;
      let exemptIdentities = 0;
      for (const record of identities.values()) {
        fingerprints.add(record.fingerprint);
        if (record.tripped) trippedIdentities += 1;
        if (isExempt(record)) exemptIdentities += 1;
      }
      return {
        identities: identities.size,
        clusters: fingerprints.size,
        trippedIdentities,
        exemptIdentities,
      };
    },
  };
}
