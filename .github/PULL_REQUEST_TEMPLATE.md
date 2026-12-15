## What this changes

<!-- What a user would notice. If it closes an issue, write "Closes #123". -->

## Why

<!-- The problem, not the patch. For a benchmark change: where exactly you read the number. -->

## How it was verified

<!-- Commands you ran, inputs you tried, before and after output. Numbers beat adjectives. -->

---

### Checklist

- [ ] `npm test`, `npm run typecheck` and `npm run build` pass
- [ ] Arithmetic changes have a test that fails against the old behaviour
- [ ] No new runtime dependency
- [ ] Benchmark rows carry `source`, `url` and `asOf`, and the description names where the number was read
- [ ] A line under `Unreleased` in `CHANGELOG.md`, if users would notice the change
