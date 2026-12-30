import test from "node:test";
import assert from "node:assert/strict";
import {
  allowedUrl,
  applyTheme,
  fetchSite,
  publicAddress,
  type Get,
} from "../lib/fetch-site";
import { cleanLink } from "../lib/link";
import { measure } from "../lib/measure";
import {
  accent,
  colorsFor,
  lean,
  styleCode,
  tasteFile,
  type Reference,
} from "../lib/reference";
import { unlink } from "../lib/unlink";
import { zip } from "../lib/zip";

const solid = (r: number, g: number, b: number) => {
  const data = new Uint8ClampedArray(16 * 16 * 4);
  for (let i = 0; i < data.length; i += 4) data.set([r, g, b, 255], i);
  return measure({ width: 16, height: 16, data });
};
const ref = (
  id: string,
  rgb: [number, number, number],
  serif?: boolean,
): Reference => ({
  id,
  measured: solid(...rgb),
  ...(serif === undefined
    ? {}
    : {
        site: {
          url: `https://${id}.com/`,
          logo: null,
          style: {
            heading: {
              name: "Test",
              serif,
              size: 48,
              weight: 500,
              tracking: 0,
              leading: 1.1,
            },
            body: null,
            background: "#ffffff",
            text: "#111111",
            accents: [],
            corners: "pill",
            centered: null,
          },
        },
      }),
});

test("links lose private parts and local addresses are refused", () => {
  assert.equal(cleanLink("linear.app"), "https://linear.app/");
  assert.equal(cleanLink("http://me:pw@a.com/x?token=1#y"), "https://a.com/x");
  for (const bad of [
    "hello",
    "localhost:3000",
    "192.168.0.1",
    "http://[::1]/",
    "a.internal",
    "a.com:8080",
    "file:///etc/passwd",
    "javascript:alert(1)",
  ])
    assert.equal(cleanLink(bad), null, bad);
  for (const bad of [
    "http://127.0.0.1/",
    "http://a.com:22/",
    "ftp://a.com/",
    "http://printer.local/",
    "http://0x7f.1/",
    "http://u:p@a.com/",
  ])
    assert.equal(allowedUrl(new URL(bad)), false, bad);
});
test("only public addresses can be reached", () => {
  for (const ip of [
    "127.0.0.1",
    "10.1.2.3",
    "172.31.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "fc00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "64:ff9b::7f00:1",
    "2002:7f00:1::",
    "nope",
  ])
    assert.equal(publicAddress(ip), false, ip);
  for (const ip of ["1.1.1.1", "93.184.216.34", "2606:4700::1111"])
    assert.equal(publicAddress(ip), true, ip);
});
test("a fetched page loses scripts and addresses but keeps its styles", async () => {
  const pages: Record<string, [string, string]> = {
    "https://a.com/": [
      "text/html",
      `<head><script>steal()</script><!-- x --><link rel="stylesheet" href="/s.css"><link rel="stylesheet" href="/gone.css"><link rel="icon" href="/i.png"></head><style>p{background:url(https://t.co/a)}</style><h1>Hi</h1><script>late`,
    ],
    "https://a.com/s.css": [
      "text/css",
      `@import "more.css"; h1{color:red;background:url("https://t.co/b")}</style><b>`,
    ],
    "https://a.com/more.css": ["text/css", "h2{color:blue}"],
    "https://a.com/i.png": ["image/png", "png"],
  };
  const load: Get = async (url) => {
    const page = pages[url.href];
    if (!page) throw Error("missing");
    return { url, type: page[0], body: Buffer.from(page[1]) };
  };
  const { html, logo } = await fetchSite(
    "https://a.com/",
    AbortSignal.timeout(1000),
    load,
  );
  assert.match(html, /h1{color:red;background:none}/);
  assert.match(html, /h2{color:blue}/);
  assert.doesNotMatch(html, /script|steal|late|t\.co|<\/style><b>/);
  assert.equal(logo, "data:image/png;base64,cG5n");
  // A broken page must not take long.
  const start = performance.now();
  const broken: Get = async (url) => ({
    url,
    type: "text/html",
    body: Buffer.from("<script <style url( <link <!-".repeat(90_000)),
  });
  await fetchSite("https://a.com/", AbortSignal.timeout(1000), broken).catch(
    () => {},
  );
  assert.ok(performance.now() - start < 2000);
});
test("addresses in styles are removed even when unfinished", () => {
  assert.equal(
    unlink(`a{b:url( "x)y" ) c}d{e:URL(z)}`),
    "a{b:none c}d{e:none}",
  );
  assert.equal(unlink("a{b:url(https://x"), "a{b:none");
});
test("shared traits need a majority and unclear ones are asked", () => {
  const dark = ref("a", [10, 10, 10]);
  const light = ref("b", [250, 250, 250]);
  assert.equal(lean([dark, light]).light, undefined);
  assert.equal(lean([dark, dark, light]).light, 1);
  assert.equal(lean([dark, light]).type, undefined);
  assert.equal(lean([dark, ref("s", [255, 255, 255], true)]).type, 1);
  assert.equal(
    lean([ref("s", [9, 9, 9], true), ref("t", [9, 9, 9], false)]).type,
    undefined,
  );
  assert.equal(styleCode({ light: 0, type: -1 }, { light: 1, type: 1 }), 8);
});
test("generated colors stay readable", () => {
  const lum = (hex: string) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (let r = 0; r < 256; r += 51)
    for (let g = 0; g < 256; g += 51)
      for (let b = 0; b < 256; b += 51)
        for (const dark of [true, false])
          for (const loud of [true, false]) {
            const [x, y] = colorsFor(
              accent([ref("a", [r, g, b])]),
              dark,
              loud,
            ).map(lum);
            const ratio = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
            assert.ok(ratio >= 4.5, `${[r, g, b, dark, loud]} ${ratio}`);
          }
});
test("TASTE.md keeps choices, conflicts and doubts apart", () => {
  const refs = [ref("a", [10, 10, 10], true), ref("b", [12, 12, 12])];
  refs[1].image = { url: "", blob: new Blob() };
  const file = tasteFile(refs, { light: 0, type: 1, space: -1 });
  assert.match(
    file,
    /## What I chose[^#]*- Italic serif, not bold sans serif\n- Light background/,
  );
  assert.match(
    file,
    /## Where I went against my references[^#]*toward dark background, but I picked light/,
  );
  assert.match(file, /## Not sure yet[^#]*Generous space or tight spacing/);
  assert.match(
    file,
    /### a\.com[^#]*- Headings: Test, 48px, weight 500, line height 1\.1\n/,
  );
  assert.match(file, /reference-1\.jpg: #0c0c0c/);
  assert.doesNotMatch(file, /undefined|null|NaN/);
});
test("the zip lists every file with a correct checksum", async () => {
  const bytes = new Uint8Array(
    await zip([
      ["TASTE.md", new TextEncoder().encode("123456789")],
    ]).arrayBuffer(),
  );
  const view = new DataView(bytes.buffer);
  assert.equal(view.getUint32(14, true), 0xcbf43926);
  assert.equal(view.getUint16(bytes.length - 12, true), 1);
  assert.equal(
    view.getUint32(view.getUint32(bytes.length - 6, true), true),
    0x02014b50,
  );
});

test("a theme set by script is applied without running it", () => {
  const page = '<html lang="en" class="a b"><body>';
  const script = (args: string) => `<script>((e)=>{})(${args})</script>`;
  assert.match(
    applyTheme(
      script('"class","theme","dark",null,["light","dark"],null,true'),
      page,
    ),
    /^<html class="a b dark" style="color-scheme:dark"/,
  );
  assert.match(
    applyTheme(script('"data-theme","theme","system",null,["dark"],{}'), page),
    /^<html data-theme="light" style="color-scheme:light"/,
  );
  assert.match(
    applyTheme(script('"class","t","system","neutral",["neutral"]'), page),
    /^<html class="a b neutral" lang/,
  );
  assert.equal(applyTheme(script('"onload","t","x",null,["x"]'), page), page);
  assert.equal(applyTheme("no theme here", page), page);
});
