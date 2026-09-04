import type { MethodResult, Source, VcMethodInputs } from "../types.ts";
import { fmt, resolveExitMultiple } from "../benchmarks.ts";

/**
 * The venture capital method (Sahlman, Harvard Business School): work back
 * from an exit. Exit value = exit-year revenue x sector EV/Sales; post-money
 * today = exit value / target multiple, thinned by the dilution expected before
 * exit; pre-money = post-money minus this round.
 */
export function vcMethod(inputs: VcMethodInputs, sector: string): MethodResult {
  const sources: Source[] = [
    { label: "William Sahlman, The Venture Capital Method, HBS note 9-288-006", asOf: "1987" },
  ];
  const notes: string[] = [];
  const basis: string[] = [];

  let multiple: number;
  if (inputs.exitMultipleOverride !== undefined) {
    multiple = inputs.exitMultipleOverride;
    basis.push(`Exit multiple supplied directly: ${multiple.toFixed(2)}x revenue.`);
  } else {
    const row = resolveExitMultiple(sector);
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
    sources.unshift({ label: `${row.source}, ${row.label}`, url: row.url, asOf: row.asOf });
    basis.push(`Sector "${row.label}" trades at ${multiple.toFixed(2)}x EV/Sales (${row.source}, ${row.asOf}). Public multiples overstate what a private buyer pays; treat this as the optimistic end.`);
  }

  if (!(inputs.targetMultiple > 0)) notes.push("targetMultiple must be positive; using 20x.");
  const target = inputs.targetMultiple > 0 ? inputs.targetMultiple : 20;
  const dilution = clampDilution(inputs.expectedFutureDilution ?? 0, notes);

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

function clampDilution(value: number, notes: string[]): number {
  if (value < 0 || value >= 1 || Number.isNaN(value)) {
    notes.push(`expectedFutureDilution ${value} is outside 0 to 0.99; using 0.`);
    return 0;
  }
  return value;
}
