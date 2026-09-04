# Contributing

Thanks for looking. Two kinds of contribution are welcome, and they are reviewed differently.

## Benchmark updates

The most useful contribution. Open a pull request that changes a value in `benchmarks/` together with its `asOf` and, if it moved, its `url`. Say in the description where you read the number. Rows without a public or documented source are not merged, however plausible the number.

New regions need rows for at least pre-seed, and a line in `benchmarks/README.md` on how the figure is produced.

## Code

- Node 22.18 or newer, no runtime dependencies. Keep it that way.
- `npm test` and `npm run typecheck` must pass. Add a test for every arithmetic change.
- A method stays faithful to its published source. If you want a variant, add it as a new method rather than bending an existing one.
- Output text follows the house style: no emoji, no em dash or en dash as a connector.

Open an issue first for anything larger than a benchmark refresh or a bug fix.
