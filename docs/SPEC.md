# System specification — URL Audit

## Problem & audience

Extract URLs from text or configs and flag insecure schemes, duplicate parameters and sensitive data in query strings.

Target users: developers, CI maintainers and AI coding agents that need a deterministic, offline first pass over url hygiene, insecure schemes and sensitive query parameters.

## Differentiators

- Single pure ESM engine shared unchanged by Node CLI and browser workbench
- Versioned JSON report plus SARIF and Markdown output for CI/PR integration
- Baseline comparison with score delta, new/resolved findings and regression gate
- Deterministic, offline, zero-dependency by construction

## CLI contract

```bash
node cli.js analyze [file|-, --json, --strict, --format=text|json|md|sarif, --max-lines N]
node cli.js check   [file|-] --strict        # exits 1 on high severity
node cli.js diff    <baseline.json> [file|-]  # new / resolved / score delta
node cli.js fmt     <file> --format=md|sarif
node cli.js init                              # writes examples/sample.txt
node cli.js help
```

Exit codes: `0` success, `1` strict/regression gate failed, `2` usage error.

## Workbench contract

Tabs: **Analyze** (input + score + summary), **Findings** (filterable by severity), **Baseline** (capture/load baseline + diff), **Report** (JSON / Markdown / SARIF preview + download). Every tab is offline and uses the same `src/core.js` as the CLI.

## Test matrix

- Bundled example produces non-empty findings and matches the catalog assertion.
- Empty input and oversized input never throw; limits are enforced deterministically.
- Same input yields byte-identical JSON across two runs (no timestamps or random IDs in the report core).
- Scoring is bounded 0..100 and consistent with severity counts and grade thresholds.
- formatText, formatJson, formatMarkdown and formatSarif all produce valid, parseable output.
- compareReports detects new, resolved and changed findings and computes the exact score delta.
- CLI --help exits 0; --strict exits 1 on high severity and 0 on a clean report; invalid command exits 2.

## Risks & mitigations

- Large or malformed input: enforce explicit line/byte caps without throwing
- CI flakiness: avoid timestamps, randomness and platform-specific paths inside report core
- Workbench drift: keep browser app consuming the exact same modules as the CLI

## Intelligence used

```text
ACCOUNT INTELLIGENCE (live GitHub, 2027-01-02T01:35 UTC):
- Repositories: 139 (non-fork 132), stars: 25, merged PRs: 120, open PRs: 146.
- CI pressure: 13 red main branches, 113 diagnosed root causes, top error classes: npm error (3), pytest (3), 403 (2).
- Languages: JavaScript (43), TypeScript (38), HTML (20), Python (17), Shell (3); top topics: cli (17), developer-tools (17), zero-dependencies (17), nodejs (16), local-first (15), security (5).
- Category mix: Altele (139); recurring missing files: .github/workflows (40), test (37), ARCHITECTURE.md (35).
- Flagship resonance: 62%; built Studio systems: 15.
DIRECTION: Local-first, zero-dependency CLI + browser tools for AI-era developers (MCP-ready, deterministic, CI-green)
ACTIVE WAVE: AI-era codebase & context tools — Token reduction, codebase mapping, prompt & skill validation — deterministic, zero-dependency tools
```
