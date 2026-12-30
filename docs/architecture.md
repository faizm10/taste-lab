# Architecture

Next.js App Router serves a client-side session. No account, API, database or third-party asset requests. The SVG and photographic print compositor renders an explicit seven-bit style code. A family fixes the title, purpose, location, date and subject. The model sees only attribute differences.

Training starts with a curated pair. Full-batch Newton steps optimize L2-regularized logistic likelihood with a zero prior. A tie contributes a half label. Skips retire the family without entering the fit. Successive rank-one updates invert the penalized Hessian. Candidate score is log(1 + p(1−p) xᵀH⁻¹x), the local increase in log determinant of precision. Recently seen subjects get a 35% discount. One treatment pair per family may enter training. Test families and subjects are held out. See lib/gallery.ts and lib/model.ts.

## Locked evaluation

A versioned localStorage record holds training pairs, an optional forecast matrix, test answers and any blind demonstration response. The first 8, 16 and 24 training pairs each forecast the same eight held-out items before any is displayed. Locks are reproducible local state, not tamper-proof commitments. Probabilities are rounded to eight decimals. Restoring a save replays the sampler and verifies forecasts. Only pre-lock revision is possible. Reset deletes just this study. A detected competing write or unavailable storage switches the current tab to memory with a warning.

Score decisive test answers only. Compare the classifier (A breaks a 50% tie) to always A and its Brier score to a 0.5 forecast. Compare mean predicted winning probability with accuracy for aggregate calibration. Use a 95% Wilson interval as an approximate binomial summary, with a small, fixed and potentially correlated sample. Repeating the study after reset reuses fixtures.

## Model selection

Run `npx tsx tests/benchmark.ts`. Seed 31, 400 synthetic logistic users with independent uniform weights in [−1.5,1.5], 24 adaptive training pairs per user, identical responses for all fit variants, 3,200 test choices in total. Utility, labels and feature construction intentionally share assumptions. These are development diagnostics, not evidence about people.

|Penalty|Accuracy|Brier|Mean confidence|
|---|---:|---:|---:|
|Always A, even odds|50.63%|.2500|50.00%|
|0.5|72.47%|.1937|80.85%|
|1|72.63%|.1867|76.33%|
|2|72.56%|.1849|70.84%|
|4|72.25%|.1913|64.97%|

Keep penalty 1 for sampling. Use 2 for forecasting because it minimizes simulation Brier loss and narrows the confidence gap with similar accuracy. No embeddings or trained visual encoder.

## Identity

TASTE.md and taste-profile.json contain aggregate observations, suggested tokens, inferred weights, uncertainty and held-out summaries. The magnitude of the fitted weight divided by its approximate standard deviation drives heuristic labels. Below 0.65 is unclear, below 1.5 is tentative, otherwise recurring. Names and starting tokens are creative interpretations. No name or token is a validated personality classification. Selected design colors and counts are observations. The same versioned fragment #challenge-v1 opens the study without sending any picks. Localhost links require a local server. The separate private session export includes raw answers and withholds unrevealed predictions.

## Blind comparison

Brine has its own copy, wave plate and procedural tide symbol. A fixed cool, light, offset photographic site faces an alternative assembled from the signs of seven training weights. The latter uses the gallery palette table, the sign-selected type and layout, and a photographic or geometric lead. This is controlled template rendering. One random bit assigns sides locally on entry. Persist the assignment before showing either site. A choice, tie or skip reveals the mapping and never alters training or evaluation. The private export hides unvoted sides. Visitors can infer style from the board, so the test blinds the labels only.

## Replication and interpretation

A second seed (`npx tsx tests/benchmark.ts 2027`) reuses the same exam and generator with 400 new simulated users. Penalty 2 also had the lowest Brier score on this run, .1838 vs .1859 with penalty 1 and .1904 with penalty 4. Penalty 4 had slightly higher accuracy here, 72.16% vs 72.03%. The always-A baseline reached 50.75%. Mean confidence for penalty 2 was 70.94%.

| Synthetic seed | 8 training pairs | 16 training pairs | 24 training pairs |
| --- | ---: | ---: | ---: |
|31|66.81%|71.38%|72.56%|
|2027|67.00%|70.09%|72.03%|

These summaries are accuracy on each run's fixed held-out choices. No fresh human or image population is represented. Raw attribute counts in the board and exports include only decisive pairs with different values on that axis. A vote can count on several axes. Other attributes may explain a marginal count, so inference uses the full multivariable fit.

## Self-contained challenge

Both predev and prebuild use esbuild to bundle the React client with embedded fonts, image plates and license notices in public/taste-challenge.html. This file is generated from source before play. No runtime session is serialized into it. On file URLs, the app shows the challenge prompt and hides the link controls. Content security policy disables network requests. Local file storage may be restricted by the browser. Open the file directly in a browser with JavaScript enabled. Re-run `npm run prebuild` if the source changes during a dev session.
