import { test as base, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";
import { gunzipSync } from "node:zlib";
import type {} from "@vercel/analytics";

type Sent = { event: string; properties: Record<string, unknown> };
const test = base.extend<{ sent: Sent[] }>({
  sent: async ({ context }, use) => {
    const sent: Sent[] = [];
    // PostHog ignores automated browsers, so present as an ordinary one.
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      Object.defineProperty(navigator, "userAgent", {
        get: () =>
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
      });
      Object.defineProperty(navigator, "userAgentData", {
        get: () => undefined,
      });
    });
    // Page-exit events use beacons, whose bodies Playwright cannot read.
    const receiver = createServer(async (request, response) => {
      const chunks: Buffer[] = [];
      for await (const chunk of request) chunks.push(chunk as Buffer);
      const body = Buffer.concat(chunks);
      if (body.length) {
        const raw = body[0] === 0x1f ? gunzipSync(body) : body;
        const data = JSON.parse(raw.toString());
        sent.push(...(Array.isArray(data) ? data : (data.batch ?? [data])));
      }
      response.setHeader(
        "access-control-allow-origin",
        request.headers.origin ?? "*",
      );
      response.setHeader("access-control-allow-headers", "content-type");
      response.setHeader("access-control-allow-credentials", "true");
      response.end("{}");
    });
    await new Promise<void>((ready) =>
      receiver.listen(3195, "127.0.0.1", ready),
    );
    await use(sent);
    // Leave the page first so late events cannot reach the next test.
    await context.close();
    receiver.closeAllConnections();
    await new Promise((closed) => receiver.close(closed));
  },
});

const by = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const names = (sent: Sent[]) => sent.map((e) => e.event);
const waitFor = (sent: Sent[], event: string) =>
  expect.poll(() => names(sent), { timeout: 10000 }).toContain(event);
const allowed = new Set(
  (
    "token distinct_id $device_id $session_id $window_id $insert_id $time $lib $lib_version " +
    "$process_person_profile $browser $os $device_type $referring_domain $current_url $geoip_disable " +
    "edition length challenge entry reason stage to phase position kind decisive hits from format images links"
  ).split(" "),
);

test("a full study reports each action once without any design choice", async ({
  page,
  context,
  sent,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const save = async (name: string) => {
    const done = page.waitForEvent("download");
    await by(page, name).click();
    await done;
  };
  await page.goto("/?utm_source=private");
  await expect(page.locator(".floating-intro")).toBeVisible();
  await expect(page.locator(".floating-intro")).toHaveCount(0);
  await by(page, "How it works").click();
  await by(page, "Close").click();
  await by(page, "Switch to full").click();
  await by(page, "Switch to quick").click();
  await page.keyboard.press("a");
  await by(page, "Undo").click();
  await page.keyboard.press("a");
  await by(page, "Tie").click();
  await by(page, "Skip").click();
  await by(page, "Options").click();
  await by(page, "Revise choices").click();
  await page.locator(".revision").last().click();
  for (let i = 2; i < 12; i++) await page.keyboard.press(i % 2 ? "a" : "b");
  await by(page, "Lock predictions & play").click();
  for (let i = 0; i < 4; i++) await page.keyboard.press("b");

  await save("TASTE.md");
  await save("JSON");
  await by(page, "Share profile").click();
  await save("Save card");
  await by(page, "Copy challenge link").click();
  await save("Download offline challenge");
  await by(page, "Close").click();
  await page.getByRole("button", { name: /^Open sketchbook/ }).click();
  await page.locator(".book-filters button").nth(1).click();
  await page.locator(".book-grid button").first().click();
  await page.locator('.book-axis button[aria-pressed="false"]').first().click();
  await save("Save brief");
  await by(page, "Close sketchbook").click();
  await by(page, "Try a blind vote").click();
  await page.locator(".site .choice").first().click();
  await by(page, "Options").click();
  await save("Export private session");
  await by(page, "Close").click();
  await by(page, "Restart").click();
  await by(page, "Restart study").click();
  await waitFor(sent, "study_restarted");

  const tally: Record<string, number> = {};
  for (const n of names(sent)) tally[n] = (tally[n] ?? 0) + 1;
  expect(tally).toEqual({
    page_viewed: 1,
    intro_shown: 1,
    intro_ended: 1,
    help_opened: 1,
    length_switched: 2,
    study_started: 1,
    // Four before the revision, ten to finish training and four in the test.
    vote_recorded: 18,
    vote_undone: 1,
    options_opened: 2,
    choice_revised: 1,
    predictions_locked: 1,
    study_completed: 1,
    profile_viewed: 1,
    profile_exported: 2,
    share_opened: 1,
    card_saved: 1,
    challenge_link_copied: 1,
    offline_downloaded: 1,
    sketchbook_opened: 1,
    sketchbook_filtered: 1,
    sketchbook_edited: 1,
    brief_saved: 1,
    blind_opened: 1,
    blind_completed: 1,
    session_exported: 1,
    study_restarted: 1,
  });
  for (const { properties } of sent) {
    expect(Object.keys(properties).filter((k) => !allowed.has(k))).toEqual([]);
    expect(properties.$current_url).toBe("http://127.0.0.1:3196/");
    expect(properties.$process_person_profile).toBe(false);
  }
  const text = JSON.stringify(sent);
  for (const secret of ["utm_source", "challenge-v", "#"])
    expect(text).not.toContain(secret);
  expect(
    new Set(
      sent
        .filter((e) => e.event === "vote_recorded")
        .map((e) => e.properties.kind),
    ),
  ).toEqual(new Set(["pick", "tie", "skip"]));

  // No identifiers are stored between page loads.
  const stored = await page.evaluate(() => [
    ...Object.keys(localStorage),
    ...Object.keys(sessionStorage),
    document.cookie,
  ]);
  expect(stored.sort()).toEqual(["", "taste-lab:intro-seen", "taste-lab:v2"]);
});

test("reload resumes a study and events survive leaving the page", async ({
  page,
  sent,
}) => {
  await page.goto("/");
  await expect(page.locator(".floating-intro")).toBeVisible();
  await page.keyboard.press("a");
  await waitFor(sent, "study_started");
  await page.reload();
  await waitFor(sent, "study_resumed");
  await by(page, "Options").click();
  await by(page, "Open original poster study").click();
  await waitFor(sent, "edition_switched");
  await expect(page.getByText(/original poster study/)).toBeVisible();
  await expect
    .poll(
      () =>
        sent
          .filter((e) => e.event === "page_viewed")
          .map((e) => e.properties.entry),
      { timeout: 10000 },
    )
    .toEqual(["gallery", "gallery", "posters"]);
  expect(names(sent).filter((n) => n === "study_started")).toHaveLength(1);
});

test("opting out stops analytics and lasts across reloads", async ({
  page,
  sent,
}) => {
  await page.goto("/");
  await waitFor(sent, "page_viewed");
  await by(page, "Options").click();
  const toggle = page.getByRole("switch", { name: "Usage analytics" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.waitForTimeout(3500);
  const before = sent.length;
  await by(page, "Close").click();
  await page.keyboard.press("a");
  await page.reload();
  await page.keyboard.press("b");
  await page.waitForTimeout(3500);
  expect(sent).toHaveLength(before);
  await by(page, "Options").click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.screenshot({ path: "artifacts/analytics-options.png" });
  await toggle.click();
  await by(page, "Close").click();
  await page.keyboard.press("a");
  await waitFor(sent, "vote_recorded");
});

for (const signal of ["globalPrivacyControl", "doNotTrack"])
  test(`${signal} keeps analytics off`, async ({ page, sent }) => {
    await page.addInitScript(
      (s) =>
        Object.defineProperty(navigator, s, {
          get: () => (s === "doNotTrack" ? "1" : true),
        }),
      signal,
    );
    await page.goto("/");
    await page.keyboard.press("a");
    await by(page, "Options").click();
    await expect(
      page.getByRole("switch", { name: "Usage analytics" }),
    ).toBeDisabled();
    await page.waitForTimeout(3500);
    expect(sent).toEqual([]);
  });

test("voting works when the analytics host is blocked", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://127.0.0.1:3195/**", (r) => r.abort());
  await page.goto("/");
  await expect(page.locator(".floating-intro")).toBeVisible();
  for (let i = 0; i < 12; i++) await page.keyboard.press("a");
  await by(page, "Lock predictions & play").click();
  for (let i = 0; i < 4; i++) await page.keyboard.press("b");
  await expect(by(page, "Share profile")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a challenge link reports no code", async ({ page, sent }) => {
  await page.goto("/#challenge-v3-2-5-12");
  await expect(page.getByText(/Friend challenge/)).toBeVisible();
  await page.keyboard.press("a");
  await waitFor(sent, "vote_recorded");
  expect(sent[0].properties).toMatchObject({
    entry: "challenge",
    challenge: true,
  });
  expect(JSON.stringify(sent)).not.toContain("v3-2-5");
});

test("Vercel gets the same events, a clean address and the opt-out", async ({
  page,
}) => {
  // Vercel hosts this script. Keep its queue for inspection.
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  const queue = () => page.evaluate(() => window.vaq ?? []);
  await page.goto("/?utm_source=private#challenge-v3-2-5-12");
  await expect(page.getByText(/Friend challenge/)).toBeVisible();
  await page.keyboard.press("a");
  await expect
    .poll(async () => JSON.stringify(await queue()))
    .toContain("vote_recorded");
  const vote = (await queue()).find(
    ([, e]) => (e as { name?: string })?.name === "vote_recorded",
  );
  expect(vote).toEqual([
    "event",
    {
      name: "vote_recorded",
      data: {
        edition: 2,
        length: "quick",
        challenge: true,
        phase: "training",
        position: 1,
        kind: "pick",
      },
    },
  ]);
  const filter = () =>
    page.evaluate(() => {
      const before = window.vaq!.find(([name]) => name === "beforeSend")![1];
      return (before as (e: object) => unknown)({
        type: "pageview",
        url: location.href,
      });
    });
  expect(await filter()).toEqual({
    type: "pageview",
    url: "http://127.0.0.1:3196/",
  });
  await by(page, "Options").click();
  await page.getByRole("switch").click();
  expect(await filter()).toBeNull();
  await page.reload();
  await expect(page.getByText(/Friend challenge/)).toBeVisible();
  await page.waitForTimeout(500);
  expect(await queue()).toEqual([]);
  await expect(page.locator('script[src*="_vercel"]')).toHaveCount(0);
});

test("the drop page reports counts and never what was dropped", async ({
  page,
  sent,
}) => {
  await page.goto("/drop");
  await by(page, "try it with ours").click();
  await expect(page.locator(".drop-box figure")).toHaveCount(3);
  await by(page, "see what they share").click();
  await by(page, "ask me").click();
  for (let i = 0; i < 6; i++)
    await page.locator(".drop-pair button").first().click();
  await by(page, "download my taste").click();
  await waitFor(sent, "drop_exported");
  const drops = sent.filter((e) => e.event.startsWith("drop_"));
  expect(names(drops)).toEqual([
    "drop_opened",
    "drop_compared",
    "drop_completed",
    "drop_exported",
  ]);
  expect(drops[1].properties).toMatchObject({ images: 3, links: 0 });
  for (const e of drops)
    expect(Object.keys(e.properties).filter((k) => !allowed.has(k))).toEqual(
      [],
    );
  expect(JSON.stringify(drops)).not.toMatch(/#[0-9a-f]{6}|sans|serif/i);
});
