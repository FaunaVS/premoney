# Changelog

Notable changes, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org). A changed benchmark value is a minor release, because outputs move.

## Unreleased

### Added

- A VC method result that uses the bundled `fintech` multiple now says that the figure includes lenders' debt and can overstate the value of a company that does not lend from its own balance sheet. The number is unchanged.
- `ownership` in the result, and one line in the Markdown report: when `company.roundSizeUsd` is given, the share of the company the round costs at the low, median and high pre-money, using round / (pre-money + round). A $0 pre-money gets no share instead of 100 percent.

### Fixed

- An unknown option or a stray argument, such as `--formt md`, is reported with exit code 2 instead of being ignored, and `--format=md` works.
- An input file that starts with a byte order mark, as Windows tools often write it, is read instead of being rejected as invalid JSON.
- `premoney --version` prints the version.
- A `berkus`, `scorecard` or `riskFactor` block that is empty, misspelled or not an object no longer runs on neutral values and reports high confidence; the method is left out and the result says why.
- Unknown field names in the input and in the rating blocks are reported.
- Confidence is no longer `high` when a rating was filled in as neutral, or when only Scorecard and Risk Factor Summation, which share one anchor, agree.
- `premoney compute` with a file that does not exist, or with input that is `null`, a number or an array, now prints one line and exits with code 2 instead of a Node stack trace.
- A negative or non numeric `company.roundSizeUsd` is reported as such instead of as a region without benchmarks. A numeric string such as `"500000"` is read as a number.
- When the median is zero, triangulation no longer reports high confidence and a consistent story. Two methods at $0 and one at $5M used to read as agreement; the result is now low confidence with a null spread, and an all-zero result says why.
- The Scorecard note on unusual ratios now fires outside 0.5 to 1.5, the range its own message and the agent skill name. It used to fire only outside 0.25 to 2, so a ratio of 1.8 passed without comment. Only the notes change, never the number.
- `--format` with an unknown value, or with no value, is reported and exits with code 2 instead of printing JSON silently.
- The VC method no longer assumes a 20x target multiple when `vc.targetMultiple` is missing or not a number, and no longer accepts a target below 1x. It names the field and does not run, like the other VC inputs.
- `vc.exitMultipleOverride` of 0 is reported as invalid instead of producing a zero valuation with a note blaming the revenue plan.
- Calling `valuate` from the library with a `vc` block but no `company.sector` no longer throws. The VC method names the missing field.

### Changed

- The README roadmap marks input validation as done in 0.1.1.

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
