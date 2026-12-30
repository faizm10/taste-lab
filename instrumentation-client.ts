import { startAnalytics } from "./lib/analytics";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

// Without a key, no analytics code is requested.
if (key)
  startAnalytics(async () =>
    (await import("./lib/posthog")).connect(key, host),
  );
