# Benchmarks

Two files, both plain JSON, both versioned with the code.

| File | What it holds | Refresh |
| --- | --- | --- |
| `premoney-anchors.json` | Median pre-seed and seed valuations by region and round size | Quarterly, when Carta publishes |
| `exit-multiples.json` | EV/Sales by sector, US listed companies | Yearly, mid January, when Damodaran publishes |

## Rules

- Every row carries `source`, `url` and `asOf`. A row without a public or documented source does not get merged.
- Post-money figures stay post-money in the file. The engine subtracts the round size at run time and says so in the result.
- Regions without a row are not estimated. The engine returns null for the methods that need an anchor and tells the user what to supply.
- Refreshing a number is a pull request that changes the value and the `asOf` field together.

## Adding a region

Add rows with the new `region` code and extend the `Region` type in `src/types.ts`. Türkiye is the first planned addition: a Fauna curated median from anonymised deal flow, with the method written down next to the number.
