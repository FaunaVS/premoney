import type { Ownership, Triangulation } from "./types.ts";

/**
 * What the founder actually asks next: at this valuation, how much of the
 * company does the round cost? A priced round at pre-money P that raises R
 * gives the new investors R / (P + R) of the post-money company. The low end
 * of the valuation range is the most expensive end for the founder.
 *
 * A $0 pre-money means a method found no value to price the round against (the
 * figures are floored at zero), so that end has no share. Reading it as "the
 * investors take 100%" would present a floor as a term.
 */
export function ownership(roundSizeUsd: number | undefined, t: Triangulation): Ownership | null {
  if (roundSizeUsd === undefined || !(Number.isFinite(roundSizeUsd) && roundSizeUsd > 0)) return null;
  if (t.medianUsd === null || t.lowUsd === null || t.highUsd === null) return null;
  if (t.highUsd <= 0) return null;
  const share = (pre: number) => (pre > 0 ? round4(roundSizeUsd / (pre + roundSizeUsd)) : null);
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
