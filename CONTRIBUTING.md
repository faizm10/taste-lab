# Contributing to Taste Lab

Use Node 22.13 or newer and Google Chrome. Create a branch for one change. Run `npm ci` and `npm run dev` to play locally.

- Use fictional content and synthetic choices in examples. Leave real votes, private exports, environment files and recordings out of commits.
- Keep study replay deterministic. Cover old saves and challenge codes when changing the sampler. Keep new test families separate from training and the blind demonstration.
- Keep all fonts and artwork local. Document the source and redistribution terms for new assets.
- Test keyboard controls, compact phone widths and reduced motion. Inspect the designs you changed.

Before submitting, stop the development server in that checkout. Run `npm run check`, `npm test`, `npm run test:dev`, `npm run build` and `npm run e2e`. Include the observed results, limitations and a short summary of the user-facing change. See [the architecture notes](docs/architecture.md) for the benchmark procedure.

The font check uses port 3198 and the browser suite uses 3197. After changing an analytics event, also run `npm run e2e:analytics`, which needs 3195 and 3196. Captures go to the ignored `artifacts/` folder.

Use a Conventional Commit title. By contributing code you agree to license it under the project's [MIT license](LICENSE).
