import { unlink } from "./unlink";

// Reads the look of a page after its styles have been applied.
export type Face = {
  name: string;
  serif: boolean | null;
  size: number;
  weight: number;
  tracking: number;
  leading: number | null;
};
export type SiteStyle = {
  heading: Face | null;
  body: Face | null;
  background: string;
  text: string | null;
  accents: string[];
  corners: "square" | "soft" | "pill" | null;
  centered: boolean | null;
};

// This function must stand alone: the accuracy check also runs it inside live pages.
export function inspect(win: Window & typeof globalThis): SiteStyle {
  const doc = win.document;
  const generic =
    /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+|-apple-system|blinkmacsystemfont|inherit|initial|emoji|math)$/i;
  const serifs =
    /(serif|times|georgia|garamond|bodoni|didot|caslon|baskerville|playfair|merriweather|lora|tiempos|canela|copernicus|newsreader|fraunces|freight ?text|palatino|cambria|charter|crimson|cormorant|instrument.?serif|editorial|recoleta|domaine|lyon|signifier|souvenir)/i;
  const canvas = doc.createElement("canvas");
  canvas.width = canvas.height = 1;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  const seen = new Map<string, number[]>();
  const rgba = (value: string) => {
    let c = seen.get(value);
    if (!c) {
      g.clearRect(0, 0, 1, 1);
      g.fillStyle = "#0000";
      g.fillStyle = value;
      g.fillRect(0, 0, 1, 1);
      c = [...g.getImageData(0, 0, 1, 1).data];
      seen.set(value, c);
    }
    return c;
  };
  const hex = (c: number[]) =>
    "#" +
    c
      .slice(0, 3)
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
  const colorful = (c: number[]) =>
    Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
  const face = (s: CSSStyleDeclaration): Face => {
    const list = s.fontFamily
      .split(",")
      .map((f) => f.trim().replace(/^["']|["']$/g, ""));
    // Some sites put a font for digits or arrows ahead of the real one.
    const raw =
      list.find(
        (f) => !/(numbers?|digits|arrows|icons?|emoji|fallback)$/i.test(f),
      ) ??
      list[0] ??
      "";
    const named = !generic.test(raw);
    // Build tools wrap names, as in "__Inter_a1b2c3".
    const name = named
      ? raw
          .replace(/^_+/, "")
          .replace(/_[0-9a-f]{5,8}$/i, "")
          .replace(/_/g, " ")
          .replace(/[^\p{L}\p{N} .&+-]/gu, "")
          .replace(/[- ]?(variable|var|vf|webfont)$/i, "")
          .trim()
          .slice(0, 40)
      : "";
    const last = list.find((f) =>
      /^(ui-)?(serif|sans-serif|monospace)$/i.test(f),
    );
    const serif =
      /sans|grotes|mono|gothic|^_*(inter|helvetica|arial|roboto|geist|suisse|s[oö]hne)/i.test(
        raw,
      )
        ? false
        : serifs.test(raw)
          ? true
          : last
            ? /^(ui-)?serif$/i.test(last)
            : /^(system-ui|-apple-system|blinkmacsystemfont)$/i.test(raw) ||
                /helvetica|arial|inter|roboto/i.test(list.join())
              ? false
              : null;
    const size = parseFloat(s.fontSize);
    const leading = parseFloat(s.lineHeight) / size;
    return {
      name:
        name ||
        (/^(serif|ui-serif)$/i.test(raw) ? "System serif" : "System font"),
      serif,
      size: Math.round(size),
      weight: Number(s.fontWeight) || 400,
      tracking:
        Math.round(((parseFloat(s.letterSpacing) || 0) / size) * 1000) / 1000,
      leading: Number.isFinite(leading)
        ? Math.round(leading * 100) / 100
        : null,
    };
  };

  const width = win.innerWidth;
  const bodyText = new Map<string, { n: number; el: Element }>();
  const inks = new Map<string, number>();
  const layers: { box: DOMRect; color: string }[] = [];
  const accents = new Map<string, number>();
  const radii: number[] = [];
  let lead: { el: Element; score: number; box: DOMRect } | null = null;
  const all = [...doc.body.querySelectorAll("*")].slice(0, 6000);
  for (const el of all) {
    if (
      /^(style|noscript|template|svg|path)$/i.test(el.tagName) ||
      el.closest("svg")
    )
      continue;
    const box = el.getBoundingClientRect();
    const top = box.top + win.scrollY;
    if (box.width < 2 || box.height < 2 || top > 5000 || top < -5) continue;
    if (box.right < 0 || box.left > width) continue;
    const s = win.getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none") continue;
    const fill = rgba(s.backgroundColor);
    if (fill[3] > 200) {
      if (box.top < 860 && Number(s.opacity) > 0.5)
        layers.push({ box, color: hex(fill) });
      if (colorful(fill) > 50) {
        const area = Math.min(box.width, width) * Math.min(box.height, 2600);
        accents.set(
          hex(fill),
          (accents.get(hex(fill)) ?? 0) +
            Math.sqrt(area) * (/^(a|button)$/i.test(el.tagName) ? 8 : 1),
        );
      }
    }
    const button =
      /^(a|button)$/i.test(el.tagName) &&
      box.height >= 24 &&
      box.height <= 90 &&
      box.width < 420 &&
      (fill[3] > 30 || parseFloat(s.borderTopWidth) > 0) &&
      parseFloat(s.paddingLeft) >= 6;
    if (button) {
      const r = parseFloat(s.borderTopLeftRadius) || 0;
      radii.push(
        r >= box.height * 0.42 || s.borderTopLeftRadius.endsWith("%") ? 99 : r,
      );
    }
    const words = [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent!.trim())
      .join(" ")
      .trim();
    if (words.length < 2) continue;
    const size = parseFloat(s.fontSize);
    const ink = rgba(s.color);
    if (ink[3] > 100) {
      inks.set(hex(ink), (inks.get(hex(ink)) ?? 0) + words.length);
      if (colorful(ink) > 50)
        accents.set(hex(ink), (accents.get(hex(ink)) ?? 0) + words.length * 3);
    }
    if (size >= 12 && size <= 23) {
      const old = bodyText.get(s.fontFamily);
      bodyText.set(s.fontFamily, {
        n: (old?.n ?? 0) + words.length,
        el: old?.el ?? el,
      });
    }
    const h = el.closest("h1,h2");
    if (top < 2200 && size >= 20 && /\p{L}{2}/u.test(words)) {
      const score =
        size * (h?.tagName === "H1" ? 2 : h ? 1.3 : 1) * (top < 900 ? 1.4 : 1);
      if (!lead || score > lead.score) lead = { el, score, box };
    }
  }
  const most = <T>(m: Map<string, T>, by: (v: T) => number) =>
    [...m].sort((a, b) => by(b[1]) - by(a[1]));
  const rootFill = [doc.body, doc.documentElement]
    .map((el) => rgba(win.getComputedStyle(el).backgroundColor))
    .find((c) => c[3] > 200);
  // Find what is painted on top across the first screen. Later elements cover earlier ones.
  const under = rootFill ? hex(rootFill) : "#ffffff";
  const papers = new Map<string, number>();
  for (let x = 0.5; x < 24; x++)
    for (let y = 0.5; y < 16; y++) {
      const px = (x / 24) * width;
      const py = (y / 16) * 860;
      const top = layers.findLast(
        ({ box: b }) =>
          b.left <= px && b.right >= px && b.top <= py && b.bottom >= py,
      );
      const color = top?.color ?? under;
      papers.set(color, (papers.get(color) ?? 0) + 1);
    }
  // A hidden menu can look like the top layer, and hidden text can outnumber the rest.
  // So weigh how much a color covers by how much of the text is readable on it.
  const light = (value: string) =>
    rgba(value)
      .slice(0, 3)
      .map((v) => (v / 255) ** 2.2)
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0.05);
  const readable = (paper: string, ink: string) => {
    const [a, b] = [light(paper), light(ink)];
    return Math.max(a, b) / Math.min(a, b) > 3;
  };
  const fits = (paper: string) =>
    [...inks].reduce((n, [ink, k]) => n + (readable(paper, ink) ? k : 0), 1);
  papers.set(under, (papers.get(under) ?? 0) + 1);
  const background = [...papers]
    .map(([color, n]) => ({ color, score: n * fits(color) }))
    .sort((a, b) => b.score - a.score)[0].color;
  let centered: boolean | null = null;
  if (lead) {
    const whole = lead.el.closest("h1,h2") ?? lead.el;
    const range = doc.createRange();
    range.selectNodeContents(whole);
    const box = range.getBoundingClientRect();
    const middle = Math.abs(box.left + box.width / 2 - width / 2);
    centered =
      win.getComputedStyle(whole).textAlign === "center"
        ? middle < width * 0.08
        : middle < width * 0.03 && box.left > width * 0.12;
  }
  radii.sort((a, b) => a - b);
  const r = radii[radii.length >> 1];
  const common = most(bodyText, (v) => v.n)[0]?.[1].el;
  return {
    heading: lead ? face(win.getComputedStyle(lead.el)) : null,
    body: common ? face(win.getComputedStyle(common)) : null,
    background,
    text:
      most(inks, Number).find(([c]) => readable(background, c))?.[0] ?? null,
    accents: most(accents, Number)
      .map(([c]) => c)
      .filter((c) => c !== background)
      .slice(0, 3),
    corners:
      radii.length < 2 ? null : r >= 20 ? "pill" : r >= 3 ? "soft" : "square",
    centered,
  };
}

const UNSET = "tastelab-unset";

/** Lay the page out in a sealed frame: no scripts, no requests, never visible. */
export async function readStyles(html: string): Promise<SiteStyle | null> {
  const page = new DOMParser().parseFromString(html, "text/html");
  page
    .querySelectorAll(
      "script,iframe,frame,object,embed,link,meta,base,video,audio,source,portal",
    )
    .forEach((el) => el.remove());
  page.querySelectorAll("*").forEach((el) => {
    for (const { name } of [...el.attributes])
      if (
        /^(on|src|srcset$|poster$|href$|action$|formaction$|autofocus$)/i.test(
          name,
        )
      )
        el.removeAttribute(name);
  });
  const policy = page.createElement("meta");
  policy.httpEquiv = "Content-Security-Policy";
  policy.content = "default-src 'none'; style-src 'unsafe-inline'";
  // Marks text the page never styled, so browser defaults are not reported as a choice.
  const unset = page.createElement("style");
  unset.textContent = `@layer tastelab{html{font-family:${UNSET}}}`;
  page.head.prepend(policy, unset);
  page.querySelectorAll("style").forEach((el) => {
    el.textContent = unlink(el.textContent ?? "");
  });
  page.querySelectorAll("[style]").forEach((el) => {
    el.setAttribute("style", unlink(el.getAttribute("style") ?? ""));
  });
  const frame = document.createElement("iframe");
  // Same-origin lets us read the layout. Without allow-scripts, nothing in it can run.
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.inert = true;
  frame.style.cssText =
    "position:fixed;left:-9999px;top:0;width:1280px;height:860px;border:0;visibility:hidden;pointer-events:none";
  frame.srcdoc = "<!doctype html>" + page.documentElement.outerHTML;
  try {
    await new Promise<void>((done, fail) => {
      const timer = setTimeout(() => fail(Error("slow")), 8000);
      frame.onload = () => {
        clearTimeout(timer);
        done();
      };
      document.body.append(frame);
    });
    const win = frame.contentWindow as (Window & typeof globalThis) | null;
    if (!win?.document.body) return null;
    const style = inspect(win);
    if (style.heading?.name === UNSET) style.heading = null;
    if (style.body?.name === UNSET) style.body = null;
    return style.heading || style.body ? style : null;
  } catch {
    return null;
  } finally {
    frame.remove();
  }
}
