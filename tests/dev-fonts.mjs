// Smoke test the development compiler, which the production Playwright suite bypasses.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const server = spawn(
  process.execPath,
  [
    require.resolve("next/dist/bin/next"),
    "dev",
    "--turbopack",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3198",
  ],
  { stdio: ["ignore", "pipe", "inherit"] },
);
let browser;
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(Error("Turbopack startup timed out")),
      30000,
    );
    server.on("exit", () => {
      clearTimeout(timer);
      reject(Error("Development server exited"));
    });
    server.stdout.on("data", (chunk) => {
      process.stdout.write(chunk);
      if (/ready in/i.test(chunk.toString())) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const response = await page.goto("http://127.0.0.1:3198");
  assert.equal(response.status(), 200);
  await page.getByRole("button", { name: /find your taste/ }).click();
  await page.getByRole("progressbar").waitFor();
  const families = await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replaceAll('"', ""));
  });
  for (const family of ["Inter Variable", "Manrope Variable"])
    assert.ok(families.includes(family), family);
  assert.deepEqual(errors, []);
  console.log("Development font check passed");
} finally {
  await browser?.close();
  if (server.exitCode === null && server.signalCode === null) {
    const closed = once(server, "exit");
    server.kill("SIGTERM");
    await closed;
  }
}
