# Changelog

Notable changes, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org). A changed benchmark value is a minor release, because outputs move.

## Unreleased

### Fixed

- The VC method no longer assumes a 20x target multiple when `vc.targetMultiple` is missing or not a number, and no longer accepts a target below 1x. It names the field and does not run, like the other VC inputs.
- `vc.exitMultipleOverride` of 0 is reported as invalid instead of producing a zero valuation with a note blaming the revenue plan.
- Calling `valuate` from the library with a `vc` block but no `company.sector` no longer throws. The VC method names the missing field.

## 0.1.1 (2026-12-21)

Input validation and clearer messages. Thanks to [@MustafaKemal0146](https://github.com/MustafaKemal0146) for #6, #7 and #8, the first outside contributions.

### Fixed

- A missing `company.roundSizeUsd` is now reported as such instead of as a region without benchmarks.
- `company.region` and `company.stage` are accepted in any casing.
- `premoney --help` now shows the `--run` flag on the `example` line and says that `--format` applies to the result printed with `--run`.
- The VC method no longer prints `$NaN` when an input is missing, and no longer replaces an out of range `expectedFutureDilution` (for example `40`) with 0. It reports the field and does not run.
- A Berkus score that is not a number no longer crashes the CLI.
- A negative or non numeric Scorecard ratio is treated as average and noted, so it can no longer produce a negative valuation.
- Scorecard is floored at zero when the round is larger than the benchmark post-money.
- A non numeric `anchors.preMoneyAnchorUsd` or `anchors.berkusScale` is reported instead of producing `$NaN`.

### Changed

- The build sets `rootDir`, so it also works with TypeScript 7. The published files are unchanged.
- The README input reference describes the new validation, the accepted casing for `company.region` and `company.stage`, and the range of `vc.expectedFutureDilution`.

## 0.1.0 (2026-12-15)

First public release, published on npm as `@faunavs/premoney`. The command it installs is still `premoney`.

### Added

- Open source groundwork: contributing guide, code of conduct, issue and pull request templates, Dependabot, and CI on Node 22 and 24.
- Four pre-revenue valuation methods: Berkus, Scorecard, Risk Factor Summation and the VC method.
- Triangulation with median, range, spread and a confidence level.
- Benchmarks: Carta US pre-seed SAFE caps by round size, US seed median post-money, Damodaran EV/Sales by sector.
- CLI with `compute`, `example` and `benchmarks`, JSON and Markdown output.
- Agent skill in `skills/premoney/SKILL.md`.
