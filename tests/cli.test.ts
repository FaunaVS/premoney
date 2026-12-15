import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

function run(...args: string[]): string {
  return execFileSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

test("help shows the --run flag on the example line", () => {
  const exampleLine = run("--help").split("\n").find((l) => l.trim().startsWith("premoney example"));
  assert.ok(exampleLine, "help has a line for premoney example");
  assert.match(exampleLine, /\[--run\]/);
});

test("help says --format only shapes the result printed with --run", () => {
  assert.match(run("--help"), /--format applies with --run/);
});

test("example prints an input that compute accepts", () => {
  const input = JSON.parse(run("example"));
  assert.ok(input.company?.region);
});

test("example --run --format md prints the Markdown report", () => {
  assert.match(run("example", "--run", "--format", "md"), /^# Pre-money valuation:/);
});
