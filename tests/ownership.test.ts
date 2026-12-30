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

test("a $0 end of the range has no share instead of 100%", () => {
  const o = ownership(250_000, triangulate([m("berkus", 750_000), m("scorecard", 1_000_000), m("vc-method", 0)]))!;
  assert.equal(o.investorShareAtLow, null);
  assert.equal(o.investorShareAtMedian, 0.25);
  assert.equal(o.investorShareAtHigh, 0.2);
});

test("a $0 median leaves only the high end", () => {
  const o = ownership(250_000, triangulate([m("berkus", 0), m("scorecard", 0), m("vc-method", 750_000)]))!;
  assert.equal(o.investorShareAtLow, null);
  assert.equal(o.investorShareAtMedian, null);
  assert.equal(o.investorShareAtHigh, 0.25);
});

test("no ownership when every method is at $0", () => {
  assert.equal(ownership(250_000, triangulate([m("scorecard", 0)])), null);
});

test("the report never says the investors take 100% because one method is $0", () => {
  const input = exampleInput();
  input.vc!.exitYearRevenueUsd = 0;
  const report = formatMarkdown(valuate(input));
  assert.doesNotMatch(report, /100\.0%/);
  assert.match(report, /No share is given where the pre-money is \$0/);
});

test("valuate and the Markdown report carry the ownership line", () => {
  const r = valuate(exampleInput());
  assert.ok(r.ownership);
  assert.ok(r.ownership.investorShareAtLow! >= r.ownership.investorShareAtMedian!);
  assert.ok(r.ownership.investorShareAtMedian! >= r.ownership.investorShareAtHigh!);
  assert.match(formatMarkdown(r), /Raising \$500k at this range gives the investors \d+\.\d% to \d+\.\d% of the company/);
  const noRound = exampleInput();
  delete noRound.company.roundSizeUsd;
  assert.equal(valuate(noRound).ownership, null);
});
