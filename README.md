<p align="center">
  <img src="logo.svg" alt="antiRea logo" width="104">
</p>

<h1 align="center">antiRea</h1>

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-dankezo-antirea-070b507c/badge.svg)](https://www.tensorblock.co/mcp/servers/github-dankezo-antirea-070b507c)

<p align="center">
  <strong>Build it. Ship it. Keep it yours.</strong>
</p>

<p align="center">
  antiRea is a server-side TypeScript library that meters dataset access
  per identity and flags coordinated bot abuse - bulk extraction crews,
  scheduler-driven herds, seat squatting. Advisory only: it flags, you decide.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://www.npmjs.com/package/@dannyphan190/anti-rea"><img src="https://img.shields.io/npm/v/@dannyphan190/anti-rea.svg" alt="npm version"></a>
  <a href="https://github.com/dankezo/antiRea/actions/workflows/ci.yml"><img src="https://github.com/dankezo/antiRea/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="tests/"><img src="https://img.shields.io/badge/tests-2158%20total-informational" alt="tests: 2158 total"></a>
</p>

<p align="center">
  <a href="https://antirea.dannyphan.me">Website</a> -
  <a href="docs/THREAT_MODEL_REA.md">Threat model</a> -
  <a href="docs/LIMITATIONS.md">Limitations</a> -
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  English - <a href="README.vi.md">Tiếng Việt</a> - <a href="README.zh.md">中文</a> - <a href="README.es.md">Español</a>
</p>

---

## The problem, in 30 seconds

Cloning tools can watch your app's pages, bundles and traffic, then
rebuild what they saw. You cannot hide code a browser has already
received - so antiRea defends the other side: the data itself.

**Unprotected.** Anyone with an account can take your data home.
In our tests, one account walked away with the entire 10,000-record
dataset in under 200 requests. Quietly. Nothing unusual in the logs.

**Protected.** Real users notice nothing.
Each identity can only ever receive a capped slice - 20% of the
dataset in our test setup - so copying stops being an export and
becomes an identity problem.
Split the work across many accounts, and the herd detector flags
the coordination.

- The run that took everything with 1 account was **stopped at 5%**.
- A scripted crew that insisted on finishing needed **25 identities
  and about 19 minutes** - and was flagged on the way.

> Unprotected, your data leaves whole, free and invisible.
> Protected, it leaves in slices, at a cost, and on the record.

Full numbers: [Measured results](#does-it-work-measured-results).

## Install

```bash
npm install @dannyphan190/anti-rea
```

Node.js 20+. Zero runtime dependencies.
Also available via [GitHub Release](https://github.com/dankezo/antiRea/releases).

## Quick start

Request quotas cap speed. A record budget caps how much of the
dataset one identity can ever receive, however politely it asks.

```ts
import { createRecordBudget, createHerdDetector } from "@dannyphan190/anti-rea";

// One identity receives at most 2,000 distinct records per day.
const budget = createRecordBudget({ maxDistinctPerWindow: 2_000 });
const herd = createHerdDetector({
  onFlag: snap => { /* snap.band: "budget_cut_supported" | "graduated_only" */ },
});

// Check before the handler runs:
if (!budget.check("account:123", 1).allowed) { /* return 429 */ }

// Then record what the response actually served:
budget.consume("account:123", recordIdsServed);
herd.observe({ type: "list", identity: "account:123", ip: serverSeenIp, recordIds: recordIdsServed });
```

Use the same identity string (`account:<id>`) in both, and a herd
flag can feed straight into a budget cut via `applyHerdLadder()`.

## What's inside

Five groups. Start at the top; each layer is independent.

| Group | What it does, in plain words | Main pieces | Honest limit |
|---|---|---|---|
| **Meter** | Caps how much data any one identity can ever receive, and how fast | Record budget (`createRecordBudget`), quota and pagination guard (`createQuotaGuard`), priced exports (`createExportGuard`), session cursors (`mintCursor` / `verifyCursor`), flow scoring (`createFlowScorer`) | Attackers can rotate identities - pair with real signup cost on your side |
| **Surface** | Controls WHAT may cross the boundary: fields a response never declared (the password hash in a profile payload) and fields a request was never offered (the `role` in a profile update) | Field guard, both directions (`createSurfaceGuard`) - built-in sensitive/privileged denylists plus per-route schema allowlists; advisory by default, strip or block only when the host says so | Sees field names, not values or ownership - a declared field filled with someone else's data is still your authorization logic's job |
| **Ownership** | Spots one identity sweeping through other people's objects (the BOLA/IDOR walk - sequential ids, random ids, or a slow spread over hours) and reports it with evidence | Ownership probe (`createOwnershipProbe`) - per-identity distinct-owner ratio over rolling windows (1 h by default, add 6 h for slow sweeps), public routes exempt, incremental state with O(1) verdict reads; advisory only | A flag is a shape, not proof - authorization stays your job, and a sweep under the floors or concentrated on few owners is out of reach |
| **Watch** | Spots coordination: many identities quietly tiling your dataset, probing decoys, or crowding a room | Herd detector (`createHerdDetector` + `applyHerdLadder`), phase signals (`createHerdPhaseSignal`, `createActivityPhaseSignal`), room guard (`createRoomGuard`), canary traps and decoys (`handleCanaryTrapRequest`, `createCanaryMaze`, `createDecoyMirage`), automation telemetry (`detectAutomationSignals`), source-map hygiene (`verify-build.py` / `run-audit.cjs`), volume-rank rule (`applyVolumeRankRule`), empirical-mix calibration (`selectEmpMixThreshold`), session-timing features (`computeHoldTypeFeatures` / `createHoldTypeScorer`), early-minimal occupancy signal (`createOccupancyEarlyMinimalSignal`) | Detection is not enforcement - low-tiling herds get a graduated response, and one adaptive herd was flagged yet still finished |
| **Prove** | Pins down what a verdict means: which config produced it, who actually signed, what may ground a consequence | Config provenance (`createConfigProvenance`), Web Bot Auth verification (`createWebBotAuthVerifier`), step-up proofs (`issueStepUpProof`, `createStepUpProofVerifier`), step-up consequence shaping (`createStepUp402Responder`), evidence roles (`evidentiaryRoleOf`, `auditEvidencePack`, `decorateSignalResult`) | A verified signature is identity, not authorization - your auth checks stay exactly as they are |
| **Trace** | Optional client-side aids for leaks and replay | Context-bound envelopes (`encryptPayload` / `decryptPayload`, `createInMemoryReplayGuard`), forensic watermark (`mountForensicWatermark`), preference declaration log (`createDeclarationLog`) | Traceability, not access control - overlays can be cropped, and the browser holds its own context |

**Recommended order:** quota guard first (see below), then the
record budget, then herd detection.

## Does it work? Measured results

**Method, in short.** We test against **Ledgerly**, a synthetic SaaS
holding 10,000 records behind 120 accounts, run twice: unprotected,
and the same app with antiRea wired in. Attack runs are driven by
REA 6.8.0 (`rea-agents`) and by general-purpose agents following the
standard clone workflow; polite-user runs measure the cost to
legitimate traffic. An independent benchmark was published in
[issue #1](https://github.com/dankezo/antiRea/issues/1) - most claims
held up, and the gaps it found are fixed and in the changelog.
Full method and per-layer table: [docs/EVIDENCE.md](docs/EVIDENCE.md).

| Layer | Headline result |
|---|---|
| No protection (baseline) | The full 10,000-record dataset leaves in **160-193 requests** |
| Record budget | One identity is capped at exactly **20%** of the dataset |
| Herd detector + CUSUM evidence | REA-style identity rotation stopped at **5%**; an adaptive crew needed **25 identities and ~19 minutes** |
| Declared cohort ceiling | The cohort union stopped at exactly **600 records**, zero served past the cap |
| Legitimate users | Declared team **1,200/1,200 with zero friction**; polite users zero consequences |
| Action budget (lab) | Feature-abuse herd completed **16/80 operations (20%)**; ordinary users **48/48**, zero consequences |
| Advisory signals (lab) | Five slow-shape signals: **0-1.67%** false flags on legitimate traffic - per-signal numbers in the full table |

**What this adds up to.** The casual one-shot clone is gone. Bulk
extraction becomes an identity problem: every extra slice costs
another account and more visibility. It does not stop a determined,
well-resourced rebuilder - and the real price of an identity
(signup friction, verified accounts, payment) is set by you, which
is why budgets are per identity and herd flags distinguish "cut
the budget" from "step up scrutiny".

## Also speaks MCP

antiRea ships an official MCP server for AI agents:
[`@dannyphan190/anti-rea-mcp`](https://www.npmjs.com/package/@dannyphan190/anti-rea-mcp)
([source](https://github.com/dankezo/anti-rea-mcp)), built on the
official `@modelcontextprotocol/sdk`, speaking MCP over stdio.

It exposes the library's eight advisory signal kinds as six tools -
`list_signals`, `create_signal`, `observe`, `observe_reference`,
`evaluate`, `close_signal` - so an agent can open a signal session,
feed it events and read the verdict.

```json
{
  "mcpServers": {
    "anti-rea": {
      "command": "npx",
      "args": ["-y", "@dannyphan190/anti-rea-mcp"]
    }
  }
}
```

It is an evaluation and demo channel. Production protection still
belongs in-process, in your own app.

## Latest release

### v3.7.0 - Wait-cursor stream guard: stateless overflow, network-bound tokens

One new opt-in module, `createWaitCursorStreamGuard`; default
behavior is verdict-identical to 3.6.0 (paired regression, 4,000
sessions, 0 diffs). For hosts serving an ordered event/record
stream per identity: concurrent reading sessions are capped
(default 8 slots, pin budget 4), presenting the pending cursor
ACKs the batch, and when session-spam would evict a reader that
already ACKed, creation instead returns a signed stateless
overflow token that takes no server slot. Overflow, slot-cursor
and resume tokens bind the server-observed network bucket (IPv4
/24, IPv6 /56) inside the HMAC, so a token leaked to another
network is rejected (lab 400/400, 0 events leaked), while
rotation inside the same /24 keeps working. Shadow by default
(bucket mismatches surface as `wouldReject` signals, delivery
continues); enforce is explicit host opt-in.

```ts
import { createWaitCursorStreamGuard } from "@dannyphan190/anti-rea";

const streams = createWaitCursorStreamGuard({
  secret: process.env.ANTIREA_SECRET as string, // >= 16 chars, server-side only
  // mode: "enforce", // default "shadow": observe first, then opt in
});

// sourceIp must be server-observed (or from an authenticated
// proxy), never a client-claimed forwarded-for header.
const open = streams.openSession(identity, sourceIp);
if (open?.kind === "overflow") {
  const poll = streams.pollOverflow(identity, open.token!, sourceIp, streamLength);
  if (!poll.rejected) send(events.slice(poll.from, poll.to), poll.pending);
} else if (open) {
  const poll = streams.pollSlot(identity, open.sessionId, open.cursor!, streamLength, sourceIp);
  if (!poll.rejected) send(events.slice(poll.from, poll.to), poll.nextCursor);
}
// After a network change: rebind only when the host authenticated
// the identity through normal auth; token possession alone is
// always rejected (streams.rebind(identity, token, ip, false) is null).
```

Limits, stated plainly: a token leaked and used inside the same
/24 still works until expiry (lab: 80 distinct events leaked) -
binding bounds cross-network replay, it does not make a leaked
token safe, and stateless tokens cannot be revoked before
expiry. Same-identity attackers are indistinguishable and
multi-identity attackers are the layer above. Tick geometry is
lab synthetic, not wall-clock anchored. The 600-session
real-host shadow gate is still unmet; nothing here is described
as blocking REA or Scrapling, and no absolute-blocking or 0%
real-user claim is made. Suite: 2,158 tests, 2,156 pass, 0 fail,
2 skipped.

### v3.6.0 - Scale port, opt-in bounded state, membership history

Default behavior is verdict-identical to 3.5.2 (paired
mega-test 4,000 sessions: 0 diffs). The herd detector,
fingerprint cohort and unified guard are indexed with
incremental eviction: 10k/50k/100k-session natural workload at
0.29/0.36/0.33 ms per session, real-human affected 0/6,200,
0/31,000, 1/62,000. Retained heap grows ~2.7 KB/session by
default (1M sessions in one instance is not claimed); the new
opt-in `maxTrackedIdentities` cap bounds it (cap 10,000 at 50k
sessions: heap 148 MB vs 263 MB, human affected unchanged),
with the stated tradeoff that an evicted identity returning
starts fresh. New opt-in, signal-only
`createMembershipHistory`: a byte-budgeted membership-history
store (Elias-Fano fingerprint leaves, ~2.32 bytes/owner,
lazy rank-prefix index) answering "was this owner present at
scan N" with a measured absent false-yes rate of 6.5e-6 to
1.25e-5 - a signal, never proof, and nothing in the guard
consults it. Recycle ids only after its horizon or epoch
them. The 600-session real-host shadow gate is still unmet;
nothing here is described as blocking REA or Scrapling.

### v3.5.0 - Unified guard and signal layer

3.5.0 ships the previously unpublished 3.4.0 verdict-bag modules
(see the changelog entry for 3.4.0, included in full here) plus a
new consequence surface and a signal layer. Everything new is
opt-in; runtime dependencies remain zero. Nothing in this release
is described as blocking REA or Scrapling, and no absolute
blocking claim is made for any attacker.

- **Unified guard (`createUnifiedGuard`, also exported as the U3
  guard):** one server-side guard that bounds how many distinct
  real records an identity without earned trust can receive
  (150 by default), with export and sequential/coverage intent
  counted against the same budget, a group budget for coordinated
  herds, and a hard block only when a session itself uses a
  canary credential issued to its identity. Mode defaults to
  `"shadow"` (observe only, no friction, no caps, no blocks);
  `"enforce"` is an explicit host opt-in and `"off"` is a no-op.
  Earned trust (7+ clean days by default) exempts budget and
  friction. A verify pass earns a finite allowance (600 distinct
  records plus refill), not an exemption.
- **Signal layer (evidence only):** sealed-evidence,
  retired-watch, placement-verify, verify-gate, decode-first,
  fingerprint-cohort and the canary-replay TOK-01 delta. These
  record and score evidence; by themselves they create no
  friction, caps or blocks (`autoBlock` is false). A tripped
  fingerprint cohort can accelerate the unified guard's group
  budget (measured herd yield 300 -> 150 in the lab cell below);
  an untripped or diverse-fingerprint group is unchanged.
- **Measured (local REALTEST range, seed 20541001, dataset 600,
  stress 10,000, unified branch in enforce mode):** requests
  single 150, herd of 10 identities 240; Playwright bot-humanlike
  and bot-rotate 150 each; stress single 150, herd of 20
  identities 300; REA 6.8.0 single 150, herd 300; legitimate
  normal/heavy/aged/shared/chapter groups 0 data loss, 0
  friction, 0 blocked in every group. These match the frozen
  pre-merge baseline cell for cell; the only improvement over
  baseline is the tripped-cohort herd cell (300 -> 150).
- **Rate bound, not lifetime bound:** budgets refill. A patient
  herd that waits out the refill reaches the full 600/600 in a
  simulated 24 hours. antiRea raises the time and identity cost
  of bulk extraction; it does not make a public dataset
  uncopyable given enough time and identities.
- **Scrapling data-plane loss stands:** a scraper that only
  needs the records below the budget, or that replays data from
  a shared store, still gets that data. Yield is bounded, served
  data is not made uncopyable.
- **Real-traffic gate not yet met:** the 600-session real-host
  shadow gate (600+ legitimate flagged sessions on a consenting
  production host) has not been run. False-positive behaviour on
  real traffic is therefore unmeasured; run `"shadow"` first and
  read the logs before enabling `"enforce"`.

2128 tests passed, none failed, 2 skipped (2130 total), plus the
static audit in `npm run check`. The MCP wrapper pin for this
release is a separate publish step.

Earlier releases: see the [Changelog](CHANGELOG.md).

## First step: the quota guard

Server-side quotas and pagination bounds, enforced per account,
API key and IP. Returns HTTP `429` with `Retry-After`, and logs
structured events for operators.

```ts
import { createExpressQuotaMiddleware } from "@dannyphan190/anti-rea";

app.use("/api/", createExpressQuotaMiddleware({
  trustedIpHeader: "cf-connecting-ip",
  tiers: {
    anonymous: { maxRequests: 30, windowMs: 60_000, maxPageSize: 25, maxPage: 5 },
    free: { maxRequests: 60, windowMs: 60_000, maxPageSize: 50, maxPage: 20 },
    pro: { maxRequests: 300, windowMs: 60_000, maxPageSize: 200, maxPage: 100 },
  },
  resolveIdentity: req => ({
    accountId: req.headers.get("x-verified-account") ?? undefined, // from your server auth
    apiKeyId: req.headers.get("x-verified-key-id") ?? undefined,
    tier: "free",
  }),
  onQuotaExceeded: event => {
    console.warn("[quota-exceeded]", event);
  },
}));
```

### Keep action traffic out of the data quota

Mount a **separate quota instance for action endpoints**
(checkout, booking, contact, account changes) instead of sharing
the data-read bucket above. The read limits stay exactly as
strict; the action path simply stops competing with catalog
browsing for the same per-IP allowance. This matters most
behind shared IPs (offices, carrier NAT, public Wi-Fi), where
many legitimate customers arrive as one IP.

```ts
app.use("/api/checkout", createExpressQuotaMiddleware({
  trustedIpHeader: "cf-connecting-ip",
  tiers: {
    anonymous: { maxRequests: 30, windowMs: 60_000 },
    free: { maxRequests: 60, windowMs: 60_000 },
    pro: { maxRequests: 300, windowMs: 60_000 },
  },
  resolveIdentity: req => ({
    accountId: req.headers.get("x-verified-account") ?? undefined,
    tier: "free",
  }),
}));
```

Measured basis (independent buyer-journey bench, 2026-11-27,
240 browser sessions, synthetic twins): on the SPA twin behind
a simulated shared NAT IP, the single shared bucket completed
17/20 buyer flows and 12/15 checkout quotes (3 blocked users,
1 checkout `429`); the split layout completed 20/20 flows and
15/15 quotes in every cell, with read protection unchanged.
The catalog twin was unaffected under both layouts. Full
numbers: [docs/evidence/independent-bench-3.3.3-2026-11-27.md](docs/evidence/independent-bench-3.3.3-2026-11-27.md).

### More patterns

- **Canary endpoints** - trap routes that log abnormal probing,
  with path canonicalization so variants cannot slip past.
  Runnable example: [examples/node-canary-server.cjs](examples/node-canary-server.cjs).
- **Signed agents** - verify Web Bot Auth (RFC 9421) signatures and
  key quota policy on a stable identity. Runnable end-to-end demo:
  [examples/web-bot-auth-verify.cjs](examples/web-bot-auth-verify.cjs).
- **Python / FastAPI** - the quota guard ported with identical
  tiers, `429` semantics and pagination bounds, held to the same
  test contract: [examples/python-fastapi](examples/python-fastapi).
- **Shared cohort ceilings and the CUSUM evidence engine** -
  transactional reservation across a whole declared cohort, with
  protected cohorts whose telemetry accrues but never draws a
  consequence: semantics in [docs/LIMITATIONS.md](docs/LIMITATIONS.md).
- **Declared-cohort union budget** - the single-process form of the
  same law: one `createRecordBudget` keyed by a host-declared cohort
  id, so identity rotation inside a declared cohort stops diluting
  the cap. Pattern with runnable verification:
  [examples/declared-cohort-budget](examples/declared-cohort-budget).
- **Watermark and envelopes** - see the Trace group above; never
  embed a person's email, IP or raw user ID in watermark pixels.

## Honest limits

- It **cannot** hide code delivered to a browser, or prevent anyone
  from inspecting what their own browser downloaded.
- It **cannot** stop a determined, well-resourced rebuilder. It
  makes bulk copying slow, costly and visible instead.
- The evidence engine's built-in tables were fitted on lab traces,
  not a real user population, and are labelled `uncalibrated: true`
  wherever they are mentioned. See the calibration pilot below.
- Client-side pieces are traceability aids, not access control.
- The unified guard bounds yield per identity and per group, and
  budgets refill over time: a patient herd reaches the full
  dataset in about 24 hours in simulation. It is a rate bound,
  not a lifetime bound, and it does not block REA, Scrapling or
  any other client absolutely.
- The unified guard defaults to `"shadow"`; `"enforce"` is opt-in.
  The 600-session real-host shadow gate has not been met yet, so
  real-traffic false positives are unmeasured. Shadow first.
- No client-side bot-blocking tricks and no prompt injections:
  they do not hold up, and they are not ethical controls.
  See [docs/REFERENCES.md](docs/REFERENCES.md).

Full list: [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Reproduce the numbers

The repo ships a Playwright harness that runs a synthetic SaaS
(**Northstar**: dashboard, customer search, lead creation, CSV
export, chart views) in baseline (`:4173`) and protected (`:4174`)
modes, across Chromium, Firefox and WebKit.

```bash
npm install
npm run build && npm run benchmark:build-sdk
python -m pip install playwright
python -m playwright install chromium firefox webkit
python benchmark/run_all.py --browsers chromium,firefox,webkit --iterations 5
```

The 3.6.0 scale numbers (paired 3.5.2 vs 3.6.0 verdict identity
at 4,000 sessions, the 10k/50k/100k ladder, heap unbounded vs
`maxTrackedIdentities` capped, and a 3-point mutation
spot-check) reproduce from this tree:

```bash
npm run build
node --expose-gc --max-old-space-size=3072 scripts/measure-360.cjs
```

The script header documents its two external inputs (the seeded
human-traffic-sim 0.7.0 population and the published 3.5.2
baseline package) and how to fetch each; the recorded run is
`docs/measure-360-results.json`. Diff counts, human-affected
counts and yields are deterministic at seed 42; wall time and
heap are machine-dependent.

Working on the repo itself: `npm run check` compiles, runs **2158
automated tests** (2156 passing, none failing, 2 skipped) and
performs static checks. Scan a public build before deploying with
`node scripts/run-audit.cjs /path/to/dist` or
`python3 scripts/verify-build.py /path/to/dist`.

## Help calibrate it

The one thing this project cannot generate for itself is real
traffic. If you run antiRea (or are evaluating it), run the CUSUM
tripwire in `mode: "observe"` - crossings are logged, nothing is
restricted - and share the **anonymised aggregate snapshots** it
emits: cohort sizes, scores, union-record counts.

No raw user data, no record contents, no identifiers. Review and
strip a snapshot before sending; if a field looks identifying,
leave it out and say so. The first real snapshot set is how the
`uncalibrated` label comes off.

Interested, or want the snapshot format first?
Email **dannyphan190@gmail.com**.

## Documentation

- [Threat model](docs/THREAT_MODEL_REA.md) - what antiRea assumes about attackers
- [Limitations](docs/LIMITATIONS.md) - what it does not do
- [Evidence](docs/EVIDENCE.md) - full measured results and method
- [Legal and privacy notes](docs/LEGAL_PRIVACY.md)
- Deep dives: [v2.9.0](docs/v2.9.0-deep-dive.md) - [v2.8.1](docs/v2.8.1-deep-dive.md) - [v2.8.0](docs/v2.8.0-deep-dive.md)
- [v2.9.1 deep dive](docs/v2.9.1-deep-dive.md)
- [v2.9.2 deep dive](docs/v2.9.2-deep-dive.md)
- [Changelog](CHANGELOG.md)

## Contributing and security

Read [CONTRIBUTING.md](.github/CONTRIBUTING.md) and
[SECURITY.md](.github/SECURITY.md) before opening a pull request
or a vulnerability report.

**Project funding:** [Support the maintainer](https://ko-fi.com/dankezo)
(optional; never necessary to use).

<p>
  Featured on
  <a href="https://launchnest.io/p/antirea" target="_blank"><img src="https://launchnest.io/badge/antirea.svg?variant=featured" alt="antiRea on LaunchNest" width="160" height="40" /></a>
</p>
