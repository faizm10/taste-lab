import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { key, empty, vote, seal } from "../lib/study";
import { rounds, exam } from "../lib/gallery";

test("a downloaded challenge is a clean static file and playable without a network", async ({
  page,
  context,
}, info) => {
  const failures: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") failures.push(m.text());
  });
  page.on("pageerror", (e) => failures.push(e.message));
  await page.goto("/");
  let s = empty;
  for (let i = 0; i < rounds; i++) s = vote(s, "a");
  s = seal(s);
  for (const _ of exam) s = vote(s, "a");
  await page.evaluate(
    ([k, raw]) => localStorage.setItem(k, raw),
    [key, JSON.stringify(s)],
  );
  await page.reload();
  await page.getByRole("button", { name: "Share profile" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download offline challenge" }).click(),
  ]);
  const file = resolve("artifacts", info.project.name + "-challenge.html");
  await download.saveAs(file);
  expect(
    (await readFile(file)).equals(
      await readFile("public/taste-challenge.html"),
    ),
  ).toBeTruthy();
  await context.setOffline(true);
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) failures.push(r.url());
  });
  await page.goto(pathToFileURL(file).href);
  await expect(page.getByText(/Friend challenge/)).toBeVisible();
  await expect(page.locator(".floating-intro")).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: `artifacts/${info.project.name}-offline.png` });
  await expect(page.locator(".photo")).toHaveCSS(
    "mask-image",
    /data:image\/webp/,
  );
  for (let i = 0; i < rounds; i++) await page.keyboard.press(i % 2 ? "a" : "b");
  await page.getByRole("button", { name: "Lock predictions & play" }).click();
  for (const _ of exam) await page.keyboard.press("b");
  await page.getByRole("button", { name: "Share profile" }).click();
  await expect(page.getByText(/original HTML file/)).toBeVisible();
  expect(failures).toEqual([]);
});
