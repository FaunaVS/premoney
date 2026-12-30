import type { ValuationInput, ValuationResult, MethodResult } from "./types.ts";
import { anchorRows, resolveAnchor } from "./benchmarks.ts";
import { berkus } from "./methods/berkus.ts";
import { scorecard, type ScorecardAnchor } from "./methods/scorecard.ts";
import { riskFactorSummation } from "./methods/riskFactor.ts";
import { vcMethod } from "./methods/vcMethod.ts";
import { triangulate } from "./triangulate.ts";
import { unknownKeyNotes } from "./inputs.ts";
import { ownership } from "./ownership.ts";

export * from "./types.ts";
export { berkus, BERKUS_FACTORS, BERKUS_MAX_PER_FACTOR_USD } from "./methods/berkus.ts";
export { scorecard, SCORECARD_WEIGHTS } from "./methods/scorecard.ts";
export { riskFactorSummation, RISK_FACTORS, RISK_STEP_USD } from "./methods/riskFactor.ts";
export { vcMethod } from "./methods/vcMethod.ts";
export { triangulate } from "./triangulate.ts";
export { ownership } from "./ownership.ts";
export { resolveAnchor, resolveExitMultiple, anchorRows, exitMultipleRows, fmt } from "./benchmarks.ts";
export { formatMarkdown } from "./format.ts";
export { exampleInput } from "./example.ts";

/**
 * Runs every method the input has data for and triangulates the results.
 * Anchors given by the caller always win over the bundled benchmarks.
 */
export function valuate(input: ValuationInput): ValuationResult {
  const notes: string[] = unknownKeyNotes(input, ["company", "anchors", "berkus", "scorecard", "riskFactor", "vc"], "input");
  // Region and stage are matched exactly against the benchmarks, so accept any casing.
  const company = { ...input.company };
  if (typeof company.region === "string") company.region = company.region.trim().toUpperCase() as typeof company.region;
  if (typeof company.stage === "string") company.stage = company.stage.trim().toLowerCase() as typeof company.stage;
  // A round size that is not a positive number cannot pick a benchmark band; say so instead of blaming the region.
  if (company.roundSizeUsd !== undefined) {
    const round = Number(company.roundSizeUsd);
    if (Number.isFinite(round) && round > 0) company.roundSizeUsd = round;
    else {
      notes.push(`company.roundSizeUsd ${JSON.stringify(company.roundSizeUsd)} is not a positive number, so it was ignored.`);
      delete company.roundSizeUsd;
    }
  }
  // Both fields mean the money raised in this round, so two different amounts contradict each other.
  const investment = input.vc?.investmentUsd;
  if (company.roundSizeUsd !== undefined && Number.isFinite(investment) && investment !== company.roundSizeUsd) {
    notes.push(`company.roundSizeUsd is ${company.roundSizeUsd} but vc.investmentUsd is ${investment}. Both mean the money raised in this round, so they should match. The VC method uses vc.investmentUsd.`);
  }

  let anchor: ScorecardAnchor | null = null;
  const supplied = input.anchors?.preMoneyAnchorUsd;
  if (supplied !== undefined && !(Number.isFinite(Number(supplied)) && Number(supplied) > 0)) {
    notes.push(`anchors.preMoneyAnchorUsd ${JSON.stringify(supplied)} is not a positive number, so the anchor based methods cannot run.`);
  } else if (input.anchors?.preMoneyAnchorUsd !== undefined) {
    const source = input.anchors.anchorSource?.trim();
    if (!source) notes.push("An anchor was supplied without anchorSource. Record where the number came from; a valuation is only as good as its anchor.");
    anchor = {
      preMoneyUsd: Number(input.anchors.preMoneyAnchorUsd),
      basis: [`Pre-money anchor supplied by the user: ${fmtUsd(input.anchors.preMoneyAnchorUsd)} (${source || "source not given"}).`],
      source: { label: source || "User supplied anchor, source not given", asOf: "user supplied" },
    };
  } else {
    const resolved = resolveAnchor(company.region, company.stage, company.roundSizeUsd);
    if (resolved) {
      anchor = resolved;
      if (company.region !== "US") notes.push(`Anchor for ${company.region} comes from the bundled benchmarks; check benchmarks/premoney-anchors.json for its provenance.`);
    } else if (company.roundSizeUsd === undefined && anchorRows().some((r) => r.region === company.region && r.stage === company.stage)) {
      notes.push(`The ${company.region} ${company.stage} benchmarks depend on the round size. Give company.roundSizeUsd, or pass anchors.preMoneyAnchorUsd with anchorSource.`);
    } else {
      notes.push(`The bundled benchmarks carry no pre-money anchor for region ${company.region} at ${company.stage}. Scorecard and risk factor summation need one: pass anchors.preMoneyAnchorUsd with anchorSource, taken from term sheets or a local ecosystem report.`);
    }
  }
  if (company.region === "TR" && input.anchors?.preMoneyAnchorUsd === undefined) {
    notes.push("Türkiye: no public source publishes a pre-seed median valuation. Ask the founder for recent comparable caps; a curated Fauna median is on the roadmap.");
  }

  const methods: MethodResult[] = [];
  // Any value other than a missing or null block is checked, so a malformed one is reported.
  if (input.berkus != null) methods.push(berkus(input.berkus, input.anchors ?? {}));
  if (input.scorecard != null) methods.push(scorecard(input.scorecard, anchor));
  if (input.riskFactor != null) methods.push(riskFactorSummation(input.riskFactor, anchor));
  if (input.vc) methods.push(vcMethod(input.vc, company.sector));
  if (methods.length === 0) notes.push("No method inputs given. Provide at least one of berkus, scorecard, riskFactor, vc.");

  notes.push("A pre-revenue valuation is a negotiating anchor, not a fact. Quote the range and the reasoning, never a single number on its own.");

  const triangulation = triangulate(methods);
  return { company, methods, triangulation, ownership: ownership(company.roundSizeUsd, triangulation), notes, generatedAt: new Date().toISOString() };
}

function fmtUsd(n: number): string {
  return n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}k`;
}
