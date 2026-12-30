# Taste Lab handoff

Taste Lab is on `main`. The six original private PRs were merged through their stacked bases, then integrated at `4957329` with the exact tested Taste Lab tree. The previous AgentKit CLI is recoverable at `e75caaf`. Its unrelated onboarding PR remains separate. No public release, hosted deployment or billing changes.

## Review history

| PR | Branch | Last feature commit | Outcome |
| --- | --- | --- | --- |
| [5](https://github.com/faizm10/taste-lab/pull/5) | feat/taste-play | 1c2f6a8 | 24 adaptive comparisons, unique families, original prints |
| [6](https://github.com/faizm10/taste-lab/pull/6) | feat/taste-evaluation | 586f1eb | Eight sealed forecasts, persistence, revision, uncertainty and calibration |
| [7](https://github.com/faizm10/taste-lab/pull/7) | feat/taste-identity | fbaae35 | Animated board, local PNG, agent exports and challenge link |
| [8](https://github.com/faizm10/taste-lab/pull/8) | feat/taste-blind | 49ed63e | Two interactive Brine pages and one randomized blind trial |
| [9](https://github.com/faizm10/taste-lab/pull/9) | feat/taste-polish | 25cd5f2 | Raw evidence, replicated simulation, motion and compact-screen checks |
| [10](https://github.com/faizm10/taste-lab/pull/10) | feat/taste-offline | 283e16e | Challenge download, tested with network disabled |
| [11](https://github.com/faizm10/taste-lab/pull/11) | style/quiet-gallery | b748791 | Portfolio typography, responsive spacing, updated offline and share card fonts |
| [12](https://github.com/faizm10/taste-lab/pull/12) | fix/taste-fonts | 1ac0c05 | Fontsource imports and browser smoke test for development |
| [13](https://github.com/faizm10/taste-lab/pull/13) | feat/taste-formats | 32e0dd3 | Six balanced formats and separate versioned saves |
| [14](https://github.com/faizm10/taste-lab/pull/14) | feat/taste-restart | e38b1fe | Restart and export from either finished screen |
| [15](https://github.com/faizm10/taste-lab/pull/15) | feat/taste-sketchbook | 87b9d75 | Local gallery, original and remix comparison, brief export |

## Mixed gallery verification

Revision `87b9d75` on macOS with the toolchain below. The release branch is `main`. This checkout keeps its existing directory name after the repository rename.

- `npm run check` passed. `npm test` passed 9/9. `npm run test:dev` passed with both bundled variable fonts active in Chrome. The reported missing asset could not be reproduced consistently. The app now imports the packages’ CSS entry points.
- `npm run build` passed with 4/4 static pages and a 2,087,617-byte self-contained challenge. `npm run e2e` passed 20/20 in 18.9 seconds. Both viewport suites include the original flows plus mixed and poster save isolation, restart, filtered training picks, remix, brief download, unchanged scores and accessibility checks.
- Inspected all 32 rendered pairs on a deterministic path. Reviewed profile, restart, sketchbook and editor captures on desktop and phone, including a 320px-wide editor. Fixed a preview button label flagged by axe. Verification logs and synthetic browser captures are under ignored `artifacts/`.
- In two synthetic runs of 400 simulated users, penalty 2 yielded 70.19% and 72.84% accuracy and .19202 and .18484 Brier loss. Compare within each seed. There is no measurement of real-world preference accuracy.
- Sketchbook drafts are temporary. Save a brief before closing. The original poster edition still opens through Options. The standalone download uses the mixed study. The eight test pairs repeat on restart.

## Earlier poster verification

Revision `b748791` on macOS, Node 26.13.1, npm 11.20.0 and Next 16.5.3.

- Updated the lockfile to replace IBM Plex Mono with Inter and Manrope. npm reported zero vulnerabilities.
- `npm run check` passed. `npm test` passed 8/8, with zero skips or failures.
- `npm run build` passed, generated 4/4 static pages and created a 1,428,578-byte offline HTML file.
- `npm run e2e` passed 14/14 in 13.6 seconds in Chrome. Play, ties, skips, revision, lock, reload, scoring, both portable exports, private data export, PNG, challenge URL, offline file, demo assignment, vote and reset were exercised. The suite also covers storage conflicts, denied storage, reduced motion and selected WCAG 2.0/2.1 A/AA axe rules. These automated checks cannot establish full accessibility conformance.
- Visual inspection included 1366×860 desktop and 390×844 phone captures, the reveal, card and blind comparison. Corrected voting control contrast, keyboard labels and the demo wordmark. Browser tests check local font loading and independent demo ink colors. Nine compact and large viewports pass the first-screen controls check. Generated evidence lives under ignored `artifacts/`, including `release.log` and the desktop and phone PNGs.
- Two seeds of 400 synthetic users each produced 72.56% and 72.03% held-out accuracy with penalty 2. The corresponding always-A baselines were 50.63% and 50.75%. See [architecture](docs/architecture.md) for calibration, sample design and limitations. No human accuracy has been established.
- `npm run start` serves the production build at http://127.0.0.1:3000. Verified the question and compared the served offline file byte-for-byte to the built copy. To rebuild, stop the server, run `npm run build` and restart it.

## Limitations and next priorities

1. Validate on physical iOS Safari and Android Chrome. Check 32 pairs, keyboard focus, file opening and exports on each. Chrome phone emulation does not verify physical devices or other browser engines.
2. With explicit permission, collect opt-in human feedback outside the private session store. Compare matched held-out accuracy, Brier loss and blind choices against baseline. Avoid interpreting a single eight-pair test as a general result. Do not add telemetry or send invitations without approval.
3. Before a repeat-study release, add a second independent exam with disjoint subjects and titles. Version the challenge URL and save format, preserve the first challenge and verify replay. The current reset reuses the same test. Locks prevent accidental changes within the UI, but a person controlling the browser can inspect local state.
4. If visual variety limits transfer, evaluate more original motifs and layouts on independent families before considering embeddings. The current generator assembles a controlled template, and seeing the board may help a participant guess which option was tailored. Personalization wins are never assumed.

The local challenge URL requires a reachable installation. Share the offline HTML file privately when no hosted copy exists. Browser file persistence and HTML attachment handling vary. Public hosting remains an owner decision.
