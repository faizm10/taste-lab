import { links } from "../app/Links";
import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { empty, vote, seal, key, originalKey } from "../lib/study";
import { rounds, exam } from "../lib/gallery";

test("invalid saves and competing tabs never get overwritten", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate((k) => localStorage.setItem(k, "invalid"), key);
  await page.reload();
  await expect(
    page.getByRole("alert").filter({ hasText: "Save unavailable" }),
  ).toBeVisible();
  await page.getByText("Skip").click();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
    "invalid",
  );
  await page.evaluate((k) => localStorage.removeItem(k), key);
  await page.reload();
  await page.getByText("Skip").click();
  await page.evaluate((k) => localStorage.setItem(k, "other"), key);
  await page.getByText("Skip").click();
  await expect(page.getByText(/Another tab/)).toBeVisible();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
    "other",
  );
});

test("denied storage allows memory-only play", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("denied");
      },
    }),
  );
  await page.goto("/");
  await expect(
    page.getByRole("alert").filter({ hasText: "Save unavailable" }),
  ).toBeVisible();
  await page.keyboard.press("a");
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
});

test("keyboard, motion and accessibility audit", async ({ page }, info) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:3197/") &&
      !r.url().startsWith("data:")
    )
      requests.push(r.url());
  });
  async function audit() {
    await page.waitForTimeout(950);
    // Audit the settled page after the decorative intro has finished.
    await expect(page.locator(".floating-intro")).toHaveCount(0);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(
        violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ]),
      )
      .toEqual([]);
  }
  await page.goto("/");
  await audit();
  const fonts = await page.evaluate(() =>
    Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replaceAll('"', "")),
  );
  expect(fonts).toEqual(
    expect.arrayContaining(["Inter Variable", "Manrope Variable"]),
  );
  if (info.project.name === "phone")
    expect(
      await page
        .locator(".frame")
        .first()
        .evaluate((e) => getComputedStyle(e).animationName),
    ).toBe("none");
  await page.getByRole("button", { name: "How it works" }).click();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  let s = empty;
  for (let i = 0; i < rounds; i++) s = vote(s, "b");
  s = seal(s);
  for (const _ of exam) s = vote(s, "b");
  await page.evaluate(
    ([k, raw]) => localStorage.setItem(k, raw),
    [key, JSON.stringify(s)],
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Share profile" }),
  ).toBeVisible();
  await audit();
  await page.getByRole("button", { name: "Share profile" }).click();
  await audit();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Try a blind vote" }).click();
  await audit();
  const inks = await page
    .locator(".mast b")
    .evaluateAll((els) =>
      els.map(
        (el) =>
          getComputedStyle(el).color ===
          getComputedStyle(el.parentElement!).color,
      ),
    );
  expect(inks).toEqual([true, true]);
  expect(requests).toEqual([]);
});
test("compact comparisons fit before scrolling", async ({ page }, info) => {
  await page.goto("/");
  for (const [width, height] of info.project.name === "phone"
    ? [
        [320, 568],
        [375, 667],
        [412, 915],
        [640, 360],
      ]
    : [
        [768, 1024],
        [1024, 768],
        [1280, 720],
        [1536, 864],
        [1440, 900],
      ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    await page.screenshot({ path: "artifacts/fit-" + width + ".png" });
    const actions = await page.locator(".actions").boundingBox();
    expect
      .soft(actions!.y + actions!.height, `height at ${width}`)
      .toBeLessThanOrEqual(height);
  }
});

test("motion settings never alter the underlying prints", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const graphic = page.locator(".print svg");
  const matrix = () =>
    graphic.evaluateAll((svgs) =>
      svgs.flatMap((svg) =>
        Array.from(svg.children, (child) =>
          JSON.stringify((child as SVGGraphicsElement).getCTM()),
        ),
      ),
    );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForTimeout(420);
  const original = await matrix();
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await matrix()).toEqual(original);
});

test("mixed pairs keep their format and the original study stays resumable", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "which print do you prefer?" }),
  ).toBeVisible();
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const cards = page.locator(".choice .sample");
    await expect(cards).toHaveCount(2);
    const names = await cards.evaluateAll((els) =>
      els.map((e) => e.getAttribute("data-format")),
    );
    expect(names[0]).toEqual(names[1]);
    seen.add(names[0]);
    if (!i) expect(await cards.allTextContents()).toEqual(["", ""]);
    await page.getByRole("button", { name: "Skip", exact: true }).click();
  }
  expect(seen.size).toBe(6);
  const raw = JSON.stringify({
    train: [{ id: 0, a: 99, b: 24, choice: "b" }],
    lock: null,
    answers: [],
  });
  await page.evaluate(
    (save) => localStorage.setItem("taste-lab:v1", save),
    raw,
  );
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByText("Open original poster study").click();
  await expect(
    page.getByRole("heading", { name: /which poster/ }),
  ).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByText("Open mixed gallery").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "7",
  );
  expect(
    await page.evaluate(() => localStorage.getItem("taste-lab:v1")),
  ).toEqual(raw);
});

test("restart preserves the other edition and clears only after confirmation", async ({
  page,
}, info) => {
  let session = empty;
  for (let i = 0; i < rounds; i++) session = vote(session, "a");
  session = seal(session);
  for (const _ of exam) session = vote(session, "b");
  await page.goto("/");
  await page.evaluate(
    ([k, raw, old]) => {
      localStorage.setItem(k, raw);
      localStorage.setItem(old, "preserve");
    },
    [key, JSON.stringify(session), originalKey],
  );
  await page.reload();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Restart").click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button("Save profile first").click(),
  ]);
  expect(file.suggestedFilename()).toBe("TASTE.md");
  await button("Cancel").click();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toEqual(
    JSON.stringify(session),
  );
  await button("Try a blind vote").click();
  await button("Tie").click();
  await button("Restart").click();
  await page.screenshot({
    path: "artifacts/" + info.project.name + "-restart.png",
  });
  await button("Restart study").click();
  await expect(page.locator("main h1")).toBeFocused();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await page.reload();
  await expect(button("Undo")).toBeDisabled();
  expect(
    await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key),
  ).toEqual({ ...empty, run: 1 });
  expect(await page.evaluate((k) => localStorage.getItem(k), originalKey)).toBe(
    "preserve",
  );
});

test("sketchbook filters actual picks and previews variations without changing results", async ({
  page,
}, info) => {
  let s = empty;
  for (let i = 0; i < rounds; i++)
    s = vote(s, i === 1 ? "tie" : i === 2 ? "skip" : "a");
  s = seal(s);
  for (const _ of exam) s = vote(s, "b");
  await page.goto("/");
  await page.evaluate(
    ([k, raw]) => localStorage.setItem(k, raw),
    [key, JSON.stringify(s)],
  );
  await page.reload();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Open sketchbook").click();
  const book = page.getByRole("dialog");
  const grid = book.locator("[data-pick]");
  await expect(grid).toHaveCount(22);
  const capture = async (name: string) => {
    await page.screenshot({
      path: "artifacts/" + info.project.name + "-" + name + ".png",
    });
    expect(await book.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  };
  await capture("sketchbook");
  await button("art prints").click();
  await expect(grid).toHaveCount(4);
  await grid.first().click();
  const preview = book.getByRole("img");
  const label = await preview.getAttribute("aria-label");
  await expect(book.locator(".book-axis")).toHaveCount(6);
  await book.locator(".book-axis button[aria-pressed=false]").first().click();
  await expect(preview).not.toHaveAttribute("aria-label", label!);
  await capture("remix");
  await button("Show original").click();
  await expect(preview).toHaveAttribute("aria-label", label!);
  await button("Show remix").click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button("Save brief").click(),
  ]);
  expect(file.suggestedFilename()).toBe("sketch-Forma.md");
  const fs = await import("node:fs");
  const brief = fs.readFileSync(await file.path(), "utf8");
  expect(brief).toContain((await preview.getAttribute("aria-label"))!);
  expect(brief).not.toMatch(/answers|train|lock|conditioned/);
  await button("Back to picks").click();
  await expect(grid.first()).toBeFocused();
  await grid.first().click();
  await button("Revert").click();
  await expect(preview).toHaveAttribute("aria-label", label!);
  await page.keyboard.press("Escape");
  await page.locator(".prints button").first().click();
  await button("Close sketchbook").click();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
    JSON.stringify(s),
  );
});

test("quick study, fresh exam, reload and matching private challenge", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const progress = page.getByRole("progressbar");
  await expect(progress).toHaveAttribute("aria-valuemax", "12");
  async function play() {
    for (let i = 0; i < 12; i++)
      await page
        .locator(".choice")
        .nth(i % 2)
        .click();
    await button("Lock predictions & play").click();
    await expect(progress).toHaveAttribute("aria-valuemax", "4");
    const exam = [];
    for (let i = 0; i < 4; i++) {
      exam.push(await page.locator(".choice .sr").allTextContents());
      await page.locator(".choice").first().click();
    }
    await expect(page.getByText(/of 4 decisive/)).toBeVisible();
    return exam;
  }
  const first = await play();
  await button("Restart").click();
  await button("Restart study").click();
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  const intro = await page.locator(".choice .sr").allTextContents();
  await page.reload();
  await expect(page.locator(".choice .sr")).toHaveText(intro);
  const next = await play();
  expect(next).not.toEqual(first);
  await button("Share profile").click();
  const link = await page.getByLabel("Challenge link").inputValue();
  expect(new URL(link).hash).toBe("#challenge-v3-2-1-12");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button("Download offline challenge").click(),
  ]);
  const html = (await import("node:fs")).readFileSync(
    await file.path(),
    "utf8",
  );
  expect(html).toContain('data-challenge="challenge-v3-2-1-12"');
  const friend = await context.newPage();
  await friend.goto(link);
  await expect(friend.getByText(/Friend challenge/)).toBeVisible();
  for (let i = 0; i < 12; i++) await friend.locator(".choice").last().click();
  await friend.getByRole("button", { name: "Lock predictions & play" }).click();
  for (const names of next) {
    await expect(friend.locator(".choice .sr")).toHaveText(names);
    await friend.locator(".choice").first().click();
  }
});

test("project links stay reachable and leave the study open", async ({
  page,
}) => {
  await page.goto("/");
  for (const [name, href] of Object.entries({
    "Taste Lab on GitHub": links.github,
    "Taste Lab on X": links.x,
    "Maker’s site, faizm.ca": links.site,
  })) {
    const link = page.getByRole("link", { name });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
    const box = (await link.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
});

test("about page explains the research and returns to the study", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "about", exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".about cite")).toHaveCount(4);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
  ).toEqual([]);
  await page.getByRole("link", { name: "play", exact: true }).click();
  await expect(page.locator(".choice")).toHaveCount(2);
});
