import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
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
    .locator(".pv")
    .first()
    .evaluate((e, n) => getComputedStyle(e).getPropertyValue(n).trim(), name);
const scratch = async (page: Page) => {
  await page.goto("/studio");
  await by(page, "start from scratch").click();
  await expect(page.locator(".pv")).toBeVisible();
};
const side = async (page: Page, name: "references" | "design") => {
  const tab = by(page, name);
  if (await tab.isVisible()) await tab.click();
};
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
  await expect(page.locator(".pv")).toBeVisible();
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
  await by(page, "dashboard").click();
  await page.getByRole("radio", { name: "only dashboards" }).check();
  await group(page, /^spacing/).click();
  await exact(page, "even", "0.7");
  expect(await token(page, "--space-4")).toBe("11px");
  await by(page, "landing").click();
  expect(await token(page, "--space-4")).toBe("16px");
  await page.getByRole("radio", { name: "every project" }).check();
  await exact(page, "even", "1.3");
  expect(await token(page, "--space-4")).toBe("21px");
  await by(page, /^dashboard/).click();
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

test("directions compare, and only the chosen parts are used", async ({
  page,
}) => {
  await scratch(page);
  const paper = await token(page, "--color-paper");
  await by(page, "directions").click();
  await expect(page.locator(".st-four .pv")).toHaveCount(4);
  await page.getByRole("checkbox", { name: "type" }).check();
  await by(page, "show three more").click();
  await by(page, "back to the last three").click();
  await by(page, "louder").click();
  await expect(page.locator(".st-compare .pv")).toHaveCount(2);
  await accessible(page);
  await expect(page.getByRole("checkbox", { name: "type" })).toHaveCount(0);
  await page.getByRole("checkbox", { name: "color" }).uncheck();
  await by(page, "use these parts").click();
  await expect(page.locator(".pv")).toHaveCount(1);
  expect(await token(page, "--color-paper")).toBe(paper);
  await expect(page.locator(".pv")).toHaveClass(/\bfull\b/);
  await by(page, "Undo").click();
  await expect(page.locator(".pv")).toHaveClass(/\bsplit\b/);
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
  const address = page.url();
  await expect(page.getByText("A guess from your taste.")).toBeVisible();
  await page.goto("/studio");
  await by(page, "bring in your result").click();
  // The same result opens the same profile instead of making another.
  await expect(page).toHaveURL(address);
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
  await expect(page.locator(".pv")).toBeVisible();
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
  await exact(other, "contrast", "90");
  await other.waitForTimeout(700);
  await exact(page, "contrast", "10");
  await expect(page.getByText(/changed in another tab/)).toBeVisible();
  const address = page.url();
  await by(page, "save mine as a copy").click();
  await expect(page).not.toHaveURL(address);
  await expect(
    page.getByRole("textbox", { name: "contrast, exact" }),
  ).toHaveValue("10");
  await other.reload();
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
  for (const g of [/^type/, /^composition/, /^imagery/, /^texture/]) {
    await group(page, g).click();
    await accessible(page);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await fits(page);
  await by(page, "studio, all profiles").click();
  await fits(page);
});
