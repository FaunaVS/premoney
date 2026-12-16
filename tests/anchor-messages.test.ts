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
