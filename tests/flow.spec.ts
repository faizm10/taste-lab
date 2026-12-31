import { test, expect } from "@playwright/test";
import { key } from "../lib/study";
test("adaptive choices, revision, freeze, reload, score and reset", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const by = (name: string) => page.getByRole("button", { name, exact: true });
  const shot = async (name: string) => {
    await page.waitForTimeout(name === "score" ? 980 : 400);
    await page.screenshot({
      path: `artifacts/${info.project.name}-${name}.png`,
      fullPage: true,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  };
  const saved = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
  await page.goto("/#mixed");
  await shot("play");
  await by("Options").click();
  await by("Switch to full").click();
  await by("Skip").click();
  await by("Undo").click();
  await by("Tie").click();
  await page.keyboard.press("ArrowRight");
  await by("Options").click();
  await by("Revise choices").click();
  await page.locator(".revision").last().click();
  expect((await saved()).train).toHaveLength(1);
  for (let i = 1; i < 24; i++)
    await page
      .locator(".choice")
      .nth(i % 3 ? 0 : 1)
      .click();
  await shot("gate");
  await page.reload();
  await by("Lock predictions & play").click();
  const initial = await saved();
  expect(initial.lock[2]).toHaveLength(8);
  expect(initial.answers).toHaveLength(0);
  await by("Skip").click();
  await by("Tie").click();
  await page.reload();
  await expect(page.getByText(/Predictions locked/)).toBeVisible();
  await shot("test");
  for (let i = 0; i < 6; i++)
    await page
      .locator(".choice")
      .nth(i % 2)
      .click();
  expect((await saved()).lock).toEqual(initial.lock);
  await expect(page.getByText(/of 6 decisive/)).toBeVisible();
  await page.getByText("Check the predictions").click();
  await shot("score");
  await page.getByText("See choice counts").click();
  await expect(page.locator(".contrast")).toHaveCount(7);
  await page.getByText("See choice counts").click();
  async function file(button: string, name: string) {
    const [d] = await Promise.all([
      page.waitForEvent("download"),
      by(button).click(),
    ]);
    expect(d.suggestedFilename()).toBe(name);
    const path = "artifacts/" + info.project.name + "-" + name;
    await d.saveAs(path);
    return path;
  }
  const fs = await import("node:fs");
  const md = await file("download TASTE.md", "TASTE.md");
  expect(fs.readFileSync(md, "utf8")).toContain("## Inferred");
  const json = await file("JSON", "taste-profile.json");
  expect(JSON.parse(fs.readFileSync(json, "utf8")).observed.decisive).toBe(23);
  await by("Share profile").click();
  await shot("share");
  const card = await file("Save card", "taste-card.png");
  expect(fs.statSync(card).size).toBeGreaterThan(5000);
  const link = await page.getByLabel("Challenge link").inputValue();
  expect(link).toBe(new URL("/#challenge-v2", page.url()).href);
  await by("Copy challenge link").click();
  await by("Close").click();
  await by("Try a blind vote").click();
  await shot("blind");
  const side = (await saved()).conditioned;
  expect(["a", "b"]).toContain(side);
  await expect(page.getByText("Tailored")).toHaveCount(0);
  await by("Explore Site A").click();
  await by("Explore rooms ↗").click();
  await by("Dune").click();
  await expect(page.getByText(/private path/)).toBeVisible();
  await by("Close preview").click();
  await page.reload();
  await expect(page.getByText(/Which site/)).toBeVisible();
  expect((await saved()).conditioned).toBe(side);
  await page.locator(".site .choice").first().click();
  await expect(
    page.getByRole("heading", {
      name:
        side === "a" ? "You chose the tailored site" : "You chose the baseline",
    }),
  ).toBeVisible();
  await by("Restart").click();
  await by("Cancel").click();
  await by("Back to profile").click();
  await page.reload();
  await by("View blind vote").click();
  expect((await saved()).demo).toBe("a");
  expect((await saved()).lock).toEqual(initial.lock);
  await by("Options").click();
  await file("Export private session", "taste-local.json");
  await by("Reset study").click();
  await by("Reset study").click();
  await page.reload();
  await expect(by("Undo")).toBeDisabled();
  expect(await saved()).toMatchObject({
    train: [],
    answers: [],
    lock: null,
    run: 1,
  });
  await page.goto(link);
  await page.reload();
  await expect(page.getByText(/Friend challenge/)).toBeVisible();
  expect(errors).toEqual([]);
});
