import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { empty, key, seal, vote, examOf, type Session } from "../lib/study";

const by = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const compare = (page: Page) =>
  page.getByRole("button", { name: /find your taste/ });
const saved = (page: Page): Promise<Session> =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
const save = (page: Page, s: Session) =>
  page.evaluate(([k, raw]) => localStorage.setItem(k, raw), [
    key,
    JSON.stringify(s),
  ] as const);
const accessible = async (page: Page) => {
  await page.waitForTimeout(950);
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.failureSummary),
    ]),
  ).toEqual([]);
};
const fits = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
const finished = () => {
  let s: Session = { ...empty, quick: true };
  for (let i = 0; i < 12; i++) s = vote(s, i % 3 ? "b" : "a");
  s = seal(s);
  for (const _ of examOf(s)) s = vote(s, "a");
  return s;
};

test("a first visit offers two paths, and the start page keeps progress", async ({
  page,
}) => {
  await page.goto("/");
  await expect(compare(page)).toBeEnabled();
  await expect(
    page.getByRole("link", { name: /build it by hand/ }),
  ).toHaveAttribute("href", "/studio");
  await expect(
    page.getByRole("link", { name: "Add sites and images you love" }),
  ).toHaveAttribute("href", "/drop");
  await expect(page.getByRole("slider")).toBeVisible();
  await accessible(page);
  await fits(page);
  // Voting keys do nothing until a pair is on screen.
  await page.keyboard.press("a");
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();

  await compare(page).click();
  await expect(page.locator("main h1")).toBeFocused();
  await page.keyboard.press("a");
  await page.keyboard.press("b");
  await by(page, "Taste Lab start page").click();
  await expect(page.getByText("Pick up at 3 of 12.")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "3",
  );
  await page.goBack();
  await expect(compare(page)).toBeVisible();
  await compare(page).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "3",
  );
});

test("a saved study and a challenge link never show the start page", async ({
  page,
}) => {
  await page.goto("/about");
  await save(page, vote({ ...empty, quick: true }, "a"));
  // Even without its scripts, the prerendered start page stays hidden.
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".entry")).toBeHidden();
  await page.unroute("**/_next/static/**/*.js");
  await page.reload();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  await page.goto("/about");
  await page.goto("/#challenge-v3-2-1-12");
  await expect(page.getByText(/Friend challenge/)).toBeVisible();
  await expect(page.locator(".entry")).toHaveCount(0);
});

test("settling a trait updates the designs and file, and nothing else", async ({
  page,
  context,
}, info) => {
  // Only Chrome can be allowed to read the clipboard in a test.
  test.skip(!info.project.use.channel, "Reads the clipboard.");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/about");
  // A save from before traits could be settled.
  const before = finished();
  await save(page, before);
  await page.goto("/");
  const row = page.getByRole("group", { name: /^Background:/ });
  const file = page.getByLabel("TASTE.md preview");
  const looks = page.locator(".looks > .print");
  await expect(looks).toHaveCount(6);
  await expect(file).toContainText("## Confirmed\n\nNothing yet.");
  await accessible(page);
  await fits(page);
  const score = await page.locator(".score").textContent();

  for (const [name, dark] of [
    ["light background", false],
    ["dark background", true],
  ] as const) {
    await row.getByRole("button", { name }).click();
    await expect(row.getByRole("button", { name })).toBeFocused();
    await expect(row).toHaveAttribute("aria-label", /you told us/);
    await expect(file).toContainText(
      dark
        ? "Dark background, not light background"
        : "Light background, not dark background",
    );
    // Every design changes sides, so its paper is darker or lighter than its ink.
    const papers = await looks.evaluateAll((all) =>
      all.map((el) => {
        const light = (name: string) => {
          const hex = (el as HTMLElement).style.getPropertyValue(name);
          return [1, 3, 5].reduce(
            (n, i) => n + parseInt(hex.slice(i, i + 2), 16),
            0,
          );
        };
        return light("--stock") < light("--pigment");
      }),
    );
    if (dark) expect(papers).toEqual(Array(6).fill(true));
  }
  await accessible(page);
  const after = await saved(page);
  expect(after).toEqual({ ...before, confirmed: { light: 1 } });
  expect(await page.locator(".score").textContent()).toBe(score);

  await page.reload();
  await expect(row).toHaveAttribute("aria-label", /you told us/);
  await row.getByRole("button", { name: "depends" }).click();
  await expect(file).toContainText(
    "Light background or dark background (it depends)",
  );
  await row.getByRole("button", { name: "depends" }).click();
  expect((await saved(page)).confirmed).toEqual({});

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    by(page, "download TASTE.md").click(),
  ]);
  const text = readFileSync(await download.path(), "utf8");
  await by(page, "copy the text").click();
  await expect(page.locator(".take [role=status]")).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  await page.getByText("Read your TASTE.md").click();
  await page.evaluate(() => navigator.clipboard.writeText(""));
  await by(page, "Copy TASTE.md").click();
  await expect(by(page, "Copied TASTE.md")).toBeFocused();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  await expect(by(page, "Copy TASTE.md")).toBeVisible();
  await page.screenshot({
    path: `artifacts/${info.project.name}-reveal.png`,
    fullPage: true,
  });
});

test("phone questions fit on one screen with large targets", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone");
  const inside = async (selector: string, height: number) => {
    for (const box of await page
      .locator(selector)
      .evaluateAll((all) =>
        all.map((el) => el.getBoundingClientRect().toJSON()),
      )) {
      expect(box.bottom).toBeLessThanOrEqual(height);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(43.9);
    }
  };
  await page.goto("/");
  await expect(compare(page)).toBeEnabled();
  await inside(".entry-paths > *", 844);
  await compare(page).click();
  await inside(".choice, .actions button", 844);
  await page.goto("/drop");
  await by(page, "try it with ours").click();
  await by(page, "continue").click();
  await by(page, "continue").click();
  for (let i = 0; i < 6; i++) {
    await inside(".drop-pair button, .drop-row.small button", 844);
    await page.locator(".drop-pair button").first().click();
  }
});

test("a failed link can be retried or removed, and questions can be skipped", async ({
  page,
}) => {
  let up = false;
  await page.route("https://api.microlink.io/**", (route) =>
    route.fulfill({
      status: 429,
      headers: { "access-control-allow-origin": "*" },
      json: {},
    }),
  );
  await page.route("**/api/site", (route) =>
    up
      ? route.fulfill({
          contentType: "text/plain",
          body: "\n<html><head><style>body{background:#101820;color:#fff;font:16px Inter}h1{font-size:50px}</style></head><body><h1>Hello there</h1><p>Some words to read.</p></body></html>",
        })
      : route.fulfill({ status: 502, body: "" }),
  );
  await page.goto("/drop");
  const add = async (text: string) => {
    await page.getByLabel("Website link").fill(text);
    await page.getByLabel("Website link").press("Enter");
  };
  await add("one.com two.com");
  await expect(page.locator(".drop-wait.failed")).toHaveCount(2);
  await by(page, "Remove two.com").click();
  await expect(page.locator(".drop-wait.failed")).toHaveCount(1);
  await accessible(page);
  up = true;
  await by(page, "try again").click();
  await expect(page.locator(".drop-wait")).toHaveCount(0);
  await expect(page.getByText("one.com · sketch")).toBeVisible();
  // A very tall picture keeps the board in order.
  const tall = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 60;
    c.height = 900;
    c.getContext("2d")!.fillRect(0, 0, 60, 900);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.locator("input[type=file]").setInputFiles({
    name: "tall.png",
    mimeType: "image/png",
    buffer: Buffer.from(tall, "base64"),
  });
  await expect(page.locator(".drop-box figure")).toHaveCount(2);
  const box = (await page.locator(".drop-box figure").last().boundingBox())!;
  expect(box.height).toBeLessThan(320);
  await fits(page);
  await by(page, "continue").click();
  await by(page, "skip the questions").click();
  await expect(page.locator(".looks > .print")).toHaveCount(6);
  const file = page.getByLabel("TASTE.md preview");
  await expect(file).toContainText("## Confirmed\n\nNothing yet.");
  await expect(file).toContainText(
    "Dark background, not light background (2 of 2 references)",
  );
  await expect(file).toContainText("Photography or graphic shapes");
});

test("references can be taken without the zip", async ({
  page,
  context,
}, info) => {
  // Only Chrome can be allowed to read the clipboard in a test.
  test.skip(!info.project.use.channel, "Reads the clipboard.");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/drop");
  await by(page, "try it with ours").click();
  await by(page, "continue").click();
  await by(page, "skip the questions").click();
  const steps = page.locator(".take ol");
  await expect(steps).toContainText("Unzip it");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    by(page, "just TASTE.md").click(),
  ]);
  expect(download.suggestedFilename()).toBe("TASTE.md");
  const text = readFileSync(await download.path(), "utf8");
  expect(text).not.toContain("references/");
  await expect(steps).not.toContainText("references/");
  await expect(steps).toContainText("paste the text straight into your agent");
  await page.getByText("Read your TASTE.md").click();
  await by(page, "Copy TASTE.md").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  await accessible(page);
  await fits(page);
  await page.locator(".take").screenshot({
    path: `artifacts/${info.project.name}-take.png`,
  });
  // Without clipboard access, the text opens for selecting by hand.
  await page.getByText("Read your TASTE.md").click();
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(Error("blocked"));
  });
  await by(page, "copy the text").click();
  await expect(page.getByLabel("TASTE.md preview")).toBeVisible();
  await expect(steps).toBeVisible();
});
