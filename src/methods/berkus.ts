import type { Anchors, BerkusInputs, MethodResult } from "../types.ts";
import { fmt } from "../benchmarks.ts";
import { fieldsOf, readNumber, unansweredNote, unknownKeyNotes } from "../inputs.ts";

export const BERKUS_MAX_PER_FACTOR_USD = 500_000;

export const BERKUS_FACTORS: Array<{ key: keyof BerkusInputs; label: string }> = [
  { key: "soundIdea", label: "Sound idea (basic value, product risk)" },
  { key: "prototype", label: "Prototype (technology risk)" },
  { key: "qualityTeam", label: "Quality management team (execution risk)" },
  { key: "strategicRelationships", label: "Strategic relationships (market risk)" },
  { key: "productRollout", label: "Product rollout or sales (production risk)" },
];

/**
 * Dave Berkus, 1990s, revised 2016: up to 500k USD for each of five risk
 * reducing milestones, so a pre-revenue company tops out at 2.5M USD. Scores
 * run 0 to 1 per factor. The scale lets a region with cheaper rounds shrink
 * the cap; the result records when it is used.
 */
export function berkus(inputs: BerkusInputs, anchors: Anchors = {}): MethodResult {
  const requested = anchors.berkusScale ?? 1;
  const scale = Number.isFinite(requested) && requested >= 0 ? requested : 1;
  const cap = BERKUS_MAX_PER_FACTOR_USD * scale;
  const breakdown: Record<string, number> = {};
  const basis: string[] = [];
  const notes: string[] = [];
  let total = 0;
  if (scale !== requested) notes.push(`anchors.berkusScale ${JSON.stringify(requested)} is not a number of 0 or more; using 1.`);

  const fields = fieldsOf(inputs);
  notes.push(...unknownKeyNotes(inputs, BERKUS_FACTORS.map((f) => f.key), "berkus"));
  const sources = [{ label: "Dave Berkus, The Berkus Method, as revised 2016", url: "https://berkonomics.com/?p=2752", asOf: "2016" }];
  if (BERKUS_FACTORS.every(({ key }) => Number.isNaN(readNumber(fields[key])))) {
    return { method: "berkus", preMoneyUsd: null, basis: [], breakdown: {}, sources, notes: [...notes, unansweredNote("berkus")] };
  }
  const defaulted: string[] = [];

  for (const { key, label } of BERKUS_FACTORS) {
    const read = readNumber(fields[key]);
    if (Number.isNaN(read)) defaulted.push(key);
    const score = clamp01(read, key, notes);
    const value = Math.round(score * cap);
    breakdown[key] = value;
    total += value;
    basis.push(`${label}: ${score.toFixed(2)} x ${fmt(cap)} = ${fmt(value)}.`);
  }
  basis.push(`Sum of five factors: ${fmt(total)} (maximum ${fmt(cap * 5)}).`);
  if (scale !== 1) notes.push(`Berkus per-factor cap scaled by ${scale} on request; the original method uses ${fmt(BERKUS_MAX_PER_FACTOR_USD)}.`);

  return {
    method: "berkus",
    preMoneyUsd: total,
    basis,
    breakdown,
    sources,
    notes,
    defaulted,
  };
}

function clamp01(value: number, key: string, notes: string[]): number {
  if (!Number.isFinite(value)) {
    notes.push(`Berkus factor "${key}" missing or not a number, treated as 0.`);
    return 0;
  }
  if (value < 0 || value > 1) {
    notes.push(`Berkus factor "${key}" was ${value}, clamped to the 0 to 1 range.`);
    return Math.min(1, Math.max(0, value));
  }
  return value;
}
