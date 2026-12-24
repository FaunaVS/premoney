import type { Ownership, ValuationResult } from "./types.ts";
import { fmt } from "./benchmarks.ts";

const METHOD_LABEL: Record<string, string> = {
  berkus: "Berkus",
  scorecard: "Scorecard",
  "risk-factor-summation": "Risk Factor Summation",
  "vc-method": "VC method",
};

/** Markdown report, written for a founder to read and an agent to quote. */
export function formatMarkdown(result: ValuationResult): string {
  const { company, methods, triangulation } = result;
  const lines: string[] = [];
  lines.push(`# Pre-money valuation${company.name ? `: ${company.name}` : ""}`);
  lines.push("");
  lines.push(`${company.stage}, ${company.region}, sector ${company.sector}${company.roundSizeUsd ? `, raising ${fmt(company.roundSizeUsd)}` : ""}.`);
  lines.push("");
  lines.push("## Result");
  lines.push("");
  if (triangulation.medianUsd !== null) {
    lines.push(`Range ${fmt(triangulation.lowUsd!)} to ${fmt(triangulation.highUsd!)}, median ${fmt(triangulation.medianUsd)}. Confidence: ${triangulation.confidence}.`);
  } else {
    lines.push("No number produced.");
  }
  lines.push("");
  lines.push(triangulation.explanation);
  if (result.ownership) {
    const o = result.ownership;
    lines.push("");
    lines.push(`${ownershipSentence(o)} ${o.basis}`);
  }
  lines.push("");
  lines.push("| Method | Pre-money | Status |");
  lines.push("| --- | --- | --- |");
  for (const m of methods) {
    lines.push(`| ${METHOD_LABEL[m.method] ?? m.method} | ${m.preMoneyUsd === null ? "n/a" : fmt(m.preMoneyUsd)} | ${m.preMoneyUsd === null ? "could not run" : "ok"} |`);
  }
  lines.push("");
  for (const m of methods) {
    lines.push(`## ${METHOD_LABEL[m.method] ?? m.method}`);
    lines.push("");
    for (const b of m.basis) lines.push(`- ${b}`);
    for (const n of m.notes) lines.push(`- Note: ${n}`);
    if (m.sources.length) {
      lines.push("");
      lines.push(`Sources: ${m.sources.map((s) => (s.url ? `[${s.label}](${s.url}) (${s.asOf})` : `${s.label} (${s.asOf})`)).join("; ")}`);
    }
    lines.push("");
  }
  lines.push("## Notes");
  lines.push("");
  for (const n of result.notes) lines.push(`- ${n}`);
  lines.push("");
  return lines.join("\n");
}

function ownershipSentence(o: Ownership): string {
  const raising = `Raising ${fmt(o.roundSizeUsd)}`;
  const { investorShareAtLow: low, investorShareAtMedian: median, investorShareAtHigh: high } = o;
  if (low !== null && median !== null && high !== null) {
    return `${raising} at this range gives the investors ${pct(high)} to ${pct(low)} of the company, ${pct(median)} at the median.`;
  }
  const known = [high === null ? null : `${pct(high)} at the high end`, median === null ? null : `${pct(median)} at the median`].filter(Boolean).join(" and ");
  return `${raising} gives the investors this share of the company: ${known}. No share is given where the pre-money is $0: check the notes on the method that came out at zero.`;
}

function pct(share: number): string {
  return `${(share * 100).toFixed(1)}%`;
}
