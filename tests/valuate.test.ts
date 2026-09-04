import { test } from "node:test";
import assert from "node:assert/strict";
import { valuate, exampleInput, formatMarkdown, triangulate } from "../src/index.ts";
import type { MethodResult } from "../src/types.ts";

function m(method: MethodResult["method"], v: number | null): MethodResult {
  return { method, preMoneyUsd: v, basis: [], breakdown: {}, sources: [], notes: [] };
}

test("triangulation confidence bands", () => {
  assert.equal(triangulate([m("berkus", 1_000_000), m("scorecard", 1_100_000), m("vc-method", 950_000)]).confidence, "high");
  assert.equal(triangulate([m("berkus", 1_000_000), m("scorecard", 1_800_000)]).confidence, "medium");
  assert.equal(triangulate([m("berkus", 1_000_000), m("vc-method", 5_000_000)]).confidence, "low");
  assert.equal(triangulate([m("berkus", 1_000_000)]).confidence, "low");
  assert.equal(triangulate([m("scorecard", null)]).confidence, "none");
});

test("the worked example runs all four methods and produces a range", () => {
  const r = valuate(exampleInput());
  assert.equal(r.methods.length, 4);
  assert.ok(r.methods.every((x) => x.preMoneyUsd !== null));
  assert.ok(r.triangulation.medianUsd! > 0);
  const md = formatMarkdown(r);
  assert.match(md, /## Result/);
  assert.match(md, /Berkus/);
  assert.doesNotMatch(md, /—/, "brand rule: no em dash in output");
});

test("a user supplied anchor wins over the benchmarks and is credited", () => {
  const input = exampleInput();
  input.anchors = { preMoneyAnchorUsd: 3_000_000, anchorSource: "three Istanbul term sheets, 2026" };
  input.company.region = "TR";
  const r = valuate(input);
  const sc = r.methods.find((x) => x.method === "scorecard")!;
  assert.match(sc.basis[0]!, /supplied by the user/);
  assert.match(sc.basis[0]!, /Istanbul/);
});

test("Türkiye without an anchor: anchor methods return null, Berkus and VC still run, notes explain", () => {
  const input = exampleInput();
  input.company.region = "TR";
  const r = valuate(input);
  assert.equal(r.methods.find((x) => x.method === "scorecard")!.preMoneyUsd, null);
  assert.equal(r.methods.find((x) => x.method === "risk-factor-summation")!.preMoneyUsd, null);
  assert.ok(r.methods.find((x) => x.method === "berkus")!.preMoneyUsd! > 0);
  assert.ok(r.methods.find((x) => x.method === "vc-method")!.preMoneyUsd! > 0);
  assert.match(r.notes.join(" "), /Türkiye/);
});

test("an anchor without a source is accepted but called out", () => {
  const input = exampleInput();
  input.anchors = { preMoneyAnchorUsd: 3_000_000 };
  const r = valuate(input);
  assert.match(r.notes.join(" "), /without anchorSource/);
});
