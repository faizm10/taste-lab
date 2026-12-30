# Taste Lab handoff

The release branch is `main`. The current work follows `117fb41`.

| Branch | Change | Commit |
| --- | --- | --- |
| feat/fresh-studies | Quick and full modes, fresh restarts, reproducible challenge codes | ea0a404 |
| feat/discovery | Crawlable introduction, metadata, social card, sitemap and robots | f26113b |
| chore/open-source | MIT terms, notices, contributor guide and CI | a3cf7b2 |

## Verification

Clean npm install on macOS. Type checking passed. All 11 unit tests passed, including all 64 transitions, legacy replay and both study lengths. Development Turbopack loaded both variable fonts in Chrome. The production build generated six static pages and a 2,092,463-byte offline file. With a reserved example origin set for verification, 24/24 desktop and emulated phone browser checks passed in 15.8 seconds. Inspected desktop and mobile layouts. Benchmark runs with seeds 31 and 2027 are in [architecture](docs/architecture.md). These are synthetic diagnostics.

The repository remains private. Public CI runs on pushes to main and pull requests once public. Private runs require manual dispatch. The workflow was tested through its local commands. Hosted CI and public indexing have not been verified. npm audit reported zero vulnerabilities at review time. A local search across Git objects found no matches for common credential formats. This is a limited check.

## Next checks

1. Before changing visibility, review all history, branches, issues and pull requests. This repository still contains the earlier AgentKit project in its history. Consider a separate, clean source snapshot for a public release. Set SITE_URL only when a real domain exists.
2. Test the offline challenge and downloads on physical iOS and Android devices. Check progress after a restart and reload on each.
3. With permission, compare opt-in human outcomes on held-out designs. Four decisive choices give a particularly coarse estimate. The two test banks share image subjects across studies. The rotation repeats after 64 studies.
