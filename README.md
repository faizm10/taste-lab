# Taste Lab

Pick your favorite designs. See how well Taste Lab predicts your next choice.

https://github.com/user-attachments/assets/170c0a91-de8e-474e-8220-25b9ea6de50b

Everything runs in your browser. No account or API key needed.

## Play locally

Use Node 22.13+ and npm.

```sh
git clone https://github.com/faizm10/taste-lab.git
cd taste-lab
npm ci
npm run dev
```

Open [Taste Lab](http://127.0.0.1:3000). Use the same browser, address and port to resume a study.

| Study | Training | Test | Best for |
| --- | ---: | ---: | --- |
| Quick (default) | 12 | 4 | A first impression |
| Full | 24 | 8 | More examples and a less variable score |

Use **Switch to full** before your first pick. With four scored test pairs, a single choice changes your score by 25 percentage points.

1. **Pick a favorite.** Click, tap, press A/B or use the arrow keys. Each pair shares a brief and format. Each six-pair block covers every medium. Half or more hold the typeface constant or use no text.
2. **Change your mind.** Tie gives equal weight to both options. Skip adds no evidence. Undo the last vote or use **Options → Revise choices** to return to an earlier pair. Later pairs depend on that choice and will be cleared.
3. **Lock the predictions.** Make at least one decisive training pick. Taste Lab locks its predictions before you see the test designs. Test choices are final and never retrain the model.
4. **Read your profile.** Compare actual choice counts with inferred preferences, explore the palette and inspect each forecast. Only decisive test picks count toward accuracy. The profile name is a creative interpretation.
5. **Try a variation.** Click a design on the board or open the sketchbook. Filter your picks by medium, change one feature and switch back to the original. **Save brief** downloads a Markdown description of the version on screen. Experiments last until the sketchbook closes and leave your score alone.
6. **Take a blind vote.** Explore two versions of a fictional hotel site. One uses your preferences. Find out which one after you vote.

**Restart** on the profile or completed blind vote lets you save your profile before confirming. It clears the active study and rotates to fresh design variants and a different test bank. There are 64 sets. Briefs and images can return later. **Options → Open original poster study** resumes previous poster sessions separately.

## Take your taste with you

| Action | What you get |
| --- | --- |
| TASTE.md or JSON | Aggregate observations, model estimates, suggested design tokens and test summaries for a creative agent |
| Share profile | A previewable PNG and a challenge link containing only the edition, design set and length. Friends need access to a running copy |
| Download offline challenge | A self-contained HTML copy of the mixed study with embedded assets and no personal history. Open it directly in a browser |
| Options → Export private session | Individual choices and local progress. Keep this file private |

The app makes no remote model calls. Votes stay in local storage. If storage is blocked, a warning explains that progress stays in memory. Clearing a save leaves downloaded files intact.

## How it learns

A regularized Bradley–Terry model learns seven visual contrasts from your choices. It ranks candidate pairs by expected information gain within the remaining formats. Separate design families are reserved for testing and for the blind vote. The report compares accuracy to always choosing A and probability error to even odds. Small samples give a wide range of plausible accuracy. See the [architecture and synthetic benchmarks](docs/architecture.md).

## Check the project

```sh
npm run check
npm test
npm run test:dev
npm run build
npm run e2e
npm run e2e:analytics
npx tsx tests/benchmark.ts 31 quick
npx tsx tests/benchmark.ts 31 rotate
```

The browser checks use installed Google Chrome. Stop the development server in this checkout before running the Turbopack font check on port 3198. The production suite uses port 3197 and writes desktop and phone captures to ignored `artifacts/`.

## Usage analytics

Analytics are off unless you turn on a provider at build time. For Vercel, run `vercel project web-analytics enable`, set `NEXT_PUBLIC_VERCEL_ANALYTICS=1` and redeploy. Both page views and feature events count toward Vercel usage. For PostHog, set `NEXT_PUBLIC_POSTHOG_KEY` and rebuild. EU projects also need `NEXT_PUBLIC_POSTHOG_HOST`. Discard client IP data in the PostHog project settings, because every web request carries an IP address.

| Sent | Never sent |
| --- | --- |
| Page views, feature use, and where a study starts, resumes and finishes | Which design or side you picked, or its brief, style or colors |
| Whether each vote was a pick, tie or skip | Model weights, inferred preferences and the profile name |
| Test hits out of decisive picks | Exports, saved sessions and challenge codes |
| Browser, operating system, device type and referrer. Vercel also estimates location from the request | Study data in cookies, or an ID stored on the device |

Visitors can turn analytics off under **Options**. Do Not Track and Global Privacy Control keep them off. The offline challenge contains no analytics. PostHog counts each page load as a new visitor. Vercel recognizes a visitor for up to a day using a hash of the request. Neither can measure longer retention.

## Search and link previews

Set `SITE_URL` to the public origin before building a hosted copy. Use an HTTP or HTTPS address without a path. The build uses it for the canonical URL, sitemap, structured data and social image. Without an origin, local builds omit absolute site links. The offline challenge asks crawlers to skip indexing. No domain or hosting account is required to play.

## Contribute

[Contributing](CONTRIBUTING.md) · [Report a security issue](SECURITY.md) · [Design notes](DESIGN.md) · [Architecture](docs/architecture.md)

Built with Next.js, React and TypeScript. Released under the [MIT license](LICENSE). See [asset and dependency notices](NOTICE.md).
