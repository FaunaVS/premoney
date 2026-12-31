import type { Anchors, MethodResult, RiskFactorInputs, RiskRating, Source } from "../types.ts";
import { fmt } from "../benchmarks.ts";
import { fieldsOf, readNumber, unansweredNote, unknownKeyNotes } from "../inputs.ts";
import type { ScorecardAnchor } from "./scorecard.ts";

export const RISK_STEP_USD = 250_000;

export const RISK_FACTORS: Array<{ key: keyof RiskFactorInputs; label: string }> = [
  { key: "management", label: "Management risk" },
  { key: "stage", label: "Stage of the business" },
  { key: "legislation", label: "Legislation and political risk" },
  { key: "manufacturing", label: "Manufacturing or supply risk" },
  { key: "sales", label: "Sales and marketing risk" },
  { key: "funding", label: "Funding and capital raising risk" },
  { key: "competition", label: "Competition risk" },
  { key: "technology", label: "Technology risk" },
  { key: "litigation", label: "Litigation risk" },
  { key: "international", label: "International risk" },
  { key: "reputation", label: "Reputation risk" },
  { key: "exit", label: "Potential lucrative exit" },
];

/**
 * Risk Factor Summation (Ohio TechAngels): start from the same regional
 * anchor and move it 250k USD per notch across twelve risks, each rated from
 * -2 to +2. Positive ratings mean the risk is lower than average.
 *
 * The 250k step was set for anchors of a few million USD. A market with much
 * smaller rounds can scale it, as Berkus caps can be scaled; the default stays
 * the published figure and the result records any other value.
 */
export function riskFactorSummation(inputs: RiskFactorInputs, anchor: ScorecardAnchor | null, anchors: Anchors = {}): MethodResult {
  const sources: Source[] = [
    { label: "Ohio TechAngels, Risk Factor Summation Method", url: "https://www.angelcapitalassociation.org/", asOf: "2009" },
  ];
  const fields = fieldsOf(inputs);
  const unknown = unknownKeyNotes(inputs, RISK_FACTORS.map((f) => f.key), "riskFactor");
  if (RISK_FACTORS.every(({ key }) => !isRating(readNumber(fields[key])))) {
    return { method: "risk-factor-summation", preMoneyUsd: null, basis: [], breakdown: {}, sources, notes: [...unknown, unansweredNote("riskFactor")] };
  }
  if (!anchor) {
    return {
      method: "risk-factor-summation",
      preMoneyUsd: null,
      basis: [],
      breakdown: {},
      sources,
      notes: [...unknown, "No pre-money anchor available for this input; the result notes say why. You can also provide anchors.preMoneyAnchorUsd with its source."],
    };
  }

  const basis = [...anchor.basis];
  const breakdown: Record<string, number> = {};
  const notes: string[] = [...unknown];
  const defaulted: string[] = [];
  const requested = anchors.riskFactorScale ?? 1;
  const scale = Number.isFinite(requested) && requested >= 0 ? requested : 1;
  if (scale !== requested) notes.push(`anchors.riskFactorScale ${JSON.stringify(requested)} is not a number of 0 or more; using 1.`);
  const step = RISK_STEP_USD * scale;
  if (scale !== 1) notes.push(`Risk factor step scaled by ${scale} to ${fmt(step)} on request; the original method uses ${fmt(RISK_STEP_USD)}.`);
  let adjustment = 0;
  for (const { key, label } of RISK_FACTORS) {
    const read = readNumber(fields[key]);
    if (!isRating(read)) defaulted.push(key);
    const rating = validRating(read, key, notes);
    const delta = Math.round(rating * step);
    breakdown[key] = delta;
    adjustment += delta;
    if (rating !== 0) basis.push(`${label}: ${rating > 0 ? "+" : ""}${rating} notch = ${delta >= 0 ? "+" : ""}${fmt(delta)}.`);
  }
  const preMoney = Math.max(0, anchor.preMoneyUsd + adjustment);
  basis.push(`Anchor ${fmt(anchor.preMoneyUsd)} ${adjustment >= 0 ? "+" : "-"} ${fmt(Math.abs(adjustment))} = ${fmt(preMoney)}.`);
  if (anchor.preMoneyUsd + adjustment < 0) notes.push("Adjustments pushed the value below zero; floored at zero.");
  // Half the anchor or more moving on the ratings means the step is large for this market.
  if (anchor.preMoneyUsd > 0 && adjustment !== 0 && Math.abs(adjustment) >= anchor.preMoneyUsd / 2) {
    notes.push(`The ratings move ${fmt(Math.abs(adjustment))} against an anchor of ${fmt(anchor.preMoneyUsd)}. The ${fmt(step)} step may be too large for this market; anchors.riskFactorScale shrinks it.`);
  }

  return { method: "risk-factor-summation", preMoneyUsd: Math.round(preMoney), basis, breakdown, sources: [anchor.source, ...sources], notes, defaulted };
}

function isRating(value: number): value is RiskRating {
  return [-2, -1, 0, 1, 2].includes(value);
}

function validRating(value: number, key: string, notes: string[]): RiskRating {
  if (!isRating(value)) {
    notes.push(`Risk factor "${key}" missing or out of range, treated as neutral (0).`);
    return 0;
  }
  return value;
}
