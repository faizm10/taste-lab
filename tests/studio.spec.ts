import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { moreIds, siteIds } from "../lib/studio-looks";
import { styleIds } from "../lib/studio-styles";
import { auditPage } from "./page-audit";
import { templateIds, templates } from "../lib/studio-templates";
import { empty, examOf, key, seal, vote, type Session } from "../lib/study";

const by = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const accessible = async (page: Page) =>
  expect(
    // The sample pages show the person's own colors, which have their own checks.
    (await new AxeBuilder({ page }).exclude(".pv").analyze()).violations.map(
      (v) => [v.id, v.nodes.map((n) => n.failureSummary)],
    ),
  ).toEqual([]);
const fits = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
const token = (page: Page, name: string) =>
  page
    .locator(".st-canvas .pv")
    .first()
    .evaluate((e, n) => getComputedStyle(e).getPropertyValue(n).trim(), name);
const scratch = async (page: Page) => {
  await page.goto("/studio");
  await by(page, "start from scratch").click();
  await expect(page.locator(".st-canvas .pv")).toBeVisible();
  await side(page, "design");
};
const side = async (
  page: Page,
  name: "styles" | "references" | "projects" | "words" | "design",
) => {
  await expect(page.locator(".st-canvas .pv").first()).toBeVisible();
  // Wide screens always show the design.
  const tab = by(page, name);
  if (await tab.isVisible()) await tab.click();
};
const open = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}, `) }).click();
const group = (page: Page, name: RegExp) =>
  page.locator("h3").getByRole("button", { name });
const exact = async (page: Page, name: string, value: string) => {
  const field = page.getByRole("textbox", { name: `${name}, exact` });
  await field.fill(value);
  await field.press("Enter");
};
const finished = () => {
  let s: Session = { ...empty, quick: true };
  for (let i = 0; i < 12; i++) s = vote(s, i % 3 ? "b" : "a");
  s = seal(s);
  for (const _ of examOf(s)) s = vote(s, "a");
  return s;
};
const examples = [1, 2, 3].map((i) => `public/drop/example${i}.jpg`);
// Nothing here may reach another site.
test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
});

test("changes show at once, undo as one step and survive a reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/studio");
  await expect(by(page, "start from scratch")).toBeEnabled();
  await accessible(page);
  await fits(page);
  await by(page, "start from scratch").click();
  await expect(page).toHaveURL(/\/studio#[0-9a-f-]{36}$/);
  await accessible(page);
  await fits(page);
  await side(page, "design");

  const hex = page.getByRole("textbox", { name: "accent hex value" });
  await hex.fill("0044CC");
  await hex.press("Enter");
  expect(await token(page, "--color-accent")).toBe("#0044cc");
  await hex.fill("nonsense");
  await hex.press("Enter");
  await expect(hex).toHaveValue("#0044cc");

  await group(page, /corners/).click();
  const radius = page.getByRole("slider", { name: "corner radius" });
  await radius.focus();
  for (let i = 0; i < 4; i++) await radius.press("ArrowRight");
  expect(await token(page, "--radius-md")).toBe("10px");
  await page.keyboard.press("ControlOrMeta+z");
  expect(await token(page, "--radius-md")).toBe("6px");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  expect(await token(page, "--radius-md")).toBe("10px");
  await exact(page, "corner radius", "900");
  expect(await token(page, "--radius-md")).toBe("32px");

  const name = page.getByRole("textbox", { name: "Profile name" });
  await name.fill("Night shift");
  await name.press("Enter");
  // Leaving at once must not lose the last change.
  await by(page, "studio, all profiles").click();
  const link = page.getByRole("link", { name: "Night shift" });
  await link.click();
  await expect(page.locator(".st-canvas .pv")).toBeVisible();
  expect(await token(page, "--radius-md")).toBe("32px");
  await page.reload();
  await expect(name).toHaveValue("Night shift");
  expect(await token(page, "--color-accent")).toBe("#0044cc");
  await page.goBack();
  await expect(link).toBeVisible();
  expect(errors).toEqual([]);
});

test("one kind of project can differ from the rest", async ({ page }) => {
  await scratch(page);
  await open(page, "One big number");
  await page.getByRole("radio", { name: "only dashboards" }).check();
  await group(page, /^spacing/).click();
  await exact(page, "even", "0.7");
  expect(await token(page, "--space-4")).toBe("11px");
  await open(page, "Working terminal");
  expect(await token(page, "--space-4")).toBe("16px");
  await page.getByRole("radio", { name: "every project" }).check();
  await exact(page, "even", "1.3");
  expect(await token(page, "--space-4")).toBe("21px");
  await open(page, "One big number");
  expect(await token(page, "--space-4")).toBe("11px");
  await expect(
    page.getByText(/Different for dashboards: spacing/),
  ).toBeVisible();
  await by(page, "Edit only dashboards").click();
  await by(page, "use the shared one").click();
  expect(await token(page, "--space-4")).toBe("21px");
});

test("references are added, described, reordered and matched", async ({
  page,
  browserName,
}) => {
  await scratch(page);
  await side(page, "references");
  await page.locator("input[type=file][multiple]").setInputFiles(examples);
  const tiles = page.locator(".st-board button[aria-expanded]");
  await expect(tiles).toHaveCount(3);
  const first = await tiles.nth(0).locator("img").getAttribute("src");
  await tiles.nth(0).click();
  await by(page, "Move later").click();
  await expect(tiles.nth(1).locator("img")).toHaveAttribute("src", first!);
  await page.getByRole("checkbox", { name: "color" }).check();
  const note = page.getByRole("textbox", { name: "note" });
  await note.fill("the deep red");
  await note.press("Enter");
  await accessible(page);
  const before = await token(page, "--color-paper");
  // Adding them tried them on. Leaving puts everything back.
  await page.locator(".st-trying").getByText("leave").click();
  const plain = await token(page, "--color-paper");
  await by(page, "try these on").click();
  expect(await token(page, "--color-paper")).toBe(before);
  expect(before).not.toBe(plain);
  await page.locator(".st-trying").getByText("use it").click();
  expect(await token(page, "--color-paper")).toBe(before);
  await page.waitForTimeout(700);
  if (browserName === "webkit") {
    // Test windows in Safari’s engine are private, and those can’t store pictures.
    await expect(page.getByText(/isn’t saving your work/)).toBeVisible();
    return;
  }
  await page.reload();
  await side(page, "references");
  await expect(tiles).toHaveCount(3);
  await tiles.nth(1).click();
  await expect(note).toHaveValue("the deep red");
  // Pictures come back from storage, not only their measurements.
  await expect
    .poll(() =>
      tiles
        .nth(1)
        .locator("img")
        .evaluate((i: HTMLImageElement) => i.naturalWidth),
    )
    .toBeGreaterThan(0);
  await by(page, "remove").click();
  await expect(tiles).toHaveCount(2);
  await by(page, "Undo").click();
  await expect(tiles).toHaveCount(3);
});

test("a link adds a sketch when only the page can be read", async ({
  page,
}) => {
  await page.route("**/api/site", (r) =>
    r.fulfill({
      contentType: "text/plain",
      body: "\n<html><body style='background:#101820;color:#fff;font:18px Inter'><h1 style='font:600 64px Fraunces;text-align:center'>Hello there</h1><p>Some words to read on this page.</p></body></html>",
    }),
  );
  await scratch(page);
  await side(page, "references");
  const link = page.getByRole("textbox", { name: "Website link" });
  await link.fill("not a link");
  await link.press("Enter");
  await expect(page.locator(".st-note")).toContainText("doesn’t look like");
  await link.fill("example.com/page?token=secret");
  await link.press("Enter");
  await page.getByRole("button", { name: /^example\.com, 1 of 1/ }).click();
  await expect(page.getByText(/A sketch from the page’s code/)).toBeVisible();
  await expect(page.getByRole("link", { name: "example.com" })).toHaveAttribute(
    "href",
    "https://example.com/page",
  );
});

test("directions compare, and single changes can be taken alone", async ({
  page,
}) => {
  await scratch(page);
  const [paper, radius] = [
    await token(page, "--color-paper"),
    await token(page, "--radius-md"),
  ];
  await by(page, "directions").click();
  await expect(page.locator(".st-four .pv")).toHaveCount(4);
  await page.getByRole("checkbox", { name: "type", exact: true }).check();
  await by(page, "show three more").click();
  await by(page, "back to the last three").click();
  await by(page, "a little swiss").click();
  await expect(page.locator(".st-compare .pv")).toHaveCount(2);
  await accessible(page);
  await expect(
    page.getByRole("checkbox", { name: /heading font/ }),
  ).toHaveCount(0);
  const whole = page.getByRole("checkbox", { name: "corners and surfaces" });
  await whole.uncheck();
  await page.getByRole("checkbox", { name: /^surfaces/ }).check();
  await expect(whole).not.toBeChecked();
  await by(page, /^use \d+ of \d+$/).click();
  await expect(page.locator(".st-canvas .pv")).toHaveCount(1);
  expect(await token(page, "--color-paper")).toBe(paper);
  expect(await token(page, "--radius-md")).toBe(radius);
  await expect(page.locator(".st-canvas .pv")).toHaveClass(/\bflat\b/);
  await by(page, "Undo").click();
  await expect(page.locator(".st-canvas .pv")).toHaveClass(/\bline\b/);
});

test("styles are tried on, mixed by part, and spare what was set by hand", async ({
  page,
}) => {
  await scratch(page);
  await exact(page, "contrast", "77");
  await side(page, "styles");
  const [paper, radius] = [
    await token(page, "--color-paper"),
    await token(page, "--radius-md"),
  ];
  await by(page, "brutalist").click();
  // Color was changed by hand, so it starts switched off.
  await expect(
    page.getByRole("checkbox", { name: "color", exact: true }),
  ).not.toBeChecked();
  expect(await token(page, "--color-paper")).toBe(paper);
  expect(await token(page, "--font-display")).toContain("Anton");
  await accessible(page);
  await by(page, "leave").click();
  expect(await token(page, "--font-display")).toContain("Inter");
  await by(page, "brutalist").click();
  await page.getByRole("checkbox", { name: "corners and surfaces" }).uncheck();
  await by(page, "use this mix").click();
  await by(page, "organic").click();
  await page.getByRole("checkbox", { name: "type", exact: true }).uncheck();
  await page.getByRole("slider", { name: "how much" }).fill("50");
  await by(page, "use it").click();
  expect(await token(page, "--font-display")).toContain("Anton");
  expect(await token(page, "--color-paper")).toBe(paper);
  expect(await token(page, "--radius-md")).not.toBe(radius);
  await by(page, "Undo").click();
  await by(page, "Undo").click();
  expect(await token(page, "--font-display")).toContain("Inter");
});

test("every page opens, can be used, and fits a phone", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await scratch(page);
  await by(page, "phone width").click();
  const canvas = page.locator(".st-canvas");
  for (const id of templateIds) {
    await open(page, templates[id].name);
    await expect(canvas.getByRole("img")).toHaveAccessibleName(
      `${templates[id].name} in this design`,
    );
    // Nothing important may be cut off at the edge of a page.
    expect(
      await canvas.locator(".pv").evaluate((pv) => {
        const edge = pv.getBoundingClientRect().right + 1;
        return [...pv.querySelectorAll("[data-part=type], .pv-button")]
          .filter((e) => {
            const range = document.createRange();
            range.selectNodeContents(e);
            return range.getBoundingClientRect().right > edge;
          })
          .map((e) => e.textContent);
      }),
      id,
    ).toEqual([]);
  }
  await open(page, "Busy shelf");
  await by(page, "use the page").click();
  await canvas
    .getByRole("button", { name: "Add Stubborn teapot" })
    .press("Enter");
  await expect(canvas.locator(".mk-bag i")).toHaveText("1");
  await open(page, "Five doors");
  await canvas.getByRole("button", { name: "Knots" }).click();
  await expect(canvas.getByText("Forty ways to stay put.")).toBeVisible();
  await by(page, "parts").click();
  await canvas.getByRole("button", { name: "Switch" }).click();
  await expect(canvas.getByRole("button", { name: "Switch" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await by(page, "use the page").click();
  await canvas.locator(".pa-form").click();
  await expect(group(page, /^buttons and fields/)).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await by(page, "wall").click();
  await expect(page.locator(".st-wall .pv")).toHaveCount(templateIds.length);
  await accessible(page);
  await by(page, "long read").click();
  await expect(canvas.getByRole("img")).toHaveAccessibleName(/^Long read/);
  expect(errors).toEqual([]);
});

test("kinds of project are managed together, and a kept layout is exported", async ({
  page,
}) => {
  await scratch(page);
  await side(page, "projects");
  await by(page, /^dashboards/).click();
  // Suggestions are shown first, and nothing is kept until they are used.
  await by(page, /^look at \d+ suggested settings$/).click();
  expect(await token(page, "--text-base")).toBe("14px");
  await accessible(page);
  await page.getByRole("checkbox", { name: /^spacing/ }).uncheck();
  expect(await token(page, "--space-4")).toBe("16px");
  await by(page, "leave").click();
  expect(await token(page, "--text-base")).toBe("16px");
  await expect(by(page, "Undo")).toBeDisabled();
  await by(page, /^look at/).click();
  await page.getByRole("checkbox", { name: /^spacing/ }).uncheck();
  await by(page, /^use \d+ of \d+$/).click();
  expect(await token(page, "--text-base")).toBe("14px");
  expect(await token(page, "--space-4")).toBe("16px");
  await expect(
    page.getByText("Keeps your shared colors and fonts."),
  ).toBeVisible();
  await by(page, "Use the shared text size").click();
  expect(await token(page, "--text-base")).toBe("16px");
  await by(page, "keep “one big number”").click();
  await accessible(page);
  await by(page, /^mobile apps/).click();
  await by(page, "copy changes from dashboards").click();
  await by(page, "use the shared design again").click();
  await by(page, "export").click();
  await expect(page.locator("pre")).toContainText("### Dashboards");
  await expect(page.locator("pre")).toContainText("Lead with one large number");
  await expect(page.locator("pre")).not.toContainText("### Mobile apps");
});

test("the start page leads here, and a style opens its own page", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Taste Studio/ }).click();
  await expect(page.locator(".st-styles li")).toHaveCount(8);
  await by(page, "retro").click();
  await expect(page.locator(".st-canvas [role=img]")).toHaveAccessibleName(
    /^Five doors/,
  );
  await side(page, "words");
  const name = page.getByRole("textbox", { name: "name", exact: true });
  await name.fill("My museum");
  await name.press("Enter");
  await expect(page.locator(".st-canvas .pv")).toContainText("My museum");
  await side(page, "design");
  await expect(page.getByText("From retro, not confirmed yet.")).toBeVisible();
});

test("a finished study comes in whole and stays as it was", async ({
  page,
}) => {
  await page.goto("/about");
  const raw = JSON.stringify(finished());
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, raw]);
  await page.goto("/");
  await by(page, /open in Taste Studio/).click();
  await expect(page).toHaveURL(/\/studio#/);
  await side(page, "design");
  const address = page.url();
  await expect(page.getByText(/from your taste|From your taste/)).toBeVisible();
  await page.goto("/studio");
  await by(page, "bring in your result").click();
  // The same result opens the same profile instead of making another.
  await expect(page).toHaveURL(address);
  await side(page, "design");
  await by(page, "keep this").click();
  await expect(page.getByText("Set by you.")).toBeVisible();
  await page.waitForTimeout(700);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(raw);
});

test("the files match the screen and open again", async ({ page }) => {
  await scratch(page);
  await side(page, "references");
  await page.locator("input[type=file][multiple]").setInputFiles(examples[0]);
  await expect(page.locator(".st-board img")).toHaveCount(1);
  await page.locator(".st-trying").getByText("leave").click();
  await side(page, "design");
  await exact(page, "contrast", "80");
  const line = await token(page, "--color-line");
  await by(page, "export").click();
  await accessible(page);
  const grab = async (button: string) => {
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      by(page, button).click(),
    ]);
    return { name: file.suggestedFilename(), path: await file.path() };
  };
  const zip = await grab("download everything");
  expect(zip.name).toBe("untitled-design.zip");
  const bytes = readFileSync(zip.path).toString("latin1");
  for (const name of [
    "TASTE.md",
    "tokens.css",
    "design-tokens.json",
    "references/reference-1.jpg",
  ])
    expect(bytes).toContain(name);
  const alone = readFileSync((await grab("download it alone")).path, "utf8");
  expect(alone).not.toContain("references/");
  expect(alone).toContain(
    "Contrast between text, lines and surfaces is strong. **[confirmed]**",
  );
  await by(page, "tokens.css").click();
  const css = readFileSync((await grab("download it alone")).path, "utf8");
  expect(css).toContain(`--color-line: ${line};`);
  await by(page, "design-tokens.json").click();
  const json = await grab("download it alone");
  await page.keyboard.press("Escape");
  await by(page, "studio, all profiles").click();
  const input = page.getByLabel("Profile file");
  await input.setInputFiles({
    name: "x.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.locator(".warning")).toContainText("can’t be opened");
  await input.setInputFiles(json.path);
  await expect(page.locator(".st-canvas .pv")).toBeVisible();
  expect(await token(page, "--color-line")).toBe(line);
});

test("profiles can be copied and deleted", async ({ page }) => {
  await scratch(page);
  await by(page, "studio, all profiles").click();
  await by(page, "Duplicate Untitled").click();
  await expect(page.getByRole("link", { name: "Untitled copy" })).toBeVisible();
  await by(page, "Delete Untitled").click();
  await by(page, "keep").click();
  await by(page, "Delete Untitled").click();
  await by(page, "delete for good").click();
  await expect(page.locator(".st-saved li")).toHaveCount(1);
  await page.goto("/studio#missing");
  await expect(page.locator(".warning")).toContainText("isn’t saved");
});

test("two tabs never overwrite each other", async ({ page, context }) => {
  await scratch(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await side(other, "design");
  await exact(other, "contrast", "90");
  await other.waitForTimeout(700);
  await exact(page, "contrast", "10");
  await expect(page.getByText(/changed in another tab/)).toBeVisible();
  const address = page.url();
  await by(page, "save mine as a copy").click();
  await expect(page).not.toHaveURL(address);
  await side(page, "design");
  await expect(
    page.getByRole("textbox", { name: "contrast, exact" }),
  ).toHaveValue("10");
  await other.reload();
  await side(other, "design");
  await expect(
    other.getByRole("textbox", { name: "contrast, exact" }),
  ).toHaveValue("90");
});

test("blocked storage still allows work, and says so", async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
  });
  await scratch(page);
  await expect(page.getByText(/isn’t saving your work/)).toBeVisible();
  await exact(page, "contrast", "10");
  await by(page, "export").click();
  await expect(page.locator("pre")).toContainText("# TASTE.md");
});

test("dark mode, small phones and hard-to-read colors", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await scratch(page);
  await accessible(page);
  await by(page, "text").click();
  const hex = page.getByRole("textbox", { name: "text hex value" });
  await hex.fill("#e0e0dc");
  await hex.press("Enter");
  await expect(page.getByText("hard to read")).toBeVisible();
  await accessible(page);
  await by(page, "fix with the smallest change").click();
  await expect(page.getByText("hard to read")).toHaveCount(0);
  for (const g of [
    /^type/,
    /^composition/,
    /^buttons/,
    /^imagery/,
    /^texture/,
    /^motion/,
  ]) {
    await group(page, g).click();
    await accessible(page);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await fits(page);
  await by(page, "studio, all profiles").click();
  await fits(page);
});

for (const id of [...styleIds, ...siteIds, ...moreIds])
  test(`every page holds up in ${id}`, async ({ page, isMobile }) => {
    test.slow();
    // Without this, text is measured while its color is still changing.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/studio");
    await by(page, id).click();
    await expect(page.locator(".st-canvas .pv")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const found: string[] = [];
    for (const width of isMobile ? ["phone"] : ["desktop", "tablet"]) {
      await by(page, `${width} width`).click();
      for (const x of templateIds) {
        await open(page, templates[x].name);
        await expect(
          page.locator(".st-canvas [role=img]"),
        ).toHaveAccessibleName(`${templates[x].name} in this design`);
        for (const f of await page.evaluate(auditPage, ".st-canvas .pv"))
          found.push(`${width} ${x}: ${JSON.stringify(f)}`);
      }
    }
    expect(found).toEqual([]);
  });

test("the period on the dashboard changes every word about it", async ({
  page,
}) => {
  await scratch(page);
  await open(page, "One big number");
  await by(page, "use the page").click();
  const canvas = page.locator(".st-canvas");
  for (const [span, says] of [
    ["Week", "Energy used this week"],
    ["Year", "Energy used this year"],
    ["Month", "Energy used this month"],
  ]) {
    await canvas.getByRole("button", { name: span, exact: true }).click();
    await expect(canvas.locator(".mt-head")).toContainText(says);
    await expect(canvas.getByText(/Energy used this/)).toHaveCount(1);
  }
  // Words written by the person stay theirs.
  await side(page, "words");
  const headline = page.getByRole("textbox", { name: "headline" });
  await headline.fill("Bread sold");
  await headline.press("Enter");
  await canvas.getByRole("button", { name: "Week", exact: true }).click();
  await expect(canvas.locator(".mt-head")).toContainText("Bread sold");
  await expect(canvas.locator(".mt-head")).not.toContainText("Energy");
});

test("each control says where its value came from", async ({ page }) => {
  await page.goto("/studio");
  await by(page, "swiss").click();
  await side(page, "design");
  await group(page, /^spacing/).click();
  const mark = page.locator("#st-space .st-mark");
  await expect(mark).toHaveAccessibleName(/From swiss\. Press to keep/);
  await mark.click();
  await expect(mark).toHaveAccessibleName(/Set by you\. Press to reset/);
  await expect(page.locator("#st-space")).toContainText("Set by you.");
  await mark.click();
  // Resetting leaves an undecided starting value, which has no mark.
  await expect(mark).toHaveCount(0);
  await by(page, "Undo").click();
  await by(page, "Undo").click();
  await expect(mark).toHaveAccessibleName(/From swiss/);
  await side(page, "styles");
  await by(page, "retro").click();
  for (const g of ["type", "spacing", "composition", "motion"])
    await page.getByRole("checkbox", { name: g, exact: true }).uncheck();
  await by(page, "use this mix").click();
  const mix = page.locator(".st-recipe");
  await expect(mix.getByRole("button", { name: /^color/ })).toContainText(
    "retro",
  );
  await expect(mix.getByRole("button", { name: /^type/ })).toContainText(
    "swiss",
  );
  await by(page, "take retro out").click();
  await expect(mix).not.toContainText("retro");
  await by(page, "Undo").click();
  await page.waitForTimeout(700);
  await page.reload();
  await side(page, "styles");
  await expect(mix).toContainText("retro");
});

test("panels resize, hide and stay that way", async ({ page, isMobile }) => {
  test.skip(isMobile, "Small screens show one panel at a time.");
  await scratch(page);
  const wide = async () =>
    (await page.locator(".st-stage").boundingBox())!.width;
  const first = await wide();
  const line = page.getByRole("separator", { name: "Sources panel width" });
  await line.focus();
  await line.press("ArrowRight");
  expect(await wide()).toBe(first - 16);
  await line.press("Home");
  expect(await wide()).toBe(first);
  const box = (await line.boundingBox())!;
  await page.mouse.move(box.x + 4, 400);
  await page.mouse.down();
  await page.mouse.move(box.x + 64, 420, { steps: 4 });
  await page.mouse.up();
  await expect(line).toHaveAttribute("aria-valuenow", "308");
  await by(page, "Design panel").click();
  await expect(page.locator(".st-right")).toBeHidden();
  await page.reload();
  await expect(page.locator(".st-canvas .pv")).toBeVisible();
  await expect(page.locator(".st-right")).toBeHidden();
  await expect(line).toHaveAttribute("aria-valuenow", "308");
  await accessible(page);
  // Pressing part of the page brings its controls back.
  await page.locator(".st-canvas .pv .pv-t1").first().click();
  await expect(page.locator(".st-right")).toBeVisible();
  await page.setViewportSize({ width: 920, height: 700 });
  await fits(page);
});

test("the keyboard reaches everything, and single keys can be turned off", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Needs a keyboard.");
  await scratch(page);
  const shown = page.locator(".st-canvas [role=img]");
  await page.keyboard.press("]");
  await expect(shown).toHaveAccessibleName(/^Uneven tiles/);
  await page.keyboard.press("[");
  await expect(shown).toHaveAccessibleName(/^Working terminal/);
  await page.keyboard.press("p");
  await expect(by(page, "phone width")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("2");
  await expect(page.locator(".st-wall")).toBeVisible();
  await page.keyboard.press("1");
  await page.keyboard.press("\\");
  await expect(page.locator(".st-left")).toBeHidden();
  await expect(page.locator(".st-dock")).toBeHidden();
  await page.keyboard.press("\\");
  await expect(page.locator(".st-dock")).toBeVisible();
  // Trying a style, holding B for the design before it, then leaving.
  await by(page, "retro").click();
  expect(await token(page, "--font-display")).toContain("Caprasimo");
  await page.keyboard.down("b");
  await expect.poll(() => token(page, "--font-display")).toContain("Inter");
  await page.keyboard.up("b");
  await expect.poll(() => token(page, "--font-display")).toContain("Caprasimo");
  await page.keyboard.press("Escape");
  await expect.poll(() => token(page, "--font-display")).toContain("Inter");
  // Typing is never taken for a shortcut.
  const name = page.getByRole("textbox", { name: "Profile name" });
  await name.fill("");
  await name.pressSequentially("d2u");
  await expect(name).toHaveValue("d2u");
  await name.press("Enter");
  await by(page, "Shortcuts").click();
  await accessible(page);
  await page.getByRole("checkbox", { name: "single-key shortcuts" }).uncheck();
  await page.keyboard.press("Escape");
  await page.keyboard.press("2");
  await expect(page.locator(".st-wall")).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+e");
  await expect(page.locator("pre")).toBeVisible();
});

test("a profile saved before the newer choices opens unchanged", async ({
  page,
}) => {
  await page.goto("/studio");
  const design = {
    paper: "#f5e8d0",
    ink: "#221810",
    accent: "#a03020",
    support: "#406050",
    display: "fraunces",
    text: "newsreader",
    radius: 12,
    space: 1.25,
  };
  await page.getByLabel("Profile file").setInputFiles({
    name: "design-tokens.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        $extensions: {
          "ca.faizm.tastelab": {
            format: "taste-studio/1",
            name: "Old one",
            design,
            origins: { paper: "set", accent: "style" },
            projects: { dashboard: { space: 0.8 } },
          },
        },
      }),
    ),
  });
  await expect(page.locator(".st-canvas .pv")).toHaveClass(
    /frame-open lead-even nav-bar/,
  );
  expect(await token(page, "--color-paper")).toBe("#f5e8d0");
  expect(await token(page, "--radius-md")).toBe("12px");
  await side(page, "design");
  await expect(page.locator("#st-color .st-origin")).toContainText(
    "1 set by you, 1 from a style",
  );
});

test("the walkthrough follows what someone does, and can be left", async ({
  page,
}, info) => {
  await page.goto("/studio");
  await by(page, "editorial").click();
  const guide = page.getByRole("region", { name: "Walkthrough" });
  await expect(guide).toContainText("Mix in a second style.");
  await accessible(page);
  await fits(page);
  await page.screenshot({
    path: `artifacts/${info.project.name}-walkthrough.png`,
  });
  await by(page, "show me").click();
  await page.locator(".st-shelf button").first().click();
  await page.locator(".st-trying").getByText("use it").click();
  await expect(guide).toContainText("Now overrule it.");
  // It waits until a value is really set by hand.
  await by(page, "show me").click();
  await expect(guide).toContainText("Now overrule it.");
  await exact(page, "contrast", "80");
  await expect(guide).toContainText("A dashboard needs");
  // A reload picks up at the same step, once the work is saved.
  await page.waitForTimeout(700);
  if (page.url().includes("#")) {
    await page.reload();
    await expect(guide).toContainText("A dashboard needs");
  }
  await by(page, "show me").click();
  await by(page, /^look at \d+ suggested settings$/).click();
  await page.locator(".st-trying").getByText("use it").click();
  await expect(guide).toContainText("Hand it over.");
  await by(page, "show me").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(guide).toHaveCount(0);
});

test("skipping the walkthrough is remembered, and it can be taken again", async ({
  page,
}) => {
  await page.goto("/studio");
  await by(page, "retro").click();
  await by(page, "skip all").click();
  await expect(page.locator(".st-guide")).toHaveCount(0);
  await page.goto("/about");
  await page.goto("/studio");
  await by(page, "swiss").click();
  await expect(page.locator(".st-canvas .pv")).toBeVisible();
  await expect(page.locator(".st-guide")).toHaveCount(0);
  await page.keyboard.press("?");
  await by(page, "take the walkthrough again").click();
  await expect(page.locator(".st-guide")).toContainText("1/4");
});

test("a dashboard with its own settings never widens the page", async ({
  page,
}) => {
  for (const width of [1280, 1024, 820, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/studio");
    await by(page, "swiss").click();
    await side(page, "projects");
    await by(page, /^dashboards/).click();
    await by(page, /^look at \d+ suggested settings$/).click();
    // Every suggestion stays inside its box.
    expect(
      await page.locator(".st-tip").evaluate((tip) => {
        const edge = tip.getBoundingClientRect().right;
        return [...tip.querySelectorAll("*")].filter(
          (e) => e.getBoundingClientRect().right > edge,
        ).length;
      }),
    ).toBe(0);
    await by(page, /^use these$/).click();
    await expect(page.getByText(/^Used for dashboards/)).toBeVisible();
    await fits(page);
    if (width === 390)
      expect(
        await page
          .locator(".st-tools")
          .evaluate((e) => e.scrollWidth - e.clientWidth),
      ).toBeLessThanOrEqual(0);
  }
});

test("each agent gets its own steps, and the skill holds the same files", async ({
  page,
}) => {
  await scratch(page);
  await by(page, "export").click();
  const steps = page.locator(".st-agents");
  await expect(steps).toContainText("CLAUDE.md");
  await by(page, "Codex").click();
  await expect(steps).toContainText("AGENTS.md");
  await by(page, "all my projects").click();
  await expect(steps).toContainText("~/.agents/skills");
  await by(page, "Claude Code").click();
  await expect(steps).toContainText("~/.claude/skills");
  await accessible(page);
  await fits(page);
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    by(page, "download the skill").click(),
  ]);
  expect(file.suggestedFilename()).toBe("untitled-skill.zip");
  const bytes = readFileSync(await file.path()).toString("latin1");
  for (const name of [
    "SKILL.md",
    "TASTE.md",
    "tokens.css",
    "design-tokens.json",
  ])
    expect(bytes).toContain(`taste/${name}`);
  await by(page, "Another agent").click();
  await expect(steps).toContainText("attach TASTE.md");
  await expect(by(page, "download everything")).toBeVisible();
});

test("the showcase compares every pair and opens a profile to remix", async ({
  page,
}, info) => {
  await page.goto("/showcase");
  await expect(page.locator(".example")).toHaveCount(6);
  await accessible(page);
  await fits(page);
  const clinic = page.locator("#clinic");
  const line = clinic.getByRole("slider");
  await line.focus();
  await page.keyboard.press("Home");
  await expect(line).toHaveValue("0");
  await clinic.getByRole("button", { name: "phone" }).click();
  await clinic.getByRole("button", { name: "cold press" }).click();
  await expect(clinic.locator("img").last()).toHaveAttribute(
    "src",
    /clinic-cold-press-.*-export-phone\.webp/,
  );
  // Every picture the page can show exists.
  const missing: string[] = [];
  page.on("response", (r) => {
    if (r.url().includes("/showcase/") && r.status() >= 400)
      missing.push(r.url());
  });
  for (const image of await page.locator(".example img").all())
    await image.scrollIntoViewIfNeeded();
  expect(missing).toEqual([]);
  await page.screenshot({
    path: `artifacts/${info.project.name}-showcase.png`,
    fullPage: true,
  });
  await clinic.getByRole("link", { name: /remix cold press/ }).click();
  await expect(page.getByLabel("Profile name")).toHaveValue("Cold press");
  expect(await token(page, "--color-paper")).toBe("#e6ecf0");
});

/** Drops files or a link the way a browser hands them over. */
const drop = (page: Page, target: string, things: string[] | string) =>
  page.evaluate(
    async ([target, things]) => {
      const data = new DataTransfer();
      if (typeof things === "string") data.setData("text/uri-list", things);
      else
        for (const url of things) {
          const blob = await (await fetch(url)).blob();
          data.items.add(new File([blob], "a.jpg", { type: "image/jpeg" }));
        }
      const fire = (type: string) =>
        document.querySelector(target as string)!.dispatchEvent(
          new DragEvent(type, {
            bubbles: true,
            cancelable: true,
            dataTransfer: data,
          }),
        );
      fire("dragover");
      await new Promise((r) => setTimeout(r, 50));
      const shown = !!document.querySelector("[data-over]");
      fire("drop");
      return shown;
    },
    [target, things] as const,
  );
const picture = "/drop/example1.jpg";
const page1 =
  "\n<html><body style='background:#101820;color:#fff;font:18px Inter'><h1 style='font:600 64px Fraunces;text-align:center'>Hello there</h1><p>Some words to read on this page.</p></body></html>";

test("dropping something of yours tries it on, and only using it keeps it", async ({
  page,
}, info) => {
  await page.goto("/studio");
  await by(page, "brutalist").click();
  await side(page, "styles");
  const [paper, radius] = [
    await token(page, "--color-paper"),
    await token(page, "--radius-md"),
  ];
  const bar = page.locator(".st-trying");
  expect(await drop(page, ".st-canvas", [picture])).toBe(true);
  await expect(bar).toContainText("trying yours");
  await expect(page.locator(".st-over")).toHaveCount(0);
  expect(await token(page, "--color-paper")).not.toBe(paper);
  // A picture says nothing about corners, so the style keeps them.
  expect(await token(page, "--radius-md")).toBe(radius);
  await expect(page.locator(".st-parts label")).toHaveText(["color"]);
  await accessible(page);
  await fits(page);
  await page.screenshot({ path: `artifacts/${info.project.name}-yours.png` });
  await bar.getByText("leave").click();
  expect(await token(page, "--color-paper")).toBe(paper);
  // The keyboard reaches the same thing.
  const card = by(page, "try yours on");
  await card.focus();
  await page.keyboard.press("Enter");
  await expect(card).toHaveAttribute("aria-pressed", "true");
  const tried = await token(page, "--color-paper");
  await bar.getByText("use it").click();
  expect(await token(page, "--color-paper")).toBe(tried);
  await by(page, "Undo").click();
  expect(await token(page, "--color-paper")).toBe(paper);
  // One step, so the reference is still there.
  await expect(card).toBeVisible();
  await page.getByRole("button", { name: "Open image 1" }).click();
  await expect(page.getByText("what to take from it")).toBeVisible();
});

test("a slow site doesn’t interrupt another style, and a bad link stays put", async ({
  page,
}) => {
  let answer = () => {};
  const wait = new Promise<void>((r) => (answer = r));
  await page.route("**/api/site", async (r) => {
    await wait;
    await r.fulfill({ contentType: "text/plain", body: page1 });
  });
  await scratch(page);
  await side(page, "styles");
  const field = page.getByRole("textbox", { name: "Link to a site you love" });
  await field.fill("nonsense");
  await field.press("Enter");
  await expect(page.locator(".st-note")).toContainText("doesn’t look like");
  await expect(field).toHaveValue("nonsense");
  await field.fill("");
  await drop(page, ".st-canvas", "https://example.com/");
  await expect(page.getByText("reading example.com")).toBeVisible();
  await page.locator(".st-shelf button").first().click();
  const bar = page.locator(".st-trying");
  await expect(bar).toContainText("trying swiss");
  answer();
  await expect(page.getByText(/^Added to your own/)).toBeVisible();
  await expect(bar).toContainText("trying swiss");
  await by(page, "try yours on").click();
  await expect(bar).toContainText("trying yours");
  expect(await token(page, "--color-paper")).toBe("#101820");
  expect(await token(page, "--font-display")).toContain("Fraunces");
});

test("the start screen opens on the look of what was dropped", async ({
  page,
}) => {
  await page.goto("/studio");
  await expect(by(page, "start from scratch")).toBeEnabled();
  const field = page.getByRole("textbox", { name: "Link to a site you love" });
  await field.fill("nonsense");
  await field.press("Enter");
  await expect(page.locator(".st-start [role=alert]")).toContainText(
    "doesn’t look like",
  );
  await fits(page);
  expect(await drop(page, ".st-start main", [picture])).toBe(true);
  await expect(page.locator(".st-trying")).toContainText("trying yours");
  await expect(by(page, "Undo")).toBeEnabled();
  await page.locator(".st-trying").getByText("use it").click();
  await by(page, "studio, all profiles").click();
  // A choice made without dragging works too.
  await page
    .locator(".st-start input[accept='image/*']")
    .setInputFiles(examples);
  await expect(page.locator(".st-trying")).toContainText("trying yours");
  await expect(page.locator(".st-yours li")).toHaveCount(3);
});

test("a look from a site is tried, credited, used and taken out", async ({
  page,
}, info) => {
  await page.goto("/studio");
  await expect(
    page.getByRole("link", { name: "awesome-design-skills" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/bergside/awesome-design-skills",
  );
  await by(page, "vercel").click();
  expect(await token(page, "--font-display")).toContain("Geist");
  await side(page, "styles");
  await expect(
    page.getByRole("link", { name: "awesome-design-skills" }),
  ).toBeVisible();
  // The shelf starts short and opens when asked.
  const shelf = page.getByRole("group", { name: "from sites" });
  await expect(shelf.getByRole("button")).toHaveCount(4);
  await by(page, "show all 8 from sites").click();
  await expect(shelf.getByRole("button")).toHaveCount(8);
  const paper = await token(page, "--color-paper");
  await by(page, "spotify").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".st-trying")).toContainText("trying spotify");
  await expect(page.getByText(/Not affiliated/)).toBeVisible();
  await expect(page.getByRole("link", { name: "their site" })).toHaveAttribute(
    "href",
    "https://open.spotify.com",
  );
  await accessible(page);
  await fits(page);
  await page.screenshot({ path: `artifacts/${info.project.name}-looks.png` });
  await page.locator(".st-trying").getByText("use it").click();
  expect(await token(page, "--color-paper")).toBe("#121212");
  await by(page, "Undo").click();
  expect(await token(page, "--color-paper")).toBe(paper);
  await by(page, "take vercel out").click();
  expect(await token(page, "--color-paper")).not.toBe(paper);
});
