/**
 * Stealth surface audit - candidate C-STEALTH01-R2 (ADVISORY,
 * 2026-12-02; REGISTRATION-C-STEALTH01-R2-STEP0-2026-12-02.md in the
 * research tree). Client-side audit utility, optional.
 *
 * WHAT IT IS. Stealth plugins patch browser APIs to hide automation
 * (the dissected puppeteer-extra-plugin-stealth line). A patch
 * leaves different traces at different depths, so the audit reads
 * THREE layers of a function-valued API surface:
 * - descriptor layer: where the property lives and how its
 *   descriptor is shaped (own property on the instance vs the
 *   prototype's native slot, writability / configurability);
 * - value layer: what the API returns / holds (e.g. a webdriver
 *   flag's value);
 * - toString layer: whether Function.prototype.toString still
 *   reports "[native code]" for the function - the layer a stealth
 *   patch must forge separately, and the one that separated the
 *   patched class in the lab.
 * Plus a TRAP: a probe object whose property reads are recorded -
 * automation that enumerates the surface trips it, an honest page
 * does not.
 *
 * WHAT THE LAB MEASURED (synthetic corpus: 16 API records x 3 layers
 * + 4 trap vectors; classes U = unpatched automation, S = stealth-
 * patched, H = honest browser, R = reference): the descriptor and
 * value layers separated U from {S, H} (value on >= 3/4 of APIs,
 * the corrected R2 gate), the toString layer separated S from H on
 * 4/4 APIs, the trap fired exactly on U and S and stayed silent on
 * H and R, and FP on H was 0. ADVISORY is the Step-0 ceiling: the
 * corpus is synthetic - this audit has never been run against a
 * real browser population, and no claim here extends to one.
 *
 * The audit is a host-side diagnostic for the host's OWN pages (is
 * this session's surface patched?) - one weak signal, advisory
 * only, never a sole gate.
 */

export interface SurfaceTarget {
  /** Display name, e.g. "navigator.webdriver" or "Document.prototype.querySelector". */
  name: string;
  /** The object holding the property. */
  owner: object;
  /** The property key. */
  key: string;
  /** Where the property natively lives: "prototype" (default) or
   *  "instance". An own property where a prototype slot is expected
   *  is a descriptor-layer trace. */
  nativeHome?: "prototype" | "instance";
}

export interface SurfaceAuditRow {
  name: string;
  descriptor: {
    found: boolean;
    /** "prototype" | "own" | "missing" - where the descriptor sits
     *  relative to the supplied owner. */
    location: "prototype" | "own" | "missing";
    nativeLike: boolean;
  };
  value: { type: string; webdriverFlag?: boolean };
  toString: { nativeLike: boolean; text: string };
  /** Layer summary: true where the surface looks UNPATCHED-native. */
  nativeLayers: { descriptor: boolean; value: boolean; toString: boolean };
}

const NATIVE_TOSTRING = /\{\s*\[native code\]\s*\}/;

export function auditSurfaceTarget(target: SurfaceTarget): SurfaceAuditRow {
  const { owner, key } = target;
  const hasOwn = Object.prototype.hasOwnProperty.call(owner, key);
  const desc = Object.getOwnPropertyDescriptor(owner, key)
    ?? (Object.getPrototypeOf(owner) ? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(owner), key) : undefined);
  const onProto = !hasOwn && desc !== undefined;
  const location: SurfaceAuditRow["descriptor"]["location"] = desc === undefined ? "missing" : hasOwn ? "own" : "prototype";
  const expectProto = (target.nativeHome ?? "prototype") === "prototype";
  const descriptorNativeLike = desc !== undefined && (expectProto ? onProto || location === "prototype" : hasOwn);
  let value: unknown;
  try {
    value = (owner as Record<string, unknown>)[key];
  } catch {
    value = undefined;
  }
  const type = typeof value;
  let toStringText = "";
  let toStringNative = false;
  if (type === "function") {
    try {
      toStringText = Function.prototype.toString.call(value as (...args: never[]) => unknown);
      toStringNative = NATIVE_TOSTRING.test(toStringText);
    } catch {
      toStringText = "";
    }
  }
  const webdriverFlag = key === "webdriver" ? value === true : undefined;
  return {
    name: target.name,
    descriptor: { found: desc !== undefined, location, nativeLike: descriptorNativeLike },
    value: { type, webdriverFlag },
    toString: { nativeLike: toStringNative, text: toStringText.slice(0, 120) },
    nativeLayers: {
      descriptor: descriptorNativeLike,
      // Value layer: a function where a function belongs, and no
      // automation flag raised.
      value: type === "function" ? true : webdriverFlag !== true,
      toString: type === "function" ? toStringNative : true,
    },
  };
}

export function auditStealthSurface(targets: readonly SurfaceTarget[]): SurfaceAuditRow[] {
  return targets.map(auditSurfaceTarget);
}

/** The trap vector: hand this object to code that enumerates a
 *  surface; any property read is recorded. An honest page that
 *  never probes it records nothing. */
export function createSurfaceTrap(): { probe: Record<string, unknown>; reads: readonly string[] } {
  const reads: string[] = [];
  const probe = new Proxy(
    {},
    {
      get(_t, prop) {
        if (typeof prop === "string") reads.push(prop);
        return undefined;
      },
      has(_t, prop) {
        if (typeof prop === "string") reads.push(`in:${prop}`);
        return false;
      },
    },
  );
  return { probe, reads };
}
