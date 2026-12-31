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
  premoney --version                                     Print the version

With "example", --format applies with --run; the example input itself is always JSON.
Input shape: see README.md or run "premoney example".`;

const FORMATS = ["json", "md", "markdown"];

interface Command {
  options: string[];
  files: number;
}

const COMMANDS: Record<string, Command> = {
  compute: { options: ["--format"], files: 1 },
  example: { options: ["--run", "--format"], files: 0 },
  benchmarks: { options: [], files: 0 },
};

function main(argv: string[]): number {
  const [cmd, ...rest] = argv;
  if (!cmd || argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    return 0;
  }
  if (cmd === "--version" || cmd === "-v") {
    console.log(version());
    return 0;
  }
  const allowed = COMMANDS[cmd];
  if (!allowed) {
    console.error(`Unknown command "${cmd}".\n\n${USAGE}`);
    return 2;
  }
  const parsed = parseArgs(rest, allowed);
  if (typeof parsed === "string") {
    console.error(parsed);
    return 2;
  }
  const { format, run, files } = parsed;
  if (cmd === "example") {
    if (run) return emit(valuate(exampleInput()), format);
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
    const [file] = files;
    if (file === undefined) {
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
      // Windows editors and PowerShell often save JSON with a byte order mark.
      input = JSON.parse(raw.replace(/^\uFEFF/, "")) as ValuationInput;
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
  return 2;
}

function emit(result: ReturnType<typeof valuate>, format: string): number {
  if (format === "md" || format === "markdown") console.log(formatMarkdown(result));
  else console.log(JSON.stringify(result, null, 2));
  return 0;
}

interface Args {
  format: string;
  run: boolean;
  files: string[];
}

/** Reads the options a command accepts. Returns the message to print when something is not understood. */
function parseArgs(args: string[], allowed: Command): Args | string {
  const parsed: Args = { format: "json", run: false, files: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    const eq = arg.indexOf("=");
    const name = arg.startsWith("--") && eq > 0 ? arg.slice(0, eq) : arg;
    if (name === "--format" && allowed.options.includes(name)) {
      const value = name === arg ? args[++i] : arg.slice(eq + 1);
      if (value === undefined || !FORMATS.includes(value)) {
        return `--format needs one of ${FORMATS.join(", ")}${value ? `, not "${value}"` : ""}.`;
      }
      parsed.format = value;
    } else if (arg === "--run" && allowed.options.includes(arg)) {
      parsed.run = true;
    } else if (arg.startsWith("-") && arg !== "-") {
      return `Unknown option "${arg}". Run "premoney --help" for the options.`;
    } else if (parsed.files.length < allowed.files) {
      parsed.files.push(arg);
    } else {
      return `Unexpected argument "${arg}".`;
    }
  }
  return parsed;
}

/** package.json sits one level above both src/ and dist/. */
function version(): string {
  return (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;
}

process.exitCode = main(process.argv.slice(2));
