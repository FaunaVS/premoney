import { test } from "node:test";
import assert from "node:assert/strict";
import { scorecard } from "../src/methods/scorecard.ts";
import { riskFactorSummation } from "../src/methods/riskFactor.ts";
import { vcMethod } from "../src/methods/vcMethod.ts";

const anchor = { preMoneyUsd: 10_000_000, basis: ["test anchor"], source: { label: "test", asOf: "now" } };
const average = { team: 1, market: 1, product: 1, competition: 1, salesMarketing: 1, additionalInvestment: 1, other: 1 };
const neutral = { management: 0, stage: 0, legislation: 0, manufacturing: 0, sales: 0, funding: 0, competition: 0, technology: 0, litigation: 0, international: 0, reputation: 0, exit: 0 } as const;

test("scorecard at all-average returns the anchor", () => {
  assert.equal(scorecard(average, anchor).preMoneyUsd, 10_000_000);
});

test("scorecard weights sum to one and team carries 30 percent", () => {
  const r = scorecard({ ...average, team: 1.5 }, anchor);
  assert.equal(r.preMoneyUsd, Math.round(10_000_000 * (1 + 0.3 * 0.5)));
});

test("scorecard without an anchor returns null with an actionable note", () => {
  const r = scorecard(average, null);
  assert.equal(r.preMoneyUsd, null);
  assert.match(r.notes[0]!, /preMoneyAnchorUsd/);
});

test("risk factor summation moves 250k per notch", () => {
  const r = riskFactorSummation({ ...neutral, management: 2, sales: -1 }, anchor);
  assert.equal(r.preMoneyUsd, 10_000_000 + 500_000 - 250_000);
});

test("risk factor summation floors at zero", () => {
  const small = { ...anchor, preMoneyUsd: 100_000 };
  const r = riskFactorSummation({ ...neutral, management: -2, sales: -2 }, small);
  assert.equal(r.preMoneyUsd, 0);
  assert.match(r.notes.join(" "), /floored/);
});

test("vc method works back from exit revenue through the sector multiple", () => {
  const r = vcMethod({ exitYearRevenueUsd: 10_000_000, targetMultiple: 20, investmentUsd: 500_000 }, "software");
  const exit = 10_000_000 * 11.41;
  assert.equal(r.breakdown.exitValueUsd, Math.round(exit));
  assert.equal(r.preMoneyUsd, Math.round(exit / 20 - 500_000));
});

test("vc method applies expected future dilution to today's post-money", () => {
  const r = vcMethod({ exitYearRevenueUsd: 10_000_000, targetMultiple: 10, investmentUsd: 0, exitMultipleOverride: 5 }, "anything");
  const r2 = vcMethod({ exitYearRevenueUsd: 10_000_000, targetMultiple: 10, investmentUsd: 0, exitMultipleOverride: 5, expectedFutureDilution: 0.5 }, "anything");
  assert.equal(r.preMoneyUsd, 5_000_000);
  assert.equal(r2.preMoneyUsd, 2_500_000);
});

test("vc method with unknown sector and no override cannot run", () => {
  const r = vcMethod({ exitYearRevenueUsd: 1, targetMultiple: 1, investmentUsd: 0 }, "nonsense");
  assert.equal(r.preMoneyUsd, null);
});
