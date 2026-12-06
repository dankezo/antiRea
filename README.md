<p align="center">
  <img src="logo.svg" alt="antiRea logo" width="104">
</p>

<h1 align="center">antiRea</h1>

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
  <a href="tests/"><img src="https://img.shields.io/badge/tests-1992%20total-informational" alt="tests: 1992 total"></a>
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

### v3.3.6 - The Scrapling-defense release

The 2026-12-03 lab round against a real Scrapling attacker on the frozen bench twins, shipped: two PASS-lab mechanisms, one banked component of a KILLed candidate, herd-detector scale presets, and a cost-evidence correction. Everything new is opt-in and OFF by default; runtime dependencies remain zero; a host that enables nothing gets byte-identical behaviour to 3.3.5. No cost claim: the pooled session-cost metric quoted since 3.3.3 is retired as evidence (correction below), and the frozen gate-2 FAIL stands. Nothing here is described as blocking REA or Scrapling.

- **Decision variants (C-DECISION-CANARY, `deriveDecisionVariantTable` / `createDecisionVariantServing`):** same-id price variants served only to host-flagged identities, derived from the host's own observed decision cases - per case the cheapest single-record price change that flips a threshold-on-price outcome, inside a 30% delta cap, protected positions/ids never varied, list and detail always consistent, and the quote path always pricing true. Lab (catalog twin): decisions flipped 10/10 -> 5/10 at claimed_real 115, FP 0/18; a cross-checking attacker found 0 list/detail mismatches. Scope is PARTIAL by verdict: catalog-class threshold-on-price rules only - the SPA negative control stayed 9/10, and the attacker still collected 115 real records. Decision poisoning, not a block.
- **Cohort enforcement (C-COHORT-ENF, `createCohortEnforcement`):** the wiring that gives herd flags consequences - a group record budget keyed by herd group, per-member budget freeze at flag time, echo-window degradation past the group ceiling, frontier-provisional degradation for the rotation's next identity, and the abstention discipline as law (`graduated_only` never enrolled; overlapping bystanders spared). Lab (catalog twin, small-dataset detector scale): rotating attacker capped at 90 claimed real - exactly the single-identity outcome - against 108 with enforcement off; randomized variant 76/87/90 across seeds; legit arms 0 broken on both sides (Phase 1's KILL was triggered solely by a bench quota confound; the corrected re-run's PASS and the original KILL both stand in the record). `groupCeiling` is a required host declaration; the bench wired 3.3.3-as-wired, and the SPA app is unmeasured for this mechanism.
- **Herd scale presets (`HERD_SCALE_STANDARD` / `HERD_SCALE_SMALL_DATASET` / `herdScaleOptions`):** the detector's size-dependent configuration, named. The shipped defaults are a 10,000-record calibration and are structurally too coarse at 2,000 records (the flag floor sits above the whole mission); the small-dataset preset is the exact rescale the cohort PASS was measured under. The standard preset is exactly the shipped defaults - nothing changes for a host that passes nothing. The 4,500-record selector boundary is a judgment call between two measured points, not a third measurement.
- **Export pre-flight reservation (`createExportGuard` gains `preflightReservation`, default off):** the one banked component of the KILLed C-DISCOVERY-LEDGER - `checkRequest` reserves budget before an export is served (2x the estimate, or the whole remaining budget when no estimate exists) and rejects 429 when the hold does not fit, so one request cannot drain past the ceiling before accounting lands. Measured on the SPA twin's wiring of the same discipline: export denied 5/5 rotating calls, 0 records served, legit untouched. The rest of that candidate (anon pool, tail-only ledger, opaque ids, unified ledger, manifest) is NOT built.
- **Cost-evidence correction (C-COST-NORM, docs only):** the pooled session-cost ratio is retired as evidence - the 3.3.3 figures (1.32x / 2.20x lab, 0.836x / 1.676x installed) and the agent arm's 0.408x aggregate outcome-blind session medians, crediting sessions that failed early on a falsified surface as savings. Re-baselined: agent arm, outcome-conditioned (SPA BASE median 119,092 tokens per successful session at 2/3 success; FULL 0/3 at up to 76,849 tokens/session - cost per successful extraction not attained); script arm, requests per claimed real record (SPA 0.050 / 0.083 / 0.120, catalog 0.058 / 0.092 / 0.111 for BASE / FULL / FULL-DECOY - a real 1.6-2.4x cost layer that does not flip the mission); legit overhead ~0; rotation restores the mission at ~unchanged request cost; the cheapest attacker path remains the unguarded export. No cost PASS is awarded.

2015 tests: 2013 passed, none failed, 2 skipped. REALTEST module spot suites re-run against this build: 35/35 PASS. Scrapling bench spot cells re-run with the bench re-pinned to this build reproduce every frozen baseline exactly (FULL-DECOY 108/12 and decisions 10/10; catalog targeted 115 real, decisions 5/10, legit 0/18; cohort rotate 108 off / 90 claimed and 92 union on; SPA export denied 5/5). The REALTEST twin/agent arms were not re-run and are reported NOT RUN, not passed. The MCP wrapper pin for this release is a separate publish step.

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

Working on the repo itself: `npm run check` compiles, runs **1683
automated tests** (1681 passing, none failing, 2 skipped) and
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

**Project funding:** [Support the maintainer](https://www.paypal.com/paypalme/dannyphan190)
(optional; never necessary to use).

<p>
  Featured on
  <a href="https://launchnest.io/p/antirea" target="_blank"><img src="https://launchnest.io/badge/antirea.svg?variant=featured" alt="antiRea on LaunchNest" width="160" height="40" /></a>
</p>
