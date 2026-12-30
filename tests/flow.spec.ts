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
    await page.waitForTimeout(400);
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
  await page.goto("/");
  await shot("play");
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
  await by("Options").click();
  await by("Reset study").click();
  await by("Reset study").click();
  await page.reload();
  await expect(by("Undo")).toBeDisabled();
  expect(await saved()).toBeNull();
  expect(errors).toEqual([]);
});
