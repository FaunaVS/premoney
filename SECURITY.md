# Security policy

premoney runs locally, reads a JSON file you give it and writes to standard output. It makes no network calls, stores nothing and has no runtime dependencies. The surface is small, but not zero.

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Use [GitHub's private vulnerability reporting](https://github.com/FaunaVS/premoney/security/advisories/new) on this repository. If that is not available to you, email **info@fauna-studio.com** with the details.

Include what you ran, the input that triggers it, what happened and what you expected. You will get a reply within five working days. We will credit you in the release notes unless you would rather we did not. There is no bug bounty.

## In scope

- Input that makes the CLI or the library read, write or execute something it should not
- Crashes or hangs caused by crafted input
- Anything in the published npm package that is not in this repository
- The agent skill instructing an agent to do something unsafe

## Out of scope

- A valuation you disagree with. That is a bug report or a benchmark discussion, and both are welcome as public issues.
- Vulnerabilities in Node itself or in development dependencies that do not ship in the package.

## Supported versions

Only the latest published version is supported. Fixes ship as a new release rather than a backport.
