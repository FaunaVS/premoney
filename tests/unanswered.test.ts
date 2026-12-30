import { test } from "node:test";
import assert from "node:assert/strict";
import { valuate, exampleInput } from "../src/index.ts";
import type { ValuationInput } from "../src/index.ts";

const company = { region: "US", stage: "pre-seed", sector: "software", roundSizeUsd: 500_000 } as const;
const run = (blocks: object) => valuate({ company, ...blocks } as unknown as ValuationInput);
const all = <T>(keys: object, value: T) => Object.fromEntries(Object.keys(keys).map((k) => [k, value]));
const example = exampleInput();
const method = (r: ReturnType<typeof valuate>, name: string) => r.methods.find((m) => m.method === name)!;

test("empty, misspelled and malformed blocks do not run", () => {
  for (const block of [{}, { teem: 2 }, "x", 5, true, [], 0, ""]) {
    const r = run({ berkus: block, scorecard: block, riskFactor: block });
    assert.equal(r.triangulation.medianUsd, null, JSON.stringify(block));
    assert.equal(r.triangulation.confidence, "none");
    assert.equal(r.methods.length, 3);
  }
});

test("unreadable values alone do not count as answers", () => {
  const r = run({ berkus: { soundIdea: "" }, scorecard: { team: -1, market: "good" }, riskFactor: { management: 3, stage: null } });
  assert.equal(r.triangulation.confidence, "none");
});

test("ratings written as strings are never read as a confident average", () => {
  const text = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)]));
  const quoted = run({ berkus: text(example.berkus!), scorecard: text(example.scorecard!), riskFactor: text(example.riskFactor!) });
  assert.equal(quoted.triangulation.confidence, "none");
  assert.match(method(quoted, "scorecard").notes.join(" "), /Write ratings as numbers/);
  const one = run({ berkus: example.berkus, scorecard: { ...example.scorecard, team: "0.6" }, riskFactor: example.riskFactor });
  assert.notEqual(one.triangulation.confidence, "high");
});

test("unknown field names are reported", () => {
  const r = run({ scorecard: { ...example.scorecard, teem: 2 }, scorcard: {} });
  assert.match(method(r, "scorecard").notes.join(" "), /"teem"/);
  assert.match(r.notes.join(" "), /"scorcard"/);
});

test("agreement between the two anchor methods alone is not high confidence", () => {
  const r = run({ scorecard: all(example.scorecard!, 1), riskFactor: all(example.riskFactor!, 0) });
  assert.equal(r.triangulation.confidence, "medium");
  assert.match(r.triangulation.explanation, /same anchor/);
});

test("a filled in rating holds confidence at medium, a complete independent set stays high", () => {
  const vc = { exitYearRevenueUsd: 24_080_000, targetMultiple: 20, investmentUsd: 500_000, exitMultipleOverride: 10 };
  const full = run({ scorecard: all(example.scorecard!, 1), vc });
  assert.equal(full.triangulation.confidence, "high");
  const partial = run({ scorecard: { team: 1 }, vc });
  assert.equal(partial.triangulation.confidence, "medium");
  assert.match(partial.triangulation.explanation, /6 ratings were missing/);
});
