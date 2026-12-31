/** Regions the benchmark files know about. "OTHER" always needs a user supplied anchor. */
export type Region = "US" | "EU" | "TR" | "OTHER";
export type Stage = "pre-seed" | "seed";

export interface CompanyProfile {
  name?: string;
  region: Region;
  stage: Stage;
  /** Key into benchmarks/exit-multiples.json, for example "software" or "fintech". */
  sector: string;
  /** Size of the round being raised, in USD. Needed to pick a benchmark anchor. */
  roundSizeUsd?: number;
}

/**
 * Anchors the founder or the agent supplies directly. Anything given here wins
 * over the bundled benchmarks, and the result says so.
 */
export interface Anchors {
  /** Average pre-money valuation of comparable companies at this stage and region, USD. */
  preMoneyAnchorUsd?: number;
  /** Where that number came from. Required when preMoneyAnchorUsd is set. */
  anchorSource?: string;
  /** Multiplier applied to the Berkus per-factor cap. 1 = the original 500k USD per factor. */
  berkusScale?: number;
  /** Multiplier applied to the risk factor summation step. 1 = the original 250k USD per notch. */
  riskFactorScale?: number;
}

/** Each factor scored from 0 (absent) to 1 (fully achieved). */
export interface BerkusInputs {
  soundIdea: number;
  prototype: number;
  qualityTeam: number;
  strategicRelationships: number;
  productRollout: number;
}

/** Each factor as a ratio against the average comparable company. 1 = average, 1.25 = 25 percent better. */
export interface ScorecardInputs {
  team: number;
  market: number;
  product: number;
  competition: number;
  salesMarketing: number;
  additionalInvestment: number;
  other: number;
}

/** -2 very negative, -1 negative, 0 neutral, 1 positive, 2 very positive. */
export type RiskRating = -2 | -1 | 0 | 1 | 2;

export interface RiskFactorInputs {
  management: RiskRating;
  stage: RiskRating;
  legislation: RiskRating;
  manufacturing: RiskRating;
  sales: RiskRating;
  funding: RiskRating;
  competition: RiskRating;
  technology: RiskRating;
  litigation: RiskRating;
  international: RiskRating;
  reputation: RiskRating;
  exit: RiskRating;
}

export interface VcMethodInputs {
  /** Projected revenue in the exit year, USD. Year five is the usual convention. */
  exitYearRevenueUsd: number;
  /** Return the investor targets on this round, 1 or more. 10 to 30 is typical at pre-seed. Never defaulted. */
  targetMultiple: number;
  /** Money coming in this round, USD. */
  investmentUsd: number;
  /** Share of the company expected to be given away in later rounds before exit, 0 to 1. Default 0. */
  expectedFutureDilution?: number;
  /** Overrides the sector EV/Sales multiple from the benchmark file. */
  exitMultipleOverride?: number;
}

export interface ValuationInput {
  company: CompanyProfile;
  anchors?: Anchors;
  berkus?: BerkusInputs;
  scorecard?: ScorecardInputs;
  riskFactor?: RiskFactorInputs;
  vc?: VcMethodInputs;
}

export interface Source {
  label: string;
  url?: string;
  asOf: string;
}

export type MethodName = "berkus" | "scorecard" | "risk-factor-summation" | "vc-method";

export interface MethodResult {
  method: MethodName;
  /** Null when the method could not run, see notes. */
  preMoneyUsd: number | null;
  /** Human readable trail of how the number was reached. */
  basis: string[];
  /** Per-factor contributions in USD, or the intermediate figures for the VC method. */
  breakdown: Record<string, number>;
  sources: Source[];
  notes: string[];
  /** Rating fields that were missing or unreadable and filled in with the neutral value. */
  defaulted?: string[];
}

export type Confidence = "high" | "medium" | "low" | "none";

export interface Triangulation {
  /** Median of the methods that produced a number. */
  medianUsd: number | null;
  lowUsd: number | null;
  highUsd: number | null;
  /** (high - low) / median. */
  spread: number | null;
  confidence: Confidence;
  methodsUsed: MethodName[];
  explanation: string;
}

/** Share of the company the round costs at the low, median and high pre-money. */
export interface Ownership {
  roundSizeUsd: number;
  /** 0 to 1, null when that pre-money is $0. The low pre-money is the most expensive end for the founder. */
  investorShareAtLow: number | null;
  investorShareAtMedian: number | null;
  investorShareAtHigh: number | null;
  basis: string;
}

export interface ValuationResult {
  company: CompanyProfile;
  methods: MethodResult[];
  triangulation: Triangulation;
  /** Null when company.roundSizeUsd is not given or no method produced a number. */
  ownership: Ownership | null;
  notes: string[];
  generatedAt: string;
}

/** A row in benchmarks/premoney-anchors.json. */
export interface AnchorRow {
  region: Region;
  stage: Stage;
  metric: "median_post_money_safe_cap_usd" | "median_post_money_valuation_usd" | "median_pre_money_valuation_usd";
  roundSizeMinUsd: number;
  roundSizeMaxUsd: number | null;
  valueUsd: number;
  source: string;
  url: string;
  asOf: string;
  note?: string;
}

/** A row in benchmarks/exit-multiples.json. */
export interface ExitMultipleRow {
  sector: string;
  label: string;
  evToSales: number;
  source: string;
  url: string;
  asOf: string;
}
