import type { Ownership, Triangulation } from "./types.ts";

/**
 * What the founder actually asks next: at this valuation, how much of the
 * company does the round cost? A priced round at pre-money P that raises R
 * gives the new investors R / (P + R) of the post-money company. The low end
 * of the valuation range is the most expensive end for the founder.
 */
export function ownership(roundSizeUsd: number | undefined, t: Triangulation): Ownership | null {
  if (roundSizeUsd === undefined || !(Number.isFinite(roundSizeUsd) && roundSizeUsd > 0)) return null;
  if (t.medianUsd === null || t.lowUsd === null || t.highUsd === null) return null;
  const share = (pre: number) => round4(roundSizeUsd / (pre + roundSizeUsd));
  return {
    roundSizeUsd,
    investorShareAtLow: share(t.lowUsd),
    investorShareAtMedian: share(t.medianUsd),
    investorShareAtHigh: share(t.highUsd),
    basis: "Investor share = round / (pre-money + round), as in a priced round. A post-money SAFE converts at its cap the same way; pro rata rights, option pool top-ups and later rounds are not included.",
  };
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
