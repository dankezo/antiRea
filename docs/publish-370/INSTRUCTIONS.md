# Publish 3.7.0 - remaining steps for parent (Danny Chrome, Continue with Google first, close tabs after)

Nothing in this pack is published yet. Order matters: npm and the
GitHub push first (the GitHub Release triggers the JSR CI publish),
then verify JSR, then DEV.to, Peerlist, Agensi. Do not announce a
channel before its registry/page actually shows 3.7.0.

Preconditions (not done by this prep): main pushed with the 3.7.0
tree, npm publish submitted and the registry verified to show
@dannyphan190/anti-rea@3.7.0, landing verified to show 3.7.0.

1. **GitHub Release** - github.com/dankezo/antiRea/releases/new
   Tag `v3.7.0` on main, title and body exactly from
   `github-release-v3.7.0.md` in this folder (skip the Tag/Title
   header lines). Publish release. This triggers publish-jsr.yml.
2. **Verify JSR** - jsr.io/@dannyphan190/anti-rea should show 3.7.0
   after CI; check score/docs percentage. If CI fails, read the
   Actions log before retrying anything.
3. **DEV.to** - new post, title/tags/body exactly from
   `devto-post.md`. Publish.
4. **Peerlist** - project update for antiRea, body exactly from
   `peerlist-update.md` (kept under 480 characters).
5. **Agensi** - upload `antiRea-3.7.0-agensi-bundled.zip` from the
   candidate tree root as the new bundled version (SKILL.md +
   README.md + LICENSE at root, compiled lib/ including
   lib/tier2-active/wait-cursor.js, self-contained, no external
   install step, no external links in the listing text).

Claims discipline for every channel, unchanged from 3.6.0: limits
first (same-/24 leaked token works until expiry, 600-session
real-host shadow gate unmet, shadow default and enforce opt-in), no
absolute-blocking or 0% real-user claims, numbers only as measured
(2,156 tests pass, paired 4,000 sessions diffs=0, gate 17/17,
cross-/24 leak 400/400 blocked).
