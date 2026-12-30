import type { Metadata } from "next";
import { images, site } from "../site";
import { Drop } from "./Drop";

const title = "Drop three things you love — Taste Lab";
const description =
  "Add sites and images you love, answer six quick questions and get a TASTE.md your coding agent can follow. Free, with no account.";
const url = site && new URL("drop", site);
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
export default function Page() {
  return <Drop />;
}
