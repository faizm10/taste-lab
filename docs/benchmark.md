# Does a taste profile help?

A benchmark from 31 December 2026. It gives a coding agent the same website request with and without a Taste Lab export and compares the pages. [The showcase](https://tastelab.faizm.ca/showcase) has every pair.

**Short answer.** The export makes a page look like the person’s taste, and less generic. It does not make the page better made. A blind model judge preferred the craft of the page without it in 8 of 12 pairs.

## What was run

- **Requests.** Six, in [briefs.json](../benchmark/briefs.json): a clinic, a film festival, a developer tool, a product page, a food bank dashboard and a magazine article.
- **Profiles.** Four contrasting ones, in [showcase-profiles.ts](../lib/showcase-profiles.ts). Each request gets two, so there are 12 pairs per agent.
- **Versions.** `none` has the request. `export` adds `TASTE.md`, `tokens.css`, `design-tokens.json` and the one line the export window gives people. `sentence` describes the taste in a sentence instead, on half the pairs, to see whether the files do more than a prompt could.
- **Agent.** Claude Code 2.1.352 with Sonnet, from the command line with personal settings off.
- **Same for every run.** Model, tools, ten-minute limit and an empty folder. No agent may open a browser. The order is shuffled. The first page counts, and none was edited or left out.

The requests, profiles, checks and judging questions were committed before any page was made.

## Measured by a script

| Claude Code, 12 pairs | request alone | with the profile |
| --- | ---: | ---: |
| Choices from the profile found on the page | 42% | 96% |
| Pages with everything the request asked for | 12 | 12 |
| Pages with no accessibility faults found (axe) | 7 | 7 |
| Pages that fit a phone, down to 320px | 12 | 12 |
| Habits of generated pages, out of seven | 2.3 | 0.7 |

| Claude Code, 6 requests | request alone | one sentence | with the profile |
| --- | ---: | ---: | ---: |
| Choices from the profile found on the page | 47% | 70% | 98% |
| Pages with no accessibility faults found (axe) | 4 | 4 | 4 |
| Habits of generated pages, out of seven | 2.5 | 1.2 | 0.8 |

The first row shows that the agent follows the file. A page made without the file had no reason to match it.

## Judged by a model

Claude Opus saw two unlabelled pages with the request and the taste in one sentence. It was asked twice with the sides swapped. A page wins only if it is chosen both times.

| Against the request alone, 12 pairs | profile won | no clear winner | profile lost |
| --- | ---: | ---: | ---: |
| Better crafted | 4 | 0 | 8 |
| Less generic | 11 | 1 | 0 |
| Serves the request better | 2 | 2 | 8 |
| Fits the taste better | 12 | 0 | 0 |

| Against one sentence, 6 pairs | profile won | no clear winner | profile lost |
| --- | ---: | ---: | ---: |
| Better crafted | 1 | 2 | 3 |
| Less generic | 4 | 0 | 2 |
| Serves the request better | 2 | 2 | 2 |
| Fits the taste better | 0 | 0 | 6 |

The last row is the clearest loss. The judge read the same sentence the other version was given, so it rewards following that sentence, not the profile’s exact values. It still means that for a rough look, one good sentence goes a long way.

## What it changed in Taste Lab

| Version of the export | Choices found | Pages that fit a phone | Craft wins | Serves better |
| --- | ---: | ---: | ---: | ---: |
| First | 94% | 8 of 12 | not judged | not judged |
| Told to keep every page within the screen | 95% | 12 of 12 | 1 of 12 | 0 of 12 |
| Told to keep pages complete, facts large and the main action in view | 96% | 12 of 12 | 4 of 12 | 2 of 12 |

Asked for its reasons on three pairs, the judge named empty space under large titles, quiet buttons, small print for facts and warnings that didn’t stand out. TASTE.md now covers each. Earlier pages are in `benchmark/round-1` and `benchmark/round-2`.

## Limits

- The export was tuned twice on these same requests. Expect less on new ones.
- We made the requests, profiles, checks and export. Each page was made once.
- The judge is a language model from the same family as the agent. It may prefer pages like its own. No outside designers took part.
- TASTE.md also lists habits of generated pages to avoid. Part of any change comes from those lines and not from the person’s taste.
- Fidelity counts ten choices a script can read. It can’t see composition or tone.
- axe finds only some accessibility problems.

## Run it again

You need the agent’s command line tool, signed in. It uses your own plan.

```sh
npx tsx benchmark/generate.ts 4 claude   # make the missing pages, four at a time
npx tsx benchmark/measure.ts             # open and measure every page
npx tsx benchmark/judge.ts claude        # ask for blind opinions
npx tsx benchmark/publish.ts             # update the showcase
```

Pages already in `benchmark/pages` are kept, so delete the ones you want made again. `log.jsonl` lists every attempt, including failed ones.
