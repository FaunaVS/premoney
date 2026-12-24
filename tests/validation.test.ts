import { test } from "node:test";
import assert from "node:assert/strict";
import { berkus } from "../src/methods/berkus.ts";
import { scorecard } from "../src/methods/scorecard.ts";
import { vcMethod } from "../src/methods/vcMethod.ts";
import { valuate, exampleInput } from "../src/index.ts";

const anchor = { preMoneyUsd: 10_000_000, basis: [], source: { label: "test", asOf: "now" } };
const good = { exitYearRevenueUsd: 10_000_000, targetMultiple: 20, investmentUsd: 500_000 };

test("vc method does not run when exit revenue or investment is missing", () => {
  for (const key of ["exitYearRevenueUsd", "investmentUsd"] as const) {
    const input: Record<string, number> = { ...good };
    delete input[key];
    const r = vcMethod(input as unknown as typeof good, "software");
    assert.equal(r.preMoneyUsd, null);
    assert.match(r.notes.join(" "), new RegExp(key));
  }
});

test("vc method rejects dilution given as a percentage instead of ignoring it", () => {
  const r = vcMethod({ ...good, expectedFutureDilution: 40 }, "software");
  assert.equal(r.preMoneyUsd, null);
  assert.match(r.notes.join(" "), /expectedFutureDilution/);
});

test("berkus treats a non numeric score as 0 instead of crashing", () => {
  const r = berkus({ soundIdea: "0.8" as unknown as number, prototype: 1, qualityTeam: 0, strategicRelationships: 0, productRollout: 0 });
  assert.equal(r.preMoneyUsd, 500_000);
  assert.match(r.notes.join(" "), /soundIdea/);
});

test("scorecard treats a negative ratio as average", () => {
  const r = scorecard({ team: -5, market: 1, product: 1, competition: 1, salesMarketing: 1, additionalInvestment: 1, other: 1 }, anchor);
  assert.equal(r.preMoneyUsd, 10_000_000);
  assert.match(r.notes.join(" "), /team/);
});

test("scorecard never returns a negative value", () => {
  const r = scorecard({ team: 1, market: 1, product: 1, competition: 1, salesMarketing: 1, additionalInvestment: 1, other: 1 }, { ...anchor, preMoneyUsd: -6_000_000 });
  assert.equal(r.preMoneyUsd, 0);
  assert.match(r.notes.join(" "), /floored/);
});

test("a non numeric anchor or berkus scale is reported instead of producing NaN", () => {
  const input = exampleInput();
  input.anchors = { preMoneyAnchorUsd: "abc" as unknown as number, berkusScale: "x" as unknown as number };
  const r = valuate(input);
  assert.ok(Number.isFinite(r.triangulation.medianUsd));
  assert.equal(r.methods.find((m) => m.method === "scorecard")!.preMoneyUsd, null);
  assert.match(r.notes.join(" "), /preMoneyAnchorUsd/);
});

test("a scorecard ratio outside 0.5 to 1.5 gets a note, the number is unchanged", () => {
  const input = exampleInput();
  input.scorecard!.team = 1.8;
  input.scorecard!.market = 0.3;
  const sc = valuate(input).methods.find((m) => m.method === "scorecard")!;
  assert.equal(sc.notes.filter((n) => /outside 0\.5 to 1\.5/.test(n)).length, 2);
  const inRange = exampleInput();
  const inRangeNotes = valuate(inRange).methods.find((m) => m.method === "scorecard")!.notes;
  assert.equal(inRangeNotes.length, 0);
});
