import { test, expect } from "@playwright/test";

const formats = {
  art: [".artwork .motif", "unfurl"],
  site: [".web-main .motif", "web-image"],
  ticket: [".pass", "drop-ticket"],
  can: [".product", "set-down"],
  record: [".disc", "slide-record"],
  journal: [".spread", "open-spread"],
} as const;

test("motion matches within every pair and never delays voting", async ({
  page,
}, info) => {
  const reduced = info.project.name === "phone";
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to full" }).waitFor();
  const pair = page.locator("section.pair");
  const choices = pair.locator("button.choice");
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    const format = (await choices
      .first()
      .locator(".sample")
      .getAttribute("data-format")) as keyof typeof formats;
    seen.add(format);
    const [selector, name] = formats[format];
    const styles = await choices.evaluateAll(
      (buttons, q) =>
        buttons.map((b) => {
          const style = getComputedStyle(b.querySelector(q)!);
          return [
            style.animationName,
            style.animationDuration,
            style.animationTimingFunction,
          ];
        }),
      selector,
    );
    expect(styles[0]).toEqual(styles[1]);
    expect(styles[0][0]).toBe(reduced ? "none" : name);
    if (reduced)
      expect(
        await pair.evaluate((el) => el.getAnimations({ subtree: true }).length),
      ).toBe(0);
    await page.keyboard.press(i % 2 ? "a" : "b");
    await expect(page.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      String(i + 2),
    );
  }
  expect(seen.size).toBe(6);
  for (let i = 0; i < 6; i++) await page.keyboard.press("a");
  await expect(page.locator(".fan .print").first()).toHaveCSS(
    "animation-name",
    reduced ? "none" : "fan-out",
  );
  await page.getByRole("button", { name: "Lock predictions & play" }).click();
  for (let i = 0; i < 4; i++) await page.keyboard.press("b");
  await expect(page.locator(".palette > div > div").first()).toHaveCSS(
    "animation-name",
    reduced ? "none" : "ink",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().length))
    .toBe(0);
});

test("the first-visit intro reveals the gallery and plays only once", async ({
  page,
}, info) => {
  const reduced = info.project.name === "phone";
  const intro = page.locator(".floating-intro");
  await page.goto("/", { waitUntil: "domcontentloaded" });
  if (!reduced) {
    await expect(intro).toBeVisible();
    await expect(intro).toHaveAttribute("aria-hidden", "true");
    await expect(intro).toHaveCSS("pointer-events", "none");
  }
  await expect(intro).toHaveCount(0);

  await page.reload();
  // Wait for fonts and hydration before checking that reload has no intro.
  await page.waitForFunction(() => document.fonts.status === "loaded");
  await expect(intro).toHaveCount(0);
  await page.getByRole("button", { name: "Switch to full" }).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuemax",
    "24",
  );
});

test("voting during the intro dismisses it and records one choice", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const intro = page.locator(".floating-intro");
  await expect(intro).toBeVisible();
  if (info.project.name === "phone") {
    await page.getByRole("button", { name: /^Choose design A/ }).tap();
  } else {
    await page.keyboard.press("ArrowLeft");
  }
  await expect(intro).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );

  // A separate tab has a fresh animation flag but can resume this study.
  const returning = await page.context().newPage();
  await returning.goto("/");
  await expect(returning.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  await expect(returning.locator(".floating-intro")).toHaveCount(0);
});
