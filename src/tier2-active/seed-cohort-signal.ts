/**
 * Seed-cohort signal - candidate C-SEED01 (ADVISORY, 2026-12-04;
 * REGISTRATION-C-SEED01-2026-12-04.md in the research tree).
 * Advisory only: evidence for investigation, never a block.
 *
 * THE SHAPE. A family of seeded browser engines (the dissected
 * oss-invisible/playwright line) derives its WHOLE fingerprint -
 * around 200 fields - from one seed: same seed, same fingerprint,
 * on every session, every IP, every OS. Real strangers never share
 * a fingerprint. The server cannot see 200 fields, but it can see a
 * triplet - (canvas hash, WebGL renderer / params, audio hash) -
 * and count collisions: the same triplet arriving from >= 2
 * distinct sessions / IPs inside a window is a same-seed cohort.
 * A triplet collision is a LOWER bound of the full-field collision
 * (triplets equal => fields equal; triplets different concludes
 * nothing), and the module claims exactly that bound, no more.
 *
 * WHAT THE LAB MEASURED (synthetic population, 120 legit identities
 * with individually noised triplets + 120 same-seed agents on
 * distinct IPs, 1-hour window, two passes identical): cohort
 * collision rate 120/120 = 1.0 (gate >= 0.95), legit FP 0/120
 * (gate <= 0.05). ADVISORY is the Step-0 ceiling by registration:
 * synthetic only, and real-world triplet stability / noise was not
 * measured.
 *
 * The host collects the triplet (its own client probe or header
 * pipeline) and feeds observations; this module keeps the windowed
 * collision counts. The window is a rolling span ending at the
 * latest observation's timestamp.
 */

export interface SeedTriplet {
  canvasHash: string;
  webglHash: string;
  audioHash: string;
}

export interface SeedCohortObservation extends SeedTriplet {
  sessionId: string;
  /** Source key (IP or the host's source identity) - a collision
   *  needs distinct sessions AND distinct sources. */
  source: string;
  /** Observation time in ms (host clock). */
  at: number;
}

export interface SeedCohortVerdict {
  sessionId: string;
  /** True when this session's triplet is shared by >= 2 distinct
   *  sessions from >= 2 distinct sources inside the window. */
  inCollision: boolean;
  distinctSessions: number;
  distinctSources: number;
  enforcement: "none";
}

export interface SeedCohortSignal {
  observe(obs: SeedCohortObservation): SeedCohortVerdict;
  /** Population view: distinct sessions / sources that presented
   *  this exact triplet inside the current window. The lab's
   *  collision rate was a population count over the frozen window;
   *  the streaming verdict flags a session once its triplet is
   *  already shared, and this is how a host counts the full cohort
   *  (first presenter included) over stored observations. */
  tripletSessions(t: SeedTriplet): { distinctSessions: number; distinctSources: number };
  reset(): void;
}

export function createSeedCohortSignal(options: { windowMs?: number } = {}): SeedCohortSignal {
  const windowMs = options.windowMs ?? 3_600_000;
  const byTriplet = new Map<string, Map<string, { source: string; at: number }>>();
  const keyOf = (t: SeedTriplet) => `${t.canvasHash}\n${t.webglHash}\n${t.audioHash}`;
  return {
    observe(obs) {
      const key = keyOf(obs);
      let sessions = byTriplet.get(key);
      if (!sessions) {
        sessions = new Map();
        byTriplet.set(key, sessions);
      }
      sessions.set(obs.sessionId, { source: obs.source, at: obs.at });
      // Prune outside the rolling window (ending at this observation).
      for (const [sid, rec] of sessions) {
        if (obs.at - rec.at > windowMs) sessions.delete(sid);
      }
      const sources = new Set([...sessions.values()].map((r) => r.source));
      return {
        sessionId: obs.sessionId,
        inCollision: sessions.size >= 2 && sources.size >= 2,
        distinctSessions: sessions.size,
        distinctSources: sources.size,
        enforcement: "none",
      };
    },
    tripletSessions(t) {
      const sessions = byTriplet.get(keyOf(t));
      if (!sessions) return { distinctSessions: 0, distinctSources: 0 };
      return {
        distinctSessions: sessions.size,
        distinctSources: new Set([...sessions.values()].map((r) => r.source)).size,
      };
    },
    reset: () => byTriplet.clear(),
  };
}
