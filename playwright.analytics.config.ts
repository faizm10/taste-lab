import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3196";
// A separate build with a fake key. Tests receive every event locally.
export default defineConfig({
  testMatch: "tests/analytics/*.spec.ts",
  timeout: 45000,
  // The tests share one local receiver.
  workers: 1,
  webServer: {
    command: "npm run build && npm run start -- -p 3196",
    url: baseURL,
    timeout: 120000,
    env: {
      NEXT_DIST_DIR: ".next/analytics",
      NEXT_PUBLIC_VERCEL_ANALYTICS: "1",
      NEXT_PUBLIC_POSTHOG_KEY: "phc_test_key",
      NEXT_PUBLIC_POSTHOG_HOST: "http://127.0.0.1:3195",
    },
  },
  use: { baseURL, channel: "chrome", viewport: { width: 1366, height: 860 } },
});
