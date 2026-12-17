/**
 * Bounded membership-history store (CNH line, ported 3.6.0).
 *
 * MECHANISM. Each `observeScan(ownerIds)` records one scan (a set of
 * owner ids present at that moment). Owners are partitioned by hash
 * bits into leaves of at most `leafSize` (192); each leaf stores only
 * 24-bit fingerprints of its owners, Elias-Fano encoded (~2.33
 * bytes/owner measured), deduplicated across scans by content.
 * Per-leaf delta chains remember which chunk was current at each
 * scan, so `query(owner, seq)` answers "was this owner present at
 * scan seq" for any seq inside the retained window. Eviction is by
 * byte budget (default 0.90 x 8 MiB): when the store exceeds budget,
 * the horizon advances scan by scan and older deltas/chunks drop.
 * The retained window is therefore budget-driven, not count-driven;
 * in the lab geometry it held ~110-111 scans steady under churn,
 * tenant mixing, ULID/UUIDv7/monotonic id sources and id recycling
 * (CNH-29/30R/31/34/35/36, all PASS-lab except CNH-35 ADVISORY: one
 * calibration probe in 5,732 touched its threshold while the window
 * held at 111 - recorded, not hidden).
 *
 * FINGERPRINT, NOT EXACT. Membership is tested on a 24-bit
 * fingerprint, so an absent owner can read "yes" with probability
 * ~1e-5 (measured absent FP 6.5e-6 to 1.25e-5 across CNH arms).
 * This is a signal store, never proof of presence, and it carries
 * no consequence of its own: shadow/signal only, opt-in by
 * construction (the host must instantiate it; nothing in the
 * unified guard consults it).
 *
 * ID RECYCLE / EPOCH RULE (CNH-36 build constraint). If a departed
 * owner's id is recycled to a different owner inside the retained
 * window, queries at lags inside the window can read the
 * predecessor's history: measured yes@lag100 = 0.0511 at tenure
 * keep 0.9, q=0.25 (bracket q=0.50 short-gap: 0.0630 - the
 * duty-cycle coefficient in the earlier model under-predicted this;
 * the corrected measured values are exported as
 * MEMBERSHIP_HISTORY_RECYCLE_MODEL and must be used, not the old
 * 0.003-0.020 documentation band). After the horizon (gap beyond
 * the retained window) the sensitivity arm was clean
 * (yes 9.3e-6, seen 0.0): recycle ids only after `horizonSeq()`
 * has passed their last scan, or namespace ids by epoch. That rule
 * is the host's contract; the store exposes the horizon so the host
 * can enforce it.
 *
 * QUERY COST. Chunk membership uses a rank-prefix index over the
 * Elias-Fano high bitmap, built lazily per chunk and LRU-cached
 * (default 1,000 chunks): lab lazy-cold p95 23.5-38.4 us, build
 * p95 17.2-24.4 us per leaf, exact vs full decode on 6,000/6,000
 * queries (rank-index probe, PASS-lab). Cache misses are a CPU/RAM
 * tradeoff, not a latency condition.
 *
 * LIMITS. In-memory only; no persistence, no cross-process sharing.
 * Window length depends on scan size and churn: bigger scans or
 * faster churn shorten it. No real-traffic FP rate is claimed; all
 * numbers are lab geometry. Zero dependencies, server-side.
 */

/** Options for {@link createMembershipHistory}. */
export interface MembershipHistoryOptions {
  /** Byte budget for chunks+deltas; horizon eviction enforces it. Default floor(0.90 x 8 MiB) = 7,549,747. */
  budgetBytes?: number;
  /** Delta-chain byte cap; eviction also enforces it. Default 8 MiB / 4. */
  deltaCapBytes?: number;
  /** Max owners per leaf before hash-bit split. Default 192 (K192 lab geometry). */
  leafSize?: number;
  /** Fingerprint width in bits. Default 24 (EF24; FP ~1e-5 measured). */
  fingerprintBits?: number;
  /** LRU cap for lazily built rank-prefix chunk indexes. Default 1000. */
  indexCacheChunks?: number;
}

/** Result of a membership query at a scan sequence. */
export type MembershipAnswer = "yes" | "absent" | "evicted" | "no_data";

/** Store statistics for scale/memory measurement. */
export interface MembershipHistoryStats {
  /** Latest scan sequence recorded (-1 before any scan). */
  seq: number;
  /** Oldest retained scan sequence; queries at or before it return no_data. */
  horizonSeq: number;
  /** Retained window in scans (seq - horizonSeq). */
  windowScans: number;
  /** Accounted store bytes (chunks + deltas, lab accounting). */
  storeBytes: number;
  /** Configured byte budget. */
  budgetBytes: number;
  /** Live deduplicated chunks. */
  chunks: number;
  /** Accounted delta-chain bytes. */
  deltaBytes: number;
  /** Rank-prefix indexes currently cached. */
  indexCacheSize: number;
  /** Index cache hits since creation. */
  indexCacheHits: number;
  /** Index cache misses (lazy builds) since creation. */
  indexCacheMisses: number;
}

/** Bounded membership-history store; see module header for semantics. */
export interface MembershipHistory {
  /**
   * Record one scan of present owner ids; returns its sequence
   * number. Duplicate ids in one scan count once.
   */
  observeScan(ownerIds: readonly string[]): number;
  /**
   * Was `ownerId` present at scan `seq` (default: latest)?
   * "yes" is fingerprint membership (FP ~1e-5), "absent" is a
   * retained negative, "evicted" means the chunk aged out,
   * "no_data" means seq is at/before the horizon or unknown.
   */
  query(ownerId: string, seq?: number): MembershipAnswer;
  /** Convenience: query at `lag` scans before the latest scan. */
  seenWithinLag(ownerId: string, lag: number): MembershipAnswer;
  /** Oldest retained scan sequence; recycle ids only past this horizon. */
  horizonSeq(): number;
  /** Latest scan sequence (-1 before any scan). */
  latestSeq(): number;
  /** State sizes for scale/memory measurement. */
  stats(): MembershipHistoryStats;
}

/**
 * Measured id-recycle model (CNH-36, tenure keep 0.9): probability a
 * recycled id reads its predecessor's history at lag 100. Use these
 * duty-cycle-corrected values; the earlier 0.003-0.020 documentation
 * band under-predicted the bracket arm and is superseded.
 */
export const MEMBERSHIP_HISTORY_RECYCLE_MODEL = {
  /** yes@lag100, eval arm q=0.25 gap 10-250, n=214,331. */
  yesAtLag100Eval: 0.0511,
  /** yes@lag100, bracket arm q=0.50 gap 10-60, n=429,457. */
  yesAtLag100Bracket: 0.063,
  /** yes after horizon, sensitivity arm gap 140-250 (clean). */
  yesAfterHorizon: 9.3e-6,
  /** Absent-owner fingerprint FP range across CNH arms. */
  absentFpRange: [6.5e-6, 1.25e-5] as const,
  /** Retained window in scans, lab geometry. */
  windowScans: 111,
  /** Encoded bytes per owner, eval arm. */
  bytesPerOwner: 2.3245,
} as const;

const OVERHEAD = 32;
const DEFAULT_BUDGET = 7_549_747; // floor(0.90 * 8 MiB)
const DEFAULT_DELTA_CAP = (8 * 1024 * 1024) / 4;

/** h64: acc = acc*131 + byte (mod 2^64), the lab owner hash. */
function hashOwner(ownerId: string): bigint {
  let acc = 0n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < ownerId.length; i++) {
    // UTF-16 code units, matching the SDK's other storage hashes.
    acc = (acc * 131n + BigInt(ownerId.charCodeAt(i))) & mask;
  }
  return acc;
}

function fingerprintOf(hash: bigint, depth: number, bits: number): number {
  return Number((hash >> BigInt(depth)) & ((1n << BigInt(bits)) - 1n));
}

/** Elias-Fano encode sorted unique vals in [0, 2^bits). Lab-exact layout. */
function efEncode(vals: readonly number[], bits: number): Uint8Array {
  const n = vals.length;
  if (n === 0) return new Uint8Array(0);
  const l = Math.max(0, bits - Math.floor(Math.log2(n)) - 1);
  const nbits = n * l + n + (1 << (bits - l));
  let acc = 0n;
  const mask = (1n << BigInt(l)) - 1n;
  for (let i = 0; i < n; i++) {
    const v = vals[i] as number;
    acc |= (BigInt(v) & mask) << BigInt(i * l);
    acc |= 1n << BigInt(n * l + (v >> l) + i);
  }
  const out = new Uint8Array(Math.ceil(nbits / 8));
  for (let i = 0; i < out.length; i++) {
    out[i] = Number(acc & 0xffn);
    acc >>= 8n;
  }
  return out;
}

interface ChunkIndex {
  /** Prefix popcounts over 32-bit words of the EF high bitmap. */
  prefix: Uint32Array;
  /** High bitmap words. */
  words: Uint32Array;
  /** Low-bits width l. */
  l: number;
  /** Value count n. */
  n: number;
}

function buildIndex(bytes: Uint8Array, bits: number, n: number): ChunkIndex {
  const l = n === 0 ? bits : Math.max(0, bits - Math.floor(Math.log2(n)) - 1);
  const highBitOffset = n * l;
  const highBits = n + (1 << (bits - l));
  const words = new Uint32Array(Math.ceil(highBits / 32));
  for (let i = 0; i < highBits; i++) {
    const bit = highBitOffset + i;
    if ((bytes[bit >> 3] as number) & (1 << (bit & 7))) {
      words[i >> 5] = (words[i >> 5] as number) | (1 << (i & 31));
    }
  }
  const prefix = new Uint32Array(words.length + 1);
  for (let i = 0; i < words.length; i++) {
    let w = words[i] as number;
    let c = 0;
    while (w) { w &= w - 1; c++; }
    prefix[i + 1] = (prefix[i] as number) + c;
  }
  return { prefix, words, l, n };
}

/** Position of the k-th set bit (0-based) via rank-prefix select. */
function selectBit(index: ChunkIndex, k: number): number {
  let lo = 0;
  let hi = index.words.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((index.prefix[mid + 1] as number) <= k) lo = mid + 1;
    else hi = mid;
  }
  let remaining = k - (index.prefix[lo] as number);
  let w = index.words[lo] as number;
  for (let bit = 0; bit < 32; bit++) {
    if (w & (1 << bit)) {
      if (remaining === 0) return lo * 32 + bit;
      remaining--;
    }
  }
  return -1;
}

function lowOf(bytes: Uint8Array, index: ChunkIndex, k: number): number {
  if (index.l === 0) return 0;
  let v = 0;
  const base = k * index.l;
  for (let i = 0; i < index.l; i++) {
    const bit = base + i;
    if ((bytes[bit >> 3] as number) & (1 << (bit & 7))) v |= 1 << i;
  }
  return v;
}

/** Exact EF membership via rank-prefix select + binary search on k. */
function efContains(bytes: Uint8Array, index: ChunkIndex, value: number): boolean {
  const { n, l } = index;
  if (n === 0) return false;
  const highOf = (k: number): number => selectBit(index, k) - k;
  const targetHigh = value >> l;
  let lo = 0;
  let hi = n - 1;
  let first = n;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (highOf(mid) >= targetHigh) { first = mid; hi = mid - 1; }
    else lo = mid + 1;
  }
  for (let k = first; k < n && highOf(k) === targetHigh; k++) {
    if (((targetHigh << l) | lowOf(bytes, index, k)) === value) return true;
  }
  return false;
}

interface Chunk {
  bytes: Uint8Array;
  n: number;
  accountedBytes: number;
  lastRefSeq: number;
}

interface Chain {
  entries: Array<{ seq: number; chunkKey: string | null }>;
  head: number;
}

/**
 * Create a bounded membership-history store. Signal only; see the
 * module header for the recycle/epoch host contract.
 */
export function createMembershipHistory(options: MembershipHistoryOptions = {}): MembershipHistory {
  const budget = Math.max(1024, Math.floor(options.budgetBytes ?? DEFAULT_BUDGET) || DEFAULT_BUDGET);
  const deltaCap = Math.max(1024, Math.floor(options.deltaCapBytes ?? DEFAULT_DELTA_CAP) || DEFAULT_DELTA_CAP);
  const leafSize = Math.max(8, Math.floor(options.leafSize ?? 192) || 192);
  const bits = Math.min(30, Math.max(8, Math.floor(options.fingerprintBits ?? 24) || 24));
  const indexCacheCap = Math.max(0, Math.floor(options.indexCacheChunks ?? 1000) || 0);

  const chunks = new Map<string, Chunk>();
  const refBuckets = new Map<number, Set<string>>();
  const chains = new Map<string, Chain>();
  const deltas = new Map<string, { seq: number; bid: string; bytes: number }>();
  const indexCache = new Map<string, ChunkIndex>();
  let chunkBytes = 0;
  let deltaBytes = 0;
  let seq = -1;
  let horizon = -1;
  let prevManifest = new Map<string, string>();
  let cacheHits = 0;
  let cacheMisses = 0;

  const storeBytes = (): number => chunkBytes + deltaBytes;
  const packedLeaf = (bid: string): number => 1 + Math.ceil(bid.length / 8);
  const deltaStoreBytes = (bid: string): number => 32 + 4 + packedLeaf(bid) + OVERHEAD;
  const chunkKeyOf = (bytes: Uint8Array): string => {
    let s = "";
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i] as number);
    return s;
  };

  function partition(hashes: bigint[]): Map<string, bigint[]> {
    let groups = new Map<string, bigint[]>([["", hashes]]);
    for (;;) {
      const next = new Map<string, bigint[]>();
      let split = false;
      for (const [bid, mem] of groups) {
        if (mem.length > leafSize && bid.length < 29) {
          split = true;
          const d = BigInt(bid.length);
          for (const h of mem) {
            const key = bid + String(Number((h >> d) & 1n));
            const arr = next.get(key);
            if (arr) arr.push(h);
            else next.set(key, [h]);
          }
        } else {
          next.set(bid, mem);
        }
      }
      groups = next;
      if (!split) return groups;
    }
  }

  function evict(): void {
    while (storeBytes() > budget || deltaBytes > deltaCap) {
      horizon++;
      const h = horizon;
      for (const [key, delta] of [...deltas]) {
        if (delta.seq > h) break;
        deltas.delete(key);
        deltaBytes -= delta.bytes;
        const chain = chains.get(delta.bid);
        if (chain) {
          chain.head++;
          if (chain.head >= chain.entries.length) chains.delete(delta.bid);
          else if (chain.head > 64 && chain.head * 2 >= chain.entries.length) {
            chain.entries.splice(0, chain.head);
            chain.head = 0;
          }
        }
      }
      const bucket = refBuckets.get(h);
      if (bucket) {
        refBuckets.delete(h);
        for (const key of bucket) {
          const chunk = chunks.get(key);
          if (chunk && chunk.lastRefSeq === h) {
            chunks.delete(key);
            chunkBytes -= chunk.accountedBytes;
            indexCache.delete(key);
          }
        }
      }
      if (h >= seq) break;
    }
  }

  function observeScan(ownerIds: readonly string[]): number {
    const hashes = [...new Set(ownerIds.filter((id) => typeof id === "string" && id.length > 0))].map(hashOwner);
    seq++;
    const part = partition(hashes);
    const manifest = new Map<string, string>();
    for (const [bid, mem] of part) {
      const vals = [...new Set(mem.map((h) => fingerprintOf(h, bid.length, bits)))].sort((a, b) => a - b);
      const enc = efEncode(vals, bits);
      const key = chunkKeyOf(enc) + "#" + vals.length;
      manifest.set(bid, key);
      const existing = chunks.get(key);
      if (existing) {
        if (existing.lastRefSeq !== seq) {
          refBuckets.get(existing.lastRefSeq)?.delete(key);
          let bucket = refBuckets.get(seq);
          if (!bucket) { bucket = new Set(); refBuckets.set(seq, bucket); }
          bucket.add(key);
          existing.lastRefSeq = seq;
        }
      } else {
        const accounted = enc.length + OVERHEAD;
        chunks.set(key, { bytes: enc, n: vals.length, accountedBytes: accounted, lastRefSeq: seq });
        let bucket = refBuckets.get(seq);
        if (!bucket) { bucket = new Set(); refBuckets.set(seq, bucket); }
        bucket.add(key);
        chunkBytes += accounted;
      }
    }
    const delta: Array<{ bid: string; chunkKey: string | null }> = [];
    for (const [bid, key] of manifest) {
      if (prevManifest.get(bid) !== key) delta.push({ bid, chunkKey: key });
    }
    for (const bid of prevManifest.keys()) {
      if (manifest.has(bid)) continue;
      let covered = false;
      for (const b2 of manifest.keys()) {
        if (b2.startsWith(bid) || bid.startsWith(b2)) { covered = true; break; }
      }
      if (!covered) delta.push({ bid, chunkKey: null });
    }
    for (const { bid, chunkKey } of delta) {
      let chain = chains.get(bid);
      if (!chain) { chain = { entries: [], head: 0 }; chains.set(bid, chain); }
      chain.entries.push({ seq, chunkKey });
      const nb = deltaStoreBytes(bid);
      deltas.set(seq + "\n" + bid, { seq, bid, bytes: nb });
      deltaBytes += nb;
    }
    prevManifest = manifest;
    evict();
    return seq;
  }

  function indexFor(key: string, chunk: Chunk): ChunkIndex {
    const cached = indexCache.get(key);
    if (cached) {
      cacheHits++;
      indexCache.delete(key);
      indexCache.set(key, cached);
      return cached;
    }
    cacheMisses++;
    const index = buildIndex(chunk.bytes, bits, chunk.n);
    if (indexCacheCap > 0) {
      indexCache.set(key, index);
      while (indexCache.size > indexCacheCap) {
        const oldest = indexCache.keys().next().value as string;
        indexCache.delete(oldest);
      }
    }
    return index;
  }

  function query(ownerId: string, atSeq?: number): MembershipAnswer {
    const s = atSeq ?? seq;
    if (s <= horizon || s < 0) return "no_data";
    const hash = hashOwner(ownerId);
    let bitsStr = "";
    for (let d = 0; d < 29; d++) bitsStr += String(Number((hash >> BigInt(d)) & 1n));
    let best: { seq: number; depth: number; bid: string; chunkKey: string | null } | null = null;
    for (let i = 0; i < 30; i++) {
      const bid = bitsStr.slice(0, i);
      const chain = chains.get(bid);
      if (!chain) continue;
      let lo = chain.head;
      let hi = chain.entries.length - 1;
      let found = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if ((chain.entries[mid] as { seq: number }).seq <= s) { found = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      if (found < 0) continue;
      const entry = chain.entries[found] as { seq: number; chunkKey: string | null };
      if (!best || entry.seq > best.seq || (entry.seq === best.seq && bid.length > best.depth)) {
        best = { seq: entry.seq, depth: bid.length, bid, chunkKey: entry.chunkKey };
      }
    }
    if (!best) return "no_data";
    if (best.chunkKey === null) return "absent";
    const chunk = chunks.get(best.chunkKey);
    if (!chunk) return "evicted";
    const fp = fingerprintOf(hash, best.bid.length, bits);
    return efContains(chunk.bytes, indexFor(best.chunkKey, chunk), fp) ? "yes" : "absent";
  }

  return {
    observeScan,
    query,
    seenWithinLag(ownerId: string, lag: number): MembershipAnswer {
      return query(ownerId, seq - Math.max(0, Math.floor(lag) || 0));
    },
    horizonSeq: () => horizon,
    latestSeq: () => seq,
    stats: (): MembershipHistoryStats => ({
      seq,
      horizonSeq: horizon,
      windowScans: seq - horizon,
      storeBytes: storeBytes(),
      budgetBytes: budget,
      chunks: chunks.size,
      deltaBytes,
      indexCacheSize: indexCache.size,
      indexCacheHits: cacheHits,
      indexCacheMisses: cacheMisses,
    }),
  };
}
