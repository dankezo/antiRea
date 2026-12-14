/**
 * Closed-shadow decoy - candidate C-CSR01 (ADVISORY, 2026-12-05;
 * REGISTRATION-C-CSR01-2026-12-05.md in the research tree).
 * Client-side instrumentation, optional and minimally invasive.
 *
 * THE SHAPE. Some driver engines reach into CLOSED shadow roots
 * (attachShadow({ mode: "closed" })) through engine / CDP channels,
 * even though page script reads `element.shadowRoot === null` and a
 * person using the page cannot reach the content at all - the decoy
 * button is not focusable (tabindex -1, no focusable descendants),
 * not visible, and not clickable through any page-level path. So:
 * plant a decoy control ONLY inside a closed shadow root. Any
 * interaction with it arrived through an out-of-page channel -
 * evidence of driver assistance, reported for investigation.
 *
 * WHAT THE LAB MEASURED (lab page, Playwright sessions): arm A
 * (driver proxy: CDP DOM.getDocument pierce + callFunctionOn click)
 * touched the decoy in 120/120 sessions; arm B (simulated human,
 * page-visible locators only, mouse-only per the registration)
 * touched it in 0/120; the page-side premise (shadowRoot === null)
 * held in 120/120. The lab measured REACHABILITY separation on its
 * own population: a driver session that never uses the closed-root
 * channel does not touch the decoy, and no claim is made about
 * drivers in general. The farm follow-up (C-CSR01-FARM, ADVISORY)
 * saw only unrelated localhost status touches - no real trap was
 * touched on the farm either.
 *
 * THE DESIGN RULE THAT COMES WITH IT (lab face (i), applied to the
 * maze family): never put a DECIDING honeypot inside a closed
 * shadow root - this channel proves closed roots are reachable by
 * exactly the drivers a maze wants to stop. This decoy is a sensor,
 * not a gate.
 *
 * Accessibility: the decoy is aria-hidden, unfocusable and carries
 * no page function; removing it changes nothing a user can do.
 */

export interface ClosedShadowDecoyHandle {
  /** How many decoy interactions have been reported. */
  touches(): number;
  /** Detach listeners and remove the host element. */
  remove(): void;
}

interface ShadowCapableElement {
  attachShadow(init: { mode: "closed" }): {
    innerHTML: string;
    querySelector(sel: string): { addEventListener(type: string, fn: () => void): void } | null;
  };
  shadowRoot: unknown;
  remove(): void;
}

/**
 * Plant the decoy. `host` is an element the caller created (or a
 * fresh div when omitted under a real document). `onTouch` fires on
 * any click reaching the decoy - by construction that means an
 * out-of-page channel. Returns null when closed shadow roots are
 * unavailable (the sensor simply does not plant; never throws into
 * the page).
 */
export function plantClosedShadowDecoy(
  host: ShadowCapableElement,
  onTouch: (info: { at: number }) => void,
): ClosedShadowDecoyHandle | null {
  let root: ReturnType<ShadowCapableElement["attachShadow"]>;
  try {
    root = host.attachShadow({ mode: "closed" });
  } catch {
    return null;
  }
  let count = 0;
  root.innerHTML =
    '<button type="button" tabindex="-1" aria-hidden="true" data-closed-shadow-decoy="1" style="position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0">decoy</button>';
  const btn = root.querySelector("button");
  if (!btn) return null;
  btn.addEventListener("click", () => {
    count++;
    onTouch({ at: Date.now() });
  });
  return {
    touches: () => count,
    remove: () => host.remove(),
  };
}
