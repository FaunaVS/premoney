import { test } from "node:test";
import assert from "node:assert/strict";
import { valuate, exampleInput } from "../src/index.ts";

test("a round size that differs from the VC investment gets a note, the number is unchanged", () => {
  const input = exampleInput();
  const expected = valuate(input).methods.find((m) => m.method === "vc-method")!.preMoneyUsd;
  input.company.roundSizeUsd = 250_000;
  const r = valuate(input);
  assert.match(r.notes.join(" "), /company\.roundSizeUsd is 250000 but vc\.investmentUsd is 500000/);
  assert.equal(r.methods.find((m) => m.method === "vc-method")!.preMoneyUsd, expected);
});

test("no mismatch note when the two amounts match or one is missing", () => {
  const same = exampleInput();
  const noRound = exampleInput();
  delete noRound.company.roundSizeUsd;
  const noVc = exampleInput();
  delete noVc.vc;
  for (const input of [same, noRound, noVc]) {
    assert.doesNotMatch(valuate(input).notes.join(" "), /but vc\.investmentUsd is/);
  }
});
