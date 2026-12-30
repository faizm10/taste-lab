# Taste Lab handoff

The full product is checked out at the workspace root on `feat/taste-offline`. The tested application revision is `283e16e4960c2ff7b0e7b68e72c9cfcb7a9b5619`. The following documentation commit records the results. A new empty Git root, `4e66822` on `taste/base`, isolates Taste Lab from the older AgentKit project. The original main branch and the private repository name are unchanged.

## Review stack

Each private draft targets its predecessor. Review bottom-up. No merge, public release, hosted deployment or billing was performed.

| Draft | Branch | Last feature commit | Outcome |
| --- | --- | --- | --- |
| [5](https://github.com/faizm10/agentkit/pull/5) | feat/taste-play | 1c2f6a8 | 24 adaptive comparisons, unique families, original prints |
| [6](https://github.com/faizm10/agentkit/pull/6) | feat/taste-evaluation | 586f1eb | Eight sealed forecasts, persistence, revision, uncertainty and calibration |
| [7](https://github.com/faizm10/agentkit/pull/7) | feat/taste-identity | fbaae35 | Animated board, local PNG, agent exports and challenge link |
| [8](https://github.com/faizm10/agentkit/pull/8) | feat/taste-blind | 49ed63e | Two interactive Brine pages and one randomized blind trial |
| [9](https://github.com/faizm10/agentkit/pull/9) | feat/taste-polish | 25cd5f2 | Raw evidence, replicated simulation, motion and compact-screen checks |
| [10](https://github.com/faizm10/agentkit/pull/10) | feat/taste-offline | 283e16e | Challenge download, tested with network disabled |

## Verification

Clean install in the root workspace on macOS, Node 26.13.1, npm 11.20.0 and Next 16.5.3.

- `npm ci` installed 44 packages, audited 45 and reported zero vulnerabilities. npm warned about install script policy for esbuild and fsevents. No policy was changed.
- `npm run check` passed. `npm test` passed 8/8, with zero skips or failures.
- `npm run build` passed, generated 4/4 static pages and created a 1,350,199-byte offline HTML file.
- `npm run e2e` passed 14/14 in 15.2 seconds in Chrome. Play, ties, skips, revision, lock, reload, scoring, both portable exports, private data export, PNG, challenge URL, offline file, demo assignment, vote and reset were exercised. The suite also covers storage conflicts, denied storage, reduced motion and selected WCAG 2.0/2.1 A/AA axe rules. These automated checks cannot establish full accessibility conformance.
- Visual inspection included 1366×860 desktop and 390×844 phone captures, a 24-pair contact sheet, the reveal, card and blind comparison. Fixed title collisions, a hydration difference, a clipped canvas mark, small-height overflow and a reduced-motion SVG distortion. Nine compact and large viewports pass the first-screen controls check. Generated evidence lives under ignored `artifacts/`, including `release.log` and the desktop and phone PNGs.
- Two seeds of 400 synthetic users each produced 72.56% and 72.03% held-out accuracy with penalty 2. The corresponding always-A baselines were 50.63% and 50.75%. See [architecture](docs/architecture.md) for calibration, sample design and limitations. No human accuracy has been established.
- `npm run start` serves the production build at http://127.0.0.1:3000. Verified the question and compared the served offline file byte-for-byte to the built copy. To rebuild, stop the server, run `npm run build` and restart it.

## Limitations and next priorities

1. Validate on physical iOS Safari and Android Chrome. Check 32 pairs, keyboard focus, file opening and exports on each. Chrome phone emulation does not verify physical devices or other browser engines.
2. With explicit permission, collect opt-in human feedback outside the private session store. Compare matched held-out accuracy, Brier loss and blind choices against baseline. Avoid interpreting a single eight-pair test as a general result. Do not add telemetry or send invitations without approval.
3. Before a repeat-study release, add a second independent exam with disjoint subjects and titles. Version the challenge URL and save format, preserve the first challenge and verify replay. The current reset reuses the same test. Locks prevent accidental changes within the UI, but a person controlling the browser can inspect local state.
4. If visual variety limits transfer, evaluate more original motifs and layouts on independent families before considering embeddings. The current generator assembles a controlled template, and seeing the board may help a participant guess which option was tailored. Personalization wins are never assumed.

The local challenge URL requires a reachable installation. Share the offline HTML file privately when no hosted copy exists. Browser file persistence and HTML attachment handling vary. Public hosting and changing the repository default branch remain owner decisions.
