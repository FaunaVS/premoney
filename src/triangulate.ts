import type { Confidence, MethodResult, Triangulation } from "./types.ts";
import { fmt } from "./benchmarks.ts";

/**
 * Four numbers are more useful than one when they are read together. Methods
 * that agree within 20 percent of the median mean the inputs are telling a
 * consistent story. A wide spread is information too: it points at the
 * assumption doing the most work.
 */
export function triangulate(methods: MethodResult[]): Triangulation {
  const usable = methods.filter((m): m is MethodResult & { preMoneyUsd: number } => m.preMoneyUsd !== null);
  const methodsUsed = usable.map((m) => m.method);
  if (usable.length === 0) {
    return { medianUsd: null, lowUsd: null, highUsd: null, spread: null, confidence: "none", methodsUsed, explanation: "No method produced a number. See the notes on each method." };
  }
  const values = usable.map((m) => m.preMoneyUsd).sort((a, b) => a - b);
  const median = medianOf(values);
  const low = values[0]!;
  const high = values[values.length - 1]!;
  // With a median of zero, deviations relative to it are undefined: there is no
  // agreement to measure, so the result cannot be more than low confidence.
  const spread = median > 0 ? (high - low) / median : null;

  let confidence: Confidence;
  const maxDeviation = median > 0 ? Math.max(...values.map((v) => Math.abs(v - median) / median)) : Infinity;
  if (usable.length === 1) confidence = "low";
  else if (maxDeviation <= 0.2) confidence = "high";
  else if (maxDeviation <= 0.5) confidence = "medium";
  else confidence = "low";

  // Agreement is only strong evidence when it comes from answers that were given, from more than one starting point.
  const reservations: string[] = [];
  if (confidence === "high") {
    if (usable.every((m) => m.method === "scorecard" || m.method === "risk-factor-summation")) {
      reservations.push("Scorecard and risk factor summation start from the same anchor, so their agreement is one piece of evidence, not two.");
    }
    const filled = usable.reduce((n, m) => n + (m.defaulted?.length ?? 0), 0);
    if (filled > 0) reservations.push(`${filled} rating${filled > 1 ? "s were" : " was"} missing or unreadable and filled in as neutral; the method notes name ${filled > 1 ? "them" : "it"}.`);
    if (reservations.length > 0) confidence = "medium";
  }

  const parts: string[] = [];
  parts.push(`${usable.length} of ${methods.length} methods produced a number. Median ${fmt(median)}, range ${fmt(low)} to ${fmt(high)}.`);
  if (usable.length === 1) parts.push("One method alone is a data point, not a triangulation.");
  else if (high === 0) parts.push("Every method came out at zero, which usually means the round is larger than the anchor or the revenue plan supports. Check the method notes before reading anything into the range.");
  else if (reservations.length > 0) parts.push(`All methods sit within 20 percent of the median, but confidence is held at medium. ${reservations.join(" ")}`);
  else if (confidence === "high") parts.push("All methods sit within 20 percent of the median. The inputs tell a consistent story; this range is a defensible opening position.");
  else if (confidence === "medium") parts.push("Methods sit within 50 percent of the median. Usable, but check which assumption separates the high and low ends before quoting a number.");
  else {
    const hi = usable.find((m) => m.preMoneyUsd === high)!;
    const lo = usable.find((m) => m.preMoneyUsd === low)!;
    parts.push(`Wide disagreement: ${hi.method} at ${fmt(high)} against ${lo.method} at ${fmt(low)}. ${diagnose(hi.method, lo.method)}`);
  }
  return { medianUsd: Math.round(median), lowUsd: low, highUsd: high, spread: spread === null ? null : round3(spread), confidence, methodsUsed, explanation: parts.join(" ") };
}

function diagnose(highMethod: string, lowMethod: string): string {
  if (highMethod === "vc-method") return "The VC method is driven by the revenue plan and the exit multiple; a founder's year five revenue is usually the number doing the work here.";
  if (lowMethod === "vc-method") return "The VC method is the low end, which usually means the revenue plan is modest relative to the round or the target multiple is steep.";
  if (highMethod === "berkus" || lowMethod === "berkus") return "Berkus is capped and ignores the local market; when it is the outlier, the anchor used by the other methods is the thing to question.";
  return "The scorecard and risk factor methods share an anchor, so a gap between them comes from the factor ratings rather than the market data.";
}

function medianOf(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}
