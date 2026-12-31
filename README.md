# premoney

**What is a company worth before it has revenue?** Four answers, side by side, with the arithmetic and the sources shown.

[![CI](https://github.com/FaunaVS/premoney/actions/workflows/ci.yml/badge.svg)](https://github.com/FaunaVS/premoney/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/node-%3E%3D22.18-339933)](package.json)
[![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20dependencies-0-blue)](package.json)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

premoney runs the four methods angel investors actually use on pre-seed and seed companies, **Berkus, Scorecard, Risk Factor Summation and the VC method**, against benchmark data that names its source and date. It returns a range, a confidence level and a plain explanation of which assumption is doing the work.

It is three things in one small package:

- a **deterministic engine** with no runtime dependencies, usable as a TypeScript library;
- a **CLI** that reads a JSON file and prints JSON or Markdown;
- an **agent skill**, so Claude Code and compatible agents can run the founder interview for you.

Built by [Fauna Venture Studio](https://fauna-studio.com), where the question comes up every week. Open sourced because the answer should not depend on who you happen to ask.

## Contents

- [What you get](#what-you-get)
- [Quick start](#quick-start)
- [Use it with an AI agent](#use-it-with-an-ai-agent)
- [Use it as a library](#use-it-as-a-library)
- [Input reference](#input-reference)
- [Why four methods](#why-four-methods)
- [The methods](#the-methods)
- [Where the data comes from](#where-the-data-comes-from)
- [Honest limits](#honest-limits)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## What you get

Run against the bundled Istanbul fintech example (`examples/istanbul-fintech.json`), the Markdown output opens like this:

```text
# Pre-money valuation: Example Istanbul fintech

pre-seed, TR, sector fintech, raising $250k.

## Result

Range $1.40M to $2.87M, median $2.42M. Confidence: medium.

| Method                | Pre-money | Status |
| --------------------- | --------- | ------ |
| Berkus                | $1.40M    | ok     |
| Scorecard             | $2.60M    | ok     |
| Risk Factor Summation | $2.25M    | ok     |
| VC method             | $2.87M    | ok     |
```

Below the table, every method shows its full trail: each factor, its weight, the anchor it started from, where that anchor came from and on what date. Nothing is a black box, so a founder can defend each line in the room and an investor can check it.

## Quick start

Needs **Node 22.18 or newer**. Nothing else.

```bash
npx @faunavs/premoney example > input.json        # a worked example to edit
npx @faunavs/premoney compute input.json --format md
```

To keep the `premoney` command around, install it once with `npm install -g @faunavs/premoney`; the commands below then work without `npx`.

| Command | What it does |
| --- | --- |
| `premoney compute <file \| -> [--format json\|md]` | Run every method the input has data for. `-` reads stdin. |
| `premoney example` | Print a complete example input to start from. |
| `premoney example --run [--format json\|md]` | Print the example's result instead. |
| `premoney benchmarks` | List every benchmark row the engine knows, with source and date. |
| `premoney --version` | Print the version. |

`--format json` (the default) returns the full breakdown: per-factor contributions, intermediate figures, sources and notes.

### From source

```bash
git clone https://github.com/FaunaVS/premoney.git
cd premoney
npm install
node src/cli.ts compute examples/istanbul-fintech.json --format md
```

Node runs the TypeScript sources directly; there is no build step for local use.

## Use it with an AI agent

The interview is the hard part: turning "we have a great team" into a score, and refusing to invent market data. The skill in [`skills/premoney/SKILL.md`](skills/premoney/SKILL.md) teaches an agent how to run it.

```bash
npx skills add FaunaVS/premoney
```

Then ask: *"What should we raise our pre-seed on?"* The agent asks the questions in a fixed order, asks for evidence rather than adjectives, writes the JSON, runs the engine and explains the range. It is told never to make up an anchor for a market the benchmarks do not cover.

## Use it as a library

```bash
npm install @faunavs/premoney
```

```ts
import { valuate, formatMarkdown } from "@faunavs/premoney";

const result = valuate({
  company: { region: "US", stage: "pre-seed", sector: "software", roundSizeUsd: 500_000 },
  berkus: { soundIdea: 0.8, prototype: 0.7, qualityTeam: 0.9, strategicRelationships: 0.4, productRollout: 0.2 },
  scorecard: { team: 1.25, market: 1.1, product: 1.0, competition: 0.9, salesMarketing: 0.8, additionalInvestment: 1.0, other: 1.0 },
  riskFactor: { management: 1, stage: 0, legislation: 0, manufacturing: 1, sales: -1, funding: 0, competition: -1, technology: 1, litigation: 0, international: 0, reputation: 0, exit: 1 },
  vc: { exitYearRevenueUsd: 12_000_000, targetMultiple: 20, investmentUsd: 500_000, expectedFutureDilution: 0.4 },
});

console.log(result.triangulation.medianUsd, result.triangulation.confidence);
console.log(formatMarkdown(result));
```

Every method can be called on its own too: `berkus`, `scorecard`, `riskFactorSummation`, `vcMethod`, plus `triangulate`, `resolveAnchor`, `resolveExitMultiple`, `anchorRows` and `exitMultipleRows`. All types are exported from the package root. The engine is pure: same input, same output, no network, no clock except the `generatedAt` stamp.

## Input reference

Only `company` is required, with `region`, `stage` and `sector`. Each method runs when its block is present and is skipped otherwise, so you can start with one method and add the rest later.

A value of the wrong type or out of range is never used silently. It is replaced by a neutral value, or the method does not run, and the result notes say which field it was. A `berkus`, `scorecard` or `riskFactor` block with no readable rating does not run at all. Ratings must be numbers, not strings such as `"0.6"`, and unknown field names are reported.

| Field | Type | Meaning |
| --- | --- | --- |
| `company.region` | `"US" \| "EU" \| "TR" \| "OTHER"` | Picks the benchmark anchor. Any casing works, so `"us"` is read as `"US"`. Regions without a row need `anchors.preMoneyAnchorUsd`. |
| `company.stage` | `"pre-seed" \| "seed"` | Picks the benchmark anchor. Any casing works. |
| `company.sector` | string | Key into `benchmarks/exit-multiples.json`, for example `software` or `fintech`. `premoney benchmarks` lists them. |
| `company.roundSizeUsd` | number | Size of the round. Selects the round-size band and converts post-money to pre-money. The US pre-seed benchmarks need it; without it the result says so. |
| `company.name` | string | Optional, used in the Markdown title. |
| `anchors.preMoneyAnchorUsd` | number | Average pre-money of comparable companies. Overrides the benchmark. |
| `anchors.anchorSource` | string | Where that number came from. Required with the anchor, and printed in the result. |
| `anchors.berkusScale` | number | Shrinks the Berkus cap for markets with smaller rounds. `1` is the original 500k USD per factor. |
| `berkus.*` | 5 numbers, 0 to 1 | `soundIdea`, `prototype`, `qualityTeam`, `strategicRelationships`, `productRollout`. |
| `scorecard.*` | 7 ratios | `team`, `market`, `product`, `competition`, `salesMarketing`, `additionalInvestment`, `other`. `1` is an average peer, `1.25` is 25 percent stronger. |
| `anchors.riskFactorScale` | number | Shrinks the 250k USD Risk Factor Summation step for markets with smaller rounds. `1` is the original. |
| `riskFactor.*` | 12 ratings, -2 to +2 | `management`, `stage`, `legislation`, `manufacturing`, `sales`, `funding`, `competition`, `technology`, `litigation`, `international`, `reputation`, `exit`. +2 means the risk is far below average. |
| `vc.exitYearRevenueUsd` | number | Projected revenue in the exit year, year five by convention. Required when `vc` is present. |
| `vc.targetMultiple` | number | Return the investor targets, 1 or more. 10 to 30 is typical at pre-seed. Required when `vc` is present; a missing or smaller value stops the VC method rather than being replaced. |
| `vc.investmentUsd` | number | Money coming in this round. Required when `vc` is present. |
| `vc.expectedFutureDilution` | number, 0 to below 1 | Share given away in later rounds before exit, as a fraction: `0.4` is 40 percent. Default 0. A value outside the range stops the VC method rather than being replaced. |
| `vc.exitMultipleOverride` | number | Replaces the sector EV/Sales multiple from the benchmark file. Must be above 0. |

The full types, with comments, are in [`src/types.ts`](src/types.ts).

## Why four methods

Each method has a blind spot. Berkus is capped and ignores your market. Scorecard and Risk Factor Summation lean entirely on one anchor, the average valuation of comparable companies. The VC method is only as honest as the revenue plan behind it. Run alone, any of them can be argued into any number. Run together, they either agree, which tells you the story is consistent, or they disagree, which tells you exactly what an investor will push on.

premoney reports the spread rather than hiding it:

| Confidence | Meaning |
| --- | --- |
| high | Every method within 20 percent of the median, with no rating filled in and more than the shared anchor behind the agreement |
| medium | Within 50 percent |
| low | Wider than that, or only one method could run |
| none | No method could run |

When the methods disagree, the explanation names the outlier and says which input to question first.

When `company.roundSizeUsd` is given, the result also says what the round costs: the share of the company the investors get at the low, median and high pre-money (`ownership` in the JSON). It uses round / (pre-money + round) and leaves out option pool top-ups, pro rata rights and later rounds. An end of the range where the pre-money is $0 gets no share (`null` in the JSON) rather than 100 percent, because that zero is a floor and not a price.

## The methods

**Berkus** (Dave Berkus). Up to 500k USD for each of five de-risking milestones: sound idea, prototype, quality team, strategic relationships, product rollout. Caps at 2.5M. Scores run 0 to 1. `anchors.berkusScale` shrinks the cap for markets where rounds are smaller; the output says when it is used.

**Scorecard** (Bill Payne). Start from the average pre-money of comparable companies, adjust by seven weighted factors: team 30 percent, market 25, product 15, competition 10, sales and marketing 10, need for further investment 5, other 5. Each factor is a ratio against the average peer.

**Risk Factor Summation** (Ohio TechAngels). Same anchor, moved 250k USD per notch across twelve risks rated from -2 to +2.

**VC method** (William Sahlman). Exit value is exit-year revenue times the sector's EV/Sales multiple. Divide by the investor's target multiple, thin it for the dilution expected before exit, subtract this round. Public multiples overstate private exits; the output says so.

Each method stays faithful to its published source. Variants are welcome as new methods, not as changes to an existing one.

## Where the data comes from

premoney ships two benchmark files in [`benchmarks/`](benchmarks), and the engine never estimates a number that is not in them.

| Data | Source | Refresh |
| --- | --- | --- |
| US pre-seed median SAFE caps by round size | Carta, State of Pre-Seed, quarterly | Quarterly |
| US seed median post-money | Carta, via secondary citation until checked directly | Quarterly |
| EV/Sales by sector | Aswath Damodaran, NYU Stern, January data | Yearly |

Every row carries `source`, `url` and `asOf`. Post-money figures are converted to pre-money by subtracting the round size, and the result says so.

**Regions without a benchmark row get nothing invented.** For Türkiye and most markets outside the US there is no public median; the engine returns null for the two anchor-based methods and asks for `anchors.preMoneyAnchorUsd` with its source. Berkus and the VC method still run.

This is where outside help matters most. If you know a public, dated source for pre-seed or seed valuations in your market, a benchmark pull request is the single most useful contribution to this project. See [Contributing](#contributing).

## Honest limits

- A pre-revenue valuation is a negotiating anchor, not a fact. Every output says this.
- Scores are the founder's self-assessment. The engine does not check them.
- The anchor is the whole game for two of the four methods. A bad anchor gives a confident wrong answer.
- Currency is USD throughout.
- This is a tool for thinking, not investment, legal or tax advice.

## Roadmap

Items marked **help wanted** are good places to start; open an issue to say you are on one.

- [ ] Türkiye benchmark row, curated by Fauna from anonymised deal flow, with its method written down
- [ ] EU rows from Carta Europe or Dealroom (**help wanted**)
- [ ] Rows for other markets with a public, dated source (**help wanted**)
- [x] Input validation with clear errors for out-of-range scores (0.1.1)
- [ ] MCP server wrapping the engine
- [ ] A one page web interface, Turkish and English
- [ ] Cofounder and studio equity split module, sharing the interview

## Contributing

Contributions are welcome, from a one-line benchmark refresh to a new method. Start with [`CONTRIBUTING.md`](CONTRIBUTING.md); it explains the two kinds of contribution and how each is reviewed.

```bash
npm install
npm test          # Node's built-in test runner, straight on the TypeScript sources
npm run typecheck
npm run build
```

No test framework, no bundler, no runtime dependencies. Please keep it that way.

- **Found a bug?** [Open an issue](https://github.com/FaunaVS/premoney/issues/new/choose) with the input that reproduces it.
- **Have a better number?** Use the *Benchmark update* issue form, or go straight to a pull request.
- **Found a security problem?** Please read [`SECURITY.md`](SECURITY.md) instead of opening an issue.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md). Changes are listed in [`CHANGELOG.md`](CHANGELOG.md).

## License

[MIT](LICENSE). The Fauna name and marks are not covered by the licence.
