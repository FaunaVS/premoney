import { test } from "node:test";
import assert from "node:assert/strict";
import { valuate, vcMethod, formatMarkdown, exampleInput } from "../src/index.ts";

const vc = { exitYearRevenueUsd: 6_000_000, targetMultiple: 20, investmentUsd: 250_000, expectedFutureDilution: 0.45 };
const caveat = /includes lenders' debt/;

test("the bundled fintech multiple carries its caveat and the number is unchanged", () => {
  for (const sector of ["fintech", " FinTech "]) {
    const r = vcMethod(vc, sector);
    assert.equal(r.preMoneyUsd, 2_870_150);
    assert.match(r.notes.join(" "), caveat);
  }
});

test("no caveat for an overridden multiple, another sector or a method that did not run", () => {
  assert.doesNotMatch(vcMethod({ ...vc, exitMultipleOverride: 5.22 }, "fintech").notes.join(" "), caveat);
  assert.doesNotMatch(vcMethod(vc, "software").notes.join(" "), caveat);
  assert.doesNotMatch(vcMethod({ ...vc, targetMultiple: 0 }, "fintech").notes.join(" "), caveat);
});

test("the Markdown report shows the caveat", () => {
  const input = exampleInput();
  input.company.sector = "fintech";
  assert.match(formatMarkdown(valuate(input)), caveat);
});
