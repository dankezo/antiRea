/**
 * Step-up consumer (C-ABT02R build): the consumer the FINDING-TAXONOMY
 * dossier (C1150) found missing. The taxonomy classified 345 shipped
 * deny points - ACTION-LIKE 10, SCORE-LIKE 17, GENERIC-ONLY 46,
 * NOT-A-DENY-PATH 272 - and froze a paper decision table (action-like
 * -> STEP-UP, score-like -> BLOCK, generic -> BLOCK, no deny ->
 * ALLOW), but antiRea had NO step-up consumer: deny points produced
 * reasons and nothing consumed a step-up outcome. This module is
 * that consumer.
 *
 * WHAT IT DOES. A host deny point calls `evaluate` with the denying
 * reason. The consumer classifies the reason with the frozen table
 * below and answers one of three decisions:
 * - "allow": no deny, or the identity holds a live step-up clearance
 *   for this deny point (it stepped up and has not expired).
 * - "step_up": the reason is ACTION-LIKE (a validly-formed request
 *   in the wrong context: token expired / wrong subject / wrong
 *   action / replay / missing narrowing filter). The consumer issues
 *   a challenge - an action token (C-ABT01, action-token.ts) bound
 *   to this identity's pending challenge for this deny point - and
 *   the host runs its own challenge UI (re-authentication, captcha,
 *   proof of work: the SDK does not run challenges, the same split
 *   as step-up-proof.ts). The client completes via `completeStepUp`
 *   presenting the challenge token after passing; success records a
 *   TTL-bound clearance and consumes the challenge (single-use at
 *   this layer: the pending nonce must match and is then gone, so
 *   the same-action replay the raw action token permits does not
 *   pass here twice).
 * - "deny": SCORE-LIKE (a numeric threshold: rate, page size,
 *   budget, export scope) and GENERIC-ONLY reasons stay denied, per
 *   the frozen table. A clearance for one deny point never clears
 *   another, and a step-up never converts a score-like deny.
 *
 * ALIGNMENT WITH THE LOCKED C27+C35 DECISIONS: inferred/context
 * evidence (the action-like class) NEVER hard-blocks - it routes to
 * step_up, and completing step-up is the mandatory self-release: a
 * legitimate user who hits an action-like deny can always complete
 * the challenge and proceed (no dead ends; pinned by tests). A
 * flagged identity that never steps up is never allowed - evaluate
 * keeps answering step_up. Deny is reserved for the threshold and
 * generic classes the frozen table assigns to BLOCK.
 *
 * TOGGLE LAW: this module keys on identity + deny reason only. It
 * contains no entitlement/login/key-keyed lock; a host opts in by
 * constructing it at all - unconstructed, nothing changes.
 *
 * DESIGN DECISIONS (the dossier froze the table, not an API shape;
 * recorded for review): (1) the challenge carrier is the C-ABT01
 * action token rather than the Ed25519 step-up proof - the consumer
 * is the lightweight routing layer; hosts that need the CAP-01
 * proof can run it as their challenge behind the same decisions.
 * (2) The classification table pins the exact reason strings the
 * shipped modules emit (step-up-proof reasons are UPPERCASE, guard
 * reasons are lowercase snake_case); an unlisted reason is
 * generic-only, the fail-closed direction of the frozen table.
 * (3) Challenge and clearance state is in-memory with the house
 * maxIdentities LRU discipline; a restart forgets pending challenges
 * and clearances (a restart is never a taint expiry - hosts with
 * shared state needs should treat clearances as per-process).
 *
 * VALUE CEILING (frozen from the dossier, do not soften): the
 * taxonomy is a naming/routing discipline, not detection. This
 * consumer gives deny points a step-up ROUTE; it does not make any
 * challenge harder to pass and claims nothing about blocking REA.
 */

import { issueActionToken, validateActionToken, type ActionTokenRejection } from "./action-token";

export type DenyReasonClass = "action-like" | "score-like" | "generic-only";

/**
 * The frozen C-ABT02R classification (taxonomy-classification.md
 * section 4), by the exact reason strings the shipped modules emit.
 * ACTION-LIKE: step-up-proof EXPIRED / NOT_YET_VALID /
 * SUBJECT_MISMATCH / CONFIG_MISMATCH / CHALLENGE_MISMATCH / REPLAY,
 * action-budget unknown_action, export-guard export_filter_required,
 * action-token action-mismatch. SCORE-LIKE: rate_limit_exceeded,
 * page_size_exceeded, max_page_exceeded, record_budget_exceeded,
 * export_scope_too_broad, step-up-proof RATE_LIMITED (attempt count).
 * Everything else is generic-only.
 */
const ACTION_LIKE_REASONS = new Set([
  "EXPIRED",
  "NOT_YET_VALID",
  "SUBJECT_MISMATCH",
  "CONFIG_MISMATCH",
  "CHALLENGE_MISMATCH",
  "REPLAY",
  "unknown_action",
  "export_filter_required",
  "action-mismatch",
]);

const SCORE_LIKE_REASONS = new Set([
  "RATE_LIMITED",
  "rate_limit_exceeded",
  "page_size_exceeded",
  "max_page_exceeded",
  "record_budget_exceeded",
  "export_scope_too_broad",
]);

/** Classify a shipped deny reason under the frozen C-ABT02R taxonomy. */
export function classifyDenyReason(reason: string): DenyReasonClass {
  if (ACTION_LIKE_REASONS.has(reason)) return "action-like";
  if (SCORE_LIKE_REASONS.has(reason)) return "score-like";
  return "generic-only";
}

/** The frozen paper decision for a reason, without any consumer state. */
export function routeDenyReason(reason: string | null | undefined): "allow" | "step_up" | "deny" {
  if (reason === null || reason === undefined) return "allow";
  return classifyDenyReason(reason) === "action-like" ? "step_up" : "deny";
}

export interface StepUpChallenge {
  /** Action token to hand to the client; presented back to completeStepUp after the host's challenge passes. */
  token: string;
  /** When the challenge stops being completable (ms since epoch). */
  expiresAt: number;
}

export type StepUpEvaluation =
  | { decision: "allow"; viaStepUp?: boolean }
  | { decision: "step_up"; reasonClass: "action-like"; challenge: StepUpChallenge }
  | { decision: "deny"; reasonClass: DenyReasonClass };

export type StepUpCompletion =
  | { ok: true }
  | { ok: false; reason: "no_pending_challenge" | "challenge_expired" | "challenge_mismatch" | ActionTokenRejection };

export interface CreateStepUpConsumerOptions {
  /** HMAC secret for challenge tokens (the action-token secret). Required, non-empty (fail-closed RC-1 via action-token). */
  secret: string | Uint8Array;
  /** How long an issued challenge stays completable. Defaults to 600_000 (10 min). */
  challengeTtlMs?: number;
  /** How long a completed step-up clearance lasts. Defaults to 900_000 (15 min). */
  clearanceTtlMs?: number;
  /** Maximum identities with pending/clearance state (LRU eviction). Defaults to 2000, minimum 10 (house convention). */
  maxIdentities?: number;
  /** Clock override (ms since epoch), mainly for tests. Defaults to `Date.now`. */
  now?: () => number;
}

export interface StepUpConsumer {
  /**
   * Route one deny-point hit. `reason === null` means the deny point
   * did not deny. Action-like denies issue (or reuse the live)
   * challenge for (identity, denyPoint).
   */
  evaluate(input: { identity: string; denyPoint: string; reason: string | null }): StepUpEvaluation;
  /** Complete a step-up: verify the presented challenge token for (identity, denyPoint) and record the clearance. */
  completeStepUp(input: { identity: string; denyPoint: string; token: string }): StepUpCompletion;
  /** Whether the identity currently holds a live clearance for the deny point. */
  hasClearance(identity: string, denyPoint: string): boolean;
  /** Forget one identity's state, or all state when called with no argument. */
  reset(identity?: string): void;
}

interface PendingChallenge {
  nonce: string;
  token: string;
  expiresAt: number;
}

interface IdentityState {
  pending: Map<string, PendingChallenge>;
  clearances: Map<string, number>; // denyPoint -> expiresAt
  lastActive: number;
}

export function createStepUpConsumer(options: CreateStepUpConsumerOptions): StepUpConsumer {
  if (!options || typeof options !== "object") {
    throw new Error("step-up-consumer: options with a non-empty secret are required.");
  }
  // Fail closed at construction (RC-1 discipline): issue a probe
  // token so an empty/missing secret throws here, not mid-request.
  issueActionToken(options.secret, "step-up:__probe__");
  const secret = options.secret;
  const challengeTtlMs = Math.max(1_000, Math.floor(options.challengeTtlMs ?? 600_000) || 600_000);
  const clearanceTtlMs = Math.max(1_000, Math.floor(options.clearanceTtlMs ?? 900_000) || 900_000);
  const maxIdentities = Math.max(10, Math.floor(options.maxIdentities ?? 2000) || 2000);
  const clock = options.now ?? (() => Date.now());

  const states = new Map<string, IdentityState>();

  const stateFor = (identity: string, now: number): IdentityState => {
    let state = states.get(identity);
    if (state) {
      state.lastActive = now;
      states.delete(identity);
      states.set(identity, state);
      return state;
    }
    state = { pending: new Map(), clearances: new Map(), lastActive: now };
    states.set(identity, state);
    if (states.size > maxIdentities) {
      const eldest = states.keys().next().value as string;
      if (eldest !== identity) states.delete(eldest);
    }
    return state;
  };

  const actionFor = (denyPoint: string): string => `step-up:${denyPoint}`;

  return {
    evaluate({ identity, denyPoint, reason }) {
      const now = clock();
      if (reason === null) return { decision: "allow" };
      const state = stateFor(identity, now);
      const clearanceExpires = state.clearances.get(denyPoint);
      if (clearanceExpires !== undefined) {
        if (now < clearanceExpires) return { decision: "allow", viaStepUp: true };
        state.clearances.delete(denyPoint);
      }
      const reasonClass = classifyDenyReason(reason);
      if (reasonClass !== "action-like") return { decision: "deny", reasonClass };
      let pending = state.pending.get(denyPoint);
      if (!pending || now >= pending.expiresAt) {
        const token = issueActionToken(secret, actionFor(denyPoint));
        // The nonce binds completion to THIS issued challenge.
        const validated = validateActionToken(secret, token, actionFor(denyPoint));
        const nonce = validated.ok ? validated.nonce : "";
        pending = { nonce, token, expiresAt: now + challengeTtlMs };
        state.pending.set(denyPoint, pending);
      }
      return { decision: "step_up", reasonClass, challenge: { token: pending.token, expiresAt: pending.expiresAt } };
    },

    completeStepUp({ identity, denyPoint, token }) {
      const now = clock();
      const state = states.get(identity);
      const pending = state?.pending.get(denyPoint);
      if (!state || !pending) return { ok: false, reason: "no_pending_challenge" };
      if (now >= pending.expiresAt) {
        state.pending.delete(denyPoint);
        return { ok: false, reason: "challenge_expired" };
      }
      const validated = validateActionToken(secret, token, actionFor(denyPoint));
      if (!validated.ok) return { ok: false, reason: validated.reason };
      if (validated.nonce !== pending.nonce) return { ok: false, reason: "challenge_mismatch" };
      state.pending.delete(denyPoint);
      state.clearances.set(denyPoint, now + clearanceTtlMs);
      state.lastActive = now;
      return { ok: true };
    },

    hasClearance(identity, denyPoint) {
      const state = states.get(identity);
      if (!state) return false;
      const expires = state.clearances.get(denyPoint);
      return expires !== undefined && clock() < expires;
    },

    reset(identity) {
      if (typeof identity === "string") states.delete(identity);
      else states.clear();
    },
  };
}
