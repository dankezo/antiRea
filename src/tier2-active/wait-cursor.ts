/**
 * Wait-cursor stream sessions with stateless overflow and
 * network-bucket binding (HKS-01 line: pin-budget C1840 +
 * V-OVERFLOW C1842 PASS-lab + V-BIND-NET C1846 PASS-lab).
 *
 * MECHANISM. A host serving an ordered event/record stream per
 * identity caps concurrent reading sessions (`slotCap`, default
 * 8). A slot session polls with a signed cursor; presenting the
 * pending cursor is the ACK that advances the high-water mark,
 * so a client can never skip ahead of what it acknowledged.
 * ACKed sessions pin (budget `pinBudget`, default 4) and newborn
 * unACKed sessions are protected briefly, so session-spam cannot
 * evict a legit reader that is making progress, and an attacker
 * ACKing one batch per session cannot pin every slot either:
 * when the cap is full and the next eviction victim would be an
 * ACKed-but-unpinned reader, creation instead returns a signed
 * STATELESS overflow token (identity, session, cursor, network
 * bucket, route class, epoch, expiry) and takes no server slot.
 * Overflow polling returns the batch at the token cursor plus a
 * pending token; presenting the pending token ACKs. Refill spam
 * therefore never evicts the legit overflow reader (lab arm C:
 * legit completes during 100 ACK-all refill attempts, dup 0,
 * resume 0), burst creation is never quota-taxed (20/20
 * immediate), and server state stays capped (8 sessions, 784 B
 * accounted in lab geometry, unchanged under 100,000 spam
 * creations).
 *
 * NETWORK BINDING (V-BIND-NET). The overflow token binds the
 * server-observed source bucket (IPv4 /24, IPv6 /56) inside the
 * HMAC. A leaked token presented from another bucket is rejected
 * with no events and no pending token (lab arm C: 400/400
 * rejected, 0 leaked, legit reader unaffected; the paired bearer
 * token leaked 80 distinct events). Rotation inside the same
 * /24 keeps working (20/20). Bucket change mid-stream rejects
 * first, then recovers through `rebind`, which REQUIRES the
 * host to have authenticated the identity through its normal
 * auth (not the bearer token): token-only rebind is rejected
 * (20/20 in lab), authenticated rebind recovers 20/20 with
 * lost 0. Build condition from C1846: if the host cannot
 * require auth for rebind, the recovery guarantee does not
 * transfer. The bucket must come from a server-observed or
 * authenticated-proxy source; trusting a client-claimed
 * forwarded-for header makes the binding meaningless.
 *
 * LIMITS, STATED PLAINLY. Same-bucket leak is NOT harmless: a
 * leaked token used inside the same /24 succeeded 400/400 and
 * leaked 80 distinct events until expiry in lab, exactly like a
 * bearer token. This bounds cross-network token replay; it does
 * not make a leaked token safe, and nothing here claims
 * absolute blocking or 0% real-user impact. Replay of an old
 * overflow token replays at most one batch per presentation
 * (lab max 10 events/replay); stateless tokens cannot be
 * revoked before expiry. Attackers sharing the legit identity
 * are indistinguishable; per-identity caps do not stop
 * multi-identity attackers (that is the layer above). Tick
 * geometry (overflow TTL, pin idle window) is lab synthetic and
 * not yet anchored to wall-clock traffic. The 600-session
 * real-host shadow gate is unmet.
 *
 * MODE. Shadow by default: bucket mismatches (slot, resume and
 * overflow paths alike) are reported as signals (`wouldReject`
 * where the path has one) while delivery continues; signature,
 * expiry and gap rejections still reject in shadow. Enforce is
 * opt-in per instance and fails closed on an unparseable source
 * address ("bucket-unknown") instead of binding vacuously. Opt-in by
 * construction: the host must instantiate this guard and route
 * its stream through it; nothing in the unified guard consults
 * it. Zero dependencies, server-side. The host owns the event
 * store: polls return an authorized [from, to) sequence range
 * and the host slices its own stream.
 */

import { rspHmacHex } from "../internal/rsp-crypto";

const B64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function b64urlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] as number;
    const b1 = i + 1 < bytes.length ? (bytes[i + 1] as number) : 0;
    const b2 = i + 2 < bytes.length ? (bytes[i + 2] as number) : 0;
    out += B64URL[(b0 >> 2) & 63];
    out += B64URL[((b0 & 3) << 4) | (b1 >> 4)];
    if (i + 1 < bytes.length) out += B64URL[((b1 & 15) << 2) | (b2 >> 6)];
    if (i + 2 < bytes.length) out += B64URL[b2 & 63];
  }
  return out;
}
function b64urlDecode(segment: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(segment)) return null;
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of segment) {
    buffer = (buffer << 6) | B64URL.indexOf(char);
    bits += 6;
    if (bits >= 8) { bits -= 8; bytes.push((buffer >> bits) & 0xff); }
  }
  try { return new TextDecoder().decode(new Uint8Array(bytes)); } catch { return null; }
}
function timingSafeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Options for {@link createWaitCursorStreamGuard}. */
export interface WaitCursorOptions {
  /** Server secret for token HMACs. Required, at least 16 chars. */
  secret: string;
  /** "shadow" (default) reports would-reject signals; "enforce" rejects. */
  mode?: "shadow" | "enforce";
  /** Events per poll batch. Default 10 (lab geometry). */
  batchSize?: number;
  /** Concurrent slot sessions per identity. Default 8. */
  slotCap?: number;
  /** Max ACKed sessions pinned against eviction. Default 4. */
  pinBudget?: number;
  /** Overflow token lifetime in ticks. Default 1000. */
  overflowTtlTicks?: number;
  /** Slot cursor/resume lifetime in ticks. Default 100000. */
  sessionTtlTicks?: number;
  /** Ticks a newborn unACKed session is eviction-protected. Default 10. */
  newbornGraceTicks?: number;
  /** Newborn sessions protected at once. Default 2. */
  newbornProtected?: number;
  /** Tick clock; defaults to an internal counter advanced per poll. */
  now?: () => number;
}

/** A newly opened stream session: slot-backed or stateless overflow. */
export interface WaitCursorOpen {
  kind: "slot" | "overflow";
  sessionId: string;
  /** Slot cursor to poll with (kind "slot"). */
  cursor?: string;
  /** Slot resume token (kind "slot"). */
  resume?: string;
  /** Stateless overflow token to poll with (kind "overflow"). */
  token?: string;
}

/** Result of one poll: an authorized [from, to) range, or a rejection. */
export interface WaitCursorPoll {
  rejected: boolean;
  reason?: string;
  /** Shadow mode: this poll would have been rejected under enforce. */
  wouldReject?: string;
  from: number;
  to: number;
  /** Next slot cursor (slot polls). Presenting it ACKs [from, to). */
  nextCursor?: string;
  /** Fresh resume token (slot polls). */
  resume?: string;
  /** Pending overflow token (overflow polls). Presenting it ACKs. */
  pending?: string;
}

/** Guard statistics for state-bound measurement. */
export interface WaitCursorStats {
  sessions: number;
  stateBytes: number;
  tokensIssued: number;
  invariantViolations: number;
  protectedMax: number;
  epoch: number;
}

/** Wait-cursor stream guard; see module header for semantics and limits. */
export interface WaitCursorStreamGuard {
  /**
   * Open a reading session for `identity` from server-observed
   * `sourceIp`. Returns a slot session, a stateless overflow
   * session, or null when every slot is protected (enforce).
   */
  openSession(identity: string, sourceIp: string): WaitCursorOpen | null;
  /** Poll a slot session from server-observed `sourceIp`; `maxSeq` is the stream length. */
  pollSlot(identity: string, sessionId: string, cursor: string, maxSeq: number, sourceIp: string): WaitCursorPoll;
  /** Poll with a stateless overflow token from server-observed `sourceIp`. */
  pollOverflow(identity: string, token: string, sourceIp: string, maxSeq: number): WaitCursorPoll;
  /**
   * Rebind an overflow token to a new bucket after a network
   * change. `authenticated` must mean the host authenticated the
   * identity through normal auth; token possession alone must
   * pass false, and then this always returns null.
   */
  rebind(identity: string, token: string, sourceIp: string, authenticated: boolean): string | null;
  /** Resume an evicted slot session from its resume token. */
  resume(identity: string, resumeToken: string, sourceIp: string): WaitCursorOpen | null;
  /** Rotate the signing epoch; tokens from the last 2 epochs stay valid. */
  rotateEpoch(): void;
  /** State sizes and invariant counters, optionally per identity. */
  stats(identity?: string): WaitCursorStats;
}

/** Network bucket for binding: IPv4 /24, IPv6 /56, else "unknown". */
export function waitCursorBucketOf(sourceIp: string): string {
  let ip = String(sourceIp ?? "").trim().toLowerCase();
  const zone = ip.indexOf("%");
  if (zone >= 0) ip = ip.slice(0, zone);
  // Dual-stack servers report IPv4 clients as ::ffff:a.b.c.d (or
  // the hex form ::ffff:cb00:7109); without this every such client
  // lands in "unknown" and the binding is silently vacuous.
  const mapped = ip.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (mapped) ip = mapped[1] as string;
  const mappedHex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1] as string, 16);
    const lo = parseInt(mappedHex[2] as string, 16);
    ip = `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  }
  if (ip.includes(":")) {
    const halves = ip.split("::");
    let groups: string[];
    if (halves.length === 2) {
      const left = halves[0] ? halves[0].split(":") : [];
      const right = halves[1] ? halves[1].split(":") : [];
      const fill = Math.max(0, 8 - left.length - right.length);
      groups = [...left, ...Array(fill).fill("0"), ...right];
    } else {
      groups = ip.split(":");
    }
    if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return "unknown";
    const hex = groups.map((g) => g.padStart(4, "0")).join("");
    return "v6-" + hex.slice(0, 14);
  }
  const parts = ip.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return "unknown";
  return `v4-${Number(parts[0])}.${Number(parts[1])}.${Number(parts[2])}`;
}

interface Slot {
  bucket: string;
  highWater: number;
  lastIssued: number;
  created: number;
  lastAckTick: number;
  acked: boolean;
  pinned: boolean;
}

/**
 * Create a wait-cursor stream guard. Shadow by default; see the
 * module header for the rebind-auth and bucket-source contracts.
 */
export function createWaitCursorStreamGuard(options: WaitCursorOptions): WaitCursorStreamGuard {
  if (!options || typeof options.secret !== "string" || options.secret.length < 16) {
    throw new Error("createWaitCursorStreamGuard: secret of at least 16 chars is required");
  }
  const secret = options.secret;
  const enforce = options.mode === "enforce";
  const batch = Math.max(1, Math.floor(options.batchSize ?? 10) || 10);
  const cap = Math.max(1, Math.floor(options.slotCap ?? 8) || 8);
  const pinBudget = Math.max(0, Math.floor(options.pinBudget ?? 4) || 0);
  const overflowTtl = Math.max(1, Math.floor(options.overflowTtlTicks ?? 1000) || 1000);
  const sessionTtl = Math.max(1, Math.floor(options.sessionTtlTicks ?? 100000) || 100000);
  const grace = Math.max(0, Math.floor(options.newbornGraceTicks ?? 10) || 0);
  const newbornProtected = Math.max(0, Math.floor(options.newbornProtected ?? 2) || 0);

  let tick = 0;
  const now = (): number => (options.now ? options.now() : tick);
  const advance = (): void => { if (!options.now) tick++; };

  const slots = new Map<string, Slot>();
  let epoch = 0;
  let counter = 0;
  let tokensIssued = 0;
  let invariantViolations = 0;
  let protectedMax = 0;

  const enc = (s: string): string => encodeURIComponent(s);
  const epochSecret = (e: number): string => rspHmacHex(secret, "epoch:" + e);
  const sign = (e: number, body: string): string => rspHmacHex(epochSecret(e), body);
  const mkToken = (e: number, body: string): string => b64urlEncode(body) + "." + sign(e, body);
  function parseSigned(tok: string): string[] | null {
    const parts = String(tok ?? "").split(".");
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    const body = b64urlDecode(parts[0]);
    if (body === null) return null;
    const fields = body.split(":");
    const e = Number(fields[fields.length - 2]);
    if (!Number.isInteger(e) || e < 0) return null;
    if (!timingSafeEq(parts[1], sign(e, body))) return null;
    return fields;
  }

  const keyOf = (identity: string, sess: string): string => enc(identity) + "|" + sess;
  const slotsOf = (identity: string): Array<[string, Slot]> => {
    const prefix = enc(identity) + "|";
    return [...slots.entries()].filter(([k]) => k.startsWith(prefix));
  };
  const sessId = (): string => "s" + String(++counter).padStart(8, "0");
  const cursorToken = (identity: string, sess: string, seq: number, bucket: string): string =>
    mkToken(epoch, [enc(identity), sess, seq, bucket, epoch, now() + sessionTtl].join(":"));
  const resumeToken = (identity: string, sess: string, st: Slot): string =>
    mkToken(epoch, ["R", enc(identity), sess, st.highWater, st.lastIssued, st.bucket, epoch, now() + sessionTtl].join(":"));
  const overflowToken = (identity: string, sess: string, cursor: number, sourceIp: string): string =>
    mkToken(epoch, ["O", enc(identity), sess, cursor, waitCursorBucketOf(sourceIp), "stream", epoch, now() + overflowTtl].join(":"));

  const isPinned = (st: Slot): boolean => st.pinned && now() - st.lastAckTick <= overflowTtl;
  function protectedKeys(identity: string): Set<string> {
    const mine = slotsOf(identity);
    const pinned = mine.filter(([, st]) => isPinned(st)).map(([k]) => k);
    const newborn = mine
      .filter(([, st]) => !st.acked && now() - st.created <= grace)
      .sort((a, b) => a[1].created - b[1].created || a[0].localeCompare(b[0]))
      .slice(0, newbornProtected)
      .map(([k]) => k);
    return new Set([...pinned, ...newborn]);
  }
  function assertInvariant(identity: string): void {
    const p = protectedKeys(identity).size;
    if (p > protectedMax) protectedMax = p;
    if (p > cap - 2 && cap >= 8) invariantViolations++;
    const pinned = slotsOf(identity).filter(([, st]) => isPinned(st)).length;
    if (pinned > pinBudget) invariantViolations++;
  }
  type VictimClass = "a" | "b" | "c" | "none" | null;
  function victimCandidates(identity: string): { a: Array<[string, Slot]>; b: Array<[string, Slot]>; c: Array<[string, Slot]> } {
    const prot = protectedKeys(identity);
    const cand = slotsOf(identity).filter(([k]) => !prot.has(k));
    const byCreated = (x: [string, Slot], y: [string, Slot]): number =>
      x[1].created - y[1].created || x[0].localeCompare(y[0]);
    return {
      a: cand.filter(([, st]) => !st.acked).sort(byCreated),
      b: cand
        .filter(([, st]) => st.acked && now() - st.lastAckTick <= overflowTtl)
        .sort((x, y) => x[1].highWater - y[1].highWater || x[1].lastAckTick - y[1].lastAckTick || x[0].localeCompare(y[0])),
      c: cand
        .filter(([, st]) => st.acked && now() - st.lastAckTick > overflowTtl)
        .sort((x, y) => x[1].lastAckTick - y[1].lastAckTick || x[0].localeCompare(y[0])),
    };
  }
  function nextVictimClass(identity: string): VictimClass {
    if (slotsOf(identity).length < cap) return null;
    const { a, b, c } = victimCandidates(identity);
    if (a.length) return "a";
    if (b.length) return "b";
    if (c.length) return "c";
    return "none";
  }

  function makeSlot(identity: string, sourceIp: string, seed: { hw: number; lastIssued: number } | null): WaitCursorOpen | null {
    if (slotsOf(identity).length >= cap) {
      const { a, b, c } = victimCandidates(identity);
      const victim = a[0] || b[0] || c[0];
      if (!victim) { assertInvariant(identity); return null; }
      slots.delete(victim[0]);
    }
    const sess = sessId();
    const st: Slot = {
      bucket: waitCursorBucketOf(sourceIp),
      highWater: seed ? seed.hw : 0,
      lastIssued: seed ? seed.lastIssued : 0,
      created: now(),
      lastAckTick: now(),
      acked: !!(seed && seed.hw > 0),
      pinned: false,
    };
    slots.set(keyOf(identity, sess), st);
    assertInvariant(identity);
    return { kind: "slot", sessionId: sess, cursor: cursorToken(identity, sess, st.highWater, st.bucket), resume: resumeToken(identity, sess, st) };
  }

  function openOverflow(identity: string, sourceIp: string, cursor: number): WaitCursorOpen {
    const sess = sessId();
    tokensIssued++;
    assertInvariant(identity);
    return { kind: "overflow", sessionId: sess, token: overflowToken(identity, sess, cursor, sourceIp) };
  }

  function openSession(identity: string, sourceIp: string): WaitCursorOpen | null {
    // Overflow instead of evicting an ACKed reader: that eviction
    // is exactly the livelock V-OVERFLOW removes.
    if (nextVictimClass(identity) === "b") return openOverflow(identity, sourceIp, 0);
    const slot = makeSlot(identity, sourceIp, null);
    if (slot) return slot;
    // Every slot protected. Enforce rejects; shadow never blocks
    // a reader, it hands out overflow and lets the host observe.
    return enforce ? null : openOverflow(identity, sourceIp, 0);
  }

  function resume(identity: string, token: string, sourceIp: string): WaitCursorOpen | null {
    const p = parseSigned(token);
    if (!p || p.length !== 8 || p[0] !== "R" || p[1] !== enc(identity)) return null;
    const sess = p[2] as string;
    const hw = Number(p[3]);
    const li = Number(p[4]);
    const e = Number(p[6]);
    const exp = Number(p[7]);
    // Resume is bucket-bound like overflow: a leaked resume token
    // must not re-open the stream from another network. Shadow
    // keeps delivery (no signal channel on this path); enforce
    // rejects. Unknown bucket never binds, so enforce rejects it.
    const bucket = waitCursorBucketOf(sourceIp);
    if (enforce && (bucket === "unknown" || p[5] !== bucket)) return null;
    if (![hw, li, exp].every(Number.isInteger) || hw < 0 || li < hw || li - hw > batch) return null;
    if (e > epoch || e < epoch - 2 || exp < now()) return null;
    slots.delete(keyOf(identity, sess));
    if (nextVictimClass(identity) === "b") return openOverflow(identity, sourceIp, hw);
    const slot = makeSlot(identity, sourceIp, { hw, lastIssued: li });
    if (slot) return slot;
    return enforce ? null : openOverflow(identity, sourceIp, hw);
  }

  function pollSlot(identity: string, sessionId: string, cursor: string, maxSeq: number, sourceIp: string): WaitCursorPoll {
    advance();
    const rej = (reason: string): WaitCursorPoll => ({ rejected: true, reason, from: 0, to: 0 });
    const p = parseSigned(cursor);
    if (!p || p.length !== 6 || p[0] !== enc(identity) || p[1] !== sessionId) return rej("badsig-or-cross-slot");
    const seq = Number(p[2]);
    const e = Number(p[4]);
    const exp = Number(p[5]);
    const bucket = waitCursorBucketOf(sourceIp);
    const bucketMismatch = bucket === "unknown" || p[3] !== bucket;
    if (bucketMismatch && enforce) return rej(bucket === "unknown" ? "bucket-unknown" : "bucket-mismatch");
    if (![seq, exp].every(Number.isInteger) || seq < 0) return rej("badfields");
    if (e > epoch) return rej("future-epoch");
    if (e < epoch - 1) return rej("epoch-past-grace");
    if (exp < now()) return rej("expired");
    if (seq > maxSeq) return rej("future-seq");
    const st = slots.get(keyOf(identity, sessionId));
    if (!st) return rej("no-slot");
    if (seq < st.highWater) {
      return {
        rejected: false, wouldReject: bucketMismatch ? "bucket-mismatch" : undefined,
        from: st.lastIssued, to: st.lastIssued,
        nextCursor: cursorToken(identity, sessionId, st.lastIssued, st.bucket),
        resume: resumeToken(identity, sessionId, st),
      };
    }
    if (seq === st.lastIssued && seq > st.highWater) {
      st.highWater = seq;
      st.lastAckTick = now();
      st.acked = true;
      if (!st.pinned) {
        const pinned = slotsOf(identity).filter(([, s]) => isPinned(s)).length;
        if (pinned < pinBudget) st.pinned = true;
      }
    } else if (seq !== st.highWater) {
      return rej("gap");
    }
    const to = Math.min(seq + batch, maxSeq);
    st.lastIssued = to;
    assertInvariant(identity);
    return {
      rejected: false, wouldReject: bucketMismatch ? "bucket-mismatch" : undefined,
      from: seq, to,
      nextCursor: cursorToken(identity, sessionId, to, st.bucket),
      resume: resumeToken(identity, sessionId, st),
    };
  }

  function parseOverflow(identity: string, token: string): { sess: string; cursor: number; bucket: string; epoch: number; exp: number } | null {
    const p = parseSigned(token);
    if (!p || p.length !== 8 || p[0] !== "O" || p[1] !== enc(identity) || p[5] !== "stream") return null;
    const cursor = Number(p[3]);
    const e = Number(p[6]);
    const exp = Number(p[7]);
    if (![cursor, e, exp].every(Number.isInteger) || cursor < 0) return null;
    return { sess: p[2] as string, cursor, bucket: p[4] as string, epoch: e, exp };
  }

  function pollOverflow(identity: string, token: string, sourceIp: string, maxSeq: number): WaitCursorPoll {
    advance();
    const rej = (reason: string): WaitCursorPoll => ({ rejected: true, reason, from: 0, to: 0 });
    const parsed = parseOverflow(identity, token);
    if (!parsed) return rej("badsig-or-cross");
    if (parsed.epoch > epoch || parsed.epoch < epoch - 2) return rej("epoch");
    if (parsed.exp < now()) return rej("expired");
    if (parsed.cursor > maxSeq) return rej("future-seq");
    const bucket = waitCursorBucketOf(sourceIp);
    const bucketMismatch = bucket === "unknown" || parsed.bucket !== bucket;
    if (bucketMismatch && enforce) return rej(bucket === "unknown" ? "bucket-unknown" : "bucket-mismatch");
    const to = Math.min(parsed.cursor + batch, maxSeq);
    tokensIssued++;
    return {
      rejected: false,
      wouldReject: bucketMismatch ? "bucket-mismatch" : undefined,
      from: parsed.cursor,
      to,
      // Pending token binds the bucket it was issued to, so a
      // shadow-mode cross-bucket poll does not silently rebind.
      pending: mkToken(epoch, ["O", enc(identity), parsed.sess, to, parsed.bucket, "stream", epoch, now() + overflowTtl].join(":")),
    };
  }

  function rebind(identity: string, token: string, sourceIp: string, authenticated: boolean): string | null {
    advance();
    // Token possession is not identity proof: without host auth
    // a leaked token could rebind itself to the attacker's bucket.
    if (!authenticated) return null;
    const parsed = parseOverflow(identity, token);
    if (!parsed) return null;
    if (parsed.epoch > epoch || parsed.epoch < epoch - 2 || parsed.exp < now()) return null;
    tokensIssued++;
    return overflowToken(identity, parsed.sess, parsed.cursor, sourceIp);
  }

  function stats(identity?: string): WaitCursorStats {
    const mine = identity === undefined ? [...slots.entries()] : slotsOf(identity);
    let bytes = 0;
    for (const [k, st] of mine) bytes += new TextEncoder().encode(k + JSON.stringify(st)).length;
    return {
      sessions: mine.length,
      stateBytes: bytes,
      tokensIssued,
      invariantViolations,
      protectedMax,
      epoch,
    };
  }

  return {
    openSession,
    pollSlot,
    pollOverflow,
    rebind,
    resume,
    rotateEpoch: () => { epoch++; },
    stats,
  };
}
