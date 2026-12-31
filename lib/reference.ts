import { fromLch as hex } from "./color";
import { channels, oklab, type Measured } from "./measure";
import type { Face, SiteStyle } from "./styles";
import { hostOf } from "./link";
import {
  endsOf,
  tasteFile as write,
  traitList,
  weigh,
  type Answers,
  type Side,
  type Taste,
  type TraitKey,
} from "./taste";

export type Reference = {
  id: string;
  measured: Measured;
  /** `ratio` is width over height. */
  image?: { url: string; blob: Blob; ratio?: number };
  site?: { url: string; logo: string | null; style: SiteStyle | null };
};
/** Hue is left out: the colors themselves already show it. */
export type Trait = Exclude<TraitKey, "hue">;
export type Lean = Partial<Record<Trait, 0 | 1>>;

export const MIN = 2;
export const MAX = 6;
// Bits match the study's style codes, but nothing here reads or changes a study.
const asked: { key: Trait; ask: string; found?: [string, string] }[] = [
  {
    key: "type",
    ask: "which lettering feels like you?",
    found: ["sans serif headings", "serif headings"],
  },
  {
    key: "space",
    ask: "room to breathe, or close together?",
  },
  {
    key: "layout",
    ask: "off to one side, or centered?",
    found: ["headings to one side", "centered headings"],
  },
  {
    key: "image",
    ask: "a photo, or a graphic shape?",
  },
  {
    key: "light",
    ask: "light or dark?",
    found: ["light", "dark"],
  },
  {
    key: "color",
    ask: "quiet color, or loud?",
    found: ["quiet color", "loud color"],
  },
];
export const questions = asked.map((q) => ({
  ...q,
  ends: endsOf(q.key),
  bit: traitList.find((t) => t.key === q.key)!.bit,
}));

/** What one reference shows. Undefined means it can't tell us. */
export function evidence(ref: Reference, key: Trait): 0 | 1 | undefined {
  const { light, vivid } = ref.measured;
  const style = ref.site?.style;
  if (key === "light") return light < 0.58 ? 1 : light > 0.65 ? 0 : undefined;
  if (key === "color")
    return vivid === null
      ? undefined
      : vivid > 0.08
        ? 1
        : vivid < 0.04
          ? 0
          : undefined;
  if (key === "type" && style?.heading?.serif != null)
    return style.heading.serif ? 1 : 0;
  if (key === "layout" && style?.centered != null)
    return style.centered ? 1 : 0;
}
/** A trait counts as shared only when more than half of those that could show it agree. */
export function lean(refs: Reference[]): Lean {
  const out: Lean = {};
  for (const { key } of questions) {
    // Every image shows light and color, so an unclear one still counts against agreement.
    const all = key === "light" || key === "color";
    const votes = refs.map((r) => evidence(r, key));
    const total = all
      ? refs.length
      : votes.filter((v) => v !== undefined).length;
    for (const side of [0, 1] as const)
      if (votes.filter((v) => v === side).length > total / 2) out[key] = side;
  }
  return out;
}
/** Colors for a site whose picture could not be taken. */
export function fromStyle(style: SiteStyle): Measured {
  const hexes = [style.background, style.text, ...style.accents].filter(
    (c, i, list): c is string => !!c && list.indexOf(c) === i,
  );
  const shares = [0.7, 0.14, 0.08, 0.05, 0.03];
  return {
    palette: hexes.map((hex, i) => ({ hex, share: shares[i] })),
    light: oklab(...channels(style.background))[0],
    // Without the picture we can't know how much of the page is colorful.
    vivid: null,
  };
}

/** The strongest colors that cover some area across every reference, up to three hues. */
export function accents(refs: Reference[]) {
  const ranked = refs
    .flatMap((r) =>
      r.measured.palette.map((p) => {
        const [L, a, b] = oklab(...channels(p.hex));
        const C = Math.hypot(a, b);
        return { L, C, h: Math.atan2(b, a), score: C * Math.sqrt(p.share) };
      }),
    )
    .filter((p) => p.C > 0.03)
    .sort((x, y) => y.score - x.score);
  const found: typeof ranked = [];
  for (const c of ranked)
    if (
      found.length < 3 &&
      found.every((f) => Math.cos(f.h - c.h) < Math.cos(0.6))
    )
      found.push(c);
  // Colorless references still need a real loud option, so borrow an orange.
  return found.length
    ? found.map(({ L, C, h }) => ({ L, C, h, borrowed: false }))
    : [{ L: 0.68, C: 0.2, h: 0.63, borrowed: true }];
}
export const accent = (refs: Reference[]) => accents(refs)[0];
export function colorsFor(
  { L, C: strength, h, borrowed }: ReturnType<typeof accent>,
  dark: boolean,
  loud: boolean,
): [paper: string, ink: string] {
  const C = borrowed && !loud ? 0 : strength;
  const mid = (low: number, high: number) => Math.min(high, Math.max(low, L));
  if (loud && dark)
    return [
      hex(0.2, Math.min(C, 0.06), h),
      hex(mid(0.74, 0.86), Math.max(C, 0.14), h),
    ];
  if (loud)
    return [
      hex(mid(0.65, 0.86), Math.max(C, 0.14), h),
      hex(0.2, Math.min(C, 0.05), h),
    ];
  if (dark)
    return [hex(0.27, Math.min(C, 0.025), h), hex(0.92, Math.min(C, 0.02), h)];
  return [hex(0.945, Math.min(C, 0.018), h), hex(0.33, Math.min(C, 0.07), h)];
}

/** Unanswered traits follow the references. */
export const styleCode = (answers: Answers, seen: Lean) =>
  questions.reduce((code, { key, bit }) => {
    const given = answers[key];
    const side = given === 0 || given === 1 ? given : (seen[key] ?? 0);
    return side ? code | bit : code;
  }, 0);

const face = (f: Face) =>
  [
    f.name,
    `${f.size}px`,
    `weight ${f.weight}`,
    f.leading && `line height ${f.leading}`,
    f.tracking && `letter spacing ${f.tracking}em`,
  ]
    .filter(Boolean)
    .join(", ");
export function siteLines(style: SiteStyle) {
  return [
    style.heading && `Headings: ${face(style.heading)}`,
    style.body && `Text: ${face(style.body)}`,
    `Background ${style.background}${style.text ? `, text ${style.text}` : ""}${style.accents.length ? `, accents ${style.accents.join(", ")}` : ""}`,
    style.corners &&
      `Buttons: ${style.corners === "soft" ? "slightly rounded" : style.corners} corners`,
    style.centered !== null &&
      `Main heading: ${style.centered ? "centered" : "to one side"}`,
  ].filter((v): v is string => !!v);
}
export const fileOf = (refs: Reference[], ref: Reference) =>
  `reference-${refs.filter((r) => r.image).indexOf(ref) + 1}.jpg`;

/** One palette for the whole board: large or repeated colors first, near matches merged. */
export function sharedColors(refs: Reference[]) {
  const all: { hex: string; lab: number[]; weight: number }[] = [];
  for (const { measured } of refs)
    for (const { hex, share } of measured.palette) {
      const lab = oklab(...channels(hex));
      const near = all.find(
        (c) => Math.hypot(...c.lab.map((v, i) => v - lab[i])) < 0.09,
      );
      const weight = Math.sqrt(share) * (1 + 4 * Math.hypot(lab[1], lab[2]));
      if (near) near.weight += weight;
      else all.push({ hex, lab, weight });
    }
  return all
    .sort((x, y) => y.weight - x.weight)
    .slice(0, 6)
    .map((c) => c.hex);
}

export function tasteFrom(refs: Reference[], answers: Answers): Taste {
  const seen = lean(refs);
  const traits = questions.map(({ key }) => {
    const votes = refs
      .map((r) => evidence(r, key))
      .filter((v) => v !== undefined);
    const total =
      key === "light" || key === "color" ? refs.length : votes.length;
    const side = seen[key];
    return weigh(
      key,
      answers[key],
      side,
      side !== undefined
        ? `${votes.filter((v) => v === side).length} of ${total} ${key === "type" || key === "layout" ? "sites" : "references"}`
        : votes.length
          ? "my references are split"
          : "my references can’t show it",
    );
  });
  const both: Side[] = [0, 1];
  const sides = (key: TraitKey) => {
    const side = traits.find((t) => t.key === key)!.side;
    return side === null ? both : [side];
  };
  return {
    from: "references",
    traits,
    colors: sharedColors(refs),
    pairs: sides("light").flatMap((light) =>
      accents(refs).flatMap((a) =>
        sides("color").map((loud) => ({
          light,
          colors: colorsFor(a, !!light, !!loud),
        })),
      ),
    ),
    references: refs.map((r) => ({
      title: r.site ? hostOf(r.site.url) : fileOf(refs, r),
      url: r.site?.url,
      file: r.image && fileOf(refs, r),
      notes: r.site?.style ? siteLines(r.site.style) : [],
      colors: r.image ? r.measured.palette.map((p) => p.hex) : [],
    })),
    evidence: [],
  };
}
export const tasteFile = (refs: Reference[], answers: Answers) =>
  write(tasteFrom(refs, answers));
