Tag: v3.7.0
Title: antiRea 3.7.0 - wait-cursor stream guard, network-bound overflow tokens

## Limits first

- A token leaked and used inside the same network bucket (IPv4 /24,
  IPv6 /56) still works until expiry. In lab that path succeeded
  400/400 and leaked 80 distinct events, exactly like a bearer token.
  This release bounds cross-network token replay; it does not make a
  leaked token safe, and stateless overflow tokens cannot be revoked
  before expiry.
- The 600-session real-host shadow gate is still unmet, so
  real-traffic false-positive behavior is unmeasured. Shadow mode
  remains the default everywhere; enforce is explicit host opt-in.
- No absolute-blocking claim and no 0% real-user claim is made.
  Nothing here is described as blocking REA or Scrapling, and the
  Scrapling data-plane loss stands. REALTEST with REA itself was not
  run for this release.

## What changed

One new opt-in module; default behavior is otherwise
verdict-identical to 3.6.0.

- **Wait-cursor stream guard (`createWaitCursorStreamGuard`, opt-in,
  shadow by default):** for hosts serving an ordered event/record
  stream per identity. Concurrent reading sessions are capped (slot
  cap 8, pin budget 4 by default); presenting the pending cursor is
  the ACK that advances the high-water mark, so a client cannot skip
  ahead of what it acknowledged. ACKed readers pin within the budget
  and newborn sessions are briefly protected, so session-spam cannot
  evict a legit reader that is making progress. An attacker ACKing
  one batch per session cannot pin every slot either: when the cap is
  full and the next eviction victim would be an ACKed-but-unpinned
  reader, creation instead returns a signed stateless overflow token
  and takes no server slot. The host owns the event store: polls
  return an authorized [from, to) sequence range and the host slices
  its own stream. Nothing in the unified guard consults this module.
- **Network-bucket binding:** overflow, slot-cursor and resume tokens
  bind the server-observed source bucket (IPv4 /24, IPv6 /56;
  IPv4-mapped IPv6 normalized in dotted and hex forms, zone ids
  stripped) inside the HMAC, together with route class and epoch.
  Rotation inside the same /24 keeps working. Recovery after a bucket
  change goes through `rebind`, which requires the host to have
  authenticated the identity through its normal auth: token-only
  rebind always returns null. If the host cannot require auth for
  rebind, the recovery guarantee does not transfer. The bucket must
  come from a server-observed or authenticated-proxy source; trusting
  a client-claimed forwarded-for header makes the binding meaningless.
  In enforce mode an unparseable source address fails closed
  (`bucket-unknown`) instead of binding vacuously; in shadow mode
  bucket mismatches surface as `wouldReject` signals while delivery
  continues.

## Measured (lab, reproducible from the repo tests)

- Cross-/24 leaked token: **400/400 blocked**, 0 events leaked, legit
  reader unaffected. The paired unbound bearer token leaked 80
  distinct events.
- Same-/24 leaked token: 400/400 succeeded until expiry (the limit
  stated above, kept as a test so it cannot silently change).
- Authenticated rebind after a bucket change: 20/20 recovered, 0
  lost. Token-only rebind: 20/20 rejected. Same-/24 rotation: 20/20.
- Legit overflow reader completed during 100 ACK-all refill attempts
  (dup 0, resume 0); burst creation 20/20 immediate; replay of an old
  token replays at most one batch per presentation (lab max 10
  events); server state stayed capped and unchanged under 100,000
  spam creations.
- Suite: 2,158 tests / **2,156 pass** / 0 fail / 2 skipped (delta vs
  3.6.0 is exactly the 15 new wait-cursor tests), plus the static
  audit in `npm run check`. Mutation spot-check: disabling the
  bucket-mismatch reject makes 2 tests fail.
- Paired regression vs published 3.6.0: **4,000 sessions, diffs=0**.
- Release gate on the local range: **17/17 PASS**.

Tick geometry (overflow TTL, pin idle window) is lab synthetic and
not yet anchored to wall-clock traffic. Attackers sharing the legit
identity are indistinguishable, and per-identity caps do not stop
multi-identity attackers - that is the layer above. Run shadow first
and read the signals before enabling enforce.

npm: `@dannyphan190/anti-rea@3.7.0` - JSR: `@dannyphan190/anti-rea`
