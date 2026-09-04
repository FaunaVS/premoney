import type { ValuationInput } from "./types.ts";

/** A worked example: a US pre-seed SaaS company raising 500k on a SAFE. */
export function exampleInput(): ValuationInput {
  return {
    company: { name: "Example SaaS", region: "US", stage: "pre-seed", sector: "software", roundSizeUsd: 500_000 },
    berkus: { soundIdea: 0.8, prototype: 0.7, qualityTeam: 0.9, strategicRelationships: 0.4, productRollout: 0.2 },
    scorecard: { team: 1.25, market: 1.1, product: 1.0, competition: 0.9, salesMarketing: 0.8, additionalInvestment: 1.0, other: 1.0 },
    riskFactor: { management: 1, stage: 0, legislation: 0, manufacturing: 1, sales: -1, funding: 0, competition: -1, technology: 1, litigation: 0, international: 0, reputation: 0, exit: 1 },
    vc: { exitYearRevenueUsd: 12_000_000, targetMultiple: 20, investmentUsd: 500_000, expectedFutureDilution: 0.4 },
  };
}
