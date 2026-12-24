import { test } from "node:test";
import assert from "node:assert/strict";
import { valuate, exampleInput } from "../src/index.ts";

test("a missing round size is named as the reason there is no anchor", () => {
  const input = exampleInput();
  delete input.company.roundSizeUsd;
  const notes = valuate(input).notes.join(" ");
  assert.match(notes, /roundSizeUsd/);
  assert.doesNotMatch(notes, /carry no pre-money anchor/);
});

test("region and stage casing does not hide the benchmarks", () => {
  const input = exampleInput();
  input.company.region = "us" as "US";
  input.company.stage = "Pre-Seed" as "pre-seed";
  const r = valuate(input);
  assert.ok(r.methods.find((m) => m.method === "scorecard")!.preMoneyUsd! > 0);
  assert.equal(r.company.region, "US");
});

test("an invalid round size is named as the reason, not the region", () => {
  for (const bad of [-5, "abc", 0]) {
    const input = exampleInput();
    input.company.roundSizeUsd = bad as number;
    const r = valuate(input);
    const notes = r.notes.join(" ");
    assert.match(notes, /company\.roundSizeUsd .* is not a positive number/, `value ${JSON.stringify(bad)}`);
    assert.doesNotMatch(notes, /carry no pre-money anchor/, `value ${JSON.stringify(bad)}`);
    assert.equal(r.methods.find((m) => m.method === "scorecard")!.preMoneyUsd, null);
  }
});

test("a numeric string round size is read as a number", () => {
  const input = exampleInput();
  const expected = valuate(input).methods.find((m) => m.method === "scorecard")!.preMoneyUsd;
  input.company.roundSizeUsd = "500000" as unknown as number;
  const r = valuate(input);
  assert.equal(r.company.roundSizeUsd, 500000);
  assert.equal(r.methods.find((m) => m.method === "scorecard")!.preMoneyUsd, expected);
});
