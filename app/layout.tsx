import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/archivo/index.css";
import "@fontsource/bodoni-moda/latin-500-italic.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";

import type { Metadata, Viewport } from "next";
import { images, site, title, description } from "./site";
import { entryScript } from "../lib/entry";
import { themeColors, themeScript } from "../lib/theme";

export const metadata: Metadata = {
  metadataBase: site,
  title,
  description,
  applicationName: "Taste Lab",
  alternates: site && { canonical: site },
  openGraph: {
    type: "website",
    siteName: "Taste Lab",
    title,
    description,
    url: site,
    images,
  },
  twitter: { card: "summary_large_image", title, description, images },
};
export const viewport: Viewport = {
  themeColor: (["light", "dark"] as const).map((theme) => ({
    media: `(prefers-color-scheme: ${theme})`,
    color: themeColors[theme],
  })),
};
const schema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Taste Lab",
  description,
  url: site?.href,
  image: images?.[0].url.href,
  applicationCategory: "DesignApplication",
  operatingSystem: "Any",
  isAccessibleForFree: true,
  inLanguage: "en",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    // The scripts below may add attributes before React starts.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: entryScript }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
        {children}
      </body>
    </html>
  );
}
