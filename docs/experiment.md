# Do agents design better with the export?

A small test from 31 December 2026. Three coding agents built the same two pages with no export, with the first Studio export, and with the rewritten one.

**Short answer.** The export reliably carries a chosen look. Every page that had one used its fonts, square corners and flat surfaces. Pages also scored higher for having a point of view. The rewrite mostly removed mistakes. It did not improve hierarchy. This is too small a test to claim that pages are better overall.

## What was run

- **Agents.** Claude Code (Sonnet), Codex (its default model, medium effort) and Cursor (auto), each from the command line with personal settings off where the tool allows it.
- **Pages.** A landing page for a pottery studio app, and a dashboard for a bakery owner. Each was one HTML file, with the same wording every time.
- **Versions.** `none` had only the task. `old` added the export from pull request 40. `new` added the rewritten one. Both came from the same design: Syne headings on pale green with a crimson accent.
- **Runs.** Two of each for Claude Code and Codex, one for Cursor. That makes 30 pages, 10 for each version.

## Measured

| Mean of 10 pages | none | old | new |
| --- | ---: | ---: | ---: |
| Text set in the chosen fonts | 9% | 100% | 100% |
| Boxes with rounded corners | 76% | 0% | 0% |
| Drop shadows | 4 | 0 | 0 |
| Small all-caps labels | 6.6 | 1.8 | 0 |
| Pages with a contrast fault (axe) | 7 | 3 | 1 |
| Pages wider than a phone screen | 0 | 1 | 0 |

The first four rows show that the agents followed the file, not that the pages are better. An agent that never saw the design had no reason to match it.

## Scored by eye

Screenshots were shuffled and scored from 1 to 5 before looking up which was which.

| Mean of 10 pages | none | old | new |
| --- | ---: | ---: | ---: |
| Has a point of view | 2.5 | 4.0 | 4.0 |
| Clear hierarchy | 4.0 | 4.4 | 4.2 |
| Composition | 3.3 | 3.3 | 3.8 |
| Free of visible faults | 3.8 | 3.1 | 3.7 |
| **Mean** | **3.4** | **3.7** | **3.9** |

- **Without the export,** four of the five dashboards were white cards with colored pills. Both Claude Code landing pages used cream, terracotta and an italic serif. Codex drew lively pages without any help.
- **With the old export,** agents staggered items as the file asked, and numbers ran into headings on one page. The rewrite asks for a shared starting line instead.
- **With the new export,** pages shared a label column and used crimson more sparingly. Cursor’s landing page came out flat, with an empty first screen.

![Landing pages: one row for each agent, with no export, the old one and the new one](images/experiment-landing.webp)

![Dashboards in the same order](images/experiment-dashboard.webp)

## A fault the test found

The task asked to compare today with last week. Both Codex dashboards with the new export hid last week behind a switch. The file asked for charts in one color with one accent, which left no room for a second series. The file now says to draw both in the same chart. Codex ran twice more with that one change, and both pages showed the two side by side. Those two runs are not in the tables.

## Limits

- **The scorer is not neutral.** Claude wrote the export and gave the scores. Shuffling hides the version’s name, but a page made without the export is obvious.
- **The sample is small.** It covers one design, two tasks and one or two runs of each. Differences of a few tenths mean nothing.
- **Old and new differ in more than wording.** The new export also carries choices the old one didn’t have, such as page frame, navigation and chart type.
- **Two Cursor runs didn’t exit.** Their pages were finished, and the runs were stopped by hand and by a ten-minute limit.
- **Codex couldn’t see its own pages.** Its sandbox stops browsers from opening, so its attempts to check a page crashed. This was the same for all three versions. To repeat the test on a Mac, tell agents not to open a browser, or macOS shows a crash report for each attempt.
- The contrast check covers text on plain backgrounds only.

A better test would use several designs, more runs, and designers who don’t know what is being compared.
