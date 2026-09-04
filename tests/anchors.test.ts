import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveAnchor, resolveExitMultiple, anchorRows, exitMultipleRows } from "../src/benchmarks.ts";

test("US pre-seed anchor picks the Carta band for the round size and converts to pre-money", () => {
  const a = resolveAnchor("US", "pre-seed", 300_000);
  assert.ok(a);
  assert.equal(a.preMoneyUsd, 12_000_000 - 300_000);
  assert.match(a.basis.join(" "), /Carta/);
});

test("largest band is open ended", () => {
  const a = resolveAnchor("US", "pre-seed", 4_000_000);
  assert.ok(a);
  assert.equal(a.preMoneyUsd, 35_000_000 - 4_000_000);
});

test("US seed falls back to the all-rounds row", () => {
  const a = resolveAnchor("US", "seed", 3_000_000);
  assert.ok(a);
  assert.equal(a.preMoneyUsd, 24_000_000 - 3_000_000);
});

test("pre-seed without a round size returns null because every US pre-seed row is banded", () => {
  assert.equal(resolveAnchor("US", "pre-seed", undefined), null);
});

test("Türkiye has no bundled anchor, the engine must not invent one", () => {
  assert.equal(resolveAnchor("TR", "pre-seed", 200_000), null);
});

test("every benchmark row carries a source, a url and a date", () => {
  for (const r of anchorRows()) {
    assert.ok(r.source && r.url && r.asOf, `anchor row missing provenance: ${JSON.stringify(r)}`);
    assert.ok(r.valueUsd > 0);
  }
  for (const r of exitMultipleRows()) {
    assert.ok(r.source && r.url && r.asOf, `multiple row missing provenance: ${r.sector}`);
    assert.ok(r.evToSales > 0);
  }
});

test("sector keys are unique and case insensitive on lookup", () => {
  const keys = exitMultipleRows().map((r) => r.sector);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(resolveExitMultiple("Software")?.evToSales, 11.41);
  assert.equal(resolveExitMultiple("nonsense"), null);
});
