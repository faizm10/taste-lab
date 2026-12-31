# Taste Lab handoff

The release branch is `main`. The current work follows `917b07a`.

| Branch             | Change                                                             | Commit  |
| ------------------ | ------------------------------------------------------------------ | ------- |
| feat/fresh-studies | Quick and full modes, fresh restarts, reproducible challenge codes | 7015649 |
| feat/discovery     | Crawlable introduction, metadata, social card, sitemap and robots  | aef4a72 |
| chore/open-source  | MIT terms, notices, contributor guide and CI                       | 6cb14b6 |

## Verification

Clean npm install on macOS. Type checking passed. All 11 unit tests passed, including all 64 transitions, legacy replay and both study lengths. Development Turbopack loaded both variable fonts in Chrome. The production build generated six static pages and a 2,092,463-byte offline file. With a reserved example origin set for verification, 24/24 desktop and emulated phone browser checks passed in 15.8 seconds. Inspected desktop and mobile layouts. Benchmark runs with seeds 31 and 2027 are in [architecture](docs/architecture.md). These are synthetic diagnostics.

The repository remains private. Public CI runs on pushes to main and pull requests once public. Private runs require manual dispatch. The workflow was tested through its local commands. Hosted CI and public indexing have not been verified. npm audit reported zero vulnerabilities at review time. A local search across Git objects found no matches for common credential formats. This is a limited check.

## Next checks

1. Before changing visibility, review all history, branches, issues and pull requests. Set SITE_URL only when a real domain exists.
2. Test the offline challenge and downloads on physical iOS and Android devices. Check progress after a restart and reload on each.
3. With permission, compare opt-in human outcomes on held-out designs. Four decisive choices give a particularly coarse estimate. The two test banks share image subjects across studies. The rotation repeats after 64 studies.

## README demo

Branch `docs/readme-demo`, commit `e015da6`. The README embeds a 15-second silent MP4 as a GitHub attachment. It shows the last three Quick picks, prediction lock, four test pairs, profile and restart with synthetic choices. A clean install passed type checking, 11 unit tests, the production build and all 24 browser tests in 18.0 seconds. Chrome played the video from GitHub’s rendered README. The repository is private, so access outside the repository audience remains unverified.

The current branches start at Taste Lab’s empty root `4e66822`. Historical pull requests can still refer to earlier commit IDs. Existing clones should preserve local work and use the new branch tips before contributing.

## Gallery motion

Branch `feat/gallery-motion`, commit `07027f5`. The six study formats have synchronized entrances. The logo, progress count, prediction gate and swatches animate once per change. Motion is CSS-only and uses the same rendering path in the offline file.

Type checking, 11/11 unit tests, the Chrome development font check and the six-page production build passed. The offline copy is 2,094,824 bytes. All 26 desktop and emulated phone browser checks passed in 19.4 seconds. The new tests cover each format’s timing on both sides, rapid keyboard voting, the lock screen, swatches and reduced motion. Reviewed early and settled frames for each format, the desktop profile and mobile gate. Physical devices and non-Chromium engines remain unverified.

## Animated README preview

Branch `docs/animated-preview`, commit `9ff5d5b`. The replacement 15-second recording uses the release build of `07027f5` and three unboxed captions in Manrope and Bodoni Moda. Verified playback of the 450-frame MP4 in Chrome using GitHub’s rendered README. The raw capture and test profiles remain outside Git.

## Looping demo

Recorded a fresh Quick study on `796f855` with synthetic choices. The silent 15-second edit opens and closes on the same artwork, follows the record sleeves, print fan and palette reveal, and animates the three captions word by word. The title sequence and camera moves are part of the video only.

Verified 450 frames at 30 fps and reviewed the transitions. A clean install passed type checking, 11 unit tests, the production build and 26 browser tests. Reviewed desktop and emulated phone layouts. GitHub controls playback and replay in the README.

## Website intro

Branch `feat/floating-intro`. A first visit to the mixed gallery opens with eight floating designs around the wordmark for 1.6 seconds. The first input dismisses it and still counts. It plays once per tab and skips saved studies, challenges, offline files and reduced motion. The display briefs are separate from the study catalogue, and the abstract prints avoid the artwork in the opening pair. The can shares its poppy photograph with one opening option.

Type checking, 11 unit tests, the Chrome development font check and the production build passed. The offline copy is 2,100,071 bytes. All 30 desktop and emulated phone browser tests passed in 22.0 seconds. The accessibility audit now waits for the intro to finish, because it could sample the wordmark mid-fade. The intro and audit tests also passed five repeated runs. Reviewed start, middle, exit and settled frames at 1366 × 860 and 390 × 844. Physical devices and non-Chromium engines remain unverified.

## Usage analytics and hosting

Branch `feat/analytics`. Vercel Web Analytics and PostHog can each receive the same allowlisted feature events. Individual choices stay local. Visitors can opt out under Options. This replaces the earlier rule against telemetry at the owner’s request.

Type checking, 14 unit tests, the Chrome development font check and the production build passed. All 30 desktop and emulated phone browser tests passed in 19.7 seconds without a provider. The offline copy is 2,105,190 bytes and contains no analytics code. All 8 analytics tests passed in 53.0 seconds against local receivers. An accessibility scan of the new control at phone size found no violations.

Deployed from this branch to [playtastelab.vercel.app](https://playtastelab.vercel.app) on 29 December 2026 with Vercel analytics on. A scripted Quick study on the live site sent the expected events, and Vercel accepted each request. Reviewed the live page at 1366 × 860 and 390 × 844. The Vercel project is connected to GitHub, so each merge to `main` deploys to production.

PostHog has no project key and has received no events. The save warning events have no browser test. Physical devices and non-Chromium engines remain unverified. Check the consent rules for the audience. After changing the domain, update `SITE_URL` and redeploy. Saved studies stay with the old address.

## New project demo

Branch `docs/new-project-demo`. The README video now ends with the exported `TASTE.md` used in a new project, replacing the restart sequence. It is silent, 22.3 seconds and 669 frames, and opens and closes on the same artwork.

The profile comes from the same synthetic choices as the previous video. Claude Code 2.1.352 ran in a folder holding only that exported file and wrote the lamp studio hero shown. The terminal is replayed from the recorded session with the wait sped up. The plan name, temporary path, safe mode notice and background agent count are left out. The document shown is a shortened version of the export. The file drop, project tag and hero entrance were added in the edit.

Reviewed still frames and decoded the whole file. The recording, scene and generated page remain outside Git. No application code changed.

## Type and project links

Branch `feat/type-and-links`. The interface uses five sizes in place of eight close ones. Bodoni and Archivo stay out of interface headings because they are study options. A footer on every screen links to GitHub and X through `app/Links.tsx`. The X address is a profile until the launch post exists. The GitHub address returns 404 to the public while the repository is private. Also fixed a missing space in the help text.

Type checking, 14 unit tests, the development font check, the production build, 32 browser checks and 8 analytics checks passed. Inspected the question, lock screen, profile, help and sketchbook at desktop and phone sizes. At 320px the record sleeve question wraps to two lines. Physical devices and non-Chromium engines remain unverified.

The README is now a short introduction. Its reference material moved to docs/guide.md and docs/hosting.md.

## Seed shop demo

The README video now ends with a seed shop page in place of the lamp studio. It is silent, 23.8 seconds and 714 frames. Everything before the export is unchanged.

Claude Code 2.1.352 ran in a folder holding the exported `TASTE.md`, a `brief.md`, four finished flower drawings and the fonts, and wrote the page shown. The brief set the copy, type, sizes and layout, which had been worked out beforehand, so the page does not show what `TASTE.md` does alone. The brief asked for an upright serif in place of the suggested Bodoni. This was the fourth recorded take. Earlier takes also wrote the page but showed a failed file read. The terminal is replayed from the recording with the wait sped up, and the account plan and temporary path are left out. The packet entrance was added in the edit.

Reviewed still frames across the whole file. The recording, scene and page remain outside Git.

## Plain model wording

The interface, share text, search description and README no longer call the predictor AI. It is a small logistic regression on seven design attributes. The lock screen counts decisive picks, so tied and skipped pairs are left out of its headline.

The README video was recorded again on this build with the same choices. The exported `TASTE.md` was identical to the one used for the seed shop, so the Claude Code recording was kept. The site footer is hidden in the recording to keep the captions clear.

Type check, 14 unit tests, the production build and 32 browser tests passed. The Turbopack font check and analytics suite were left to GitHub Actions.

## About page

The footer links to a new `/about` page and to the maker's site. The page replaces the expandable summary on the home screen. It explains the model, cites four papers checked against Crossref and arXiv, and states that no study with real people has validated Taste Lab. The offline file hides the about link because it has no page beside it.

Type check, 14 unit tests, the production build and 34 browser tests passed. The about page was inspected at 1280, 390 and 320px with no sideways scroll or accessibility violations.

## Address

Taste Lab moved to [tastelab.faizm.ca](https://tastelab.faizm.ca) on 30 December 2026. `SITE_URL` in Vercel production uses the new address, and playtastelab.vercel.app redirects to it. Browser storage belongs to one address, so studies saved at the old one do not carry over.

## Drop page

Branch `feat/drop`. `/drop` takes two to six images or website links, shows what they share, asks six questions and downloads a zip with `TASTE.md` and the images. It adds the first server route, `/api/site`, which reads a page's code so the browser can report its fonts, sizes, colors, corners and layout. The study, its saves and its model are unchanged. See docs/architecture.md for the method, limits and accuracy check.

Links also ask Microlink for a picture, with a free limit of five a day per visitor. Without a picture, the page still shows the site's details. The live picture path was not tested end to end, because the limit was already used on the development network. A browser test covers it with a stand-in response.

Type check, 22 unit tests, the production build, 42 browser tests and 9 analytics tests passed. After a later fix to background reading and the phone menu, the browser tests ran again on another port, where 40 passed and two failed only because they expect port 3197. Inspected at 1280 and 390px, with an overflow check at 320px. After the background choice and next-themes support changed, type check, 23 unit tests, the build and the browser tests were run again. Not tested: Safari, Firefox, physical devices, or whether coding agents design better with the exported file.

## Light and dark

Branch `feat/dark-mode`. The site follows the device's light or dark setting, and a footer button switches it and remembers the choice. The offline challenge has the button but stores nothing. No dependency or analytics event was added, and the model, replay and saved studies are unchanged. See docs/architecture.md.

Type check, 23 unit tests, the production build, 56 browser tests, 9 analytics tests and the development font check passed. The new tests cover the device setting, the button, reloads and page changes, blocked storage, the offline file, first paint without the site's scripts, every computed style of the 12 training pairs in both modes, and an accessibility scan of 13 dark screens on desktop and phone.

Sixteen screens were captured before and after at 1280 and 390px. In light mode the only differences were the new icon, the random order of the blind vote and the local address in the share link. Dark screens were inspected at both sizes, and the drop page footer at 320px. Not tested: Safari, Firefox or physical devices. Browsers older than 2024 may lack `light-dark()`, which the offline file uses directly.

The first GitHub run failed one older test, voting by key during the intro. With the browser slowed 12 times, main and this branch both missed that first key press in about a third of tries, because the page began listening just after the intro appeared. It now listens before the first paint.

## Drop video and page pictures

Page pictures are now requested at 1280×960, the shape of the tile. At 860 high, the tile cut about 70px off each side, so Vercel's headline lost its first letters. The six questions now use the knot photo in place of the shell. The study and its designs are unchanged.

The README video is silent and 28.5 seconds long. It drops vercel.com and benji.org with no uploaded images. The Microlink limit was used up, so pictures taken with Chrome at the same size answered in its place. Claude Code made the page at the end from the exported zip, a brief and the Geist font. The brief set the copy, the timer idea and how to mix the two sites. It is the best of three runs, not edited by hand. That export came from just before the picture fix, and its text differs from the one filmed by one step in two grays. Waiting time is left out, including a line about a file that did not exist yet.

## Simple Mode

Branch `feat/simple-mode`. Simple Mode is the internal name for the default experience and does not appear in the interface. New visitors get a start page with two paths, comparing designs or adding references. Both end on one result: six new designs in the person’s taste, traits labeled as confirmed, guessed or open, and one TASTE.md structure with steps for Claude Code, Codex and Cursor. lib/taste.ts holds the shared type, and docs/architecture.md notes where a future Taste Studio would attach. No Studio code exists.

The old result suggested type, spacing and layout from the sign of a weight even when that trait was unclear. Open traits now never have a side, and the profile name uses only traits that lean, so some existing profiles will show a different name. `suggestedTokens` in the JSON keeps its old behavior for compatibility.

People can settle a trait on the result. It is saved as an optional field that the model, predictions, score, replay and blind vote never read. lib/model.ts and lib/gallery.ts are unchanged, so the benchmarks were not repeated. A script compared this branch with main on 256 generated saves, covering both editions, both lengths and all 64 decks. Replay, forecasts, scores and challenge codes were identical, and main’s code opened saves that had settled traits.

The reference result can also be taken without its zip, by copying the text or downloading only TASTE.md. That version drops every mention of `references/`, and the steps change to match. The preview shows the same text and has its own copy button.

The study length moved under Options. The floating intro and its two analytics events were removed, along with its session storage key. No event was added. The reference board keeps each picture’s proportions, shows progress and errors per item, and draws a labeled sketch when a site has no picture.

Type check, 30 unit tests, the development font check, the production build, 65 browser tests and 9 analytics tests passed. One phone-only test is skipped on desktop. The offline copy is 2,122,876 bytes. Main screens were captured at 1366, 390 and 320px in light and dark, with fixes between rounds and no sideways scroll. New tests cover the start page and Back, saved and challenge visits, settling traits, old saves, phone fit and 44px targets, failed links, very tall images and skipping the questions.

Not tested: Safari, Firefox, physical devices, live Microlink pictures (stand-in responses were used), or whether agents design better with the new file. The Claude Code import comes from its documentation. The Codex and Cursor steps rest on summaries of their documentation, and no agent was run with the new file. The README video still shows the earlier interface.

## Early clicks on the drop page

Branch `fix/drop-early-click`. The drop page arrives before its code. Until the code loaded, a click on “choose images” or “try it with ours” did nothing, and a typed link was cleared. Both buttons are now disabled until the page can respond, and dim only if that takes longer than 0.4 seconds. The link field keeps text typed early. A browser test holds back the scripts to check this on desktop and phone sizes. Dropping a file onto the page before its code loads is still handled by the browser.

Type check, 30 unit tests, the development font check, the production build, 67 browser tests and 9 analytics tests passed. One phone-only test is skipped on desktop. Reviewed in Chrome only.

## Taste Studio

Branch `feat/taste-studio`. `/studio` turns a result, a saved file or plain starting values into an exact design direction. It has a reference board, controls for seven parts of a design, four live pages, changes for one kind of project, directions to compare, saved profiles and an export. Both result pages link to it. The study, its saves, its model and replay are unchanged. Six open-license fonts were added as packages. No analytics event was added. See docs/architecture.md for the method.

Type check, 39 unit tests, the development font check, the production build, 87 browser tests and 9 analytics tests passed. After merging the early-click fix, type check, unit tests, the build and all 89 browser tests passed again. One phone-only test is skipped on desktop. The offline copy is 2,125,138 bytes and leaves out the Studio. Captures were inspected at 1366, 1100, 390 and 320px, with accessibility scans of the main screens in light and dark. The scans leave out the sample pages, which show the person’s own colors.

The first GitHub run failed one older analytics test, which pressed a key right after loading. In 40 tries each, the build before this branch kept 1 of those presses and this branch kept 9, so it is not new. The test now waits for the page to start. A visitor who votes by key in that first moment can still lose the press.

Problems found and fixed while testing:

- The page crashed on changing views in current Chrome, where `scrollTo` returns a promise.
- Product cards overflowed because of a shared class name.
- On phones, an opened direction started below the fold.
- The new footer link squeezed the icons below 44px, so “drop your own” is now “drop”.

Limits:

- Tested in Chrome only. Not tested: Safari, Firefox, physical devices, or dragging to reorder. The arrow buttons that do the same are tested.
- A link was tested with a stand-in page, not a live site.
- The sample pages are fixed layouts. They show a direction, not a finished design.
- `design-tokens.json` does not hold references, so opening it on another device brings the design only.
- Nobody has measured whether coding agents design better with the extra files.

## Studio playground

Branch `feat/studio-playground`. The Studio now has fourteen sample pages in seven kinds of project, eight starting styles that blend by part and amount, a sheet of small parts, a wall of every page, three screen widths, and pages that respond to clicks. Directions grew from eight recipes to nineteen, and single changes can be taken alone. A projects panel lists what each kind does differently, suggests settings and keeps a layout, which TASTE.md then describes. Fourteen design values were added, and all reach the exports. The start page has one new line that links to the Studio. Seven open-license fonts were added as packages. The study, its model, its saves and replay are unchanged. No analytics event was added.

Type check, 45 unit tests, the development font check, the production build, 97 browser tests and 9 analytics tests passed. One phone-only test is skipped on desktop. The offline copy is 2,125,522 bytes and leaves out the Studio. Every page was inspected in its own style, in one style it was not made for, and at phone width. The workspace was inspected at 1440, 1100 and 390px, once in dark mode. In desktop Chrome, dragging a color slider kept a median of 17 ms a frame, also with the processor slowed four times (slowest 5%: 29 ms). Opening another page took about 40 ms.

Problems found and fixed while testing:

- Two of the eight styles failed their own contrast check. A test now holds every style to it.
- Pages did not shrink to fit, so the canvas ran under the side panel.
- Layers inside some small pictures covered their buttons and took the taps.
- One phone screen went blank in some styles, and wide fonts pushed a wordmark off the page.
- The file could list the same line as confirmed and as a guess.

The first live link in the Studio was also tested, on the public site, with example.com.

Limits:

- Tested in Chrome only. Not tested: Safari, Firefox or physical devices.
- Fourteen pages in eight styles make 112 pairs. The text cut-off test covers every page in the starting design only. A blend can still make a poor pairing.
- The accessibility scans leave out the sample pages, which show the person’s own colors. Text on a texture is not measured.
- Six photographs are shared across all the pages.
- The styles and suggested settings are written by hand, not drawn from research or testing. No designers have tried them yet.
- Nobody has measured whether coding agents design better with the extra lines.

## Studio instrument

Branch `feat/studio-instrument`, on top of `feat/studio-playground`. Styles now differ in page frame, what leads, navigation, chart type and hover as well as color and type. Side panels resize and hide, suggestions show on the page before they are used, and each control says who chose its value. TASTE.md was rewritten for coding agents. Sample pages use 21 public domain pictures from the Cleveland Museum of Art, credited in NOTICE.md. The study, its model, its saves and replay are unchanged. Older profiles open unchanged. No package or analytics event was added.

The dashboard’s Week button left “Energy used this month” in place. Week, Month and Year now change every label, figure and chart.

An audit of all 112 page and style pairs on desktop and phone started at 328 findings: cut-off text, overlaps, sideways scrolling and low contrast. It now finds none, and also covers tablet width. It runs as part of the browser tests.

Type check, 50 unit tests, the development font check, the production build, 121 browser tests, 9 analytics tests and 15 screenshot tests passed. In Safari’s engine, 31 tests passed. npm audit found nothing. The offline copy is 2,124,645 bytes and leaves out the Studio. Dragging a color slider kept a median of 17 ms a frame in desktop Chrome (slowest 5%: 20 ms). With the processor slowed four times it was 14 ms (slowest 5%: 33 ms). Opening another page took 43 ms, or 147 ms slowed. Captures were inspected at desktop, tablet and phone width, once in dark mode.

[The experiment](docs/experiment.md) compares 30 pages built by three coding agents with and without the export.

Limits:

- Firefox would not start on this Mac. It passed on GitHub, on Linux, in the new `browsers` job. Its pages have not been looked at by eye.
- Safari was tested through Playwright’s engine, not Safari itself. In its private windows, pictures can’t be stored, and the page says that work isn’t saved. Three clipboard and phone-only tests are skipped there.
- Screenshot tests compare against macOS pictures, so they run locally and not on GitHub.
- The audit does not measure text on top of pictures.
- No physical devices and no screen reader were used. No designers have tried it.

## Positioning, walkthrough, benchmark and showcase

Branch `feat/proof`, from `651a257`. The audit of the live site found that the Studio was one line of small print on the start page, that nothing showed what a profile does, that a newcomer to the Studio got no guidance, and that the export gave every agent the same line.

**The overflow at 1280px.** Giving a kind of project its own settings widened the whole document by 297px. A hidden label on the page strip was placed against the stage instead of the strip, so it escaped the strip’s scrolling. Long values in the suggestion list also ran past their box. Both have a regression test at 1280, 1024, 820 and 390px. The phone toolbar no longer scrolls sideways.

**Benchmark.** Method, results and limits are in [benchmark](docs/benchmark.md). It led to two changes in TASTE.md. The judge still prefers the craft of pages made without a profile in 8 of 12 pairs. That is the most useful thing to work on next, with new requests, because the current six have been used for tuning.

**Skill.** In a project folder, Claude Code and Cursor each found the `taste` skill and used its colors and fonts on a sign-in page, without being told about it. This was one run each. The folders under the home directory come from each product’s documentation and were not installed on this machine. Cursor’s documentation now redirects to docs.grok.com.

**Checks.** Type checking, 55 unit tests and the production build passed. 131 desktop and phone tests passed with 3 skipped. 36 passed in Safari’s engine with 3 skipped, 9 analytics tests, 15 visual comparisons with no picture changed, and the development font check. Looked at the start page, showcase, walkthrough, suggestions and export at 1280, 820 and 390px.

**Not verified.** Firefox runs only in hosted checks. No physical phone or screen reader was used. The commands in the export window were tested in a shell on macOS, not on Linux. Nobody new to the Studio has tried the walkthrough.

## Your own sites and images in the Studio

Branch `feat/studio-yours`, on top of `feat/proof`. Dropped, pasted or chosen sites and images are tried on the page like a style, from the styles panel, anywhere in the workspace or the Studio start screen. `lib/studio-look.ts` replaces `matchBoard`, which overwrote mixed styles, changed the design at once and ignored the ticks on a reference.

**Choices.** Images only show color. Sites also show heading and text fonts, corners and centering. The background is the color that covers most of the references. When most of them are sites, it is a site’s own background. Unknown fonts become the closest kind we have. The design panel is locked while something is tried, as with styles. A reference that finishes loading during other work waits instead of taking over. A result from the drop page now also keeps a site’s heading weight and letter spacing when it opens in the Studio.

**Checks.** Type checking, 57 unit tests and the production build passed. 137 desktop and phone tests passed with 3 skipped, 39 in Safari’s engine with 3 skipped, and 9 analytics tests. One visual picture, the workspace, was reviewed and updated for the new panel. Looked at 1280px in light and dark, 820px and 390px. One real link, nextjs.org, was read and tried on in under four seconds.

**Not verified.** Dragging was tested with simulated browser events, not a real pointer from another window. Firefox runs only in hosted checks. No physical phone was used.

## Looks from sites

Branch `feat/studio-sites`, on top of `feat/studio-yours`. Sixteen looks in `lib/studio-looks.ts` sit beside the eight styles and work the same way. They are based on [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) by VoltAgent, credited in the Studio, README, about page and NOTICE.md. This replaced a first version with six styles from another collection. [What came from each file](docs/looks.md). Geist is a new font package under the SIL Open Font License.

**Kept the same.** A fingerprint of 288 sets of directions, the exports of the four sample profiles and the eight styles was identical before and after. Directions don’t suggest the new looks or Geist, so earlier suggestions repeat.

**Fixed on the way.** The menu on the newspaper page now wraps on phones. Wide capital labels were cut off there.

**Checks.** Type checking, 58 unit tests and the production build passed. 171 desktop and phone tests passed with 3 skipped. In Safari’s engine 56 passed with 3 skipped. Every look was checked on all fourteen pages for cut-off, faint or overlapping text, in both. 9 analytics tests, 15 visual comparisons and the development font check passed. All 64 colors were found in the collection’s files. Looked at each look on one page, the panel at 1280px dark and 820px light, and the start screen at 1280px dark and 390px light.

**Not verified.** Firefox runs only in hosted checks. The looks were compared with the collection’s files, not with the live sites. No one from these companies or from VoltAgent has reviewed this.
