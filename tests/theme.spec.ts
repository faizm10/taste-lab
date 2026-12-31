import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { empty, key, seal, vote } from "../lib/study";
import { exam, rounds } from "../lib/gallery";
import { themeColors, themeKey } from "../lib/theme";

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
const shows = (page: Page, theme: "light" | "dark") =>
  expect(page.locator("body")).toHaveCSS(
    "background-color",
    rgb(themeColors[theme]),
  );
const button = (page: Page, next: "light" | "dark") =>
  page.getByRole("button", { name: `Switch to ${next} mode` });

test("theme follows the device until someone chooses", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/about");
  await shows(page, "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await shows(page, "light");
  expect(
    await page.evaluate((k) => localStorage.getItem(k), themeKey),
  ).toBeNull();

  const toggle = button(page, "dark");
  const box = (await toggle.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await toggle.click();
  await shows(page, "dark");
  await expect(button(page, "light")).toBeFocused();
  for (const meta of await page.locator('meta[name="theme-color"]').all())
    await expect(meta).toHaveAttribute("content", themeColors.dark);

  // The choice now beats the device, on every page.
  for (const path of ["/about", "/", "/drop"]) {
    await page.goto(path);
    await shows(page, "dark");
  }
  await button(page, "light").click();
  await page.reload();
  await shows(page, "light");
  expect(errors).toEqual([]);
});

test("a remembered theme is applied before the page is painted", async ({
  page,
}) => {
  await page.goto("/about");
  await page.evaluate((k) => localStorage.setItem(k, "dark"), themeKey);
  // Without its scripts the page never hydrates, so only the inline script can act.
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await page.goto("/about");
  await shows(page, "dark");
});

test("an invalid or blocked choice never breaks the page", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = Storage.prototype.setItem = () => {
      throw Error("blocked");
    };
  });
  await page.goto("/about");
  await button(page, "dark").click();
  await shows(page, "dark");
  await page.reload();
  await shows(page, "light");
});

test("the offline challenge switches theme and stores nothing", async ({
  page,
}) => {
  for (const url of [
    pathToFileURL(resolve("public/taste-challenge.html")).href,
    "/taste-challenge.html",
  ]) {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(url);
    await shows(page, "dark");
    await button(page, "light").click();
    await shows(page, "light");
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  }
  expect(readFileSync("public/taste-challenge.html", "utf8")).toContain(
    "data-challenge",
  );
});

test("the designs keep the same styles in both themes", async ({ page }) => {
  // Chrome can draw one design slightly differently twice, so this compares every
  // computed style inside the frames instead of screenshots.
  const styles = () =>
    page.locator(".frame").evaluateAll((frames) =>
      frames.flatMap((frame) =>
        [...frame.querySelectorAll("*")].flatMap((el) =>
          [null, "::before", "::after"].map((part) => {
            const css = getComputedStyle(el, part);
            // Interface variables are inherited here. Using one changes a real property.
            return [...css]
              .filter((name) => !name.startsWith("--"))
              .map((name) => `${name}:${css.getPropertyValue(name)}`)
              .join(";");
          }),
        ),
      ),
    );
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/#mixed");
  await page.waitForTimeout(500);
  for (let i = 0; i < 12; i++) {
    await page.emulateMedia({ colorScheme: "light" });
    await shows(page, "light");
    const light = await styles();
    await page.emulateMedia({ colorScheme: "dark" });
    await shows(page, "dark");
    const dark = await styles();
    expect(light.length).toBeGreaterThan(10);
    expect(dark.filter((css, n) => css !== light[n])).toEqual([]);
    await page.keyboard.press("a");
    await page.waitForTimeout(150);
  }
});

test("dark mode is accessible on every main screen", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  const audit = async (name: string) => {
    await page.waitForTimeout(300);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(
        violations.map((v) => [v.id, v.nodes.map((n) => n.failureSummary)]),
        name,
      )
      .toEqual([]);
  };
  const by = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/#mixed");
  await audit("pair");
  await by("How it works").click();
  await audit("help");
  await page.keyboard.press("Escape");
  await by("Options").click();
  await audit("options");
  let s = empty;
  for (let i = 0; i < rounds; i++) s = vote(s, "b");
  const save = async () => {
    await page.evaluate(([k, raw]) => localStorage.setItem(k, raw), [
      key,
      JSON.stringify(s),
    ] as const);
    await page.reload();
  };
  await save();
  await by("Lock predictions & play").waitFor();
  await audit("gate");
  s = seal(s);
  for (const _ of exam) s = vote(s, "b");
  await save();
  await by("Share profile").waitFor();
  await page.evaluate(() =>
    document.querySelectorAll("details").forEach((d) => (d.open = true)),
  );
  await audit("result");
  await by("Share profile").click();
  await audit("share");
  await page.keyboard.press("Escape");
  await by("Open sketchbook").click();
  await audit("sketchbook");
  await page.goto("/about");
  await audit("about");
  await page.goto("/drop");
  await audit("drop");
  await by("try it with ours").click();
  await expect(by("continue")).toBeEnabled();
  await audit("dropped");
  await by("continue").click();
  await audit("shared");
  await by("continue").click();
  await audit("question");
  for (let i = 0; i < 6; i++)
    await page.locator(".drop-pair button").first().click();
  await by("download my taste").waitFor();
  await audit("taste");
});
