# Taste Lab

Discover your visual preferences by choosing between original designs. No account, API key or hosted service is needed. Built with Next.js, TypeScript, local fonts and a small browser-side ranking model.

## Play locally

Use Node 22.13+ and npm. Taste Lab is on `main`. Its original project history starts at `4e66822`.

```sh
npm ci
npm run dev
```

Open [Taste Lab](http://127.0.0.1:3000). A session belongs to its browser origin, including the port. Use the same address to resume.

1. Pick a design with a click, tap, A/B or left/right. Ties teach equal preference. A skip advances without training. Return to an earlier comparison under **Options → Revise choices**. This discards later adaptive choices.
2. Compare art prints, websites, event tickets, magazine spreads, record sleeves and drink cans. After 24 comparisons, lock predictions for eight unseen pairs. At least one decisive training choice is needed. Test votes are final. They never update preferences.
3. Inspect the profile, raw counts, suggested design tokens, forecast table, accuracy interval and baseline. Ties and skips are excluded from scoring. Names are creative interpretations.
4. Try a blind vote on two original landing pages for Brine. Explore the rooms and guide before choosing. The app reveals which side used your profile after the vote.
5. Download **TASTE.md** or **JSON** for a creative agent. **Share profile** previews a PNG with aggregate results and offers a challenge link with no personal data. Friends need a reachable copy of the app. For a local installation, choose **Download offline challenge** to give a friend a self-contained HTML copy. Open it in a browser. It includes no saved session.

**Options → Open original poster study** resumes earlier poster sessions. Each edition has its own progress. The downloadable challenge uses the mixed gallery.

**Options → Export private session** includes individual votes. Keep it private. **Reset study** removes the local save after confirmation. It cannot erase downloaded files. Storage errors fall back to memory with a warning. No telemetry or external content calls are required by the app.

## Verification

```sh
npm run test:dev
npm run check
npm test
npm run build
npm run e2e
npx tsx tests/benchmark.ts 2027
```

The browser suite needs installed Google Chrome and port 3197 free. It starts the production build, exercises desktop and emulated phone flows, and writes local captures under `artifacts/`. The benchmark is synthetic. The [architecture notes](docs/architecture.md) explain the split, metrics, model comparison and caveats. See [design](DESIGN.md) and [handoff](HANDOFF.md) for review and next steps.

## Assets

The prints combine original procedural SVGs, a generated noise texture and nine synthetic monochrome studies created for this project with OpenAI image generation. All briefs and the hotel are fictional. Fontsource packages include the font licenses for Inter, Manrope, DM Sans, Archivo and Bodoni Moda. Icons use Lucide React.
