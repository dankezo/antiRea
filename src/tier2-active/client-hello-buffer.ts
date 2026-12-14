/**
 * ClientHello buffer - candidate C-JA3CB (ADVISORY method,
 * 2026-12-02; REGISTRATION-C-JA3CB-STEP0-2026-12-02.md in the
 * research tree). This is a METHOD, not a signal: it captures the
 * raw TLS ClientHello of a connection at handshake time and hands
 * it to the FIRST HTTP request on that connection, so JA3 / JA4
 * gates see the hello of the connection that actually carries the
 * request (the failure mode of log-based capture is a NAT rewrite
 * attributing one connection's hello to another).
 *
 * THE FROZEN CONSTRUCTION, translated without re-invention:
 * - key = connection (never IP, never session);
 * - the store entry is DELETED when the connection closes AND when
 *   the first request takes it (delete-after-request);
 * - `closeConnection` is the delete-on-close fix the lab record
 *   requires: the lab's known residual is the stale no-request
 *   entry (a connection that handshakes and never sends a request
 *   leaves its hello behind). Hosts that cannot observe close
 *   events should set `ttlMs`; expiry is enforced lazily on access
 *   and by `sweep()`.
 *
 * WHAT THE LAB MEASURED (synthetic TLS harness, real handshakes;
 * ADVISORY is the Step-0 ceiling for a method candidate):
 * capture 11/11, first-request keying 11/11, store clean after
 * close in 6/6 scenarios on both arms. The registered REPORT-ONLY
 * finding also ships as documented behaviour: the second request on
 * a keep-alive connection gets NO hello (expected 0/1, both arms) -
 * by construction the entry was consumed by the first request.
 * Callers that need a per-request fingerprint must cache the taken
 * hello at their own layer, keyed by the connection, for the
 * connection's lifetime.
 *
 * The buffer stores opaque hello bytes / fingerprints; parsing
 * (JA3 / JA4 derivation) is the caller's layer (see the existing
 * ja4h / tls-fingerprint modules). Server-side only.
 */

export interface ClientHelloBufferOptions {
  /** Lazy TTL for entries whose connection never closes observably
   *  and never sends a request (the stale no-request residual).
   *  Omit for no TTL (close events are then the only cleanup). */
  ttlMs?: number;
  /** Injectable clock (ms). Default Date.now. */
  now?: () => number;
}

export interface ClientHelloBuffer<T = string> {
  /** Record the ClientHello of a connection at handshake time. */
  put(connectionId: string, hello: T): void;
  /** Take the hello for the FIRST request on the connection:
   *  returns it and deletes the entry. Later requests on the same
   *  connection return undefined (documented lab finding). */
  takeForRequest(connectionId: string): T | undefined;
  /** Peek without consuming (diagnostics; do not use for gating -
   *  gating must consume so attribution stays one-shot). */
  peek(connectionId: string): T | undefined;
  /** Delete-on-close: the host calls this from its connection
   *  close handler. Returns true when an entry was removed. */
  closeConnection(connectionId: string): boolean;
  /** Remove TTL-expired entries; returns how many were removed. */
  sweep(): number;
  size(): number;
  reset(): void;
}

export function createClientHelloBuffer<T = string>(options: ClientHelloBufferOptions = {}): ClientHelloBuffer<T> {
  const now = options.now ?? (() => Date.now());
  const ttlMs = options.ttlMs;
  const store = new Map<string, { hello: T; at: number }>();

  function expired(entry: { at: number }): boolean {
    return ttlMs !== undefined && now() - entry.at > ttlMs;
  }
  function live(connectionId: string): { hello: T; at: number } | undefined {
    const entry = store.get(connectionId);
    if (!entry) return undefined;
    if (expired(entry)) {
      store.delete(connectionId);
      return undefined;
    }
    return entry;
  }

  return {
    put(connectionId, hello) {
      store.set(connectionId, { hello, at: now() });
    },
    takeForRequest(connectionId) {
      const entry = live(connectionId);
      if (!entry) return undefined;
      store.delete(connectionId);
      return entry.hello;
    },
    peek(connectionId) {
      return live(connectionId)?.hello;
    },
    closeConnection(connectionId) {
      return store.delete(connectionId);
    },
    sweep() {
      if (ttlMs === undefined) return 0;
      let removed = 0;
      for (const [id, entry] of store) {
        if (expired(entry)) {
          store.delete(id);
          removed++;
        }
      }
      return removed;
    },
    size: () => store.size,
    reset: () => store.clear(),
  };
}
