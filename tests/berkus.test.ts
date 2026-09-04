import { test } from "node:test";
import assert from "node:assert/strict";
import { berkus } from "../src/methods/berkus.ts";

test("berkus tops out at 2.5M when every factor is fully achieved", () => {
  const r = berkus({ soundIdea: 1, prototype: 1, qualityTeam: 1, strategicRelationships: 1, productRollout: 1 });
  assert.equal(r.preMoneyUsd, 2_500_000);
  assert.equal(r.notes.length, 0);
});

test("berkus scales each factor by its score", () => {
  const r = berkus({ soundIdea: 0.5, prototype: 0, qualityTeam: 1, strategicRelationships: 0.2, productRollout: 0 });
  assert.equal(r.preMoneyUsd, 250_000 + 0 + 500_000 + 100_000 + 0);
  assert.equal(r.breakdown.qualityTeam, 500_000);
});

test("berkus clamps out of range scores and says so", () => {
  const r = berkus({ soundIdea: 1.5, prototype: -1, qualityTeam: 1, strategicRelationships: 1, productRollout: 1 });
  assert.equal(r.preMoneyUsd, 2_000_000);
  assert.equal(r.notes.length, 2);
});

test("berkus honours a regional scale", () => {
  const r = berkus({ soundIdea: 1, prototype: 1, qualityTeam: 1, strategicRelationships: 1, productRollout: 1 }, { berkusScale: 0.4 });
  assert.equal(r.preMoneyUsd, 1_000_000);
  assert.match(r.notes[0]!, /scaled by 0.4/);
});
