// Opens every page and measures it the same way: npx tsx benchmark/measure.ts
// Writes measured.json and screenshots to artifacts/benchmark, which stays out of Git.
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { fontOf, tokens } from "../lib/studio";
import { sampleProfile } from "../lib/showcase-profiles";
import { briefs, here, runs, type Run } from "./plan";

const shots = here + "../artifacts/benchmark/";
mkdirSync(shots, { recursive: true });

type Look = {
  paper: string;
  colors: Record<string, number>;
  heads: Record<string, number>;
  texts: Record<string, number>;
  textSizes: Record<string, number>;
  caps: number;
  lower: number;
  headChars: number;
  h1: { align: string; size: number } | null;
  boxes: number;
  radii: number[];
  soft: number;
  hard: number;
  gradients: number;
  eyebrows: number;
  centered: number;
  tripled: number;
  small: number;
  targets: number;
  tight: number;
};
/** Everything a person could see that a script can count. It runs in the page. */
function look(): Look {
  const c = document.createElement("canvas").getContext("2d", {
    willReadFrequently: true,
  })!;
  const hex = (v: string) => {
    c.clearRect(0, 0, 1, 1);
    c.fillStyle = v;
    c.fillRect(0, 0, 1, 1);
    const d = c.getImageData(0, 0, 1, 1).data;
    return d[3] < 250
      ? ""
      : "#" +
          [...d]
            .slice(0, 3)
            .map((x) => x.toString(16).padStart(2, "0"))
            .join("");
  };
  const add = (o: Record<string, number>, k: string, n: number) => {
    if (k) o[k] = (o[k] ?? 0) + n;
  };
  const out: Look = {
    paper:
      hex(getComputedStyle(document.body).backgroundColor) ||
      hex(getComputedStyle(document.documentElement).backgroundColor) ||
      "#ffffff",
    colors: {},
    heads: {},
    texts: {},
    textSizes: {},
    caps: 0,
    lower: 0,
    headChars: 0,
    h1: null,
    boxes: 0,
    radii: [],
    soft: 0,
    hard: 0,
    gradients: 0,
    eyebrows: 0,
    centered: 0,
    tripled: 0,
    small: 0,
    targets: 0,
    tight: 0,
  };
  for (const e of document.querySelectorAll<HTMLElement>("body, body *")) {
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || s.visibility === "hidden") continue;
    if (e.closest("svg")) continue;
    const own = [...e.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent!.trim())
      .join("");
    const family = s.fontFamily
      .split(",")[0]
      .replace(/["']/g, "")
      .replace(" Variable", "");
    const size = parseFloat(s.fontSize);
    if (own) {
      const n = own.length;
      add(out.colors, hex(s.color), n);
      if (size < 12) out.small += n;
      if (e.closest("h1, h2, h3")) {
        add(out.heads, family, n);
        const seen =
          s.textTransform === "uppercase"
            ? own.toUpperCase()
            : s.textTransform === "lowercase"
              ? own.toLowerCase()
              : own;
        const letters = seen.replace(/[^\p{L}]/gu, "");
        out.headChars += letters.length;
        out.caps += letters.replace(/[^\p{Lu}]/gu, "").length;
        out.lower += letters.replace(/[^\p{Ll}]/gu, "").length;
      } else if (e.closest("p, li, dd, blockquote") && n > 30) {
        add(out.texts, family, n);
        add(out.textSizes, String(Math.round(size)), n);
      }
      if (
        size < 15 &&
        s.textTransform === "uppercase" &&
        /^H[123]$/.test(e.nextElementSibling?.tagName ?? "")
      )
        out.eyebrows++;
      if (/^H[12]$/.test(e.tagName) && s.textAlign === "center") out.centered++;
    }
    if (/gradient/.test(s.backgroundImage)) out.gradients++;
    const bg = hex(s.backgroundColor);
    const lined =
      parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none";
    if (bg) add(out.colors, bg, 20);
    if ((bg || lined) && r.width > 24 && r.height > 18 && e !== document.body) {
      out.boxes++;
      out.radii.push(
        Math.min(parseFloat(s.borderTopLeftRadius) || 0, r.height / 2),
      );
    }
    if (s.boxShadow !== "none" && !/inset/.test(s.boxShadow)) {
      const blur = Number(
        s.boxShadow
          .replace(/^.*?\) ?/, "")
          .split(" ")[2]
          ?.replace("px", ""),
      );
      if (blur > 0) out.soft++;
      else out.hard++;
    }
    const kids = [...e.children].filter((k) => k.querySelector("h2, h3, h4"));
    if (
      kids.length === 3 &&
      e.children.length === 3 &&
      new Set(kids.map((k) => Math.round(k.getBoundingClientRect().top)))
        .size === 1 &&
      new Set(kids.map((k) => Math.round(k.getBoundingClientRect().width)))
        .size === 1
    )
      out.tripled++;
    if (
      e.matches("button, input, select, textarea, [role=button], nav a") &&
      s.display !== "inline"
    ) {
      out.targets++;
      if (r.height < 24 || r.width < 24) out.tight++;
    }
  }
  const h1 = document.querySelector("h1");
  if (h1) {
    const s = getComputedStyle(h1);
    out.h1 = { align: s.textAlign, size: parseFloat(s.fontSize) };
  }
  return out;
}

/** OKLab distance. Under about 0.05 two colors read as the same choice. */
function lab(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
const apart = (a: string, b: string) =>
  Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
const top = (o: Record<string, number>) =>
  Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
const share = (list: number[], ok: (v: number) => boolean) =>
  list.length ? list.filter(ok).length / list.length : 1;

/** Ten choices the profile makes that can be read off the page, each from 0 to 1. */
function fidelity(m: Look, r: Run) {
  const d = sampleProfile(r.profile).design;
  const allowed = Object.entries(tokens(d))
    .filter(([k, v]) => k.startsWith("--color") && /^#[0-9a-f]{6}$/i.test(v))
    .map(([, v]) => v);
  const used = Object.entries(m.colors);
  const total = used.reduce((n, [, v]) => n + v, 0) || 1;
  const kind = (v: number) => (v < 2 ? 0 : v <= 12 ? 1 : 2);
  const shadow = m.hard > m.soft ? "hard" : m.soft ? "raised" : "none";
  const wanted =
    d.surface === "line" || d.surface === "flat" ? "none" : d.surface;
  const casing =
    m.caps > 0.8 * m.headChars
      ? "uppercase"
      : m.lower > 0.99 * m.headChars
        ? "lowercase"
        : "none";
  const yes = (v: boolean) => Number(v);
  return {
    "heading font": yes(top(m.heads) === fontOf(d.display).name),
    "text font": yes(top(m.texts) === fontOf(d.text).name),
    background: yes(apart(m.paper, d.paper) < 0.05),
    accent: yes(used.some(([c]) => apart(c, d.accent) < 0.05)),
    palette:
      used
        .filter(([c]) => allowed.some((a) => apart(a, c) < 0.05))
        .reduce((n, [, v]) => n + v, 0) / total,
    corners: share(m.radii, (v) => kind(v) === kind(d.radius)),
    shadows: yes(shadow === wanted),
    "heading case": yes(casing === d.casing),
    alignment: yes((m.h1?.align === "center") === (d.align === "center")),
    "text size": yes(Math.abs(Number(top(m.textSizes)) - d.size) <= 1),
  };
}
/** Seven habits of generated pages, chosen before any page was made. */
const habits = (m: Look, html: string) => ({
  "soft shadows": m.soft > 0,
  "mostly rounded boxes": share(m.radii, (v) => v >= 6) > 0.6,
  "small capitals above headings": m.eyebrows >= 2,
  "three equal cards": m.tripled > 0,
  gradients: m.gradients > 0,
  emoji: /\p{Emoji_Presentation}/u.test(html),
  "centered headings": m.centered >= 2,
});

async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  const measured: Record<string, unknown> = {};
  for (const r of runs) {
    const file = `${here}pages/${r.id}.html`;
    if (!existsSync(file)) continue;
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    // tsx names functions with a helper that the page doesn’t have.
    await page.addInitScript("window.__name = (f) => f");
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("file://" + file, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready.then(() => 0));
    // Scroll once, so anything that waits to be seen has appeared.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        scrollTo(0, y);
        await new Promise((f) => setTimeout(f, 40));
      }
      scrollTo(0, 0);
    });
    await page.waitForTimeout(400);
    const wide = await page.evaluate(look);
    const html = await page.content();
    const text = (await page.evaluate(() => document.body.innerText)).replace(
      /\s+/g,
      " ",
    );
    // Values in fields and names of pictures count as said.
    const said = text + " " + html.replace(/<style[\s\S]*?<\/style>/g, "");
    const { facts, parts } = briefs[r.brief];
    const missing = facts.filter(
      (f) =>
        !f.split("|").some((v) => said.toLowerCase().includes(v.toLowerCase())),
    );
    for (const [name, selector] of Object.entries(parts))
      if (!(await page.locator(selector).count())) missing.push(name);
    await page.screenshot({ path: `${shots}${r.id}-1280.png` });
    await page.screenshot({ path: `${shots}${r.id}-full.png`, fullPage: true });
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const overflow: Record<string, number> = {};
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(150);
      overflow[width] = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (width === 390) {
        await page.screenshot({
          path: `${shots}${r.id}-390.png`,
          fullPage: true,
        });
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const phone = await page.evaluate(look);
    const match = fidelity(wide, r);
    measured[r.id] = {
      ...r,
      fidelity: match,
      match:
        Object.values(match).reduce((a, b) => a + b, 0) /
        Object.values(match).length,
      axe: Object.fromEntries(
        axe.violations.map((v) => [v.id, [v.impact, v.nodes.length]]),
      ),
      overflow,
      small: phone.small,
      targets: phone.targets,
      tight: phone.tight,
      asked: facts.length + Object.keys(parts).length,
      missing,
      habits: Object.entries(habits(wide, html))
        .filter(([, v]) => v)
        .map(([k]) => k),
      looks: {
        paper: wide.paper,
        heading: top(wide.heads),
        text: top(wide.texts),
      },
      errors,
    };
    await context.close();
    console.log(r.id);
  }
  await browser.close();
  writeFileSync(
    here + "measured.json",
    JSON.stringify(measured, null, 1) + "\n",
  );
}
void main();
