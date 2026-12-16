import type { MethodResult, ScorecardInputs, Source } from "../types.ts";
import { fmt } from "../benchmarks.ts";

export const SCORECARD_WEIGHTS: Array<{ key: keyof ScorecardInputs; weight: number; label: string }> = [
  { key: "team", weight: 0.3, label: "Strength of the team" },
  { key: "market", weight: 0.25, label: "Size of the opportunity" },
  { key: "product", weight: 0.15, label: "Product and technology" },
  { key: "competition", weight: 0.1, label: "Competitive environment" },
  { key: "salesMarketing", weight: 0.1, label: "Marketing, sales channels, partnerships" },
  { key: "additionalInvestment", weight: 0.05, label: "Need for additional investment" },
  { key: "other", weight: 0.05, label: "Other" },
];

export interface ScorecardAnchor {
  preMoneyUsd: number;
  basis: string[];
  source: Source;
}

/**
 * Bill Payne's Scorecard: start from the average pre-money of comparable
 * companies, then adjust it by seven weighted factors, each expressed as a
 * ratio to that average. Without an anchor the method cannot run.
 */
export function scorecard(inputs: ScorecardInputs, anchor: ScorecardAnchor | null): MethodResult {
  const sources: Source[] = [
    { label: "Bill Payne, Scorecard Valuation Methodology", url: "https://billpayne.com/", asOf: "2011" },
  ];
  if (!anchor) {
    return {
      method: "scorecard",
      preMoneyUsd: null,
      basis: [],
      breakdown: {},
      sources,
      notes: ["No pre-money anchor available for this region and stage. Provide anchors.preMoneyAnchorUsd with its source, or pick a region the benchmarks cover."],
    };
  }

  const basis = [...anchor.basis];
  const breakdown: Record<string, number> = {};
  const notes: string[] = [];
  let factor = 0;
  for (const { key, weight, label } of SCORECARD_WEIGHTS) {
    const ratio = sane(inputs[key], key, notes);
    const contribution = weight * ratio;
    factor += contribution;
    breakdown[key] = Math.round(contribution * anchor.preMoneyUsd);
    basis.push(`${label}: weight ${(weight * 100).toFixed(0)}% x ratio ${ratio.toFixed(2)} = ${contribution.toFixed(3)}.`);
  }
  const preMoney = Math.max(0, Math.round(anchor.preMoneyUsd * factor));
  if (anchor.preMoneyUsd < 0) notes.push("The anchor is below zero, which means the round is larger than the benchmark post-money; floored at zero.");
  basis.push(`Weighted factor ${factor.toFixed(3)} x anchor ${fmt(anchor.preMoneyUsd)} = ${fmt(preMoney)}.`);

  return { method: "scorecard", preMoneyUsd: preMoney, basis, breakdown, sources: [anchor.source, ...sources], notes };
}

function sane(value: number, key: string, notes: string[]): number {
  if (!Number.isFinite(value) || value < 0) {
    notes.push(`Scorecard factor "${key}" missing or not a number of 0 or more, treated as average (1.0).`);
    return 1;
  }
  if (value < 0.25 || value > 2) {
    notes.push(`Scorecard factor "${key}" was ${value}; ratios outside 0.5 to 1.5 are rare in practice. Kept as given.`);
  }
  return value;
}
