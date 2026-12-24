import { test } from "node:test";
import assert from "node:assert/strict";
import { triangulate } from "../src/index.ts";
import type { MethodName, MethodResult } from "../src/index.ts";

const m = (method: MethodName, v: number | null): MethodResult => ({ method, preMoneyUsd: v, basis: [], breakdown: {}, sources: [], notes: [] });

test("a zero median with one method far above it is not reported as agreement", () => {
  const t = triangulate([m("scorecard", 0), m("risk-factor-summation", 0), m("vc-method", 5_000_000)]);
  assert.equal(t.medianUsd, 0);
  assert.equal(t.confidence, "low");
  assert.equal(t.spread, null);
  assert.match(t.explanation, /Wide disagreement/);
});

test("every method at zero is low confidence and says why", () => {
  const t = triangulate([m("scorecard", 0), m("vc-method", 0)]);
  assert.equal(t.confidence, "low");
  assert.doesNotMatch(t.explanation, /consistent story/);
  assert.match(t.explanation, /zero/);
});
