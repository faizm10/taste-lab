import { lookup as resolve } from "node:dns";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import type { Readable } from "node:stream";
import { unlink } from "./unlink";

// Addresses that are not on the public internet. A link must never reach them.
const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const)
  blocked.addSubnet(net, bits, "ipv4");
const global6 = new BlockList();
global6.addSubnet("2000::", 3, "ipv6");
for (const [net, bits] of [
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["3fff::", 20],
] as const)
  blocked.addSubnet(net, bits, "ipv6");

export function publicAddress(ip: string) {
  const v = isIP(ip);
  if (v === 4) return !blocked.check(ip, "ipv4");
  if (v === 6) return global6.check(ip, "ipv6") && !blocked.check(ip, "ipv6");
  return false;
}

// Checked at connection time, so a name cannot change after it was approved.
const safeLookup: LookupFunction = (host, options, done) =>
  resolve(host, { ...options, all: true }, (error, found) => {
    if (error) return done(error, "", 4);
    if (!found.length || found.some((a) => !publicAddress(a.address)))
      return done(Error("Address not allowed"), "", 4);
    if (options.all)
      (done as unknown as (e: null, a: typeof found) => void)(null, found);
    else done(null, found[0].address, found[0].family);
  });

export function allowedUrl(url: URL) {
  return (
    (url.protocol === "https:" || url.protocol === "http:") &&
    !url.port &&
    !url.username &&
    !url.password &&
    !isIP(url.hostname.replace(/^\[|\]$/g, "")) &&
    /\.[a-z][a-z0-9-]+$/i.test(url.hostname) &&
    !/\.(local|internal|localhost|test|home|lan)$/i.test(url.hostname)
  );
}

type Got = { url: URL; type: string; body: Buffer };
export type Get = (
  url: URL,
  accept: string,
  max: number,
  signal: AbortSignal,
) => Promise<Got>;

export const get: Get = async (start, accept, max, signal) => {
  let url = start;
  for (let hop = 0; hop < 5; hop++) {
    if (!allowedUrl(url)) throw Error("Address not allowed");
    const step = await new Promise<Got | URL>((done, fail) => {
      const send = url.protocol === "https:" ? httpsRequest : httpRequest;
      const req = send(
        url,
        {
          lookup: safeLookup,
          signal,
          headers: {
            accept,
            "accept-encoding": "gzip, deflate, br",
            "accept-language": "en",
            "user-agent": "Mozilla/5.0 (compatible; TasteLab)",
          },
        },
        (res) => {
          const status = res.statusCode ?? 0;
          if (status >= 300 && status < 400 && res.headers.location) {
            res.destroy();
            try {
              done(new URL(res.headers.location, url));
            } catch {
              fail(Error("Bad redirect"));
            }
            return;
          }
          if (status !== 200) {
            res.destroy();
            return fail(Error(`Status ${status}`));
          }
          const packed = res.headers["content-encoding"];
          const unpack =
            packed === "gzip"
              ? createGunzip()
              : packed === "br"
                ? createBrotliDecompress()
                : packed === "deflate"
                  ? createInflate()
                  : null;
          const stream: Readable = unpack ? res.pipe(unpack) : res;
          const parts: Buffer[] = [];
          let size = 0;
          res.on("error", fail);
          stream.on("error", fail);
          stream.on("data", (part: Buffer) => {
            size += part.length;
            if (size > max) {
              fail(Error("Too large"));
              res.destroy();
              stream.destroy();
            } else parts.push(part);
          });
          stream.on("end", () =>
            done({
              url,
              type: String(res.headers["content-type"] ?? ""),
              body: Buffer.concat(parts),
            }),
          );
        },
      );
      req.on("error", fail);
      req.end();
    });
    if (!(step instanceof URL)) return step;
    url = step;
  }
  throw Error("Too many redirects");
};

const attr = (tag: string, name: string) => {
  const m = tag.match(
    new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"),
  );
  return (m?.[1] ?? m?.[2] ?? m?.[3] ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&#x2f;/gi, "/")
    .trim();
};
const join = (path: string, base: URL) => {
  try {
    return new URL(path, base);
  } catch {
    return null;
  }
};
const HTML = 3_000_000;
const CSS = 2_500_000;
// Vercel limits a response to 4.5 MB.
const OUT = 4_000_000;
/** Remove or rewrite each open…close section in one pass, however broken the page is. */
function sections(
  html: string,
  open: RegExp,
  close: string,
  change: (part: string) => string,
) {
  const lower = html.toLowerCase();
  let out = "";
  let from = 0;
  for (let m = open.exec(lower); m; m = open.exec(lower)) {
    const end = lower.indexOf(close, open.lastIndex);
    out += html.slice(from, m.index);
    if (end < 0) return out;
    from = open.lastIndex = end + close.length;
    out += change(html.slice(m.index, from));
  }
  return out + html.slice(from);
}

/**
 * Many Next.js sites pick light or dark in a small next-themes script. Its settings are
 * plain text, so apply the first-visit theme without running it.
 */
export function applyTheme(source: string, html: string) {
  const found = source.match(
    /\(\s*"(class|data-[a-z-]{1,30})",\s*"[^"]{1,60}",\s*"([\w-]{1,40})",\s*(?:null|"([\w-]{1,40})"),\s*\[/,
  );
  if (!found) return html;
  const [, name, usual, forced] = found;
  const chosen = forced ?? usual;
  const theme = chosen === "system" ? "light" : chosen;
  return html.replace(/<html\b[^>]{0,8000}>/i, (tag) => {
    const held = name === "class" ? attr(tag, "class") : "";
    const value = `${held} ${theme}`.trim().replace(/"/g, "&quot;");
    // The first of two equal attributes wins.
    const scheme = /^(light|dark)$/.test(theme)
      ? ` style="color-scheme:${theme}"`
      : "";
    return tag.replace(/^<html/i, () => `<html ${name}="${value}"${scheme}`);
  });
}

/** Read a page and its stylesheets. Scripts are dropped and nothing is stored. */
export async function fetchSite(
  address: string,
  signal: AbortSignal,
  load = get,
) {
  const page = await load(new URL(address), "text/html", HTML, signal);
  if (!/html/i.test(page.type)) throw Error("Not a page");
  const drop = () => "";
  const source = page.body.toString("utf8");
  let html = sections(source, /<!--/g, "-->", drop);
  html = sections(html, /<script\b/g, "</script>", drop);
  html = sections(html, /<style\b/g, "</style>", unlink);
  html = html.replace(/<path\b[^>]{0,20000}>/gi, "");
  html = applyTheme(source, html);
  const base =
    join(
      attr(html.match(/<base\b[^>]{0,2000}>/i)?.[0] ?? "", "href"),
      page.url,
    ) ?? page.url;
  const links = html.match(/<link\b[^>]{0,4000}>/gi) ?? [];
  let room = CSS;
  const sheet = async (url: URL, deep: boolean): Promise<string> => {
    let text: string;
    try {
      text = (await load(url, "text/css", 1_500_000, signal)).body.toString(
        "utf8",
      );
    } catch {
      return "";
    }
    if ((room -= text.length) < 0) return "";
    if (!deep) return text;
    const imports = [
      // Imports have to come first in a sheet.
      ...text
        .slice(0, 20_000)
        .matchAll(
          /@import\s+(?:url\()?\s*["']?([^"')\s;]{1,2000})["']?\s*\)?[^;]{0,500};/gi,
        ),
    ].slice(0, 6);
    const extra = await Promise.all(
      imports.map((m) => {
        const next = join(m[1], url);
        return next ? sheet(next, false) : "";
      }),
    );
    return extra.join("\n") + text;
  };
  const sheets = links
    .filter(
      (tag) => /\bstylesheet\b/i.test(attr(tag, "rel")) && attr(tag, "href"),
    )
    .slice(0, 80);
  const loaded = await Promise.all(
    sheets.map(async (tag) => {
      const url = join(attr(tag, "href"), base);
      const text = url ? await sheet(url, true) : "";
      // "print" with an onload handler is a common way to load a screen sheet late.
      const media = /\sonload\s*=/i.test(tag) ? "" : attr(tag, "media");
      return { tag, text, media };
    }),
  );
  for (const { tag, text, media } of loaded) {
    const safe = unlink(text).replace(/<\/style/gi, "<\\/style");
    html = html.replace(
      tag,
      () =>
        `<style>${media && media !== "all" ? `@media ${media}{${safe}}` : safe}</style>`,
    );
  }

  // The icon meant for home screens is the cleanest small logo most sites have.
  const icons = links
    .filter(
      (tag) =>
        /\b(apple-touch-icon|icon)\b/i.test(attr(tag, "rel")) &&
        attr(tag, "href"),
    )
    .map((tag) => ({
      href: attr(tag, "href"),
      rank: /apple/i.test(attr(tag, "rel")) ? 3 : /svg/i.test(tag) ? 2 : 1,
    }))
    .sort((a, b) => b.rank - a.rank);
  let logo: string | null = null;
  for (const { href } of [...icons.slice(0, 2), { href: "/favicon.ico" }]) {
    if (href.startsWith("data:image/") && href.length < 200_000) {
      logo = href;
      break;
    }
    const url = join(href, base);
    if (!url) continue;
    try {
      const icon = await load(url, "image/*", 200_000, signal);
      const type = icon.type.split(";")[0].trim();
      if (!/^image\/[a-z0-9.+-]+$/i.test(type) || !icon.body.length) continue;
      logo = `data:${type};base64,${icon.body.toString("base64")}`;
      break;
    } catch {
      // Try the next icon.
    }
  }
  if (Buffer.byteLength(html) > OUT) throw Error("Too large");
  return { url: page.url.href, html, logo };
}
