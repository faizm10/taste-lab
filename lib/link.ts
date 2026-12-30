import { readStyles, type SiteStyle } from "./styles";

/** Turn text into a clean public address. Query strings can hold private tokens, so drop them. */
export function cleanLink(text: string) {
  let url: URL;
  try {
    url = new URL(
      /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/]+\.[^/]+:\d/.test(text)
        ? text
        : `https://${text}`,
    );
  } catch {
    return null;
  }
  if (
    !/^https?:$/.test(url.protocol) ||
    url.port ||
    !/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/i.test(url.hostname) ||
    /\.(local|internal|localhost|test|home|lan)$/i.test(url.hostname)
  )
    return null;
  return `https://${url.hostname}${url.pathname}`;
}
export const hostOf = (url: string) =>
  new URL(url).hostname.replace(/^www\./, "");

async function details(url: string) {
  const res = await fetch("/api/site", {
    method: "POST",
    body: url,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) return null;
  const text = await res.text();
  const line = text.indexOf("\n");
  const logo = text.slice(0, line);
  return {
    logo: /^data:image\//.test(logo) ? logo : null,
    style: await readStyles(text.slice(line + 1)),
  };
}
// Microlink opens the page and takes its picture. Free, no key, five a day per visitor.
async function picture(url: string) {
  const query = new URLSearchParams({
    url,
    screenshot: "true",
    meta: "false",
    "viewport.width": "1280",
    // The same shape as the tile, so the edges of the page are not cut off.
    "viewport.height": "960",
    "viewport.deviceScaleFactor": "1",
    "screenshot.type": "jpeg",
  });
  const res = await fetch(`https://api.microlink.io/?${query}`, {
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(25_000),
  });
  const address = res.ok && (await res.json())?.data?.screenshot?.url;
  if (typeof address !== "string" || !address.startsWith("https://"))
    return null;
  const image = await fetch(address, {
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(15_000),
  });
  return image.ok ? image.blob() : null;
}
export type Site = {
  url: string;
  logo: string | null;
  style: SiteStyle | null;
  picture: Blob | null;
};
/** Either half is enough to be useful. Null means the site gave us neither. */
export async function openSite(
  url: string,
  /** The page’s details usually arrive well before its picture. */
  onStyle?: (style: SiteStyle) => void,
): Promise<Site | null> {
  const [read, image] = await Promise.all([
    details(url)
      .then((found) => {
        if (found?.style) onStyle?.(found.style);
        return found;
      })
      .catch(() => null),
    picture(url).catch(() => null),
  ]);
  if (!read?.style && !image) return null;
  return {
    url,
    logo: read?.logo ?? null,
    style: read?.style ?? null,
    picture: image,
  };
}
