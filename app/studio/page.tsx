import "@fontsource/anton/latin-400.css";
import "@fontsource/bodoni-moda/latin-500.css";
import "@fontsource/caprasimo/latin-400.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/space-mono/latin-400.css";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource-variable/cormorant/index.css";
import "@fontsource-variable/cormorant/wght-italic.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "@fontsource-variable/jetbrains-mono/wght-italic.css";
import "@fontsource-variable/newsreader/index.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/nunito/index.css";
import "@fontsource-variable/nunito/wght-italic.css";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource-variable/syne/index.css";
import "@fontsource-variable/unbounded/index.css";

import type { Metadata } from "next";
import { images, site } from "../site";
import { Studio } from "./Studio";

const title = "Taste Studio — Taste Lab";
const description =
  "Refine your taste into a design direction. Set color, type and spacing on live pages, then export TASTE.md, tokens.css and design-tokens.json. Free, with no account.";
const url = site && new URL("studio", site);
export const metadata: Metadata = {
  title,
  description,
  alternates: url && { canonical: url },
  openGraph: {
    type: "website",
    siteName: "Taste Lab",
    title,
    description,
    url,
    images,
  },
  twitter: { card: "summary_large_image", title, description, images },
};
// A saved profile opens without showing the start page first.
const opening = `if(location.hash.length>1)document.documentElement.dataset.opening=""`;
export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: opening }} />
      <Studio />
    </>
  );
}
