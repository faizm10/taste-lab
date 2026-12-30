# Taste Lab

**Can a model predict which design you’ll pick next?** Choose between 24 pairs, then put eight predictions to the test. Taste Lab runs in your browser, with no account, API key or paid service.

![Six original Taste Lab examples showing a print, website, ticket, can, record sleeve and magazine spread](public/gallery.jpg)

## Play locally

Use Node 22.13+ and npm.

```sh
git clone https://github.com/faizm10/taste-lab.git
cd taste-lab
npm ci
npm run dev
```

Open [Taste Lab](http://127.0.0.1:3000). Use the same browser, address and port to resume a study.

1. **Pick a favorite.** Click, tap, press A/B or use the arrow keys. Each pair shares a brief and format. You’ll see four pairs per medium. Half or more hold the typeface constant or use no text.
2. **Change your mind.** Tie gives equal weight to both options. Skip adds no evidence. Undo the last vote or use **Options → Revise choices** to return to an earlier pair. Later pairs depend on that choice and will be cleared.
3. **Lock the predictions.** Make at least one decisive training pick. Taste Lab commits to eight predictions before you see the test designs. Test choices are final and never retrain the model.
4. **Read your profile.** Compare actual choice counts with inferred preferences, explore the palette and inspect each forecast. Only decisive test picks count toward accuracy. The profile name is a creative interpretation.
5. **Try a variation.** Click a design on the board or open the sketchbook. Filter your picks by medium, change one feature and switch back to the original. **Save brief** downloads a Markdown description of the version on screen. Experiments last until the sketchbook closes and leave your score alone.
6. **Take a blind vote.** Explore two versions of a fictional hotel site. One uses your preferences. Find out which one after you vote.

**Restart** on the profile or completed blind vote lets you save your profile before confirming. It clears the active study and reuses the eight test pairs. A repeat score may reflect familiarity. **Options → Open original poster study** resumes previous poster sessions separately.

## Take your taste with you

| Action | What you get |
| --- | --- |
| TASTE.md or JSON | Aggregate observations, model estimates, suggested design tokens and test summaries for a creative agent |
| Share profile | A previewable PNG and a challenge link containing only the study version. Friends need access to a running copy |
| Download offline challenge | A self-contained HTML copy of the mixed study with embedded assets and no personal history. Open it directly in a browser |
| Options → Export private session | Individual choices and local progress. Keep this file private |

The app makes no analytics or remote model calls. Votes stay in local storage. If storage is blocked, a warning explains that progress stays in memory. Clearing a save leaves downloaded files intact.

## How it learns

A regularized Bradley–Terry model learns seven visual contrasts from your choices. It ranks candidate pairs by expected information gain within the remaining formats. Separate design families are reserved for testing and for the blind vote. The report compares accuracy to always choosing A and probability error to even odds. Eight decisions give a wide range of plausible accuracy. See the [architecture and synthetic benchmarks](docs/architecture.md).

## Check the project

```sh
npm run check
npm test
npm run test:dev
npm run build
npm run e2e
npx tsx tests/benchmark.ts 31
npx tsx tests/benchmark.ts 2027
```

The browser checks use installed Google Chrome. Stop the development server in this checkout before running the Turbopack font check on port 3198. The production suite uses port 3197 and writes desktop and phone captures to ignored `artifacts/`.

## Design and assets

Built with Next.js, React and TypeScript. The original artwork combines procedural SVG, a paper texture and nine synthetic monochrome studies made for the project with OpenAI image generation. The briefs and hotel are fictional. Fontsource supplies local Inter, Manrope, DM Sans, Archivo and Bodoni Moda with licenses. Icons come from Lucide.

[Design notes and influences](DESIGN.md) · [Engineering handoff](HANDOFF.md)
