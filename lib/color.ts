import { channels, oklab } from "./measure";

const encode = (v: number) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
function rgb(L: number, C: number, h: number) {
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
/** The nearest color a screen can show, keeping lightness and hue. */
export function fromLch(L: number, C: number, h: number) {
  let c = rgb(L, C, h);
  // Lower the chroma until the screen can show it.
  while (C > 0 && c.some((v) => v < -0.0005 || v > 1.0005)) {
    C = Math.max(0, C - 0.004);
    c = rgb(L, C, h);
  }
  return (
    "#" +
    c
      .map((v) =>
        Math.round(255 * encode(Math.min(1, Math.max(0, v))))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

export const isHex = (v: unknown): v is string =>
  typeof v === "string" && /^#[0-9a-f]{6}$/.test(v);
export type Lch = { L: number; C: number; h: number };
/** Lightness, colorfulness and hue in radians. */
export function toLch(color: string): Lch {
  const [L, a, b] = oklab(...channels(color));
  return { L, C: Math.hypot(a, b), h: Math.atan2(b, a) };
}
/** `t` is how much of the second color to use. */
export function mix(a: string, b: string, t: number) {
  const x = oklab(...channels(a));
  const y = oklab(...channels(b));
  const [L, A, B] = x.map((v, i) => v + (y[i] - v) * t);
  return fromLch(L, Math.hypot(A, B), Math.atan2(B, A));
}
const luminance = (color: string) =>
  channels(color)
    .map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    })
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
/** WCAG 2 contrast ratio, from 1 to 21. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** The smallest lightness change that makes a color readable on another. */
export function readable(color: string, on: string, ratio = 4.5) {
  if (contrast(color, on) >= ratio) return color;
  const { L, C, h } = toLch(color);
  const found = [-1, 1].flatMap((way) => {
    for (let l = L; l >= 0 && l <= 1; l += way * 0.01) {
      const next = fromLch(l, C, h);
      if (contrast(next, on) >= ratio) return [{ next, move: Math.abs(l - L) }];
    }
    return [];
  });
  if (found.length) return found.sort((a, b) => a.move - b.move)[0].next;
  return contrast("#000000", on) > contrast("#ffffff", on)
    ? "#000000"
    : "#ffffff";
}
