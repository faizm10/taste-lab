import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/archivo/index.css";
import "@fontsource/bodoni-moda/latin-500-italic.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";

import type { Metadata } from "next";
import { site, title, description } from "./site";

const images = site && [
  {
    url: new URL("gallery.jpg", site),
    width: 1170,
    height: 574,
    alt: "Art, web design, a ticket, packaging, an album cover and an editorial spread from Taste Lab",
  },
];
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
    <html lang="en">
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
