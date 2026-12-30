// Color and light measured from pixels. Type, spacing and layout proved unreliable, so they are asked.
export type Swatch = { hex: string; share: number };
export type Measured = {
  palette: Swatch[];
  light: number;
  vivid: number | null;
};
type Lab = [number, number, number];
export type Pixels = { width: number; height: number; data: Uint8ClampedArray };

const linear = (v: number) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
export function oklab(red: number, green: number, blue: number): Lab {
  const r = linear(red);
  const g = linear(green);
  const b = linear(blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export const channels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Lab;
const toHex = (rgb: number[]) =>
  "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

export function measure({ width, height, data }: Pixels): Measured {
  const n = width * height;
  const bins = new Map<number, [number, number, number, number]>();
  let light = 0;
  let vivid = 0;
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const [L, A, B] = oklab(r, g, b);
    light += L;
    if (Math.hypot(A, B) > 0.11) vivid++;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0]++;
    bin[1] += r;
    bin[2] += g;
    bin[3] += b;
    bins.set(key, bin);
  }
  // Take the largest color first, then colors far from those already chosen.
  const found = [...bins]
    .sort((x, y) => y[1][0] - x[1][0] || x[0] - y[0])
    .slice(0, 400)
    .map(([, [count, r, g, b]]) => {
      const rgb = [r / count, g / count, b / count] as Lab;
      const lab = oklab(...rgb);
      return { rgb, lab, share: count / n, chroma: Math.hypot(lab[1], lab[2]) };
    });
  const palette: typeof found = [];
  while (palette.length < 5) {
    let best: (typeof found)[number] | undefined;
    let top = 0;
    for (const c of found) {
      const far = Math.min(
        0.6,
        ...palette.map((p) =>
          Math.hypot(
            p.lab[0] - c.lab[0],
            1.6 * (p.lab[1] - c.lab[1]),
            1.6 * (p.lab[2] - c.lab[2]),
          ),
        ),
      );
      if (far < 0.13) continue;
      const score = Math.sqrt(c.share) * far * (1 + 5 * c.chroma);
      if (score > top) {
        top = score;
        best = c;
      }
    }
    if (!best || best.share < 0.002) break;
    palette.push(best);
  }
  return {
    palette: palette.map((p) => ({ hex: toHex(p.rgb), share: p.share })),
    light: light / n,
    vivid: vivid / n,
  };
}
