import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3197";
export default defineConfig({
  testMatch: "tests/*.spec.ts",
  testIgnore: "tests/visual.spec.ts",
  timeout: 45000,
  webServer: { command: "npm run start -- -p 3197", url: baseURL },
  use: { baseURL, channel: "chrome" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 860 } } },
    {
      name: "phone",
      use: {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      },
    },
  ],
});
