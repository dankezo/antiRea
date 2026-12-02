/**
 * Chunk-variant fingerprinting at L=256 (RECOMB-13R L256-DILUTION-FIX,
 * PASS-lab C1099; RECOMB-15 ROT-256, PASS-lab C1101).
 *
 * WHAT IT DOES. An asset is served as 256 chunks of 20 records. Each
 * chunk exists in 2 canonical variants; the variant served for chunk
 * j encodes exactly 1 bit of the serving identity's 256-bit code.
 * Inside a chunk, k=3 carrier records carry the mark: the marked
 * field is perturbed by +delta for bit 1 and -delta for bit 0
 * (price +/-10,000 when the base price is >= 500,000, else stock
 * +/-10 when 10 <= stock <= 230; perturbation-only, no inclusion
 * marks). The detector is REFERENCE-based: the host holds the
 * pristine chunks, matches each recovered carrier to the nearer
 * pristine variant value, takes the chunk bit by carrier majority
 * vote (tie or no surviving carriers = erasure), and accuses by the
 * unweighted statistic z = (2*score - n_obs) / sqrt(n_obs) over
 * decoded chunks, accusing iff z >= 4.5 and n_obs >= 16.
 *
 * THREE SERVING LAWS, one module (mode is a construction choice, they
 * are not composed):
 * - "static" (13R): bit(I, j) = MSB of HMAC-SHA256(K, "I:j") - the
 *   code is session-INDEPENDENT. Runner reading D2 of the two
 *   statistically equivalent readings of the registration formula
 *   (ambiguity A1, recorded).
 * - "rotating" (15): C(I, s) = the full 256-bit output of
 *   HMAC-SHA256(K, "I:s"); the code rotates per session. The
 *   detector scores z(I, s) over the WHOLE leak for every known
 *   session of the identity and accuses on z_max(I) >= 4.5; the
 *   max-over-session rule applies to innocents identically.
 * - "rotating-joint" (RECOMB-17, PASS-lab C1158): L = 512 and the
 *   J-SUM detector law. The 512-bit code is two HMAC blocks with a
 *   counter suffix, C(I, s) = HMAC-SHA256(K, "I:s:0") ||
 *   HMAC-SHA256(K, "I:s:1"), MSB-first per byte (the pin's frozen
 *   reading D2': SHA-256 outputs 256 bits, so the registration's
 *   512-bit formula is two blocks). The detector does NOT take a
 *   per-session max: it sums agreements over the identity's known
 *   sessions, A = sum_s agree(I, s) over the whole leak, and
 *   accuses on the joint statistic Z = (2A - k * n_obs) /
 *   sqrt(k * n_obs) >= 4.5 (k = number of known sessions; the null
 *   covariance between independent session codes is 0, so the null
 *   variance adds). Measured in the pin (frozen gates, seed family
 *   20406xxx, two runs byte-identical): 11/11 gates, the deciding
 *   cell COLL-3-ROT accused at least one true contributor in 4/4
 *   runs with FA = 0 over 8,992 innocent sessions, mean Z_joint
 *   5.3281 over 12 contributor scorings - where law M at L=256
 *   cleared 0/4 on the same shape. THIN MARGIN, stated plainly:
 *   run 1 accused only 2 of 3 contributors (one missed at
 *   Z = 4.0625) and the thinnest accusation sat 0.0625 above the
 *   4.5 line; the best innocent joint Z was 3.9375, 0.5625 below
 *   the line. The 4.5 line and the minimum-observation floor are
 *   NOT retuned for this mode. Cost leg (reported, never folded
 *   into a verdict): 1,024 chunk-variants per session-code, 2,048
 *   for an identity with 2 sessions in the attribution window.
 *   The joint law needs the identity's session set in the window
 *   (from server logs); session-nonce unforgability remains an
 *   assumption, not a measurement, exactly as in rotating mode.
 *   COLLUSION-4, same construction, no retuning (RECOMB-18,
 *   PASS-lab C1282): the pin's only new cell, R18-13, mixed 8
 *   session codes (4 identities x 2 sessions) round-robin and the
 *   J-SUM law accused at least one true contributor in 3/4 runs
 *   with FA = 0 (law M, the per-session max, managed 2/4 on the
 *   same leaks - the J-over-M lift is the measured effect).
 *   THIN MARGIN, stated plainly: run 2 failed outright (all four
 *   contributors at joint Z 3.75-4.375, best 0.125 BELOW the
 *   line), the thinnest accusation (run 4) sat 0.125 ABOVE the
 *   line, and mean Z_joint over 16 contributor scorings was
 *   4.0625 against the frozen expectation 4.00 - the threshold
 *   sits inside the bulk of the coll-4 distribution (E[Z] = 4.00
 *   vs the 4.5 line), so the honest statement of the ceiling is
 *   the registration's frozen band P(gate) in [~0.40; ~0.77]: a
 *   fresh-seed re-run could plausibly land 2/4. Max innocent
 *   joint Z was 3.0, and FA stayed 0 over 8,988 innocent sessions
 *   across the pin. Collusion-5+ is untested, and uneven mixing
 *   or correlated session codes would move E[Z] down, not up:
 *   the 3/4 is an upper-ish reading under the pin's own model.
 *
 * RELATION TO fingerprint-trace.ts (HV-03): same family, DIFFERENT
 * unit and scoring. HV-03 marks single records at L=600 with arcsine
 * biases and a weighted symmetric-Tardos score; this module marks
 * chunks at L=256 with majority-vote decode and the runner's
 * unweighted z (ambiguity A2: the registrations describe HV-03's
 * scheme, the runners implement this law, and the PASS numbers
 * belong to THIS law). Neither module replaces the other.
 *
 * WHAT THE LAB MEASURED (synthetic flat dataset of 25,600 cells,
 * seeded Python runners replayed twice byte-identical; internal
 * validity only - no real traffic, no blind detection):
 * - 13R: the deciding cell COLL-3-INTERLEAVE went 2/4 (at L=128) to
 *   4/4, mean contributor z 6.34 (min 5.000 - only 0.5 above the
 *   line; part of the margin may be luck of these 4 runs); FA = 0
 *   over 4,422 innocent scorings; fidelity exactly at caps
 *   (perturbed 3.0%, price deviation 2.00%, stock delta 10).
 *   TEMPORAL was 4/4 at z = 16.0, but that is the degenerate branch:
 *   the static code is session-independent, so mixing two sessions
 *   of one identity cannot wash the mark. It is NOT evidence about
 *   rotation.
 * - 15: TEMPORAL 4/4 with FA = 0 - report BOTH z figures: per-half
 *   z = 11.313708 (each session's own 128 chunks scored alone) and
 *   the operative whole-leak detector z_max = 8.0-9.0. COLL-2-ROT
 *   was 3/4, EXACTLY at the frozen bar with a one-run margin (run 4
 *   accused nobody, best contributor z 4.125): rotation at L=256
 *   rescues collusion-2 from 0/4 at L=128 but does not settle it.
 *   FA = 0 over 9,148 innocent sessions.
 *
 * LIMITS THAT MUST STAY DOCUMENTED (do not soften):
 * - Collusion-3 split across sessions BREAKS rotation at L=256
 *   (RECOMB-16, ADVISORY: 0/4, per-session z mean 2.333, max 3.750).
 *   The ceiling of rotation at L=256 is collusion-2. No fix is
 *   designed here; one would need a new registration and new seeds.
 * - Rotation without the dilution fix is dead at collusion-2
 *   (RECOMB-13B RB-G6 = 0/4 at L=128) - that verdict still stands.
 * - Collusion of 4 identities is tested ONLY for the L=512
 *   rotating-joint law (RECOMB-18: 3/4 runs, thin margins in the
 *   mode paragraph above); for the L=256 static/rotating laws it
 *   remains untested, collusion of 5+ identities is untested for
 *   every law, and the dilution argument says contributor z
 *   falls as contributor count rises.
 * - Reference-based detection only; a fully blind detector is out of
 *   scope and unmeasured. Datasets with checksums, cross-references
 *   or exact-price semantics are out of scope. An attacker who
 *   averages numeric fields across copies is outside the marking
 *   assumption and unmeasured.
 * - Session-nonce unforgability is an ASSUMPTION, not a measurement:
 *   if a pirate can replay or forge another session's code, rotation
 *   is void.
 * - FA margin thins as the codebook grows (at 80 codes the closest
 *   pair already sits at clean-leak innocent z 4.125 vs the 4.5
 *   line); FA = 0 is empirical at the measured scale only.
 * - Cost (separate leg, never folded into a verdict): PRECOMPUTE
 *   storage is 512 chunk-variants per identity code (static) and
 *   512 per session-code under rotation - 1,024 for an identity
 *   with 2 sessions inside the attribution window.
 *
 * BUILD CHOICES the registrations left open (recorded, not frozen):
 * carrier SELECTION here ranks a chunk's records by
 * HMAC-SHA256(K, "carrier:<chunkIndex>:<recordId>") and takes the
 * first 3 eligible in that keyed order (price-first eligibility, the
 * lab's rule shape); the lab selected carriers from its dataset
 * seed's permutation. The measured properties (majority decode, z
 * law) do not depend on which eligible records carry. A chunk that
 * cannot supply 3 eligible carriers yields fewer carriers instead of
 * the lab's assert (graceful degradation for host data; the lab
 * dataset guaranteed 3 per chunk by construction).
 */

type HmacLike = {
  update(data: string, inputEncoding: string): HmacLike;
  digest(): Uint8Array;
  digest(encoding: "hex"): string;
};

type NodeCryptoLike = {
  createHmac?: (algorithm: string, key: string | Uint8Array) => HmacLike;
};

declare const require: ((id: string) => NodeCryptoLike) | undefined;

function getNodeCrypto(): NodeCryptoLike {
  if (typeof require === "function") {
    try {
      const nodeCrypto = require("node:crypto");
      if (nodeCrypto && typeof nodeCrypto.createHmac === "function") return nodeCrypto;
    } catch {
      /* fall through to the explicit error */
    }
  }
  throw new Error("node:crypto is not available in this runtime; chunk fingerprinting requires Node.js");
}

function hmac(secret: string | Uint8Array): HmacLike {
  const crypto = getNodeCrypto();
  if (typeof crypto.createHmac !== "function") {
    throw new Error("chunk-fingerprint: node:crypto createHmac is required.");
  }
  return crypto.createHmac("sha256", secret);
}

function hmacHex(secret: string | Uint8Array, message: string): string {
  return hmac(secret).update(message, "utf8").digest("hex");
}

function hmacBytes(secret: string | Uint8Array, message: string): Uint8Array {
  return hmac(secret).update(message, "utf8").digest();
}

/** Frozen code length: 256 chunks. */
export const CHUNK_FINGERPRINT_L = 256;
/** Frozen code length for the rotating-joint mode (RECOMB-17): 512 chunks. */
export const CHUNK_FINGERPRINT_L_JOINT = 512;
/** Frozen carriers per chunk. */
export const CHUNK_FINGERPRINT_CARRIERS = 3;
/** Frozen price mark and eligibility floor. */
export const CHUNK_PRICE_DELTA = 10_000;
export const CHUNK_PRICE_MIN_ELIGIBLE = 500_000;
/** Frozen stock mark and eligibility band. */
export const CHUNK_STOCK_DELTA = 10;
export const CHUNK_STOCK_MIN_ELIGIBLE = 10;
export const CHUNK_STOCK_MAX_ELIGIBLE = 230;
/** Frozen accusation threshold on z. Never lowered to rescue a cell. */
export const CHUNK_Z_THRESHOLD = 4.5;
/** Frozen minimum decoded chunks before any accusation. */
export const CHUNK_MIN_OBS = 16;

export interface ChunkRecord {
  id: string;
  price: number;
  stock: number;
  [key: string]: unknown;
}

export type ChunkMarkField = "price" | "stock";

export interface ChunkCarrier {
  /** Index of the carrier record inside the chunk. */
  index: number;
  field: ChunkMarkField;
}

export type ChunkFingerprintMode = "static" | "rotating" | "rotating-joint";

export interface ChunkCandidateScore {
  identity: string;
  /** Session the z belongs to (rotating mode); absent in static mode. */
  session?: string;
  score: number;
  nObs: number;
  z: number;
}

export interface ChunkAccusation extends ChunkCandidateScore {
  /**
   * z_max over the identity's sessions (rotating mode); equals z in
   * static mode. In rotating-joint mode there is no per-session max:
   * z and zMax both carry the joint statistic Z.
   */
  zMax: number;
}

export interface CreateChunkFingerprintOptions {
  /** Server secret K. Required, non-empty (fail-closed, C-ABT03R RC-1 discipline). */
  secret: string | Uint8Array;
  /** Serving law: "static" (13R), "rotating" (15) or "rotating-joint" (RECOMB-17, L=512 + J-SUM). */
  mode: ChunkFingerprintMode;
  /** Accusation threshold override. Defaults to the frozen 4.5. */
  zThreshold?: number;
}

export interface ChunkFingerprint {
  readonly mode: ChunkFingerprintMode;
  /** The code bits for an identity (and session, in rotating modes): 256 bits, 512 in rotating-joint mode. */
  code(identity: string, session?: string): number[];
  /** One code bit. */
  codeBit(identity: string, chunkIndex: number, session?: string): number;
  /** Deterministic carrier plan for a chunk (keyed order, price-first eligibility). */
  planCarriers(chunkIndex: number, chunk: readonly ChunkRecord[]): ChunkCarrier[];
  /** A chunk with its carriers marked for an explicit bit (0 = -delta, 1 = +delta). */
  variantChunk(chunkIndex: number, chunk: readonly ChunkRecord[], bit: number): ChunkRecord[];
  /** Serve one chunk to an identity under the module's serving law. */
  serveChunk(identity: string, chunkIndex: number, chunk: readonly ChunkRecord[], session?: string): ChunkRecord[];
  /** Decode one recovered chunk to a bit, or null on erasure (tie / no surviving carriers). */
  decodeChunk(chunkIndex: number, pristineChunk: readonly ChunkRecord[], recovered: readonly ChunkRecord[]): number | null;
  /** Decode a whole recovered leak: chunk index -> bit, erasures omitted. */
  decodeLeak(
    pristineChunks: readonly (readonly ChunkRecord[])[],
    recoveredChunks: ReadonlyMap<number, readonly ChunkRecord[]> | Readonly<Record<number, readonly ChunkRecord[]>>,
  ): Map<number, number>;
  /** Score one candidate code against decoded bits: z = (2*score - n_obs) / sqrt(n_obs). */
  scoreCode(decoded: ReadonlyMap<number, number>, codeBits: readonly number[]): { score: number; nObs: number; z: number };
  /**
   * Accuse from a decoded leak. Static mode: one candidate per
   * identity. Rotating mode: pass each identity's known sessions;
   * the identity is accused on z_max over its sessions.
   * Rotating-joint mode: the identity is accused on the J-SUM joint
   * statistic Z over its known sessions (see the module header);
   * the accusation's score is the summed agreement A and its z and
   * zMax both carry Z.
   */
  accuse(
    decoded: ReadonlyMap<number, number>,
    candidates: readonly { identity: string; sessions?: readonly string[] }[],
  ): ChunkAccusation[];
}

function assertSecret(secret: string | Uint8Array): void {
  if (typeof secret === "string" && secret.length > 0) return;
  if (secret instanceof Uint8Array && secret.length > 0) return;
  throw new Error("chunk-fingerprint: a non-empty server secret is required (fail-closed, C-ABT03R RC-1).");
}

function markValue(base: number, field: ChunkMarkField, bit: number): number {
  const delta = field === "price" ? CHUNK_PRICE_DELTA : CHUNK_STOCK_DELTA;
  return base + (bit === 1 ? delta : -delta);
}

export function createChunkFingerprint(options: CreateChunkFingerprintOptions): ChunkFingerprint {
  assertSecret(options.secret);
  const secret = options.secret;
  const mode = options.mode;
  if (mode !== "static" && mode !== "rotating" && mode !== "rotating-joint") {
    throw new Error(
      'chunk-fingerprint: mode must be "static" (RECOMB-13R), "rotating" (RECOMB-15) or "rotating-joint" (RECOMB-17).',
    );
  }
  const zThreshold = options.zThreshold ?? CHUNK_Z_THRESHOLD;
  const L = mode === "rotating-joint" ? CHUNK_FINGERPRINT_L_JOINT : CHUNK_FINGERPRINT_L;

  const codeBit = (identity: string, chunkIndex: number, session?: string): number => {
    if (mode === "static") {
      const digest = hmacBytes(secret, `${identity}:${chunkIndex}`);
      return ((digest[0] as number) >> 7) & 1;
    }
    if (typeof session !== "string" || session.length === 0) {
      throw new Error("chunk-fingerprint: rotating mode requires a session nonce.");
    }
    if (mode === "rotating-joint") {
      // Two-block construction (pin reading D2'): block b covers
      // chunks [256*b, 256*b + 256) and is HMAC(K, "I:s:b").
      const block = chunkIndex >> 8;
      const digest = hmacBytes(secret, `${identity}:${session}:${block}`);
      const within = chunkIndex & 255;
      const byte = digest[within >> 3] as number;
      return (byte >> (7 - (within & 7))) & 1;
    }
    const digest = hmacBytes(secret, `${identity}:${session}`);
    const byte = digest[chunkIndex >> 3] as number;
    return (byte >> (7 - (chunkIndex & 7))) & 1;
  };

  const code = (identity: string, session?: string): number[] => {
    const bits = new Array<number>(L);
    if (mode === "rotating" || mode === "rotating-joint") {
      if (typeof session !== "string" || session.length === 0) {
        throw new Error("chunk-fingerprint: rotating mode requires a session nonce.");
      }
      if (mode === "rotating-joint") {
        for (let block = 0; block < L / 256; block++) {
          const digest = hmacBytes(secret, `${identity}:${session}:${block}`);
          for (let j = 0; j < 256; j++) {
            bits[block * 256 + j] = ((digest[j >> 3] as number) >> (7 - (j & 7))) & 1;
          }
        }
        return bits;
      }
      const digest = hmacBytes(secret, `${identity}:${session}`);
      for (let j = 0; j < L; j++) {
        bits[j] = ((digest[j >> 3] as number) >> (7 - (j & 7))) & 1;
      }
      return bits;
    }
    for (let j = 0; j < L; j++) bits[j] = codeBit(identity, j);
    return bits;
  };

  const planCarriers = (chunkIndex: number, chunk: readonly ChunkRecord[]): ChunkCarrier[] => {
    const ranked = chunk
      .map((record, index) => ({ record, index, rank: hmacHex(secret, `carrier:${chunkIndex}:${record.id}`) }))
      .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0));
    const carriers: ChunkCarrier[] = [];
    for (const { record, index } of ranked) {
      if (carriers.length >= CHUNK_FINGERPRINT_CARRIERS) break;
      if (typeof record.price === "number" && record.price >= CHUNK_PRICE_MIN_ELIGIBLE) {
        carriers.push({ index, field: "price" });
      } else if (
        typeof record.stock === "number" &&
        record.stock >= CHUNK_STOCK_MIN_ELIGIBLE &&
        record.stock <= CHUNK_STOCK_MAX_ELIGIBLE
      ) {
        carriers.push({ index, field: "stock" });
      }
    }
    return carriers;
  };

  const variantChunk = (chunkIndex: number, chunk: readonly ChunkRecord[], bit: number): ChunkRecord[] => {
    const carriers = planCarriers(chunkIndex, chunk);
    const marked = new Map<number, ChunkMarkField>();
    for (const carrier of carriers) marked.set(carrier.index, carrier.field);
    return chunk.map((record, index) => {
      const field = marked.get(index);
      if (!field) return { ...record };
      return { ...record, [field]: markValue(record[field] as number, field, bit) };
    });
  };

  const decodeChunk = (
    chunkIndex: number,
    pristineChunk: readonly ChunkRecord[],
    recovered: readonly ChunkRecord[],
  ): number | null => {
    const carriers = planCarriers(chunkIndex, pristineChunk);
    const byId = new Map<string, ChunkRecord>();
    for (const record of recovered) byId.set(record.id, record);
    let votes0 = 0;
    let votes1 = 0;
    for (const carrier of carriers) {
      const base = pristineChunk[carrier.index] as ChunkRecord;
      const recoveredRecord = byId.get(base.id);
      if (!recoveredRecord) continue;
      const value = recoveredRecord[carrier.field];
      if (typeof value !== "number") continue;
      const v0 = markValue(base[carrier.field] as number, carrier.field, 0);
      const v1 = markValue(base[carrier.field] as number, carrier.field, 1);
      const d0 = Math.abs(value - v0);
      const d1 = Math.abs(value - v1);
      if (d0 < d1) votes0++;
      else if (d1 < d0) votes1++;
    }
    if (votes0 === 0 && votes1 === 0) return null;
    if (votes0 === votes1) return null;
    return votes1 > votes0 ? 1 : 0;
  };

  const scoreBits = (decoded: ReadonlyMap<number, number>, codeBits: readonly number[]): { score: number; nObs: number; z: number } => {
    let score = 0;
    for (const [j, bit] of decoded) {
      if (codeBits[j] === bit) score++;
    }
    const nObs = decoded.size;
    const z = nObs > 0 ? (2 * score - nObs) / Math.sqrt(nObs) : 0;
    return { score, nObs, z };
  };

  return {
    mode,

    code,
    codeBit,
    planCarriers,
    variantChunk,

    serveChunk(identity, chunkIndex, chunk, session) {
      return variantChunk(chunkIndex, chunk, codeBit(identity, chunkIndex, session));
    },

    decodeChunk,

    decodeLeak(pristineChunks, recoveredChunks) {
      const decoded = new Map<number, number>();
      const entries: [number, readonly ChunkRecord[]][] =
        recoveredChunks instanceof Map
          ? [...recoveredChunks.entries()]
          : Object.entries(recoveredChunks).map(([k, v]) => [Number(k), v] as [number, readonly ChunkRecord[]]);
      for (const [j, records] of entries) {
        const pristine = pristineChunks[j];
        if (!pristine) continue;
        const bit = decodeChunk(j, pristine, records);
        if (bit !== null) decoded.set(j, bit);
      }
      return decoded;
    },

    scoreCode(decoded, codeBits) {
      return scoreBits(decoded, codeBits);
    },

    accuse(decoded, candidates) {
      const accusations: ChunkAccusation[] = [];
      if (decoded.size < CHUNK_MIN_OBS) return accusations;
      for (const candidate of candidates) {
        if (mode === "static") {
          const { score, nObs, z } = scoreBits(decoded, code(candidate.identity));
          if (z >= zThreshold) {
            accusations.push({ identity: candidate.identity, score, nObs, z, zMax: z });
          }
        } else if (mode === "rotating-joint") {
          // J-SUM (RECOMB-17): sum agreements over the identity's
          // known sessions and judge the SUM, never a per-session
          // max. Null mean k * nObs / 2, null variance k * nObs / 4
          // (independent session codes, covariance 0 - design note
          // RECOMB-17 section 2), so Z = (2A - k * nObs) /
          // sqrt(k * nObs) with A the summed agreement.
          const sessions = candidate.sessions ?? [];
          if (sessions.length === 0) continue;
          let agreements = 0;
          for (const session of sessions) {
            agreements += scoreBits(decoded, code(candidate.identity, session)).score;
          }
          const nObs = decoded.size;
          const k = sessions.length;
          const zJoint = (2 * agreements - k * nObs) / Math.sqrt(k * nObs);
          if (zJoint >= zThreshold) {
            accusations.push({ identity: candidate.identity, score: agreements, nObs, z: zJoint, zMax: zJoint });
          }
        } else {
          const sessions = candidate.sessions ?? [];
          let best: ChunkAccusation | null = null;
          for (const session of sessions) {
            const { score, nObs, z } = scoreBits(decoded, code(candidate.identity, session));
            if (!best || z > best.z) {
              best = { identity: candidate.identity, session, score, nObs, z, zMax: z };
            }
          }
          if (best && best.z >= zThreshold) accusations.push(best);
        }
      }
      return accusations;
    },
  };
}
