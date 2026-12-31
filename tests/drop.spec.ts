import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";

const site = `
<html><head><style>
  body{margin:0;background:#101820;color:#f2f2f2;font:16px "Test Sans",sans-serif}
  h1{font:600 64px "__Tiempos_a1b2c3",serif;text-align:center}
  .b{background:url(https://tracker.example/css.png)}
  a{display:inline-block;padding:10px 20px;border-radius:99px;background:#ff5533}
</style></head><body>
  <h1>Good evening</h1><p class="b">A long paragraph about lamps and paper.</p>
  <a href="#">Order one</a><a href="#">Visit us</a>
  <img src="https://tracker.example/img.png" onerror="parent.hacked=1">
  <script>parent.hacked=1</script><iframe src="https://tracker.example"></iframe>
</body></html>`;

async function mock(page: Page) {
  const asked: string[] = [];
  await page.route("**/api/site", (route) => {
    const url = route.request().postData()!;
    asked.push(url);
    return url.includes("blocked")
      ? route.fulfill({ status: 502, json: { error: "no" } })
      : route.fulfill({ contentType: "text/plain", body: "\n" + site });
  });
  await page.route("https://api.microlink.io/**", (route) => {
    const query = new URL(route.request().url()).searchParams;
    const url = query.get("url")!;
    asked.push(url);
    // Tiles are 4:3. Any other shape cuts words off at the edges.
    expect(
      Number(query.get("viewport.width")) /
        Number(query.get("viewport.height")),
    ).toBeCloseTo(4 / 3);
    const headers = { "access-control-allow-origin": "*" };
    return url.includes("pictured")
      ? route.fulfill({
          headers,
          json: { data: { screenshot: { url: "https://shot.example/a.jpg" } } },
        })
      : route.fulfill({ status: 429, headers, json: {} });
  });
  await page.route("https://shot.example/**", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      contentType: "image/jpeg",
      body: readFileSync("public/drop/example2.jpg"),
    }),
  );
  return asked;
}
const by = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const accessible = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
const fits = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);

test("images become a taste file with the keyboard alone", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const outside: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith("http://127.0.0.1"))
      outside.push(r.url());
  });
  await page.goto("/");
  await page
    .getByRole("link", { name: /Add sites and images you love/ })
    .click();
  await expect(page).toHaveURL(/\/drop$/);
  const before = await page.evaluate(() => JSON.stringify(localStorage));
  await expect(by(page, "continue")).toBeDisabled();
  await accessible(page);
  await by(page, "try it with ours").press("Enter");
  await expect(page.locator(".drop-box figure")).toHaveCount(3);
  await accessible(page);
  await fits(page);
  await by(page, "continue").press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.locator(".drop-lead").first()).toContainText("loud color");
  await accessible(page);
  await by(page, "continue").press("Enter");
  for (let i = 1; i <= 6; i++) {
    await expect(page.locator(".progress")).toHaveText(`0${i} / 06`);
    if (i === 1) await accessible(page);
    await fits(page);
    await page.locator(".drop-pair button").first().press("Enter");
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "this looks like you",
  );
  await accessible(page);
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    by(page, "download my taste").press("Enter"),
  ]);
  expect(file.suggestedFilename()).toBe("my-taste.zip");
  await expect(
    page.getByRole("main").getByRole("link", { name: "compare designs" }),
  ).toHaveAttribute("href", "/#mixed");
  const bytes = readFileSync(await file.path()).toString("latin1");
  for (const name of ["TASTE.md", "references/reference-3.jpg"])
    expect(bytes).toContain(name);
  expect(outside).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before);
});

test("links show a site’s fonts and stay sealed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const asked = await mock(page);
  const tracked: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("tracker")) tracked.push(r.url());
  });
  await page.goto("/drop");
  const link = page.getByLabel("Website link");
  const add = async (text: string) => {
    await link.fill(text);
    await link.press("Enter");
  };
  await add("not a link");
  await expect(page.getByRole("status")).toContainText("doesn’t look like");
  await add("blocked.com");
  await expect(page.getByRole("status")).toContainText("Paste a screenshot");
  // The picture limit is used up, but the details still arrive.
  await add("https://plain.com/?token=secret");
  await expect(page.locator(".drop-box figure")).toHaveCount(1);
  await expect(page.locator(".drop-card")).toBeVisible();
  await add("plain.com");
  await expect(page.getByRole("status")).toContainText("already here");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/uri-list", "https://pictured.com/");
    document.querySelector(".drop-box")!.dispatchEvent(
      new DragEvent("drop", {
        bubbles: true,
        cancelable: true,
        dataTransfer: data,
      }),
    );
  });
  await expect(page.getByAltText("Picture of pictured.com")).toBeVisible();
  await accessible(page);
  await by(page, "continue").click();
  await expect(page.locator(".drop-seen")).toContainText("Tiempos 64");
  await expect(page.locator(".drop-seen")).toContainText("Test Sans 16");
  await expect(page.locator(".drop-lead").first()).toContainText(
    "serif headings, centered headings",
  );
  await fits(page);
  await accessible(page);
  await by(page, "continue").click();
  await expect(page.locator(".drop-lead")).toHaveText(
    "both sites use serif headings. is that the part you like?",
  );
  for (let i = 0; i < 6; i++) await by(page, "depends").click();
  const file = page.getByLabel("TASTE.md preview");
  await expect(file).toContainText("Headings: Tiempos, 64px, weight 600");
  await expect(file).toContainText(
    "Background #101820, text #f2f2f2, accents #ff5533",
  );
  await expect(file).toContainText("Buttons: pill corners");
  expect(asked.join()).not.toContain("secret");
  expect(tracked).toEqual([]);
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("the page fits a small phone and refuses bad files", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/drop");
  await page.locator("input[type=file]").setInputFiles([
    { name: "a.png", mimeType: "image/png", buffer: Buffer.from("no") },
    {
      name: "b.jpg",
      mimeType: "image/jpeg",
      buffer: readFileSync("public/drop/example1.jpg"),
    },
  ]);
  await expect(page.getByRole("status")).toContainText("couldn’t be opened");
  await expect(page.locator(".drop-box figure")).toHaveCount(1);
  await expect(by(page, "continue")).toBeDisabled();
  await fits(page);
  await page.goto("/");
  await fits(page);
});

test("the site reader only serves this page and public addresses", async ({
  page,
  request,
}) => {
  expect(
    (await request.post("/api/site", { data: "https://a.com" })).status(),
  ).toBe(403);
  await page.goto("/drop");
  const status = (url: string) =>
    page.evaluate(
      async (body) =>
        (await fetch("/api/site", { method: "POST", body })).status,
      url,
    );
  expect(await status("http://127.0.0.1:3197/")).toBe(400);
  expect(await status("http://169.254.169.254/latest")).toBe(400);
  expect(await status("https://localtest.me/")).toBe(502);
});

test("hidden light text does not turn a light site dark", async ({ page }) => {
  await mock(page);
  const words = "Menu words that nobody sees yet. ".repeat(12);
  await page.route("**/api/site", (route) =>
    route.fulfill({
      contentType: "text/plain",
      body: `\n<html><head><style>body{margin:0;background:#fdfdfd;color:#222;font-family:Inter,sans-serif}h1{font-size:48px}p{font-size:14px}.menu{position:absolute;top:0;color:#fff;opacity:0}a{display:inline-block;padding:60px 200px;background:#0e7e4e;color:#fff}</style></head><body><h1>Build in a weekend</h1><p>Start with a database.</p><a>Start</a><div class="menu"><p>${words}</p></div></body></html>`,
    }),
  );
  await page.goto("/drop");
  for (const site of ["one.example", "two.example"]) {
    await page.getByRole("textbox").fill(site);
    await by(page, "add").click();
    await expect(page.getByText(site)).toBeVisible();
  }
  await by(page, "continue").click();
  await expect(page.getByText(/light/).first()).toBeVisible();
  await expect(page.getByText(/dark/)).toHaveCount(0);
});

test("nothing done before the page finishes loading is lost", async ({
  page,
}) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/drop", { waitUntil: "commit" });
  const ours = page.getByRole("button", { name: "try it with ours" });
  await expect(ours).toBeDisabled();
  await expect(page.locator(".drop-add")).toBeDisabled();
  await page.getByLabel("Website link").fill("example.com");
  release();
  await expect(page.locator(".drop-add")).toBeEnabled();
  await expect(page.getByLabel("Website link")).toHaveValue("example.com");
  await expect(
    page.getByRole("button", { name: "add", exact: true }),
  ).toBeEnabled();
  await ours.click();
  await expect(page.locator(".drop-box figure")).toHaveCount(3);
  // A link typed but not added is still there after a look at the next step.
  await page.getByRole("button", { name: "continue", exact: true }).click();
  await page.getByRole("button", { name: "change picks" }).click();
  await expect(page.getByLabel("Website link")).toHaveValue("example.com");
});
