import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { AnchorRow, ExitMultipleRow, Region, Source, Stage } from "./types.ts";

const here = dirname(fileURLToPath(import.meta.url));
const benchmarksDir = join(here, "..", "benchmarks");

function loadJson<T>(file: string): T {
  return JSON.parse(readFileSync(join(benchmarksDir, file), "utf8")) as T;
}

let anchorCache: AnchorRow[] | null = null;
let multipleCache: ExitMultipleRow[] | null = null;

export function anchorRows(): AnchorRow[] {
  anchorCache ??= loadJson<{ rows: AnchorRow[] }>("premoney-anchors.json").rows;
  return anchorCache;
}

export function exitMultipleRows(): ExitMultipleRow[] {
  multipleCache ??= loadJson<{ rows: ExitMultipleRow[] }>("exit-multiples.json").rows;
  return multipleCache;
}

export interface ResolvedAnchor {
  preMoneyUsd: number;
  basis: string[];
  source: Source;
}

/**
 * Finds a pre-money anchor for a region, stage and round size. Post-money rows
 * are converted by subtracting the round size, which is the honest approximation
 * when the benchmark is a SAFE cap. Returns null when the benchmarks have no
 * row for the region: the engine never invents an anchor.
 */
export function resolveAnchor(region: Region, stage: Stage, roundSizeUsd: number | undefined): ResolvedAnchor | null {
  const candidates = anchorRows().filter((r) => r.region === region && r.stage === stage);
  if (candidates.length === 0) return null;

  let row: AnchorRow | undefined;
  if (roundSizeUsd !== undefined) {
    row = candidates.find(
      (r) => roundSizeUsd >= r.roundSizeMinUsd && (r.roundSizeMaxUsd === null || roundSizeUsd <= r.roundSizeMaxUsd),
    );
  }
  // A row that covers every round size, if the file has one.
  row ??= candidates.find((r) => r.roundSizeMinUsd === 0 && r.roundSizeMaxUsd === null);
  if (!row) return null;

  const basis: string[] = [];
  let preMoney = row.valueUsd;
  if (row.metric === "median_pre_money_valuation_usd") {
    basis.push(`Benchmark median pre-money for ${region} ${stage}: ${fmt(row.valueUsd)} (${row.source}, ${row.asOf}).`);
  } else {
    const label = row.metric === "median_post_money_safe_cap_usd" ? "median post-money SAFE cap" : "median post-money valuation";
    basis.push(`Benchmark ${label} for ${region} ${stage}${rangeLabel(row)}: ${fmt(row.valueUsd)} (${row.source}, ${row.asOf}).`);
    if (roundSizeUsd !== undefined) {
      preMoney = row.valueUsd - roundSizeUsd;
      basis.push(`Converted to pre-money by subtracting the round size of ${fmt(roundSizeUsd)}: ${fmt(preMoney)}.`);
    } else {
      basis.push("Round size not given, so the post-money figure is used as the anchor unchanged. Expect it to be slightly high.");
    }
  }
  return { preMoneyUsd: preMoney, basis, source: { label: row.source, url: row.url, asOf: row.asOf } };
}

export function resolveExitMultiple(sector: string): ExitMultipleRow | null {
  const key = sector.trim().toLowerCase();
  return exitMultipleRows().find((r) => r.sector === key) ?? null;
}

function rangeLabel(row: AnchorRow): string {
  if (row.roundSizeMinUsd === 0 && row.roundSizeMaxUsd === null) return "";
  if (row.roundSizeMaxUsd === null) return ` (rounds of ${fmt(row.roundSizeMinUsd)} and above)`;
  return ` (rounds of ${fmt(row.roundSizeMinUsd)} to ${fmt(row.roundSizeMaxUsd)})`;
}

export function fmt(usd: number): string {
  const sign = usd < 0 ? "-" : "";
  const abs = Math.abs(usd);
  if (abs >= 999_500) {
    const m = abs / 1_000_000;
    return `${sign}$${Number.isInteger(m) ? m.toFixed(0) : m.toFixed(2)}M`;
  }
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}k`;
  return `${sign}$${Math.round(abs)}`;
}
