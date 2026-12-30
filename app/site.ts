// Build-time only. Avoid advertising a local URL as the canonical production site.
const address = process.env.SITE_URL?.trim();
function parseSite(address: string) {
  const url = new URL(address);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.href !== url.origin + "/"
  )
    throw Error(
      "SITE_URL must be an HTTP(S) origin with no path or credentials.",
    );
  return url;
}
export const site = address ? parseSite(address) : undefined;
export const title =
  "Taste Lab — Visual Taste Test & Design Preference Profile";
export const description =
  "Compare art, packaging, websites and more. Test how well a small local model predicts your picks and export a private design profile. No sign-up needed.";
export const images = site && [
  {
    url: new URL("gallery.jpg", site),
    width: 1170,
    height: 574,
    alt: "Art, web design, a ticket, packaging, an album cover and an editorial spread from Taste Lab",
  },
];
