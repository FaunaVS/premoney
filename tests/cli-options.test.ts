import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const run = (args: string[], input = "") => spawnSync(process.execPath, [cli, ...args], { input, encoding: "utf8" });
const example = execFileSync(process.execPath, [cli, "example"], { encoding: "utf8" });

test("--format=md and --format md print the same report, before or after the file", () => {
  for (const args of [["compute", "-", "--format=md"], ["compute", "-", "--format", "md"], ["compute", "--format", "md", "-"]]) {
    const r = run(args, example);
    assert.equal(r.status, 0, args.join(" "));
    assert.match(r.stdout, /^# Pre-money valuation/);
  }
});

test("misspelled options and stray arguments are refused", () => {
  for (const args of [["compute", "-", "--formt", "md"], ["compute", "--formt", "md", "-"], ["compute", "-", "extra"], ["compute", "-", "--run"], ["benchmarks", "--format", "md"], ["example", "x"], ["compute", "-", "--format="], ["compute", "-", "--format"], ["compute", "-", "--format=xml"]]) {
    const r = run(args, example);
    assert.equal(r.status, 2, args.join(" "));
    assert.equal(r.stdout, "");
    assert.doesNotMatch(r.stderr, /at .*cli\.ts/);
  }
});

test("a byte order mark does not make the input invalid, and an empty input still is", () => {
  assert.equal(run(["compute", "-"], `\uFEFF${example}`).status, 0);
  for (const bad of ["", "\uFEFF", "{"]) assert.equal(run(["compute", "-"], bad).status, 2);
});

test("--version prints the package version and --help works after a command", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
  assert.equal(run(["--version"]).stdout.trim(), pkg.version);
  assert.match(run(["compute", "--help"]).stdout, /Usage:/);
  assert.equal(run([]).status, 0);
});
