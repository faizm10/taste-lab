import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { empty, vote, seal, key } from "../lib/study";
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
    graphic.evaluate((svg) =>
      Array.from(svg.children, (child) =>
        JSON.stringify((child as SVGGraphicsElement).getCTM()),
      ),
    );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForTimeout(420);
  const original = await matrix();
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await matrix()).toEqual(original);
});
