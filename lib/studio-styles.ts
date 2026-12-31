// Starting styles, the ways to blend them, and the directions Studio suggests. All of it is
// written by hand and repeats exactly. Nothing here learns from anyone.
import { fromLch, mix, toLch } from "./color";
import { more, sites, type Look } from "./studio-looks";
import {
  changesIn,
  cleanPart,
  colorFields,
  complete,
  fields,
  fixContrast,
  fontOf,
  fonts,
  groupOf,
  groupNames,
  groups,
  ranges,
  settle,
  type Design,
  type Field,
  type FontKind,
  type Group,
  type Profile,
  type Project,
} from "./studio";

const style = (name: string, note: string, part: Partial<Design>): Look => ({
  name,
  note,
  design: complete(part),
});
const basic = {
  swiss: style("Swiss", "A strict grid, one loud color and nothing extra.", {
    paper: "#ffffff",
    ink: "#111111",
    accent: "#e0261b",
    support: "#111111",
    contrast: 72,
    coverage: "blocks",
    display: "inter",
    weight: 700,
    tracking: -0.045,
    ratio: 1.42,
    text: "inter",
    size: 15,
    leading: 1.4,
    measure: 54,
    label: "inter",
    space: 1.1,
    rules: "thin",
    radius: 0,
    surface: "flat",
    button: "solid",
    field: "underline",
    link: "underline",
    image: "photo",
    crop: "square",
    frame: "hang",
    lead: "type",
    chart: "bars",
    hover: "underline",
    motion: "quick",
  }),
  brutalist: style("Brutalist", "Raw blocks, thick lines and no polish.", {
    paper: "#ffe14a",
    ink: "#0b0b0b",
    accent: "#1f35ff",
    support: "#ffffff",
    contrast: 100,
    coverage: "blocks",
    display: "anton",
    weight: 400,
    tracking: 0,
    ratio: 1.5,
    casing: "uppercase",
    text: "space-mono",
    size: 14,
    leading: 1.45,
    measure: 58,
    label: "space-mono",
    labels: "uppercase",
    space: 0.8,
    arrange: "full",
    rules: "heavy",
    radius: 0,
    surface: "hard",
    stroke: 3,
    button: "solid",
    field: "box",
    link: "marker",
    image: "screen",
    crop: "wide",
    frame: "framed",
    lead: "type",
    chart: "bars",
    hover: "fill",
    motion: "still",
  }),
  editorial: style("Editorial", "Quiet serifs, long columns and fine rules.", {
    paper: "#f7f3ea",
    ink: "#231d18",
    accent: "#8d2b1d",
    support: "#5c6b52",
    contrast: 55,
    coverage: "touches",
    display: "newsreader",
    weight: 400,
    tracking: -0.025,
    ratio: 1.38,
    text: "newsreader",
    size: 18,
    leading: 1.6,
    measure: 64,
    label: "instrument-serif",
    space: 1.15,
    rules: "thin",
    radius: 0,
    surface: "flat",
    button: "outline",
    field: "underline",
    link: "underline",
    image: "color",
    crop: "tall",
    texture: "grain",
    amount: 10,
    lead: "even",
    nav: "center",
    hover: "underline",
    motion: "gentle",
  }),
  minimalist: style(
    "Minimalist",
    "Few elements, soft grays and a lot of air.",
    {
      paper: "#f6f6f4",
      ink: "#2c2d2c",
      accent: "#2c2d2c",
      support: "#a8aaa4",
      contrast: 18,
      coverage: "touches",
      display: "manrope",
      weight: 400,
      tracking: -0.03,
      ratio: 1.22,
      text: "manrope",
      size: 15,
      leading: 1.7,
      measure: 56,
      label: "manrope",
      space: 1.5,
      align: "start",
      rules: "none",
      radius: 2,
      surface: "flat",
      button: "plain",
      field: "underline",
      link: "plain",
      image: "photo",
      crop: "tall",
      lead: "image",
      nav: "side",
      hover: "underline",
      motion: "gentle",
    },
  ),
  retro: style("Retro", "Sun-faded color, fat letters and printed dots.", {
    paper: "#f8e3b6",
    ink: "#4a1c17",
    accent: "#c8401f",
    support: "#1f7a72",
    contrast: 62,
    coverage: "blocks",
    display: "caprasimo",
    weight: 400,
    tracking: -0.01,
    ratio: 1.4,
    text: "dm-sans",
    size: 16,
    leading: 1.5,
    label: "dm-sans",
    space: 1,
    align: "center",
    arrange: "stack",
    rules: "heavy",
    radius: 14,
    controls: "pill",
    surface: "line",
    stroke: 2,
    button: "solid",
    field: "box",
    link: "underline",
    image: "screen",
    crop: "wide",
    shape: "arch",
    texture: "checks",
    amount: 18,
    lead: "image",
    nav: "center",
    chart: "bars",
    hover: "tilt",
    motion: "springy",
  }),
  organic: style("Organic", "Earth tones, uneven edges and calm movement.", {
    paper: "#ece9dc",
    ink: "#2b3626",
    accent: "#4f6b3a",
    support: "#c47a4a",
    contrast: 38,
    coverage: "blocks",
    display: "fraunces",
    weight: 380,
    tracking: -0.03,
    ratio: 1.34,
    text: "nunito",
    size: 17,
    leading: 1.65,
    measure: 58,
    label: "nunito",
    space: 1.25,
    rules: "none",
    shift: 32,
    radius: 26,
    controls: "pill",
    surface: "flat",
    button: "solid",
    field: "filled",
    link: "underline",
    image: "duotone",
    crop: "tall",
    shape: "blob",
    texture: "grain",
    amount: 14,
    frame: "panels",
    lead: "image",
    nav: "pill",
    motion: "gentle",
  }),
  playful: style("Playful", "Bouncy shapes, bright pairs and big gestures.", {
    paper: "#cfe4ff",
    ink: "#1b1140",
    accent: "#d6247a",
    support: "#ffcf33",
    contrast: 70,
    coverage: "blocks",
    display: "unbounded",
    weight: 700,
    tracking: -0.045,
    ratio: 1.3,
    casing: "lowercase",
    text: "nunito",
    size: 17,
    leading: 1.5,
    label: "nunito",
    space: 1,
    rules: "none",
    shift: 24,
    radius: 24,
    controls: "pill",
    surface: "hard",
    stroke: 2,
    button: "solid",
    field: "box",
    link: "marker",
    image: "graphic",
    crop: "square",
    texture: "dots",
    amount: 22,
    arrange: "stack",
    frame: "panels",
    lead: "type",
    nav: "pill",
    chart: "dots",
    hover: "tilt",
    motion: "springy",
  }),
  futuristic: style(
    "Futuristic",
    "Dark glass, wide letters and signal colors.",
    {
      paper: "#0b0d17",
      ink: "#e6ebff",
      accent: "#a6ff4d",
      support: "#6a5cff",
      contrast: 45,
      coverage: "touches",
      display: "syne",
      weight: 600,
      tracking: -0.03,
      ratio: 1.36,
      text: "space-grotesk",
      size: 15,
      leading: 1.5,
      label: "jetbrains-mono",
      space: 1,
      arrange: "full",
      rules: "thin",
      radius: 10,
      surface: "line",
      button: "outline",
      field: "filled",
      link: "plain",
      image: "photo",
      crop: "wide",
      texture: "glow",
      amount: 42,
      frame: "framed",
      lead: "type",
      chart: "dots",
      hover: "fill",
      motion: "quick",
    },
  ),
} satisfies Record<string, Look>;
export type BasicId = keyof typeof basic;
/** The eight styles that directions draw from. */
export const styleIds = Object.keys(basic) as BasicId[];
/** Everything that can be tried on by name. */
export const styles = { ...basic, ...sites, ...more };
export type StyleId = keyof typeof styles;
export const linkOf = (id: StyleId) => (styles[id] as Look).url;

const turn = (from: number, to: number, t: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
/** Travels around the color wheel, so two strong colors never meet in gray. */
function blendColor(a: string, b: string, t: number) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const [x, y] = [toLch(a), toLch(b)];
  if (x.C < 0.03 || y.C < 0.03) return mix(a, b, t);
  return fromLch(
    x.L + (y.L - x.L) * t,
    x.C + (y.C - x.C) * t,
    turn(x.h, y.h, t),
  );
}
/**
 * Moves some values from one design toward another. Numbers and colors travel. Anything
 * that has to be one thing or the other changes over halfway.
 */
export function toward(
  from: Design,
  to: Design,
  list: readonly Field[],
  t: number,
): Design {
  const next: Record<string, unknown> = { ...from };
  // A background halfway between light and dark is only mud, so those switch.
  const flips = toLch(from.paper).L > 0.6 !== toLch(to.paper).L > 0.6;
  for (const f of list) {
    const [a, b] = [from[f], to[f]];
    if (typeof a === "number" && typeof b === "number")
      next[f] = a + (b - a) * t;
    else if (
      (colorFields as readonly string[]).includes(f) &&
      !(flips && (f === "paper" || f === "ink"))
    )
      next[f] = blendColor(a as string, b as string, t);
    else next[f] = t >= 0.5 ? b : a;
  }
  return settle({ ...from, ...cleanPart(next) });
}
/** Which style each part comes from. A part left out stays as it is. */
export type Recipe = Partial<Record<Group, StyleId>>;
export function blend(from: Design, recipe: Recipe, amount = 1): Design {
  let next = from;
  for (const g of groupNames) {
    const id = recipe[g];
    if (id) next = toward(next, styles[id].design, groups[g], amount);
  }
  // Colors that meet for the first time may not be readable together.
  return recipe.color ? { ...next, ...fixContrast(next) } : next;
}
export const wholeStyle = (id: StyleId): Recipe =>
  Object.fromEntries(groupNames.map((g) => [g, id]));

/** What usually helps one kind of project. Offered, never applied on its own. */
export const advice: Record<Project, { why: string; part: Partial<Design> }> = {
  landing: {
    why: "One clear message, so headings step up faster.",
    part: { ratio: 1.38, space: 1.15, lead: "type" },
  },
  portfolio: {
    why: "The work leads, so color and labels step back.",
    part: { coverage: "touches", contrast: 35, space: 1.3, lead: "image" },
  },
  shop: {
    why: "Even crops and clear buttons make products easy to compare.",
    part: { crop: "tall", button: "solid", shift: 0 },
  },
  editorial: {
    why: "Larger text and a set line length suit long reading.",
    part: { size: 18, leading: 1.65, measure: 64, rules: "thin" },
  },
  dashboard: {
    why: "Smaller steps and tighter spacing fit more on screen.",
    part: {
      size: 14,
      ratio: 1.16,
      space: 0.75,
      coverage: "touches",
      texture: "none",
      lead: "even",
      nav: "side",
      motion: "quick",
    },
  },
  mobile: {
    why: "Smaller headings fit a phone, and filled buttons are easy to tap.",
    part: { size: 16, ratio: 1.2, space: 0.95, button: "solid" },
  },
  experimental: {
    why: "Big jumps in size and a broken grid give it an edge.",
    part: { ratio: 1.5, shift: 40, rules: "none" },
  },
};

// ---- Directions

type Made = { name: string; why: string; next: Partial<Design> };
type Move = (d: Design, k: number, n: number) => Made;
const shade = (hex: string, to: { L?: number; C?: number; h?: number }) => {
  const now = toLch(hex);
  return fromLch(
    Math.min(1, Math.max(0, to.L ?? now.L)),
    Math.max(0, to.C ?? now.C),
    to.h ?? now.h,
  );
};
const otherFont = (now: string, kinds: FontKind[], n: number) => {
  const list = fonts.filter(
    // Geist came later. Leaving it out keeps every earlier suggestion the same.
    (f) => kinds.includes(f.kind) && f.id !== now && f.id !== "geist",
  );
  return list[(n * 3 + 1) % list.length];
};
/** Stays close: the same idea, pushed one way. */
const refine: Move[] = [
  (d, k) => ({
    name: "Quieter",
    why: "Lower the voice and let space do the work.",
    next: {
      accent: shade(d.accent, { C: toLch(d.accent).C * (1 - 0.6 * k) }),
      contrast: d.contrast - 30 * k,
      weight: d.weight - 180 * k,
      ratio: d.ratio - 0.12 * k,
      space: d.space + 0.25 * k,
      coverage: "touches",
      texture: "none",
    },
  }),
  (d, k) => ({
    name: "More drama",
    why: "Widen the gap between the biggest and smallest thing.",
    next: {
      ratio: d.ratio + 0.2 * k,
      weight: d.weight + 160 * k,
      tracking: d.tracking - 0.02 * k,
      size: d.size - 1.6 * k,
      contrast: d.contrast + 25 * k,
      coverage: "blocks",
    },
  }),
  (d, k) => ({
    name: "Closer and denser",
    why: "Fit more in, and use lines instead of space to separate it.",
    next: {
      space: d.space - 0.35 * k,
      size: d.size - 2 * k,
      leading: d.leading - 0.15 * k,
      rules: k > 0.6 ? "heavy" : "thin",
      radius: d.radius * (1 - 0.6 * k),
      surface: "flat",
    },
  }),
  (d, k) => ({
    name: "Easier to read",
    why: "Give the words more size, air and a shorter line.",
    next: {
      size: d.size + 2 * k,
      leading: d.leading + 0.15 * k,
      measure: d.measure + (56 - d.measure) * k,
      contrast: d.contrast + 15 * k,
      labels: "none",
      casing: "none",
    },
  }),
  (d, k, n) => ({
    name: "New accent",
    why: "Keep the structure and change its temperature.",
    next: {
      accent: shade(d.accent, {
        h: toLch(d.accent).h + (n % 2 ? -2.1 : 2.1) * k,
        C: Math.max(toLch(d.accent).C, 0.12),
      }),
      support: shade(d.accent, {
        h: toLch(d.accent).h - (n % 2 ? -0.7 : 0.7) * k,
        C: Math.max(toLch(d.accent).C * 0.7, 0.07),
      }),
    },
  }),
];
/** Changes the structure: composition, light or voice. */
const restructure: Move[] = [
  (d) => {
    const { L, C, h } = toLch(d.paper);
    const dark = L < 0.55;
    const tint = Math.min(C, 0.03);
    return {
      name: "Turned over",
      why: `The same design in the ${dark ? "light" : "dark"}.`,
      next: {
        paper: dark ? fromLch(0.965, tint / 2, h) : fromLch(0.2, tint, h),
        ink: dark ? fromLch(0.24, tint, h) : fromLch(0.94, tint / 2, h),
      },
    };
  },
  (d, k, n) => {
    const now = fontOf(d.display);
    const next = otherFont(
      d.display,
      now.kind === "serif" ? ["sans"] : k > 0.6 ? ["serif", "mono"] : ["serif"],
      n,
    );
    return {
      name: "Another voice",
      why: `${next.name} says the same words differently.`,
      next: {
        display: next.id,
        italic: next.italic && next.kind === "serif" && n % 2 === 0,
        weight: next.kind === "sans" ? 650 : 400,
        tracking: next.kind === "mono" ? -0.05 : -0.025,
        casing: "none",
      },
    };
  },
  (d, k) => ({
    name: "Off the grid",
    why: "Step things out of line and let pictures lead.",
    next: {
      shift: Math.max(16, d.shift + 40 * k),
      arrange: d.arrange === "full" ? "split" : "full",
      align: "start",
      rules: "none",
      crop: d.crop === "tall" ? "wide" : "tall",
    },
  }),
  (d, k) => ({
    name: "On the drawing board",
    why: "Show the grid, square the corners and label everything.",
    next: {
      radius: 0,
      controls: "match",
      surface: "line",
      rules: "heavy",
      shift: 0,
      label: "jetbrains-mono",
      texture: k > 0.6 ? "grid" : d.texture,
      amount: 22,
      button: "outline",
    },
  }),
  (d, k) => ({
    name: "Centered and soft",
    why: "Bring everything to the middle and round it off.",
    next: {
      align: "center",
      arrange: "stack",
      radius: d.radius + 18 * k,
      controls: "pill",
      surface: "raised",
      field: "filled",
      motion: "gentle",
    },
  }),
  (d) => ({
    name: "Pictures first",
    why: "Change how images are cut, printed and edged.",
    next: {
      image: d.image === "screen" ? "duotone" : "screen",
      shape: d.shape === "arch" ? "blob" : "arch",
      crop: "tall",
      coverage: "touches",
      surface: "flat",
    },
  }),
];
/** Two or three parts of a starting style, laid over the current design. */
const lends: Record<BasicId, Group[]> = {
  swiss: ["type", "layout", "corners"],
  brutalist: ["corners", "parts", "layout"],
  editorial: ["type", "space", "parts"],
  minimalist: ["space", "color", "parts"],
  retro: ["color", "image", "layout"],
  organic: ["layout", "image", "corners"],
  playful: ["type", "layout", "motion"],
  futuristic: ["color", "texture", "parts"],
};
const borrow: Move[] = styleIds.map((id) => (d, k) => ({
  name: `A little ${styles[id].name.toLowerCase()}`,
  why: styles[id].note,
  next: toward(
    d,
    styles[id].design,
    lends[id].flatMap((g) => groups[g] as readonly Field[]),
    k,
  ),
}));

export const strengths = { subtle: 0.5, clear: 0.75, bold: 1 } as const;
export type Strength = keyof typeof strengths;
export type Direction = { name: string; why: string; changes: Partial<Design> };
/**
 * Three directions: one near, one that changes the structure and one that borrows a style.
 * The same design, round, strength and kept parts always give the same three.
 */
export function directions(
  design: Design,
  round: number,
  strength: Strength,
  kept: readonly Group[] = [],
): Direction[] {
  return [refine, restructure, borrow].flatMap((moves) => {
    // When everything a move does is being kept, try the next one.
    for (let i = 0; i < moves.length; i++) {
      const at = round + i;
      const { name, why, next } = moves[at % moves.length](
        design,
        strengths[strength],
        Math.floor(at / moves.length),
      );
      const made = settle({ ...design, ...cleanPart(next) });
      const safe = {
        ...made,
        ...(kept.includes("color") ? {} : fixContrast(made)),
      };
      const changes = Object.fromEntries(
        Object.entries(changesIn(design, safe)).filter(
          ([f]) =>
            !kept.includes(groupOf(f as Field)) &&
            !slight(f as Field, design, safe),
        ),
      ) as Partial<Design>;
      if (Object.keys(changes).length) return [{ name, why, changes }];
    }
    return [];
  });
}
/** Whether a number moves enough to see. Used to keep tiny differences out of the way. */
export const slight = (field: Field, a: Design, b: Design) => {
  if (!Object.hasOwn(ranges, field)) return false;
  const [low, high] = ranges[field as keyof typeof ranges];
  return (
    Math.abs((a[field] as number) - (b[field] as number)) < (high - low) * 0.02
  );
};

export const isStyle = (v: unknown): v is StyleId =>
  typeof v === "string" && Object.hasOwn(styles, v);
/** Where borrowed values came from, as read from a save or a file. */
export function cleanSources(
  p: Pick<Profile, "origins" | "projects">,
  from: unknown,
  lent: unknown,
): Pick<Profile, "from" | "lent"> {
  const at = (v: unknown, k: string) =>
    typeof v === "object" && v !== null
      ? (v as Record<string, unknown>)[k]
      : undefined;
  const styled = Object.fromEntries(
    fields.flatMap((f) => {
      const id = at(from, f);
      return p.origins[f] === "style" && isStyle(id) ? [[f, id]] : [];
    }),
  );
  const lentBy = Object.fromEntries(
    (Object.keys(p.projects) as Project[]).flatMap((x) => {
      const mine = Object.fromEntries(
        (Object.keys(p.projects[x]!) as Field[]).flatMap((f) => {
          const how = at(at(lent, x), f);
          return how === "style" || how === "tip" || how === "taste"
            ? [[f, how]]
            : [];
        }),
      );
      return Object.keys(mine).length ? [[x, mine]] : [];
    }),
  );
  return {
    ...(Object.keys(styled).length ? { from: styled } : {}),
    ...(Object.keys(lentBy).length ? { lent: lentBy } : {}),
  };
}
