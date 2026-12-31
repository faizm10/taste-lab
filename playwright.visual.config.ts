import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
/** Compares screenshots. Run it on macOS. Add --update-snapshots after an intended change. */
export default defineConfig({
  ...base,
  testMatch: "tests/visual.spec.ts",
  testIgnore: [],
  snapshotPathTemplate: "tests/visual/{arg}{ext}",
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.005, animations: "disabled" },
  },
  projects: [
    {
      name: "visual",
      use: { viewport: { width: 1100, height: 620 }, reducedMotion: "reduce" },
    },
  ],
});
