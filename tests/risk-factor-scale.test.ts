import { test } from "node:test";
import assert from "node:assert/strict";
import { valuate, riskFactorSummation, exampleInput, RISK_FACTORS } from "../src/index.ts";
import type { RiskFactorInputs, ValuationInput } from "../src/index.ts";

const anchor = { preMoneyUsd: 1_500_000, basis: [], source: { label: "t", asOf: "t" } };
const ratings = (n: number) => Object.fromEntries(RISK_FACTORS.map((f, i) => [f.key, i < n ? -1 : 0])) as unknown as RiskFactorInputs;
const notes = (r: { notes: string[] }) => r.notes.join(" ");

test("the default step is unchanged and a large move against the anchor is noted", () => {
  const r = riskFactorSummation(ratings(6), anchor);
  assert.equal(r.preMoneyUsd, 0);
  assert.match(notes(r), /riskFactorScale/);
  assert.doesNotMatch(notes(riskFactorSummation(ratings(2), anchor)), /riskFactorScale/);
});

test("a scale shrinks the step and is recorded", () => {
  const r = riskFactorSummation(ratings(6), anchor, { riskFactorScale: 0.2 });
  assert.equal(r.preMoneyUsd, 1_200_000);
  assert.match(notes(r), /scaled by 0\.2/);
});

test("an invalid scale is reported and the original step is used", () => {
  for (const bad of [-1, NaN, Infinity, "0.2"]) {
    const r = riskFactorSummation(ratings(2), anchor, { riskFactorScale: bad as unknown as number });
    assert.equal(r.preMoneyUsd, 1_000_000, String(bad));
    assert.match(notes(r), /is not a number of 0 or more/);
  }
});

test("valuate passes the scale through", () => {
  const input = exampleInput() as ValuationInput;
  input.anchors = { preMoneyAnchorUsd: 1_500_000, anchorSource: "t", riskFactorScale: 0 };
  const r = valuate(input).methods.find((m) => m.method === "risk-factor-summation")!;
  assert.equal(r.preMoneyUsd, 1_500_000);
});
