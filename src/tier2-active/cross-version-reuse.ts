/**
 * Cross-version reuse detector (WX-01 CROSS-VERSION-REUSE, PASS-lab
 * C1080 - ADVISORY ONLY, never a blocker).
 *
 * WHAT IT DETECTS. After a decoy contract rotation (field renamed,
 * route changed, key order shuffled), an automated client built
 * against the OLD contract reveals itself by its first move: it
 * attempts extraction with the RETIRED field name before it has seen
 * any response that could have taught it the new name. That is reuse
 * of a stale extractor across a version boundary - one actor's
 * coherence with its own past self. It is distinct from canary token
 * replay (TOK-01/CNH-01) and from herd-tightness (a cohort's coherence
 * at one time).
 *
 * THE FROZEN LAB LAW, translated without re-invention. A session is
 * flagged iff BOTH hold, computed from the session's request/response
 * log only:
 * - D1: the session's FIRST extraction attempt names a retired field
 *   (exact string match against the retired-name registry); AND
 * - D2: no prior response in the session contained the current field
 *   name (no discovery preceded the first extraction attempt).
 * Matching is against the SPECIFIC retired artifact, never an
 * old-looking shape: the lab's specificity control (lookalike names
 * `audit_tag_v0` / `audit_taq`, 2000 sessions) flagged 0.
 *
 * WHAT THE LAB MEASURED (synthetic two-rotation surface, seeded
 * harness; internal validity only - no real agent has reused an
 * extractor across a real rotation): Arm A (replay attacker) flagged
 * 200/200 - true BY CONSTRUCTION, since Arm A is built exactly to
 * D1+D2; the verdict's evidentiary weight is the negative gates:
 * Arm B (fresh explorer) false-reuse 0/200, legit FP 0/2000,
 * power-user subset (stable habits, current names only) 0/600,
 * specificity control 0/2000.
 *
 * THE LIMIT THAT MUST TRAVEL WITH THIS SIGNAL (frozen, do not
 * soften): rotation kills only the FIRST attempt. Arm A's
 * first-attempt token yield was 0/200, but after ONE retry with the
 * new field name the eventual yield was 200/200. WX-01 detects the
 * reuse ATTEMPT; it does not stop reuse. Both numbers belong in any
 * report of this signal. A host must never wire this flag as a hard
 * block on its own.
 *
 * BUILD DECISIONS the registration left open (recorded, not frozen):
 * the retired/current field registry is host-supplied (the natural
 * source is contract-rotation.ts epoch descriptors, but that
 * consumption was not frozen and is not wired here); a "response
 * contained the current field name" is a substring check over the
 * response payload the host feeds in (the pin's simplification);
 * session state is in-memory with a capacity cap (default 10,000
 * sessions, oldest-first eviction). D2 is fragile by construction in
 * real traffic - any incidental prior response containing the new
 * field name (docs, errors, shared pages) suppresses the flag; the
 * registrations freeze no rule for that.
 */

export interface CrossVersionRotation {
  /** Field name retired by this rotation (exact match, D1). */
  retiredField: string;
  /** Field name that replaced it (discovery evidence, D2). */
  currentField: string;
}

export interface CrossVersionReuseVerdict {
  /** The advisory flag: D1 AND D2 both held at the first extraction attempt. */
  reuse: boolean;
  /** Always true: this signal is advisory only, never a blocker (frozen). */
  advisory: true;
  /** True when this call was the session's first extraction attempt (the only gated moment). */
  firstAttempt: boolean;
  /** The retired field that was named, when D1 matched. */
  retiredField?: string;
  /** The current field of the matched rotation, when D1 matched. */
  currentField?: string;
  /** True when discovery evidence (D2) had already been observed for the matched rotation. */
  discoverySeen?: boolean;
}

export interface CreateCrossVersionReuseDetectorOptions {
  /** Rotations to watch. At least one required. */
  rotations: readonly CrossVersionRotation[];
  /** Maximum tracked sessions; oldest are evicted first. Defaults to 10,000. Build choice, not frozen. */
  maxSessions?: number;
}

export interface CrossVersionReuseDetector {
  /**
   * Record that a response served to `sessionId` contained `payload`.
   * Any payload containing a rotation's current field name counts as
   * discovery evidence for that rotation (D2).
   */
  observeResponse(sessionId: string, payload: string): void;
  /**
   * Evaluate the session's extraction attempt naming `field`. Only
   * the FIRST attempt of a session is gated; later attempts return
   * `firstAttempt: false` and never raise the flag.
   */
  observeExtraction(sessionId: string, field: string): CrossVersionReuseVerdict;
  /** Forget one session, or all sessions when called with no argument. */
  reset(sessionId?: string): void;
  /** Number of sessions currently tracked. */
  sessionCount(): number;
}

interface SessionState {
  discovered: Set<number>;
  attempted: boolean;
}

export function createCrossVersionReuseDetector(
  options: CreateCrossVersionReuseDetectorOptions,
): CrossVersionReuseDetector {
  const rotations = (options.rotations ?? []).filter(
    (r): r is CrossVersionRotation =>
      !!r && typeof r.retiredField === "string" && r.retiredField.length > 0 &&
      typeof r.currentField === "string" && r.currentField.length > 0,
  );
  if (rotations.length === 0) {
    throw new Error("cross-version-reuse: at least one rotation with retired/current field names is required.");
  }
  const maxSessions = Math.max(1, Math.floor(options.maxSessions ?? 10_000));
  const sessions = new Map<string, SessionState>();

  const stateFor = (sessionId: string): SessionState => {
    let state = sessions.get(sessionId);
    if (!state) {
      state = { discovered: new Set<number>(), attempted: false };
      sessions.set(sessionId, state);
      while (sessions.size > maxSessions) {
        const oldest = sessions.keys().next();
        if (oldest.done) break;
        sessions.delete(oldest.value);
      }
    }
    return state;
  };

  return {
    observeResponse(sessionId, payload) {
      if (typeof sessionId !== "string" || sessionId.length === 0) return;
      if (typeof payload !== "string" || payload.length === 0) return;
      const state = stateFor(sessionId);
      for (let i = 0; i < rotations.length; i++) {
        if (payload.includes((rotations[i] as CrossVersionRotation).currentField)) {
          state.discovered.add(i);
        }
      }
    },

    observeExtraction(sessionId, field) {
      const state = stateFor(typeof sessionId === "string" ? sessionId : "");
      if (state.attempted) {
        return { reuse: false, advisory: true, firstAttempt: false };
      }
      state.attempted = true;
      for (let i = 0; i < rotations.length; i++) {
        const rotation = rotations[i] as CrossVersionRotation;
        if (field === rotation.retiredField) {
          const discoverySeen = state.discovered.has(i);
          return {
            reuse: !discoverySeen,
            advisory: true,
            firstAttempt: true,
            retiredField: rotation.retiredField,
            currentField: rotation.currentField,
            discoverySeen,
          };
        }
      }
      return { reuse: false, advisory: true, firstAttempt: true };
    },

    reset(sessionId) {
      if (typeof sessionId === "string") sessions.delete(sessionId);
      else sessions.clear();
    },

    sessionCount() {
      return sessions.size;
    },
  };
}
