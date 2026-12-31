# Guide

The start page offers two ways in. **Find your taste** is simple mode, and learns from pairs you pick between. **Build it by hand** opens Taste Studio, where you set everything yourself. If you already have examples, **Add sites and images you love** reads two to six of them. The first and last end on the same kind of result, which opens in the Studio too. A saved study or challenge link opens directly, and the Taste Lab name returns to the start page without losing study progress.

## Your result

New designs use your colors and traits. Each trait below them has one of three labels.

| Label | Meaning | In TASTE.md |
| --- | --- | --- |
| you told us | You chose it directly | Confirmed. The agent should follow it |
| our guess | It comes from your picks, or from most of your references | Inferred. A starting point |
| still open | The evidence is unclear or split, or you said it depends | Open. The agent should show both or ask |

Tap a side to settle a trait, and tap it again to undo. The designs and file update. The model, predictions and score never change. Open traits are drawn both ways.

## Using TASTE.md

1. Put it in your project’s main folder, or paste its text straight into your agent. From **Add what you love**, the zip also holds your images. Unzip it there so `references/` sits beside TASTE.md. To skip the zip, copy the text or choose **just TASTE.md**. That version leaves out any mention of the images.
2. Tell your agent to read TASTE.md before it designs anything.
3. To use it every time, add `@TASTE.md` to `CLAUDE.md` for [Claude Code](https://code.claude.com/docs/en/memory). For [Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md) or [Cursor](https://cursor.com/docs/rules), add “Read TASTE.md before any design work.” to `AGENTS.md`.

## Taste Studio

Follow **Build it by hand** on the start page, or choose **open in Taste Studio** under your result. Start from sites and images you love, from a style, from scratch, or from a file. Your result stays as it was. The first time, a short walkthrough follows what you do: mix a style, overrule it, fit it to a project and export. Skip it whenever you like, and take it again from the shortcuts window.

- **Pages.** The strip at the bottom holds fourteen layouts, two for each kind of project, all in your current design. **Wall** shows them together and **parts** shows buttons, fields and cards. Switch between desktop, tablet and phone width. **Use the page** lets you click through it.
- **Your own.** Drop images or links anywhere in the workspace, paste them, or add them at the top of **styles**. Their look is tried on the page at once, and nothing changes until you use it. Images show color. Sites also show fonts, corners and whether the page is centered. Neither shows spacing, imagery or motion, so those stay as they are, and so does anything you set yourself. A page’s own layout is not copied.
- **Styles.** Choose one to try it on. Set how much of it you want and which parts to take, then use it. Add another for a different part. **In the mix** lists which style each part came from, and lets you take one out. Parts you’ve already set start switched off. Below the eight styles are looks [read from well-known sites](looks.md), such as Vercel and Linear, and six more inspired by [awesome-design-skills](https://github.com/bergside/awesome-design-skills).
- **Design.** Open a section on the right, or click a part of the page to jump to its controls. A mark beside each control says who chose it: you, a style, a suggestion, your result, or nobody yet. **Keep this** confirms a value as it is. **Reset** goes back to your taste.
- **Directions.** See three takes on the same page: one close, one with a different structure and one that borrows a style. Open one to pick single changes, such as only its heading font.
- **Projects.** See what each kind of project does differently and undo single changes. Try its suggested settings on the page first, untick any you don’t want, then use the rest. Your shared colors and fonts stay. **Keep this layout** describes the layout in your file.
- **References.** Add up to 24 images and links. Open one to say what to take from it and leave a note. Drag to reorder, or use the arrows. A reference with ticks lends only those parts: color, type, or layout and corners. Imagery, mood and notes go into your file for the agent. **Try these on** shows the result.
- **Words.** Each page has its own sample words. Write yours to see them on every page.
- **Your workspace.** Drag the edges of the side panels to resize them, or hide any panel. Press **?** for keyboard shortcuts. Hold **B** to see the design before the change you’re trying.
- **Export.** Choose your agent, and whether the taste is for this project or all of them. See [Hand it to your agent](#hand-it-to-your-agent). The zip holds `TASTE.md`, `tokens.css`, `design-tokens.json` and your reference images. Open `design-tokens.json` in the Studio to keep working, without the references.

Profiles save in this browser only. Export the ones you want to keep. Undo is Ctrl or ⌘ Z, and lasts until you leave the page.

## Hand it to your agent

**In one project.** Unzip the download into the project’s main folder and add one line to the file your agent reads: `CLAUDE.md` for Claude Code, `AGENTS.md` for Codex and Cursor. The export window has the line, and a command that does both on a Mac or Linux. Running the command again updates the files without adding the line twice.

**In all your projects.** Choose **all my projects** and download the skill. It is one folder called `taste`, with the same three files and a `SKILL.md` that tells the agent when to read them.

| Agent | Put `taste` in | Ask for it by name |
| --- | --- | --- |
| Claude Code | `~/.claude/skills` | `/taste` |
| Codex | `~/.agents/skills` | `$taste` |
| Cursor | `~/.agents/skills` | `/taste` |

Agents load it when the work is visual. If they don’t, ask for it by name. A project with its own TASTE.md keeps it, so one project can still look different. To change your taste everywhere, export again and replace the folder.

## Showcase

[The showcase](https://tastelab.faizm.ca/showcase) holds six website requests, each built with and without a profile. Open any of its four profiles in the Studio to change them. Your copy is saved in this browser, and the link carries only the profile’s name.

## Studies

| Study | Training | Test | Best for |
| --- | ---: | ---: | --- |
| Quick (default) | 12 | 4 | A first impression |
| Full | 24 | 8 | More examples and a less variable score |

Use **Options → Switch to full** before your first pick. With four scored test pairs, a single choice changes your score by 25 percentage points.

1. **Pick a favorite.** Click, tap, press A/B or use the arrow keys. Each pair shares a brief and format. Each six-pair block covers every medium. Half or more hold the typeface constant or use no text.
2. **Change your mind.** Tie gives equal weight to both options. Skip adds no evidence. Undo the last vote or use **Options → Revise choices** to return to an earlier pair. Later pairs depend on that choice and will be cleared.
3. **Lock the predictions.** Make at least one decisive training pick. Taste Lab locks its predictions before you see the test designs. Test choices are final and never retrain the model.
4. **Read your profile.** Settle any traits you’re sure about, compare actual choice counts and inspect each forecast. Only decisive test picks count toward accuracy. The profile name is a creative interpretation.
5. **Try a variation.** Click a design on the board or open the sketchbook. Filter your picks by medium, change one feature and switch back to the original. **Save brief** downloads a Markdown description of the version on screen. Experiments last until the sketchbook closes and leave your score alone.
6. **Take a blind vote.** Explore two versions of a fictional hotel site. One uses your preferences. Find out which one after you vote.

**Restart** on the profile or completed blind vote lets you save your profile before confirming. It clears the active study and rotates to fresh design variants and a different test bank. There are 64 sets. Briefs and images can return later. **Options → Open original poster study** resumes previous poster sessions separately.

## Exports and sharing

| Action | What you get |
| --- | --- |
| TASTE.md | Confirmed, inferred and open traits, colors, references and evidence for a coding agent |
| JSON | Aggregate observations, model estimates, trait labels and test summaries. `suggestedTokens` follows the sign of each weight even when a trait is unclear, so prefer `traits` |
| Share profile | A previewable PNG and a challenge link containing only the edition, design set and length. Friends need access to a running copy |
| Download offline challenge | A self-contained HTML copy of the mixed study with embedded assets and no personal history. Open it directly in a browser |
| Options → Export private session | Individual choices, settled traits and local progress. Keep this file private |

The app makes no remote model calls. Votes stay in local storage. On the drop page, images stay in the browser. Links are read by the site's own server and photographed by Microlink. If storage is blocked, a warning explains that progress stays in memory. Clearing a save leaves downloaded files intact. The site follows your device's light or dark setting. The sun or moon in the footer switches it and is remembered in that browser.

## How it learns

A regularized Bradley–Terry model learns seven visual contrasts from your choices. It ranks candidate pairs by expected information gain within the remaining formats. Separate design families are reserved for testing and for the blind vote. The report compares accuracy to always choosing A and probability error to even odds. Small samples give a wide range of plausible accuracy. See the [architecture and synthetic benchmarks](architecture.md).
