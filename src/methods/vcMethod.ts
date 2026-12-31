import type { MethodResult, Source, VcMethodInputs } from "../types.ts";
import { fmt, resolveExitMultiple } from "../benchmarks.ts";

/**
 * The venture capital method (Sahlman, Harvard Business School): work back
 * from an exit. Exit value = exit-year revenue x sector EV/Sales; post-money
 * today = exit value / target multiple, thinned by the dilution expected before
 * exit; pre-money = post-money minus this round.
 */
export function vcMethod(inputs: VcMethodInputs, sector: string | undefined): MethodResult {
  const sources: Source[] = [
    { label: "William Sahlman, The Venture Capital Method, HBS note 9-288-006", asOf: "1987" },
  ];
  const notes: string[] = [];
  const basis: string[] = [];

  let multiple: number;
  const missing: string[] = [];
  if (!isAmount(inputs.exitYearRevenueUsd)) missing.push("vc.exitYearRevenueUsd");
  if (!isAmount(inputs.investmentUsd)) missing.push("vc.investmentUsd");
  if (!(Number.isFinite(inputs.targetMultiple) && inputs.targetMultiple >= 1)) missing.push("vc.targetMultiple (the return the investor targets, 1 or more; 10 to 30 is typical at pre-seed)");
  if (inputs.exitMultipleOverride !== undefined && !(isAmount(inputs.exitMultipleOverride) && inputs.exitMultipleOverride > 0)) missing.push("vc.exitMultipleOverride (a positive EV/Sales multiple)");
  if (inputs.exitMultipleOverride === undefined && typeof sector !== "string") missing.push("company.sector (needed to look up the exit multiple, or pass vc.exitMultipleOverride)");
  const rawDilution = inputs.expectedFutureDilution ?? 0;
  if (!isAmount(rawDilution) || rawDilution >= 1) missing.push("vc.expectedFutureDilution (a share from 0 to below 1, for example 0.4 for 40 percent)");
  if (missing.length > 0) {
    return {
      method: "vc-method",
      preMoneyUsd: null,
      basis: [],
      breakdown: {},
      sources,
      notes: [`The VC method could not run. Missing or invalid: ${missing.join(", ")}.`],
    };
  }

  if (inputs.exitMultipleOverride !== undefined) {
    multiple = inputs.exitMultipleOverride;
    basis.push(`Exit multiple supplied directly: ${multiple.toFixed(2)}x revenue.`);
  } else {
    const row = resolveExitMultiple(sector!);
    if (!row) {
      return {
        method: "vc-method",
        preMoneyUsd: null,
        basis: [],
        breakdown: {},
        sources,
        notes: [`No EV/Sales multiple for sector "${sector}". Use one of the keys in benchmarks/exit-multiples.json or pass vc.exitMultipleOverride.`],
      };
    }
    multiple = row.evToSales;
    if (row.note) notes.push(row.note);
    sources.unshift({ label: `${row.source}, ${row.label}`, url: row.url, asOf: row.asOf });
    basis.push(`Sector "${row.label}" trades at ${multiple.toFixed(2)}x EV/Sales (${row.source}, ${row.asOf}). Public multiples overstate what a private buyer pays; treat this as the optimistic end.`);
  }

  const target = inputs.targetMultiple;
  const dilution = rawDilution;

  const exitValue = inputs.exitYearRevenueUsd * multiple;
  const postMoneyUndiluted = exitValue / target;
  const postMoney = postMoneyUndiluted * (1 - dilution);
  const preMoney = Math.max(0, postMoney - inputs.investmentUsd);

  basis.push(`Exit value: ${fmt(inputs.exitYearRevenueUsd)} exit-year revenue x ${multiple.toFixed(2)} = ${fmt(exitValue)}.`);
  basis.push(`Post-money today at a ${target}x target: ${fmt(exitValue)} / ${target} = ${fmt(postMoneyUndiluted)}.`);
  if (dilution > 0) basis.push(`Thinned for ${(dilution * 100).toFixed(0)}% expected future dilution: ${fmt(postMoney)}.`);
  basis.push(`Pre-money: ${fmt(postMoney)} minus the ${fmt(inputs.investmentUsd)} round = ${fmt(preMoney)}.`);
  if (postMoney - inputs.investmentUsd < 0) notes.push("The round is larger than the implied post-money; pre-money floored at zero. Either the revenue plan is too small for this round or the target multiple is too high.");

  return {
    method: "vc-method",
    preMoneyUsd: Math.round(preMoney),
    basis,
    breakdown: {
      exitMultiple: multiple,
      exitValueUsd: Math.round(exitValue),
      postMoneyUndilutedUsd: Math.round(postMoneyUndiluted),
      postMoneyUsd: Math.round(postMoney),
      investmentUsd: inputs.investmentUsd,
    },
    sources,
    notes,
  };
}

function isAmount(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}
