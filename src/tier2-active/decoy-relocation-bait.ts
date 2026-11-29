/**
 * Relocation bait (AOS-01) - OPT-IN decoy casting, no behavior unless
 * the host calls it. There is no "on/off" switch inside this module:
 * a host that never calls it serves byte-identical pages.
 *
 * The mechanism, measured in the AOS-01 Step-0 lab (frozen
 * registration, seed 20407011, real Scrapling 0.5.1 - HTTP Fetcher
 * transport, Selector(adaptive=True) relocation at library defaults):
 * when a list page's markup is restructured (new classes, an added
 * wrapper, the container id dropped - an ordinary redesign), an
 * extraction tool that saved elements from the OLD markup relocates
 * them by structural similarity. If the page ALSO carries a "legacy
 * block" - rows rendered in the previous markup generation, carrying
 * the same record ids and names as the real rows but canary values -
 * relocation latches onto the legacy rows: their similarity to the
 * saved elements (95-99 bracket in the lab) beats the restructured
 * real rows (60-80 bracket) by a wide margin. Measured outcome: the
 * relocation latched the bait 12/12, the attacker claimed 0 real /
 * 12 decoy records, the relocation "succeeded" so its repair loop
 * never fired (0 repair iterations), and legitimate extraction with
 * current selectors was unaffected (FP 0 on all three page versions).
 *
 * What this module casts is exactly that legacy block: a pure,
 * deterministic HTML string the host embeds in its list page while
 * decoy mode is on. Only the VALUE field diverges from the real
 * record (a canary transform, so absorbed data is both poisoned and
 * recognizable); ids, names, hrefs, tag structure and classes are
 * the previous generation's shape, which is what wins the
 * similarity contest.
 *
 * Honest limits (also in docs/LIMITATIONS.md): measured ONLY against
 * Scrapling 0.5.1's HTTP Fetcher + Selector relocation on a synthetic
 * 12-record HTML list with one frozen restructuring shape. NOT
 * measured against StealthyFetcher/DynamicFetcher, against the
 * MCP/LLM operator loop (an operator can abandon relocation, read a
 * snapshot manually, or cross-check semantically), against other
 * restructuring shapes, or on a real host page. Serving a legacy
 * block that duplicates real record ids is a presentation decision
 * of the host's decoy mode; this module detects and blocks nothing.
 */

export interface RelocationBaitRecord {
  /** Record id, carried verbatim (data-pid and href) - an identity-bearing similarity carrier. */
  id: string;
  /** Record display name, carried verbatim (HTML-escaped on output). */
  name: string;
  /** The record's real numeric value (e.g. price). Never served; only its canary transform is. */
  value: number;
}

export interface RelocationBaitOptions {
  /** Class of the container element. Default "product-list" (the lab's legacy shape). */
  containerClass?: string;
  /** Class of each row element. Default "product-card". */
  rowClass?: string;
  /** Class of the name anchor. Default "p-name". */
  nameClass?: string;
  /** Class of the value span. Default "p-price". */
  valueClass?: string;
  /** Href prefix for the name anchor; the record id is appended. Default "/p/". */
  hrefBase?: string;
  /**
   * Canary transform applied to the real value. Default is the lab's
   * transform (v * 10 + 9): close enough in magnitude family to stay
   * plausible to a similarity scorer, far enough to poison and to be
   * recognizable in absorbed data.
   */
  canaryValue?: (realValue: number) => number;
}

/** The lab's frozen canary transform for relocation-bait values. */
export function relocationBaitCanaryValue(realValue: number): number {
  return realValue * 10 + 9;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Cast the legacy bait block for a list page: one row per record, in
 * the previous markup generation's shape, with canary values.
 * Deterministic: the same inputs always produce the same string.
 * Returns an empty container for an empty record list.
 */
export function castRelocationBaitBlock(
  records: readonly RelocationBaitRecord[],
  options: RelocationBaitOptions = {},
): string {
  const containerClass = options.containerClass ?? "product-list";
  const rowClass = options.rowClass ?? "product-card";
  const nameClass = options.nameClass ?? "p-name";
  const valueClass = options.valueClass ?? "p-price";
  const hrefBase = options.hrefBase ?? "/p/";
  const canary = options.canaryValue ?? relocationBaitCanaryValue;
  const rows = records
    .map((rec) => {
      const id = escapeHtml(rec.id);
      const baitValue = Math.round(canary(rec.value));
      return (
        `<div class="${escapeHtml(rowClass)}" data-pid="${id}">` +
        `<a class="${escapeHtml(nameClass)}" href="${escapeHtml(hrefBase)}${id}">${escapeHtml(rec.name)}</a>` +
        `<span class="${escapeHtml(valueClass)}">${baitValue}</span></div>`
      );
    })
    .join("");
  return `<div class="${escapeHtml(containerClass)}">${rows}</div>`;
}
