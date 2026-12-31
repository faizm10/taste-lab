import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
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
  await expect(page.getByText(/Dashboards has its own spacing/)).toBeVisible();
  await by(page, "Edit only dashboards").click();
  await by(page, "use the shared one").click();
  expect(await token(page, "--space-4")).toBe("21px");
});

test("references are added, described, reordered and matched", async ({
  page,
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
  await by(page, "match the design to these").click();
  expect(await token(page, "--color-paper")).not.toBe(before);
  await page.waitForTimeout(700);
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
  await canvas.getByRole("button", { name: "Add Loud poppy" }).press("Enter");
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
  await by(page, "suggest settings for dashboards").click();
  expect(await token(page, "--text-base")).toBe("14px");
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
  await expect(
    page.getByText("From a style, not confirmed yet."),
  ).toBeVisible();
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
  await expect(page.getByText("A guess from your taste.")).toBeVisible();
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
  expect(alone).toContain("Contrast between text, lines and surfaces: strong");
  await by(page, "tokens.css").click();
  const css = readFileSync((await grab("download it alone")).path, "utf8");
  expect(css).toContain(`--color-line: ${line};`);
  await by(page, "design-tokens.json").click();
  const json = await grab("download it alone");
  await page.keyboard.press("Escape");
  await by(page, "studio, all profiles").click();
  const input = page.locator("input[type=file]");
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
