# Contributing to premoney

Thanks for looking. premoney is small on purpose: four published valuation methods, two benchmark files, a CLI and an agent skill. You can read all of it in an afternoon, and a useful contribution can be a single line.

Two kinds of contribution are welcome, and they are reviewed differently.

| Kind | Typical size | What review checks |
| --- | --- | --- |
| **Benchmark data** | One or a few rows in `benchmarks/` | The source: public or documented, dated, and saying what the code says it says |
| **Code** | A fix, a test, a new method | Arithmetic stays faithful to the published method, tests cover it, no dependency creeps in |

If you are not sure where to start, look at issues labelled [`good first issue`](https://github.com/FaunaVS/premoney/labels/good%20first%20issue) or [`help wanted`](https://github.com/FaunaVS/premoney/labels/help%20wanted), or at the **help wanted** items in the README roadmap.

## Set up

You need **Node 22.18 or newer**. Node runs the TypeScript sources directly, so there is no build step for development.

```bash
git clone https://github.com/FaunaVS/premoney.git
cd premoney
npm install                    # dev dependencies only: TypeScript and Node types
npm test                       # node --test on tests/*.test.ts
npm run typecheck
node src/cli.ts example --run --format md
```

`npm run build` compiles to `dist/`, which is what gets published. CI runs typecheck, tests, the build and a CLI smoke test on every pull request.

## Where things live

| Path | What it is |
| --- | --- |
| `src/methods/` | One file per method: `berkus.ts`, `scorecard.ts`, `riskFactor.ts`, `vcMethod.ts` |
| `src/triangulate.ts` | Median, range, spread and the confidence level |
| `src/benchmarks.ts` | Reads the benchmark files and resolves an anchor or an exit multiple |
| `src/format.ts` | The Markdown report |
| `src/cli.ts` | The command line interface |
| `src/types.ts` | Every input and output type, with comments |
| `benchmarks/` | The data, plus the rules for it in `benchmarks/README.md` |
| `skills/premoney/SKILL.md` | The agent skill: interview order and ground rules |
| `tests/` | Node test runner, one file per area |
| `examples/` | Inputs that can be run as they are |

## Benchmark updates

The most useful contribution. A pull request changes a value in `benchmarks/` together with its `asOf` and, if it moved, its `url`.

- Say in the description exactly where you read the number: the report, the page, the table.
- Rows without a public or documented source are not merged, however plausible the number.
- Post-money stays post-money in the file. The engine converts at run time and says so.
- A new region needs rows for at least pre-seed, the region code added to `Region` in `src/types.ts`, and a line in `benchmarks/README.md` on how the figure is produced.
- Run `npm test` and `node src/cli.ts benchmarks` before you push; the second shows your row the way users will see it.

Not sure the source is good enough? Open a *Benchmark update* issue first and ask. That is a perfectly good contribution on its own.

## Code

- **No runtime dependencies.** Not a preference: it is what keeps the engine auditable and the install instant. Dev dependencies need a reason in the pull request.
- **Faithful to the source.** A method follows its published description. If you want a variant, add it as a new method rather than bending an existing one, and cite where it comes from.
- **Every arithmetic change gets a test**, and the test should fail against the old behaviour. A test that passes either way looks like coverage and is not.
- **The engine stays pure.** No network, no file system, no randomness in `src/methods/`, `src/triangulate.ts` or `src/benchmarks.ts`. The CLI is the only place that touches I/O.
- **Never invent data.** When a number is missing, the engine says so and asks for it. That rule applies to code, to tests and to the skill.
- **House style for anything a user reads** (output text, docs, the skill): plain sentences, no emoji, no em dash or en dash as a connector.
- **Do not reformat code you did not change.** A diff should be readable.

For anything larger than a benchmark refresh or a bug fix, please open an issue first so we can agree on the shape before you spend time on it.

## Pull requests

1. Fork and branch off `main`.
2. Make the change, with tests.
3. `npm test && npm run typecheck && npm run build`.
4. Add a line under `Unreleased` in [`CHANGELOG.md`](CHANGELOG.md) if users would notice the change.
5. Open the pull request and fill in the template. Link the issue it closes.

Small, focused pull requests are reviewed faster than large ones. A maintainer will reply within a week; if you have not heard back, a polite ping on the pull request is welcome.

## Reporting

- **Bugs:** open an issue with the input JSON that reproduces it, what you got and what you expected.
- **Security problems:** do not open an issue; see [`SECURITY.md`](SECURITY.md).
- **Ideas:** open an issue and say which founder or investor problem it solves.

## Releasing (maintainers)

1. Move the `Unreleased` entries in `CHANGELOG.md` under the new version and date.
2. Bump `version` in `package.json` (semver; a changed benchmark value is a minor release, since outputs move).
3. `npm publish` runs `prepublishOnly`, which builds and tests first.
4. Tag the commit `vX.Y.Z` and create a GitHub release from the changelog entry.

## Code of conduct

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE) that covers the project.
