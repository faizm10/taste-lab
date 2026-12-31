import type { MetadataRoute } from "next";
import { site } from "./site";
export default function sitemap(): MetadataRoute.Sitemap {
  return site
    ? ["", "drop", "studio", "about"].map((path) => ({
        url: new URL(path, site).href,
      }))
    : [];
}
