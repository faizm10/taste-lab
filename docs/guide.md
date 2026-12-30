# Guide

## Studies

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

## Exports and sharing

| Action | What you get |
| --- | --- |
| TASTE.md or JSON | Aggregate observations, model estimates, suggested design tokens and test summaries for a creative agent |
| Share profile | A previewable PNG and a challenge link containing only the edition, design set and length. Friends need access to a running copy |
| Download offline challenge | A self-contained HTML copy of the mixed study with embedded assets and no personal history. Open it directly in a browser |
| Options → Export private session | Individual choices and local progress. Keep this file private |

The app makes no remote model calls. Votes stay in local storage. On the drop page, images stay in the browser. Links are read by the site's own server and photographed by Microlink. If storage is blocked, a warning explains that progress stays in memory. Clearing a save leaves downloaded files intact. The site follows your device's light or dark setting. The sun or moon in the footer switches it and is remembered in that browser.

## How it learns

A regularized Bradley–Terry model learns seven visual contrasts from your choices. It ranks candidate pairs by expected information gain within the remaining formats. Separate design families are reserved for testing and for the blind vote. The report compares accuracy to always choosing A and probability error to even odds. Small samples give a wide range of plausible accuracy. See the [architecture and synthetic benchmarks](architecture.md).
