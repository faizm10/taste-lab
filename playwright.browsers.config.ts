import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
/** The Studio and Simple Mode in Safari’s and Firefox’s engines. */
export default defineConfig({
  ...base,
  testMatch: ["tests/studio.spec.ts", "tests/simple.spec.ts"],
  use: { baseURL: base.use!.baseURL },
  projects: [
    {
      name: "safari",
      use: { browserName: "webkit", viewport: { width: 1366, height: 860 } },
    },
    {
      name: "firefox",
      use: { browserName: "firefox", viewport: { width: 1366, height: 860 } },
    },
  ],
});
