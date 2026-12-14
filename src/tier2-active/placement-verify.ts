/**
 * Placement verify - candidate C1708. A SIGNAL module, not an
 * actuator: it never disarms a decoy by itself (autoDisarm:
 * false on every result) and never blocks an identity
 * (autoBlock: false). The strongest output it can produce is
 * recommendDisarm, and only for a confirmed LEAKED-SCOPE.
 *
 * MECHANISM: a decoy only works while it is actually placed,
 * current, and confined to its intended scope. Deployments
 * drop decoys, serve stale versions, or leak a decoy into
 * surfaces legitimate users reach - and each failure is silent
 * until someone checks. The host declares a manifest of what
 * should be placed ({ decoyId, surfaceId, version,
 * markerFingerprint }) and a probe function that reports what
 * is actually there. runCycle() probes every manifest entry
 * and classifies it:
 * - OK: present, version and marker fingerprint match, not
 *   leaked.
 * - MISSING: reachable, but the decoy is not present.
 * - STALE: present, but version or marker fingerprint differs
 *   from the manifest.
 * - LEAKED-SCOPE: the decoy is reachable by legitimate users
 *   (leakedToLegit). This outranks MISSING and STALE: a leaked
 *   decoy is the one failure that can harm real users.
 * - UNREACHABLE: the probe could not reach the surface at all
 *   (reachable: false, a thrown probe, or an empty result).
 *   UNREACHABLE is never reported as MISSING: a network or
 *   probe failure says nothing about placement, and conflating
 *   the two manufactures false missing-decoy alarms.
 *
 * HYSTERESIS: a single failed cycle never alerts. An alert
 * fires only after hysteresis (default 2) CONSECUTIVE cycles in
 * the same non-OK state for the same decoy; an OK cycle or a
 * different failure state resets the run. alertEpisodeStart
 * marks the cycle where the threshold was first crossed, so a
 * host can page once per episode while still seeing alert:
 * true on later cycles of the same run. recommendDisarm is set
 * only when a LEAKED-SCOPE run crosses the hysteresis
 * threshold; MISSING, STALE and UNREACHABLE never recommend
 * disarming, because removing a decoy does not fix absence,
 * staleness or a probe outage.
 *
 * PROBE IDENTITY: the verifier's own probes touch decoy
 * surfaces, so the probe identity must be excluded from trip
 * and evidence accounting or the verifier would trip its own
 * decoys. Every cycle result carries probeIdentity,
 * probeIdentityExcluded: true and PLACEMENT_PROBE_IDENTITY_NOTE
 * so the host wires that exclusion explicitly. Probing is also
 * rate-capped (probesPerHourCap, default 4500, sliding hour):
 * entries past the cap are skipped for that cycle with state
 * "SKIPPED-CAP", alert: false, and their hysteresis run left
 * untouched, rather than probing without bound.
 *
 * LIMITS: the probe is the host's; this module classifies what
 * the probe reports and cannot see a surface the probe cannot
 * see. A probe that reports present with a forged marker
 * fingerprint reads as OK. Hysteresis trades detection latency
 * for noise immunity: with the default, a real leak needs two
 * cycles before recommendDisarm is set, so cycle cadence is
 * the host's risk decision. Times are the host clock's
 * readings, injectable via now. No I/O of its own.
 */

/** Default identity the host must exclude from trip accounting. */
export const PLACEMENT_DEFAULT_PROBE_IDENTITY = "placement-verifier-probe";

/** Note carried on every cycle result about probe identity exclusion. */
export const PLACEMENT_PROBE_IDENTITY_NOTE =
  "probe identity must be excluded from decoy trip and evidence accounting; " +
  "the verifier touching a decoy surface is not a trip";

export interface PlacementManifestEntry {
  decoyId: string;
  surfaceId: string;
  version: string;
  markerFingerprint: string;
}

export interface PlacementProbeResult {
  present: boolean;
  version?: string | null;
  markerFingerprint?: string | null;
  /** True when legitimate users can reach this decoy. */
  leakedToLegit?: boolean;
  /** False when the surface could not be reached at all. */
  reachable?: boolean;
}

export interface PlacementProbeContext {
  probeIdentity: string;
  cycleAt: number;
}

/**
 * Host probe. May be sync or async. Throwing, returning
 * null/undefined, or reachable: false all classify as
 * UNREACHABLE, never MISSING.
 */
export type PlacementProbeFn = (
  entry: PlacementManifestEntry,
  context: PlacementProbeContext,
) => PlacementProbeResult | null | undefined | Promise<PlacementProbeResult | null | undefined>;

export interface PlacementVerifierOptions {
  manifest: readonly PlacementManifestEntry[];
  probe: PlacementProbeFn;
  /** Consecutive same-state failures before an alert. Default: 2. */
  hysteresis?: number;
  /** Sliding-hour probe budget across all entries. Default: 4500. */
  probesPerHourCap?: number;
  /** Identity used by probes; excluded from trip accounting. */
  probeIdentity?: string;
  /** Injectable clock, ms since epoch. Default: Date.now. */
  now?: () => number;
}

export type PlacementState = "OK" | "MISSING" | "STALE" | "LEAKED-SCOPE" | "UNREACHABLE";

/** SKIPPED-CAP appears only when the hourly probe budget runs out. */
export type PlacementCycleState = PlacementState | "SKIPPED-CAP";

export interface PlacementCycleEntryResult {
  decoyId: string;
  surfaceId: string;
  state: PlacementCycleState;
  /** Consecutive cycles in this state, including this one. */
  consecutiveSameState: number;
  alert: boolean;
  /** True only on the cycle where the hysteresis threshold was crossed. */
  alertEpisodeStart: boolean;
  /** Only ever true for a confirmed LEAKED-SCOPE. */
  recommendDisarm: boolean;
  autoDisarm: false;
  autoBlock: false;
  skipped: boolean;
  detail: string;
  expected: { version: string; markerFingerprint: string };
  observed: {
    present: boolean;
    version: string | null;
    markerFingerprint: string | null;
    leakedToLegit: boolean;
    reachable: boolean;
  } | null;
}

export interface PlacementCycleResult {
  at: number;
  results: readonly PlacementCycleEntryResult[];
  /** Subset of results with alert: true. */
  alerts: readonly PlacementCycleEntryResult[];
  summary: Record<PlacementCycleState, number>;
  probesUsed: number;
  probesSkippedCap: number;
  probeIdentity: string;
  probeIdentityExcluded: true;
  probeIdentityNote: string;
  autoDisarm: false;
  autoBlock: false;
}

export interface PlacementDecoySnapshot {
  decoyId: string;
  surfaceId: string;
  lastState: PlacementState | null;
  consecutiveSameState: number;
  alerting: boolean;
}

export interface PlacementVerifier {
  /** Probe every manifest entry once and classify the results. */
  runCycle(): Promise<PlacementCycleResult>;
  /** Last known state per decoy, without probing. */
  snapshot(): readonly PlacementDecoySnapshot[];
}

const HOUR_MS = 60 * 60 * 1000;

interface DecoyTrack {
  entry: PlacementManifestEntry;
  lastState: PlacementState | null;
  consecutiveSameState: number;
}

function classify(
  entry: PlacementManifestEntry,
  observed: PlacementCycleEntryResult["observed"],
  probeError: string | null,
): { state: PlacementState; detail: string } {
  if (probeError !== null || observed === null || !observed.reachable) {
    return {
      state: "UNREACHABLE",
      detail:
        probeError !== null
          ? "probe failed: " + probeError
          : "surface unreachable; placement unknown, not missing",
    };
  }
  if (observed.leakedToLegit) {
    return { state: "LEAKED-SCOPE", detail: "decoy reachable by legitimate users" };
  }
  if (!observed.present) {
    return { state: "MISSING", detail: "surface reachable but decoy not present" };
  }
  if (observed.version !== entry.version || observed.markerFingerprint !== entry.markerFingerprint) {
    return {
      state: "STALE",
      detail:
        "placed decoy differs from manifest (version " +
        String(observed.version) +
        " vs " +
        entry.version +
        ", marker " +
        String(observed.markerFingerprint) +
        " vs " +
        entry.markerFingerprint +
        ")",
    };
  }
  return { state: "OK", detail: "placed, current and in scope" };
}

export function createPlacementVerifier(options: PlacementVerifierOptions): PlacementVerifier {
  if (!options || typeof options !== "object") {
    throw new TypeError("placementVerify: options are required");
  }
  if (!Array.isArray(options.manifest)) {
    throw new TypeError("placementVerify: manifest must be an array");
  }
  if (typeof options.probe !== "function") {
    throw new TypeError("placementVerify: probe must be a function");
  }
  const hysteresis = options.hysteresis ?? 2;
  if (!Number.isSafeInteger(hysteresis) || hysteresis < 1) {
    throw new TypeError("placementVerify: hysteresis must be a positive integer");
  }
  const probesPerHourCap = options.probesPerHourCap ?? 4500;
  if (!Number.isSafeInteger(probesPerHourCap) || probesPerHourCap < 1) {
    throw new TypeError("placementVerify: probesPerHourCap must be a positive integer");
  }
  const probeIdentity = options.probeIdentity ?? PLACEMENT_DEFAULT_PROBE_IDENTITY;
  if (typeof probeIdentity !== "string" || probeIdentity.length === 0) {
    throw new TypeError("placementVerify: probeIdentity must be a non-empty string");
  }
  const now = options.now ?? Date.now;
  const probe = options.probe;

  const tracks = new Map<string, DecoyTrack>();
  for (const entry of options.manifest) {
    if (
      !entry ||
      typeof entry.decoyId !== "string" ||
      entry.decoyId.length === 0 ||
      typeof entry.surfaceId !== "string" ||
      typeof entry.version !== "string" ||
      typeof entry.markerFingerprint !== "string"
    ) {
      throw new TypeError(
        "placementVerify: manifest entries need decoyId, surfaceId, version and markerFingerprint strings",
      );
    }
    if (tracks.has(entry.decoyId)) {
      throw new Error("placementVerify: duplicate decoyId in manifest: " + entry.decoyId);
    }
    tracks.set(entry.decoyId, { entry: { ...entry }, lastState: null, consecutiveSameState: 0 });
  }

  const probeTimes: number[] = [];

  return {
    async runCycle(): Promise<PlacementCycleResult> {
      const at = now();
      const results: PlacementCycleEntryResult[] = [];
      const summary: Record<PlacementCycleState, number> = {
        OK: 0,
        MISSING: 0,
        STALE: 0,
        "LEAKED-SCOPE": 0,
        UNREACHABLE: 0,
        "SKIPPED-CAP": 0,
      };
      let probesUsed = 0;
      let probesSkippedCap = 0;

      for (const track of tracks.values()) {
        const entry = track.entry;
        const expected = { version: entry.version, markerFingerprint: entry.markerFingerprint };

        while (probeTimes.length > 0 && at - (probeTimes[0] as number) >= HOUR_MS) {
          probeTimes.shift();
        }
        if (probeTimes.length >= probesPerHourCap) {
          probesSkippedCap++;
          summary["SKIPPED-CAP"]++;
          results.push({
            decoyId: entry.decoyId,
            surfaceId: entry.surfaceId,
            state: "SKIPPED-CAP",
            consecutiveSameState: track.consecutiveSameState,
            alert: false,
            alertEpisodeStart: false,
            recommendDisarm: false,
            autoDisarm: false,
            autoBlock: false,
            skipped: true,
            detail: "hourly probe cap reached; entry not probed this cycle",
            expected,
            observed: null,
          });
          continue;
        }

        probeTimes.push(at);
        probesUsed++;
        let observed: PlacementCycleEntryResult["observed"] = null;
        let probeError: string | null = null;
        try {
          const raw = await probe({ ...entry }, { probeIdentity, cycleAt: at });
          if (raw === null || raw === undefined || typeof raw !== "object") {
            probeError = "probe returned no result";
          } else {
            observed = {
              present: raw.present === true,
              version: typeof raw.version === "string" ? raw.version : null,
              markerFingerprint: typeof raw.markerFingerprint === "string" ? raw.markerFingerprint : null,
              leakedToLegit: raw.leakedToLegit === true,
              reachable: raw.reachable !== false,
            };
          }
        } catch (err) {
          probeError = err instanceof Error ? err.message : String(err);
        }

        const { state, detail } = classify(entry, observed, probeError);
        if (state === "OK") {
          track.lastState = "OK";
          track.consecutiveSameState = 0;
        } else if (track.lastState === state) {
          track.consecutiveSameState++;
        } else {
          track.lastState = state;
          track.consecutiveSameState = 1;
        }
        const alert = state !== "OK" && track.consecutiveSameState >= hysteresis;
        summary[state]++;
        results.push({
          decoyId: entry.decoyId,
          surfaceId: entry.surfaceId,
          state,
          consecutiveSameState: track.consecutiveSameState,
          alert,
          alertEpisodeStart: alert && track.consecutiveSameState === hysteresis,
          recommendDisarm: alert && state === "LEAKED-SCOPE",
          autoDisarm: false,
          autoBlock: false,
          skipped: false,
          detail,
          expected,
          observed,
        });
      }

      return {
        at,
        results: Object.freeze(results),
        alerts: Object.freeze(results.filter((r) => r.alert)),
        summary,
        probesUsed,
        probesSkippedCap,
        probeIdentity,
        probeIdentityExcluded: true,
        probeIdentityNote: PLACEMENT_PROBE_IDENTITY_NOTE,
        autoDisarm: false,
        autoBlock: false,
      };
    },

    snapshot(): readonly PlacementDecoySnapshot[] {
      const out: PlacementDecoySnapshot[] = [];
      for (const track of tracks.values()) {
        out.push({
          decoyId: track.entry.decoyId,
          surfaceId: track.entry.surfaceId,
          lastState: track.lastState,
          consecutiveSameState: track.consecutiveSameState,
          alerting:
            track.lastState !== null &&
            track.lastState !== "OK" &&
            track.consecutiveSameState >= hysteresis,
        });
      }
      return Object.freeze(out);
    },
  };
}
