import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  // Keep the analytics test build apart from the release build.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  turbopack: { root: process.cwd() },
};
export default config;
