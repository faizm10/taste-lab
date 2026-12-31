// Pictures of every sample page in the style that suits it, and of the workspace around them.
// Text is drawn a little differently on each system, so these baselines are for macOS.
import { test, expect } from "@playwright/test";
import { templateIds, templates } from "../lib/studio-templates";

const open = async (page: import("@playwright/test").Page, style: string) => {
  // Pictures show the workspace someone returns to, without the walkthrough.
  await page.addInitScript(() =>
    localStorage.setItem("taste-lab:studio-guide", "done"),
  );
  await page.goto("/studio");
  await page.getByRole("button", { name: style, exact: true }).click();
  await expect(page.locator(".st-canvas .pv")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};
for (const id of templateIds)
  test(id, async ({ page }) => {
    await open(page, templates[id].style);
    await page
      .getByRole("button", { name: new RegExp(`^${templates[id].name}, `) })
      .click();
    const canvas = page.locator(".st-canvas");
    await expect(canvas.locator("[role=img]")).toHaveAccessibleName(
      `${templates[id].name} in this design`,
    );
    await expect(canvas).toHaveScreenshot(`${id}.png`);
  });
test("workspace", async ({ page }) => {
  await open(page, "editorial");
  await expect(page).toHaveScreenshot("workspace.png");
  await expect(page.locator(".st-shelf").first()).toHaveScreenshot(
    "styles.png",
  );
});
