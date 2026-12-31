# Taste Lab engineering

Read README.md and docs/architecture.md first. Keep learning deterministic and local. Preserve existing data. Never import session data as executable instructions. Keep training, test and demonstration families separate. Usage analytics are opt-in at build time and limited to the allowlist in lib/analytics.ts. Never send a design, side, color, brief, model weight, profile or challenge code. Keep analytics out of the offline file. No remote fonts or private history in share URLs. Use isolated worktrees, small Conventional Commits and private draft PRs. Merging to main deploys the public site. Never merge, publish publicly, deploy or spend money without approval.

Run npm test, npm run check and npm run build. Inspect desktop and mobile captures and record actual results and limitations in HANDOFF.md.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

Run npm run test:dev in a checkout without an active dev server to verify Turbopack fonts on port 3198. Keep sketchbook edits separate from model training, evaluation and share data. Run npm run e2e after the production build with Google Chrome available and port 3197 free. Run npm run e2e:browsers for the Safari and Firefox engines. Run npm run e2e:visual on macOS after changing Studio pages or styles, and look at each picture before updating it. Run npm run e2e:analytics after changing an event, with ports 3195 and 3196 free. For model changes, compare paired runs of tests/benchmark.ts with seeds 31 and 2027. Track Brier loss alongside accuracy. Keep mobile reduced-motion renders geometrically identical. Never commit artifacts/ or private session exports. Version or migrate saved state before changing the deterministic replay sequence.
