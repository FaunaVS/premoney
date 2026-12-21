import { test } from "node:test";
import assert from "node:assert/strict";
import { valuate, exampleInput, formatMarkdown, ownership, triangulate } from "../src/index.ts";
import type { MethodName, MethodResult } from "../src/index.ts";

const m = (method: MethodName, v: number | null): MethodResult => ({ method, preMoneyUsd: v, basis: [], breakdown: {}, sources: [], notes: [] });

test("investor share is round / (pre-money + round) at each end of the range", () => {
  const t = triangulate([m("berkus", 750_000), m("scorecard", 1_000_000), m("vc-method", 2_250_000)]);
  const o = ownership(250_000, t)!;
  assert.equal(o.investorShareAtLow, 0.25); // 250k / 1M
  assert.equal(o.investorShareAtMedian, 0.2); // 250k / 1.25M
  assert.equal(o.investorShareAtHigh, 0.1); // 250k / 2.5M
});

test("no ownership without a round size or without a number", () => {
  const t = triangulate([m("scorecard", 1_000_000)]);
  assert.equal(ownership(undefined, t), null);
  assert.equal(ownership(-1, t), null);
  assert.equal(ownership(250_000, triangulate([m("scorecard", null)])), null);
});

test("a zero pre-money gives the round the whole company, not NaN", () => {
  const o = ownership(250_000, triangulate([m("scorecard", 0)]))!;
  assert.equal(o.investorShareAtLow, 1);
});

test("valuate and the Markdown report carry the ownership line", () => {
  const r = valuate(exampleInput());
  assert.ok(r.ownership);
  assert.ok(r.ownership.investorShareAtLow >= r.ownership.investorShareAtMedian);
  assert.ok(r.ownership.investorShareAtMedian >= r.ownership.investorShareAtHigh);
  assert.match(formatMarkdown(r), /Raising \$500k at this range gives the investors \d+\.\d% to \d+\.\d% of the company/);
  const noRound = exampleInput();
  delete noRound.company.roundSizeUsd;
  assert.equal(valuate(noRound).ownership, null);
});
