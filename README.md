# Taste Lab

A local-first experiment in learning visual preferences from design pairs. Run with Node 22.13+ and npm.

```sh
npm ci
npm run dev
```

Open [the gallery](http://127.0.0.1:3000). Tap a design, press A/B or use left/right. After 24 comparisons, lock eight forecasts and test them on new designs. Reset or export the local study under Options. Run `npm test`, `npm run check` and `npm run build`.

Artwork combines original procedural SVGs and nine synthetic photographic studies created with OpenAI image generation. Fonts are bundled locally via Fontsource under their included licenses.

After a production build, run `npm run e2e` with Chrome installed. See [architecture](docs/architecture.md) for the synthetic comparison.
