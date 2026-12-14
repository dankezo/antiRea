/**
 * Secret hygiene - the C-AX03 audit fix (ADVISORY audit of the SDK's
 * own silent-degrade paths, 2026-12-01; RESULTS-C-AX03-STEP0.md in
 * the research tree).
 *
 * THE FINDING. Four HMAC surfaces - canary-echo, cursor, cursor-v2,
 * pow-hashcash - accepted a DEGENERATE secret ("", "change-me") and
 * minted + verified normally: no throw, no warning, no log. A host
 * that deploys with a placeholder secret mints tokens anyone can
 * forge, and nothing anywhere says so. That is a silent-pass: the
 * failure mode the audit family exists to name.
 *
 * THE FIX SHIPPED HERE. `isDegenerateSecret` names the degenerate
 * set (empty, whitespace, or a known placeholder / trivially short
 * value), and the four audited surfaces accept an opt-in
 * `requireStrongSecret` flag that makes MINTING throw on a
 * degenerate secret. Verification is deliberately NOT gated: a host
 * rotating away from a bad secret must still be able to verify (and
 * reject on signature grounds) without crashing. The default stays
 * off for backward compatibility - the audit's recommendation,
 * printed in docs/lab-notes/AX-AUDIT-MAP.md, is that every new
 * deployment turn it on.
 */

const PLACEHOLDERS = new Set([
  "", "change-me", "changeme", "change_me", "secret", "password",
  "test", "default", "placeholder", "your-secret", "your_secret",
  "xxx", "todo", "none", "null",
]);

export function isDegenerateSecret(secret: string | Uint8Array): boolean {
  const text = typeof secret === "string" ? secret : new TextDecoder().decode(secret);
  const normalized = text.trim().toLowerCase();
  if (PLACEHOLDERS.has(normalized)) return true;
  // Trivially short secrets are brute-forceable regardless of value.
  return text.length < 8;
}

export function assertUsableSecret(secret: string | Uint8Array, surface: string): void {
  if (isDegenerateSecret(secret)) {
    throw new Error(
      `${surface}: degenerate secret refused (empty, placeholder, or under 8 characters). ` +
        "A token minted under this secret is forgeable by anyone; set a real server-side secret.",
    );
  }
}
