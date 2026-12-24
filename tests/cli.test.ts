import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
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

function fail(input: string | undefined, ...args: string[]): { status: number | null; stderr: string } {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", input });
  return { status: r.status, stderr: r.stderr };
}

test("compute on a missing file prints one line and exits 2", () => {
  const r = fail(undefined, "compute", "does-not-exist.json");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Cannot read "does-not-exist\.json": no such file/);
  assert.doesNotMatch(r.stderr, /at main|node:fs/);
});

test("compute on input that is not an object prints one line and exits 2", () => {
  for (const input of ["null", "42", "[]"]) {
    const r = fail(input, "compute", "-");
    assert.equal(r.status, 2, `input ${input}`);
    assert.match(r.stderr, /must be a JSON object/, `input ${input}`);
    assert.doesNotMatch(r.stderr, /TypeError/, `input ${input}`);
  }
});

test("an unknown or missing --format value is reported, not ignored", () => {
  for (const args of [["example", "--run", "--format", "xml"], ["example", "--run", "--format"]]) {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
    assert.equal(r.status, 2, args.join(" "));
    assert.match(r.stderr, /--format needs one of json, md, markdown/, args.join(" "));
    assert.equal(r.stdout, "", args.join(" "));
  }
});

test("--format markdown is accepted as an alias of md", () => {
  assert.match(run("example", "--run", "--format", "markdown"), /^# Pre-money valuation:/);
});
