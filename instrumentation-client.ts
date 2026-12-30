import { startAnalytics, type Sink } from "./lib/analytics";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
const loaders: (() => Promise<Sink>)[] = [];

// Without either setting, no analytics code is requested.
if (key)
  loaders.push(async () => (await import("./lib/posthog")).connect(key, host));
if (process.env.NEXT_PUBLIC_VERCEL_ANALYTICS === "1")
  loaders.push(async () => (await import("./lib/vercel")).connect());
if (loaders.length) startAnalytics(loaders);
