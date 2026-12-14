/**
 * Replay-era signal - candidate C-CAS01 (ADVISORY detection signal,
 * 2026-12-01; REGISTRATION-C-CAS01-STEP0-2026-12-01.md in the
 * research tree). A SIGNAL, not a blocker: it flags two shapes in
 * collected browser-fingerprint sessions and reports them; any
 * consequence is the host's own gated decision.
 *
 * THE TWO RULES (frozen in the registration):
 * - R-REPLAY: a fingerprint hash that recurs across DISTINCT
 *   sessions is a replayed fingerprint - one captured browser
 *   profile being re-presented by many sessions. The first session
 *   presenting a hash is unremarkable; every later distinct session
 *   with the same hash is flagged.
 * - R-STALE: a session whose browser major version is at or below
 *   `currentMajor - staleLag` (lab: current 159, stale iff <= 157,
 *   lag 2) belongs to a frozen old era - the shape of a captured
 *   profile replayed long after the real browser moved on.
 *
 * WHAT THE LAB MEASURED (synthetic population, 120 sessions: 60
 * replays of 6 captured profiles x 10, 60 fresh sessions with
 * per-surface drift p = 0.15; two passes byte-identical): replay
 * catch 60/60 = 1.0, fresh FP 0/60, stale rule exact (replays
 * 60/60 stale-flagged, fresh 0/60). NO path to PASS-lab exists at
 * Step 0 by registration: the population is synthetic, the drift
 * model is a frozen assumption (p = 0.15, not measured from real
 * browsers), and the era distribution on real traffic was never
 * measured. Nonce / challenge binding (what happens when the
 * attacker rotates fingerprints) is follow-up work, not claimed.
 *
 * The host supplies the fingerprint hash (any stable hash of the
 * collected fingerprint surfaces) and the browser major; this module
 * holds only counts and flags. Advisory only.
 */

export interface ReplayEraObservation {
  sessionId: string;
  fingerprintHash: string;
  browserMajor: number;
}

export interface ReplayEraVerdict {
  sessionId: string;
  replayFlagged: boolean;
  staleFlagged: boolean;
  /** How many distinct sessions (including this one) have
   *  presented this fingerprint hash so far. */
  hashSessions: number;
  reasons: readonly ("replay" | "stale")[];
  enforcement: "none";
}

export interface ReplayEraSignal {
  observe(obs: ReplayEraObservation): ReplayEraVerdict;
  /** Retrospective population view: how many distinct sessions
   *  have presented this hash in total. The lab's 60/60 catch was
   *  a population count (every session of a 10x-repeated profile,
   *  first presentation included); the streaming verdict flags
   *  repeat presentations as they arrive, and this count is how a
   *  host recovers the population view over stored sessions. */
  hashSessions(fingerprintHash: string): number;
  reset(): void;
}

export function createReplayEraSignal(options: {
  /** The current browser major version (lab: 159). Required - the
   *  host owns keeping it current. */
  currentMajor: number;
  /** Stale iff browserMajor <= currentMajor - staleLag (lab: 2). */
  staleLag?: number;
}): ReplayEraSignal {
  const staleAtOrBelow = options.currentMajor - (options.staleLag ?? 2);
  const sessionsByHash = new Map<string, Set<string>>();
  return {
    observe(obs) {
      let sessions = sessionsByHash.get(obs.fingerprintHash);
      if (!sessions) {
        sessions = new Set<string>();
        sessionsByHash.set(obs.fingerprintHash, sessions);
      }
      const isRepeat = sessions.size > 0 && !sessions.has(obs.sessionId);
      sessions.add(obs.sessionId);
      const stale = obs.browserMajor <= staleAtOrBelow;
      const reasons: ("replay" | "stale")[] = [];
      if (isRepeat) reasons.push("replay");
      if (stale) reasons.push("stale");
      return {
        sessionId: obs.sessionId,
        replayFlagged: isRepeat,
        staleFlagged: stale,
        hashSessions: sessions.size,
        reasons,
        enforcement: "none",
      };
    },
    hashSessions: (fingerprintHash) => sessionsByHash.get(fingerprintHash)?.size ?? 0,
    reset: () => sessionsByHash.clear(),
  };
}
