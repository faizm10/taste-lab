# Architecture

Next.js App Router serves a client-side session. The study has no account, API, database or third-party asset requests. Only links added on the [drop page](#drop-page) leave the browser. Hosted builds can turn on [usage analytics](#usage-analytics). The SVG and photographic print compositor renders an explicit seven-bit style code. A family fixes the title, purpose, location, date and subject. The model sees only attribute differences.

Training starts with a curated pair. Full-batch Newton steps optimize L2-regularized logistic likelihood with a zero prior. A tie contributes a half label. Skips retire the family without entering the fit. Successive rank-one updates invert the penalized Hessian. Candidate score is log(1 + p(1−p) xᵀH⁻¹x), the local increase in log determinant of precision. Recently seen subjects get a 35% discount. One treatment pair per family may enter training. Test families and subjects are held out. See lib/gallery.ts and lib/model.ts.

The about page cites the sources for the pairwise model, the choice of the next pair and the score interval. They support the method. No study with real people has validated Taste Lab.

## Locked evaluation

A versioned localStorage record holds training pairs, an optional forecast matrix, test answers and any blind demonstration response. Quick checkpoints use 4, 8 and 12 training pairs and forecast four test choices. Full uses 8, 16 and 24 and forecasts eight. Each checkpoint scores the same held-out items for the active session. Locks are reproducible local state, not tamper-proof commitments. Probabilities are rounded to eight decimals. Restoring a save replays the sampler and verifies forecasts. Only pre-lock revision is possible. Reset replaces this study with an empty session on the next deck. A detected competing write or unavailable storage switches the current tab to memory with a warning.

Score decisive test answers only. Compare the classifier (A breaks a 50% tie) to always A and its Brier score to a 0.5 forecast. Compare mean predicted winning probability with accuracy for aggregate calibration. Use a 95% Wilson interval as an approximate binomial summary, with a small, fixed and potentially correlated sample. Consecutive studies use different test families.

## Rotation and length

A six-bit deck index traverses 64 Gray codes. Each transition flips a mask that changes the palette and separates all design variants of the previous training pool for each brief. The opening format rotates. Test banks alternate between two disjoint sets of eight reserved briefs. The first four distinct formats in the rotated order form the quick exam. Images and families can recur across nonconsecutive runs. Unit tests check wraparound and replay.

Older saves with no run number or length keep full-length deck zero. New mixed sessions start in Quick. Version 3 challenge fragments encode only edition, deck and length. They have separate storage keys. The offline download sets the same validated challenge code on the HTML element.

Run `npx tsx tests/benchmark.ts 31 quick` and `npx tsx tests/benchmark.ts 31 rotate`, then repeat with seed 2027. Each run cycles 400 synthetic users through the 64 decks. Penalties share observations within each run. Different lengths consume different random draws and test subsets. These runs do not measure a causal effect of length.

| Mode  | Seed | Accuracy | Always A | Brier (2) | Brier (1) |
| ----- | ---: | -------: | -------: | --------: | --------: |
| Quick |   31 |   69.38% |   48.31% |    .20188 |    .20371 |
| Quick | 2027 |   66.19% |   50.63% |    .21190 |    .21716 |
| Full  |   31 |   70.53% |   50.19% |    .19010 |    .19339 |
| Full  | 2027 |   72.25% |   50.13% |    .18716 |    .18880 |

## Mixed gallery, first full study

Edition 2 uses a separate `taste-lab:v2` save. Each block samples all six formats once, without repeating a format across block boundaries. Rank eligible pairs using the same acquisition rule as before. Art omits type. Records and cans hold it fixed. This zeros the serif difference on at least half the training pairs. The coefficients are global across media. The model cannot yet distinguish, for instance, preferring vivid packaging and muted websites.

Run `npx tsx tests/benchmark.ts 31` and repeat with 2027. Each seed covers 400 simulated users and 3,200 held-out decisions. Penalty 2 minimizes Brier loss among 0.5, 1, 2 and 4 on both runs. These synthetic results depend on the generator. The two editions have different fixtures and are not a controlled comparison.

| Seed | 8 pairs | 16 pairs | 24 pairs | Always A | Confidence | Brier (2) | Brier (1) |
| ---- | ------: | -------: | -------: | -------: | ---------: | --------: | --------: |
| 31   |  65.16% |   69.03% |   70.19% |   50.22% |     70.36% |    .19202 |    .19445 |
| 2027 |  67.12% |   70.44% |   72.84% |   50.59% |     70.15% |    .18484 |    .18546 |

## Original poster study

Run `npx tsx tests/benchmark.ts 31 original`. Seed 31, 400 synthetic logistic users with independent uniform weights in [−1.5,1.5], 24 adaptive training pairs per user, identical responses for all fit variants, 3,200 test choices in total. Utility, labels and feature construction intentionally share assumptions. These are development diagnostics, not evidence about people.

| Penalty             | Accuracy | Brier | Mean confidence |
| ------------------- | -------: | ----: | --------------: |
| Always A, even odds |   50.63% | .2500 |          50.00% |
| 0.5                 |   72.47% | .1937 |          80.85% |
| 1                   |   72.63% | .1867 |          76.33% |
| 2                   |   72.56% | .1849 |          70.84% |
| 4                   |   72.25% | .1913 |          64.97% |

Keep penalty 1 for sampling. Use 2 for forecasting because it minimizes simulation Brier loss and narrows the confidence gap with similar accuracy. No embeddings or trained visual encoder.

## One taste, two paths

lib/taste.ts defines `Taste`: traits, colors, preview palettes, references and evidence. It is pure and knows nothing about sessions or uploads. `tasteOf` in lib/profile.ts builds one from a finished study. `tasteFrom` in lib/reference.ts builds one from references and answers. The result (app/Reveal.tsx) and TASTE.md read only this type, so both paths share one design and one file structure.

`weigh` is the only place a trait gets its status. An answer of either side is confirmed. A model signal of at least 0.65, or a majority of references, is inferred. Everything else, including “depends”, is open and has no side. The profile name uses only traits with a side. Previews follow every side and alternate open traits from one design to the next.

Traits settled on a study’s result are saved as the optional `confirmed` field, which `restore` accepts only after the test is finished and only with known traits and values. Nothing in the fit, sampler, lock, score, replay or blind vote reads it. Saves without it load unchanged, and earlier builds ignore it.

[Taste Studio](#taste-studio) attaches here. It turns a `Taste` into exact values and back into a `Taste`, so it reuses the same file and never reaches into a session.

## Start page

`/` is prerendered with the start page. A small inline script marks visits with a save or an address fragment before the first paint, and styles keep the start page hidden for them. `/#mixed` opens the study directly. Comparing adds a history entry, so Back returns to the start page. The offline file and challenge links never show it.

## Identity

taste-profile.json contains aggregate observations, suggested tokens, inferred weights, uncertainty, trait labels and held-out summaries. The magnitude of the fitted weight divided by its approximate standard deviation drives heuristic labels. Below 0.65 is unclear, below 1.5 is tentative, otherwise recurring. Names and starting tokens are creative interpretations. No name or token is a validated personality classification. Selected design colors and counts are observations. The versioned fragments #challenge-v2 (mixed) and #challenge-v1 (poster) open their studies without sending any picks. Localhost links require a local server. The separate private session export includes raw answers and withholds unrevealed predictions.

## Blind comparison

Brine has its own copy, wave plate and procedural tide symbol. A fixed cool, light, offset photographic site faces an alternative assembled from the signs of seven training weights. The latter uses the gallery palette table, the sign-selected type and layout, and a photographic or geometric lead. This is controlled template rendering. One random bit assigns sides locally on entry. Persist the assignment before showing either site. A choice, tie or skip reveals the mapping and never alters training or evaluation. The private export hides unvoted sides. Visitors can infer style from the board, so the test blinds the labels only.

## Original poster replication

A second seed (`npx tsx tests/benchmark.ts 2027 original`) reuses the same exam and generator with 400 new simulated users. Penalty 2 also had the lowest Brier score on this run, .1838 vs .1859 with penalty 1 and .1904 with penalty 4. Penalty 4 had slightly higher accuracy here, 72.16% vs 72.03%. The always-A baseline reached 50.75%. Mean confidence for penalty 2 was 70.94%.

| Synthetic seed | 8 training pairs | 16 training pairs | 24 training pairs |
| -------------- | ---------------: | ----------------: | ----------------: |
| 31             |           66.81% |            71.38% |            72.56% |
| 2027           |           67.00% |            70.09% |            72.03% |

These summaries are accuracy on each run's fixed held-out choices. No fresh human or image population is represented. Raw attribute counts in the board and exports include only decisive pairs with different values on that axis. A vote can count on several axes. Other attributes may explain a marginal count, so inference uses the full multivariable fit.

## Self-contained challenge

Both predev and prebuild use esbuild to bundle the React client with embedded fonts, image plates and license notices in public/taste-challenge.html. This file is generated from source before play. No runtime session is serialized into it. On file URLs, the app shows the challenge prompt and hides the link controls. Content security policy disables network requests. Local file storage may be restricted by the browser. Open the file directly in a browser with JavaScript enabled. Re-run `npm run prebuild` if the source changes during a dev session.

## Sketchbook and restart

The sketchbook takes only decisive training winners. The renderer receives the original brief and an editable copy of its style code. A transient component state holds drafts by family until the dialog closes. Comparing or downloading a variation does not write to the session, predictions or profile. The brief contains the current style description and two colors. No answers are included.

Restart on the board or after the blind vote offers a Markdown profile download. Confirmation replaces the active session, clears the lock and vote state, and returns keyboard focus to the first question on the new deck.

## Drop page

`/drop` takes two to six images or links and never reads or writes a study. lib/measure.ts measures color and light from pixels. Each image is redrawn before export, which removes its metadata and file name. Six fixed questions follow and can be skipped. An unanswered question follows the references and is labeled as a guess, and a trait counts as shared only when more than half of the references that can show it agree.

A link takes two paths, and either is enough. `app/api/site` fetches the page, its stylesheets and one icon. The browser lays the page out in a sandboxed frame without scripts, with a content security policy that blocks every request, and reads computed styles from it. Separately, the browser asks Microlink for a screenshot, with a free limit of five a day per address. Query strings are removed before either request. When only the code can be read, the page draws a labeled sketch from its measured colors, type and layout. The board stays in memory and is lost when the page closes.

The route accepts same-origin POST requests only. It allows http and https on default ports, checks every resolved address against private and reserved ranges at connection time, follows at most four redirects, and caps time and size. Pages return as plain text and are not stored. The request limit is per server instance.

On 30 December 2026, a comparison with live Chrome at 1280px covered 20 sites. The route could read 16. Three refused it and one had no readable text. Among those 16, the heading font matched on 15, text font on 13, page background on 15 (compared with a screenshot), serif or sans on 13 of 14 and centering on 12 of 14. Sites that draw themselves with scripts, or show different versions to different visitors, are the usual misses. The 20 sites were used while tuning, so expect lower results elsewhere. A second set of 14 developer-tool sites in the style of Vercel read 13, with both fonts right on all 13 and the background on 12. The remaining difference is Railway, whose colored hero sits inside a darker edge. That set exposed three faults, now fixed: themes chosen by a next-themes script, digit fonts listed first, and hidden white text outvoting the page. A third set of 12 similar sites, not used for tuning before its first run, read all 12 with fonts and background right. Its corners matched on 12 and centering on 11.

Pixel measurements of spacing, centering and photography reached only 59–65% on rendered designs, so those are asked instead.

## Taste Studio

`/studio` refines a taste by hand. Nothing in it trains, scores or reads the model. It only reads a finished study to offer its result, and never writes to a study’s save.

| File | Does |
| --- | --- |
| lib/studio.ts | The design values, their limits, per-project changes and tokens. Pure |
| lib/studio-styles.ts | Starting styles, blending, advice by kind of project and directions. Pure |
| lib/studio-looks.ts | Looks read from sites and more styles. Directions never use them. Pure |
| lib/studio-look.ts | The look of someone’s own references: what they show, trying it on and keeping it. Pure |
| lib/studio-templates.ts | What each sample page is, its words, and the layout line for TASTE.md |
| lib/studio-pictures.ts | The pictures sample pages may use, and where to crop them |
| lib/studio-brief.ts | Writes the Studio’s TASTE.md |
| lib/studio-export.ts | Writes tokens.css and design-tokens.json, and opens files |
| lib/studio-store.ts | Saves profiles in IndexedDB, under `taste-lab-studio` |
| lib/agents.ts | What to tell each coding agent, in one project or in all |
| lib/showcase-profiles.ts | The four public sample profiles |
| app/studio/ | The workspace |
| app/studio/templates/ | Fourteen sample pages, two for each kind of project |
| app/studio/Parts.tsx | Every small piece on one sheet, such as buttons and fields |

**One source for values.** `tokens` in lib/studio.ts produces the CSS variables. The live pages use only those variables, and tokens.css prints the same ones, so the screen and the file agree. design-tokens.json follows the 2025.10 Design Tokens format, and its `$extensions` hold the editable profile so the file opens again. References and pictures are not in it.

**Where a value came from.** Each value is set by hand, taken from the imported taste, taken from a style, suggested for a kind of project, or a plain starting value. The profile also remembers which style lent each part. TASTE.md marks values set by hand as `[confirmed]` and starting values as `[open]`. Everything else is unmarked, meaning a good guess. A trait changed by hand becomes a direct answer. When the new value fits neither side of the trait, the trait is left out and the exact value speaks instead.

**Kinds of project.** A project stores only what differs from the shared design. Setting a value back to the shared one removes the difference.

**Sample pages.** Each page has its own markup and layout, and uses only the exported variables for color, type, spacing, corners and motion. A few sizes are drawn to fill a width, such as a wordmark. Add a page to lib/studio-templates.ts and app/studio/templates/index.tsx. Values reach a page as CSS variables, so moving a slider doesn’t render it again. Pages use 21 museum photographs and prints, credited in NOTICE.md, and pictures 0 to 5 from the studies. Pictures 6 and 7 belong to the held-back test designs, so they stay out. `tests/page-audit.ts` opens every page in every style at desktop, tablet and phone width. It looks for cut-off text, overlapping text, sideways scrolling and low contrast. Text on top of a picture is not measured.

**Styles.** Eight complete designs, written by hand. Besides color and type, a style chooses the page frame, what leads the first screen, navigation, chart type and what happens on hover, so two styles arrange the same page differently. Blending moves numbers and colors part of the way, and switches everything else at the halfway point. Colors travel around the wheel, so two strong ones don’t meet in gray. A light and a dark background switch instead of mixing. Parts set by hand start switched off when a style is tried. Every style must pass the contrast checks.

**Kept layouts.** Keeping a sample layout stores its name for that kind of project, and TASTE.md describes it in words.

**Directions.** Nineteen fixed recipes in three families: stay close, change the structure, or borrow from a style. Each round shows one of each. The same design, round, strength and kept parts always give the same three. Every change can be taken alone. They are written rules, not a model, and choosing one teaches the study nothing.

**Older profiles.** A profile saved before a value existed gets the starting value for it, still marked open. The old sample words are dropped, so each page shows its own.

**Contrast.** Text on background and labels on accent are checked at 4.5:1, and accent on background at 3:1. The fix makes the smallest lightness change that passes. A design that fails can still be exported.

**Saving.** Each save checks a counter, so two tabs cannot overwrite each other. The second one is offered the other version or a copy. The address holds only a random record name. A record from a newer version is counted and left alone. When storage is blocked, work stays in memory and the page says so.

**Opening files.** Every value is checked against its limits and names are stripped of markup. A trait’s wording is always replaced, because it ends up in a file that a coding agent reads.

**Workspace.** Panel sizes and the shortcut switch are kept in local storage under `taste-lab:studio-room`, apart from any design. Trying a style or suggestion never touches the profile until it is used, and using it is one undo step.

**The brief.** TASTE.md states each choice once, with its value and how sure it is. The Avoid section keeps two lists apart: things that contradict this design, and general habits of generated pages, which are labelled as not the person’s words.

**Walkthrough.** `app/studio/Guide.tsx` moves on when the step’s action really happens, not when a button is pressed. It keeps the current step in local storage under `taste-lab:studio-guide`. It opens for someone with no other saved profile.

**Skill.** The same files in a `taste` folder with a `SKILL.md`. It uses only `name` and `description`, the fields all three agents share.

**Showcase.** `/showcase` is static. It reads lib/showcase.json, which `benchmark/publish.ts` writes from the [benchmark](benchmark.md). A link such as `/studio#try-cold-press` makes a private copy of a sample profile and carries nothing about the visitor. The sample profiles and requests are separate from the study’s training and test designs.

The Studio sends no analytics events of its own. Links are read the same way as on the drop page. The offline challenge leaves out the Studio.

## Light and dark

Interface colors in app/style.css and app/drop/drop.css hold both values through `light-dark()`, so the device picks one without a script. The footer button sets `data-theme` on the page and saves the choice under `taste-lab-theme`, apart from any study. A small inline script applies a saved choice before the first paint. The offline challenge follows the device and has the button, but saves nothing. Designs being compared, share cards and drop samples never use interface colors, so they look the same in both. Keep new interface colors in this form.

## Usage analytics

`track` in lib/analytics.ts accepts a typed event and checks every property against an allowlist of permitted values. Each event also carries the edition, study length and whether it is a challenge. Votes report their phase, position and kind, so both sides of a pair look the same. The model, sampler and saved state never read analytics.

instrumentation-client.ts imports lib/posthog.ts and lib/vercel.ts only in builds that configure them and only while analytics are on. Events wait in memory until they load, then go to each provider. Vercel’s script comes from the site’s own origin, and a filter removes the query and fragment from its URLs. PostHog uses PostHog's slim build without remote scripts, automatic capture, replay, flags or person profiles, and keeps its identifier in memory. A final filter drops any other event and all but 14 of PostHog's own properties, and removes the query and fragment from the URL. Failures leave the study running.

An opt-out is stored under `taste-lab:analytics`, apart from study saves. If storage cannot be read, analytics stay off, because an earlier opt-out may be hidden. Events already handed to PostHog in the previous few seconds may still be sent. The offline bundle defines the key as undefined and its content security policy blocks connections.

`npm run e2e:analytics` builds with a fake key in `.next/analytics` and sends events to a local receiver. It checks event counts, permitted fields, browser storage, page exits, opt-outs and a blocked host.
