# premoney

**What is a company worth before it has revenue?** Four answers, side by side, with the arithmetic and the sources shown.

premoney runs the four methods angel investors actually use on pre-seed and seed companies, Berkus, Scorecard, Risk Factor Summation and the VC method, against benchmark data that names its source and date. It returns a range, a confidence level and a plain explanation of which assumption is doing the work. It is a deterministic engine with no runtime dependencies, a CLI, and an agent skill so Claude Code and compatible agents can run the interview for you.

Built by [Fauna Venture Studio](https://fauna-studio.com), where the question comes up every week.

## Why four methods

Each method has a blind spot. Berkus is capped and ignores your market. Scorecard and Risk Factor Summation lean entirely on one anchor, the average valuation of comparable companies. The VC method is only as honest as the revenue plan behind it. Run alone, any of them can be argued into any number. Run together, they either agree, which tells you the story is consistent, or they disagree, which tells you exactly what an investor will push on.

premoney reports the spread rather than hiding it:

| Confidence | Meaning |
| --- | --- |
| high | Every method within 20 percent of the median |
| medium | Within 50 percent |
| low | Wider than that, or only one method could run |

## Quick start

Needs Node 22.18 or newer.

```bash
npx premoney example > input.json     # a worked example to edit
npx premoney compute input.json --format md
```

`--format json` returns the full breakdown, per-factor contributions and sources included. `npx premoney benchmarks` lists every benchmark row the engine knows and where it came from.

## Use it with an AI agent

The interview is the hard part: turning "we have a great team" into a score, and refusing to invent market data. The skill in `skills/premoney/SKILL.md` teaches an agent how to run it.

```bash
npx skills add FaunaVS/premoney
```

Then ask: "What should we raise our pre-seed on?" The agent asks the questions, writes the JSON, runs the engine and explains the range.

## Use it as a library

```ts
import { valuate, formatMarkdown } from "premoney";

const result = valuate({
  company: { region: "US", stage: "pre-seed", sector: "software", roundSizeUsd: 500_000 },
  berkus: { soundIdea: 0.8, prototype: 0.7, qualityTeam: 0.9, strategicRelationships: 0.4, productRollout: 0.2 },
  scorecard: { team: 1.25, market: 1.1, product: 1.0, competition: 0.9, salesMarketing: 0.8, additionalInvestment: 1.0, other: 1.0 },
  riskFactor: { management: 1, stage: 0, legislation: 0, manufacturing: 1, sales: -1, funding: 0, competition: -1, technology: 1, litigation: 0, international: 0, reputation: 0, exit: 1 },
  vc: { exitYearRevenueUsd: 12_000_000, targetMultiple: 20, investmentUsd: 500_000, expectedFutureDilution: 0.4 },
});

console.log(formatMarkdown(result));
```

Every method can be called on its own too: `berkus`, `scorecard`, `riskFactorSummation`, `vcMethod`, plus `triangulate` and `resolveAnchor`.

## The methods

**Berkus.** Up to 500k USD for each of five de-risking milestones: sound idea, prototype, quality team, strategic relationships, product rollout. Caps at 2.5M. Scores run 0 to 1. `anchors.berkusScale` shrinks the cap for markets where rounds are smaller; the output says when it is used.

**Scorecard** (Bill Payne). Start from the average pre-money of comparable companies, adjust by seven weighted factors: team 30 percent, market 25, product 15, competition 10, sales and marketing 10, need for further investment 5, other 5. Each factor is a ratio against the average peer.

**Risk Factor Summation** (Ohio TechAngels). Same anchor, moved 250k USD per notch across twelve risks rated from -2 to +2.

**VC method** (Sahlman). Exit value is exit-year revenue times the sector's EV/Sales multiple. Divide by the investor's target multiple, thin it for the dilution expected before exit, subtract this round. Public multiples overstate private exits; the output says so.

## Where the data comes from

premoney ships two benchmark files, and the engine never estimates a number that is not in them.

| Data | Source | Refresh |
| --- | --- | --- |
| US pre-seed median SAFE caps by round size | Carta, State of Pre-Seed, quarterly | Quarterly |
| US seed median post-money | Carta, via secondary citation until checked directly | Quarterly |
| EV/Sales by sector | Aswath Damodaran, NYU Stern, January data | Yearly |

Post-money figures are converted to pre-money by subtracting the round size, and the result says so.

**Regions without a benchmark row get nothing invented.** For Türkiye and most markets outside the US there is no public median; the engine returns null for the two anchor-based methods and asks for `anchors.preMoneyAnchorUsd` with its source. Berkus and the VC method still run. A Fauna curated Türkiye median from anonymised deal flow is on the roadmap and will land in `benchmarks/` with its method written next to it. See `benchmarks/README.md` for the rules on adding data.

## Honest limits

- A pre-revenue valuation is a negotiating anchor, not a fact. Every output says this.
- Scores are the founder's self-assessment. The engine does not check them.
- The anchor is the whole game for two of the four methods. A bad anchor gives a confident wrong answer.
- Currency is USD throughout.

## Roadmap

- Türkiye benchmark row, Fauna curated
- EU rows from Carta Europe or Dealroom
- MCP server wrapping the engine
- A one page web interface, Turkish and English
- Cofounder and studio equity split module, sharing the interview

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

Tests use the Node test runner directly on the TypeScript sources. No test framework, no bundler.

## License

MIT. See `LICENSE`. The Fauna name and marks are not covered by the licence.
