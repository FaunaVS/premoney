#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { valuate } from "./index.ts";
import { formatMarkdown } from "./format.ts";
import { exampleInput } from "./example.ts";
import { anchorRows, exitMultipleRows } from "./benchmarks.ts";
import type { ValuationInput } from "./types.ts";

const USAGE = `premoney: pre-revenue startup valuation, four methods side by side.

Usage:
  premoney compute <input.json | -> [--format json|md]   Run the methods on an input file (or stdin with -)
  premoney example [--run] [--format json|md]            Print a worked example input; with --run, print its result instead
  premoney benchmarks                                    List the bundled benchmark rows and their sources

With "example", --format applies with --run; the example input itself is always JSON.
Input shape: see README.md or run "premoney example".`;

const FORMATS = ["json", "md", "markdown"];

function main(argv: string[]): number {
  const [cmd, ...rest] = argv;
  const requested = flag(rest, "--format");
  if (rest.includes("--format") && (requested === undefined || !FORMATS.includes(requested))) {
    console.error(`--format needs one of ${FORMATS.join(", ")}${requested === undefined ? "" : `, not "${requested}"`}.`);
    return 2;
  }
  const format = requested ?? "json";
  if (!cmd || cmd === "--help" || cmd === "-h") {
    console.log(USAGE);
    return 0;
  }
  if (cmd === "example") {
    if (rest.includes("--run")) return emit(valuate(exampleInput()), format);
    console.log(JSON.stringify(exampleInput(), null, 2));
    return 0;
  }
  if (cmd === "benchmarks") {
    console.log("Pre-money anchors:");
    for (const r of anchorRows()) console.log(`  ${r.region} ${r.stage} ${r.metric} rounds ${r.roundSizeMinUsd}..${r.roundSizeMaxUsd ?? "inf"}: ${r.valueUsd} (${r.source}, ${r.asOf})`);
    console.log("Exit multiples (EV/Sales):");
    for (const r of exitMultipleRows()) console.log(`  ${r.sector.padEnd(20)} ${r.evToSales.toFixed(2)}x  ${r.label} (${r.source}, ${r.asOf})`);
    return 0;
  }
  if (cmd === "compute") {
    const file = rest.find((a) => !a.startsWith("--") && a !== format);
    if (!file) {
      console.error("compute needs an input file, or - for stdin.");
      return 2;
    }
    let raw: string;
    try {
      raw = file === "-" ? readFileSync(0, "utf8") : readFileSync(file, "utf8");
    } catch (e) {
      const reason = (e as NodeJS.ErrnoException).code === "ENOENT" ? "no such file" : (e as Error).message;
      console.error(`Cannot read ${file === "-" ? "stdin" : `"${file}"`}: ${reason}.`);
      return 2;
    }
    let input: ValuationInput;
    try {
      input = JSON.parse(raw) as ValuationInput;
    } catch (e) {
      console.error(`Input is not valid JSON: ${(e as Error).message}`);
      return 2;
    }
    if (input === null || typeof input !== "object" || Array.isArray(input)) {
      console.error("Input must be a JSON object with a company block. Run \"premoney example\" for the shape.");
      return 2;
    }
    if (!input.company?.region || !input.company?.stage || !input.company?.sector) {
      console.error("company.region, company.stage and company.sector are required.");
      return 2;
    }
    return emit(valuate(input), format);
  }
  console.error(`Unknown command "${cmd}".\n\n${USAGE}`);
  return 2;
}

function emit(result: ReturnType<typeof valuate>, format: string): number {
  if (format === "md" || format === "markdown") console.log(formatMarkdown(result));
  else console.log(JSON.stringify(result, null, 2));
  return 0;
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

process.exitCode = main(process.argv.slice(2));
