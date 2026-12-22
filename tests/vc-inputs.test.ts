import { test } from "node:test";
import assert from "node:assert/strict";
import { vcMethod } from "../src/methods/vcMethod.ts";
import { valuate } from "../src/index.ts";

const good = { exitYearRevenueUsd: 10_000_000, targetMultiple: 20, investmentUsd: 500_000 };

test("vc method does not invent a target multiple when it is missing or not a number", () => {
  for (const targetMultiple of [undefined, "abc", Number.NaN]) {
    const r = vcMethod({ ...good, targetMultiple } as unknown as typeof good, "software");
    assert.equal(r.preMoneyUsd, null, `targetMultiple ${String(targetMultiple)} should stop the method`);
    assert.match(r.notes.join(" "), /vc\.targetMultiple/);
  }
});

test("vc method rejects a target multiple below 1x", () => {
  const r = vcMethod({ ...good, targetMultiple: 0.5 }, "software");
  assert.equal(r.preMoneyUsd, null);
  assert.match(r.notes.join(" "), /vc\.targetMultiple/);
});

test("vc method rejects an exit multiple override of zero", () => {
  const r = vcMethod({ ...good, exitMultipleOverride: 0 }, "software");
  assert.equal(r.preMoneyUsd, null);
  assert.match(r.notes.join(" "), /vc\.exitMultipleOverride/);
});

test("valuate with a vc block but no sector reports it instead of throwing", () => {
  const company = { region: "US", stage: "pre-seed", roundSizeUsd: 500_000 } as unknown as Parameters<typeof valuate>[0]["company"];
  const r = valuate({ company, vc: good });
  const vc = r.methods.find((m) => m.method === "vc-method")!;
  assert.equal(vc.preMoneyUsd, null);
  assert.match(vc.notes.join(" "), /company\.sector/);
});
