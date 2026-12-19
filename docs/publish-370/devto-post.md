Title: A leaked stream token from another network should not work. antiRea 3.7.0 binds it to the bucket - and says where that stops
Tags: javascript, security, opensource, webdev

I maintain antiRea, a zero-dependency toolkit for metering dataset
access per identity and containing scrapers on web apps and SaaS.
Version 3.7.0 adds one opt-in module. The limits first, because they
decide whether you should use it:

- A token leaked and used inside the same network bucket (IPv4 /24,
  IPv6 /56) still works until expiry. In lab that succeeded 400/400
  and leaked 80 distinct events, exactly like a bearer token. Binding
  bounds cross-network replay; it does not make a leaked token safe,
  and stateless overflow tokens cannot be revoked before expiry.
- The 600-session real-host shadow gate is still unmet, so
  real-traffic false-positive behavior is unmeasured. Shadow mode is
  the default; enforce is explicit opt-in.
- No absolute-blocking claim, no 0% real-user claim. Nothing here
  claims to block REA or Scrapling, and the Scrapling data-plane loss
  is documented in Limitations. REALTEST with REA itself was not run
  for this release.

The problem the module solves: a host serving an ordered event or
record stream per identity has to cap concurrent reading sessions,
or one identity opens sessions until server state is the attack.
But a naive cap lets session-spam evict the legit reader, and the
obvious fix - pin every session that ACKs progress - lets an
attacker ACK one batch per session and pin every slot.

`createWaitCursorStreamGuard` (opt-in, shadow by default) threads
that needle. Slot cap 8 and pin budget 4 by default; presenting the
pending cursor is the ACK that advances the high-water mark, so a
client cannot skip ahead of what it acknowledged. ACKed readers pin
within the budget, newborn sessions are briefly protected, and when
the cap is full and the next eviction victim would be an
ACKed-but-unpinned reader, creation returns a signed stateless
overflow token instead of taking a server slot or evicting anyone.
The host owns the event store: polls return an authorized [from, to)
range and the host slices its own stream.

Overflow, slot-cursor and resume tokens bind the server-observed
source bucket inside the HMAC, with route class and epoch.
IPv4-mapped IPv6 is normalized (dotted and hex forms, zone ids
stripped) so dual-stack clients do not silently fall into an
"unknown" bucket, and in enforce mode an unparseable source address
fails closed. Recovery after a genuine bucket change goes through
`rebind`, which requires the host to have authenticated the identity
through its normal auth - token-only rebind always returns null. If
your host cannot require auth for rebind, that guarantee does not
transfer, and if your bucket comes from a client-claimed
forwarded-for header, the binding is meaningless. Both are stated in
the docs, not buried.

Measured in lab, from the repo tests:

- Cross-/24 leaked token: 400/400 blocked, 0 events leaked, legit
  reader unaffected. The paired unbound bearer token leaked 80
  distinct events.
- Authenticated rebind: 20/20 recovered, 0 lost. Token-only rebind:
  20/20 rejected. Same-/24 rotation: 20/20.
- Legit overflow reader completed during 100 ACK-all refill attempts
  (dup 0, resume 0); burst creation 20/20 immediate; old-token replay
  capped at one batch per presentation (lab max 10 events); server
  state capped and unchanged under 100,000 spam creations.
- Suite: 2,158 tests, 2,156 pass, 0 fail, 2 skipped. Paired
  regression vs published 3.6.0: 4,000 sessions, diffs=0. Release
  gate on the local range: 17/17 PASS. Mutation spot-check: disabling
  the bucket-mismatch reject makes 2 tests fail, so the tests can
  actually fail.

Default behavior is otherwise verdict-identical to 3.6.0. Tick
geometry (overflow TTL, pin idle window) is lab synthetic, not yet
anchored to wall-clock traffic - run shadow first and read the
wouldReject signals before enabling enforce.

Repo: https://github.com/dankezo/antiRea
npm: @dannyphan190/anti-rea@3.7.0

If you serve ordered streams per identity: how do you cap concurrent
readers today without letting spam evict the legit one?
