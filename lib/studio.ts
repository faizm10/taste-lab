// Taste Studio's data: one design direction, how each project departs from it, and where
// every value came from. It starts from a Taste and never reads or changes a study.
import type { StyleId } from "./studio-styles";
import type { Layouts } from "./studio-templates";
import { contrast, isHex, mix, readable, toLch } from "./color";
import { accents, colorsFor, tasteFrom, type Reference } from "./reference";
import {
  endsOf,
  sideOf,
  weigh,
  type Colors,
  type Side,
  type Taste,
  type Trait,
  type TraitKey,
} from "./taste";

export type FontKind = "serif" | "sans" | "mono";
export type Font = {
  id: string;
  name: string;
  /** The packaged family, which loads from this site. */
  family: string;
  kind: FontKind;
  italic: boolean;
  weights: [number, number];
};
const font = (
  name: string,
  kind: FontKind,
  weights: [number, number],
  italic = false,
  variable = true,
): Font => ({
  id: name.toLowerCase().replaceAll(" ", "-"),
  name,
  family: variable ? `${name} Variable` : name,
  kind,
  italic,
  weights,
});
/** Every font here has an open license and ships with the site. */
export const fonts: Font[] = [
  font("Anton", "sans", [400, 400], false, false),
  font("Archivo", "sans", [100, 900]),
  font("Bricolage Grotesque", "sans", [200, 800]),
  font("DM Sans", "sans", [100, 900]),
  font("Inter", "sans", [100, 900]),
  font("Manrope", "sans", [200, 800]),
  font("Nunito", "sans", [200, 900], true),
  font("Space Grotesk", "sans", [300, 700]),
  font("Syne", "sans", [400, 800]),
  font("Unbounded", "sans", [200, 900]),
  font("Bodoni Moda", "serif", [500, 500], true, false),
  font("Caprasimo", "serif", [400, 400], false, false),
  font("Cormorant", "serif", [300, 700], true),
  font("Fraunces", "serif", [100, 900], true),
  font("Instrument Serif", "serif", [400, 400], true, false),
  font("Newsreader", "serif", [200, 800], true),
  font("JetBrains Mono", "mono", [100, 800], true),
  font("Space Mono", "mono", [400, 400], false, false),
];
const own = "own:";
/** A font the person already has. Only letters, digits, spaces and hyphens get through. */
export const ownFont = (name: string) =>
  own +
  name
    .replace(/[^\p{L}\p{N} -]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
export function fontOf(id: string): Font {
  const known = fonts.find((f) => f.id === id);
  if (known) return known;
  const name = id.slice(own.length);
  return {
    id,
    name,
    family: name,
    kind: /serif/i.test(name) && !/sans/i.test(name) ? "serif" : "sans",
    italic: true,
    weights: [100, 900],
  };
}
const isFont = (v: unknown): v is string =>
  typeof v === "string" &&
  (fonts.some((f) => f.id === v) ||
    (v.startsWith(own) && v.length > own.length && ownFont(v.slice(4)) === v));
const fallbacks: Record<FontKind, string> = {
  serif: "Georgia, serif",
  sans: "system-ui, sans-serif",
  mono: "ui-monospace, monospace",
};
export const fontList = (id: string) => {
  const { name, family, kind } = fontOf(id);
  return [...new Set([name, family])]
    .map((f) => `"${f}"`)
    .concat(fallbacks[kind])
    .join(", ");
};

/** Smallest, largest and step. */
export const ranges = {
  contrast: [0, 100, 1],
  weight: [100, 900, 10],
  tracking: [-0.08, 0.06, 0.005],
  ratio: [1.12, 1.5, 0.01],
  size: [14, 20, 1],
  leading: [1.3, 1.9, 0.05],
  space: [0.6, 1.6, 0.05],
  measure: [40, 85, 1],
  shift: [0, 64, 4],
  stroke: [1, 6, 1],
  radius: [0, 32, 1],
  amount: [0, 100, 1],
} as const;
export const choices = {
  align: ["start", "center"],
  arrange: ["split", "stack", "full"],
  frame: ["open", "hang", "framed", "panels"],
  lead: ["even", "type", "image"],
  nav: ["bar", "center", "pill", "side"],
  coverage: ["touches", "blocks"],
  casing: ["none", "uppercase", "lowercase"],
  labels: ["none", "uppercase"],
  rules: ["none", "thin", "heavy"],
  controls: ["match", "pill"],
  surface: ["flat", "line", "raised", "hard"],
  button: ["solid", "outline", "plain"],
  field: ["box", "underline", "filled"],
  link: ["underline", "plain", "marker"],
  chart: ["line", "bars", "dots"],
  image: ["photo", "color", "duotone", "screen", "graphic", "none"],
  crop: ["square", "tall", "wide"],
  shape: ["match", "arch", "blob"],
  texture: ["none", "grain", "dots", "lines", "grid", "checks", "glow"],
  motion: ["still", "gentle", "quick", "springy"],
  hover: ["lift", "fill", "underline", "tilt"],
} as const;
type Ranged = keyof typeof ranges;
type Chosen = keyof typeof choices;
export const colorFields = ["paper", "ink", "accent", "support"] as const;
export type ColorField = (typeof colorFields)[number];
export type Design = Record<ColorField | "display" | "text" | "label", string> &
  Record<Ranged, number> & {
    [K in Chosen]: (typeof choices)[K][number];
  } & { italic: boolean };
export type Field = keyof Design;

export const start: Design = {
  paper: "#f5f4f0",
  ink: "#201f1c",
  accent: "#2f5d50",
  support: "#c9a25e",
  contrast: 50,
  coverage: "blocks",
  display: "inter",
  italic: false,
  weight: 600,
  tracking: -0.03,
  ratio: 1.28,
  casing: "none",
  text: "inter",
  size: 16,
  leading: 1.55,
  measure: 62,
  label: "inter",
  labels: "none",
  space: 1,
  align: "start",
  arrange: "split",
  frame: "open",
  lead: "even",
  nav: "bar",
  rules: "thin",
  shift: 0,
  radius: 6,
  controls: "match",
  surface: "line",
  stroke: 1,
  button: "solid",
  field: "box",
  link: "underline",
  chart: "line",
  image: "photo",
  crop: "square",
  shape: "match",
  texture: "none",
  amount: 40,
  motion: "gentle",
  hover: "lift",
};
export const groups = {
  color: ["paper", "ink", "accent", "support", "contrast", "coverage"],
  type: [
    "display",
    "italic",
    "weight",
    "tracking",
    "ratio",
    "casing",
    "text",
    "size",
    "leading",
    "measure",
    "label",
    "labels",
  ],
  space: ["space"],
  layout: ["frame", "lead", "nav", "arrange", "align", "rules", "shift"],
  corners: ["radius", "controls", "surface", "stroke"],
  parts: ["button", "field", "link", "chart"],
  image: ["image", "crop", "shape"],
  texture: ["texture", "amount"],
  motion: ["motion", "hover"],
} as const satisfies Record<string, readonly Field[]>;
export type Group = keyof typeof groups;
export const groupNames = Object.keys(groups) as Group[];
export const fields = Object.keys(start) as Field[];
export const groupOf = (field: Field) =>
  groupNames.find((g) => (groups[g] as readonly Field[]).includes(field))!;

export const projects = [
  "landing",
  "portfolio",
  "shop",
  "editorial",
  "dashboard",
  "mobile",
  "experimental",
] as const;
export type Project = (typeof projects)[number];
export const projectNames: Record<Project, string> = {
  landing: "Product sites",
  portfolio: "Portfolios",
  shop: "Shops",
  editorial: "Editorial",
  dashboard: "Dashboards",
  mobile: "Mobile apps",
  experimental: "Experiments",
};
/**
 * Whether a value was chosen here, came from the imported taste, or from the style this
 * began with. None of them means undecided.
 */
export type Origin = "set" | "taste" | "style";
export const isOrigin = (v: unknown): v is Origin =>
  v === "set" || v === "taste" || v === "style";
export type Origins = Partial<Record<Field, Origin>>;
/** How a value got into one kind of project, when it wasn’t set there by hand. */
export type Lent = "style" | "tip";
export type LentBy = Partial<Record<Project, Partial<Record<Field, Lent>>>>;

export const takes = ["color", "type", "layout", "imagery", "mood"] as const;
export type Take = (typeof takes)[number];
export type BoardItem = Reference & { take: Take[]; note: string };
export const boardLimit = 24;

export type Brief = { name: string; headline: string; line: string };
export type Profile = {
  version: 1;
  id: string;
  name: string;
  created: number;
  updated: number;
  /** Counts saves, so two tabs never overwrite each other. */
  rev: number;
  design: Design;
  origins: Origins;
  projects: Partial<Record<Project, Partial<Design>>>;
  /** What Simple Mode knew when this began. Its references live on the board. */
  taste: Taste | null;
  board: BoardItem[];
  brief: Brief;
  /** Recognizes the same result when it is opened from Simple Mode twice. */
  source?: string;
  /** Sample layouts the person kept, by kind of project. */
  layouts?: Layouts;
  /** Which style each value with the origin “style” came from. */
  from?: Partial<Record<Field, StyleId>>;
  /** Values in a project that a style or a suggestion put there. */
  lent?: LentBy;
};
/** Empty means each page keeps its own words. */
export const startBrief: Brief = { name: "", headline: "", line: "" };
/** Every page once showed these. Saved profiles that never changed them get each page’s own. */
const oldBrief: Brief = {
  name: "Marrow",
  headline: "Prints for quiet walls",
  line: "Photographs and drawings, printed to order in a small workshop.",
};
export const briefLimits = { name: 24, headline: 60, line: 140 } as const;
export function cleanBrief(value: unknown): Brief {
  const v = (typeof value === "object" && value ? value : {}) as Partial<Brief>;
  const one = (key: keyof Brief) => {
    const text =
      typeof v[key] === "string"
        ? v[key].replace(/\s+/g, " ").trim().slice(0, briefLimits[key])
        : "";
    return text === oldBrief[key] ? "" : text;
  };
  return { name: one("name"), headline: one("headline"), line: one("line") };
}
/** Fills in values that didn’t exist when a design was saved. */
export function complete(value: unknown): Design {
  const part = cleanPart(value);
  return settle({ ...start, label: part.text ?? start.label, ...part });
}

/** Keeps every value that is valid. Anything else is left out. */
export function cleanPart(value: unknown): Partial<Design> {
  if (typeof value !== "object" || value === null) return {};
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    if ((colorFields as readonly string[]).includes(key)) {
      if (isHex(v)) out[key] = v;
    } else if (key === "display" || key === "text" || key === "label") {
      if (isFont(v)) out[key] = v;
    } else if (key === "italic") {
      if (typeof v === "boolean") out[key] = v;
    } else if (Object.hasOwn(ranges, key)) {
      const [low, high, step] = ranges[key as Ranged];
      if (typeof v === "number" && Number.isFinite(v))
        out[key] = Number(
          (Math.round(Math.min(high, Math.max(low, v)) / step) * step).toFixed(
            3,
          ),
        );
    } else if (Object.hasOwn(choices, key))
      if ((choices[key as Chosen] as readonly unknown[]).includes(v))
        out[key] = v;
  }
  return out as Partial<Design>;
}
/** A weight or italic the font can’t show would make the preview differ from the file. */
export function settle(design: Design): Design {
  const { weights, italic } = fontOf(design.display);
  return {
    ...design,
    weight: Math.min(weights[1], Math.max(weights[0], design.weight)),
    italic: design.italic && italic,
  };
}
export const designFor = (
  p: Pick<Profile, "design" | "projects">,
  project?: Project,
) => settle({ ...p.design, ...(project && p.projects[project]) });

/** Changes the general direction, or only one kind of project. */
export function edit(
  p: Profile,
  patch: Partial<Design>,
  project?: Project,
  origin: Origin | "tip" = "set",
  style?: StyleId,
): Profile {
  const next = cleanPart(patch);
  if (!project) {
    const from = { ...p.from };
    for (const k of Object.keys(next) as Field[])
      if (origin === "style" && style) from[k] = style;
      else delete from[k];
    return {
      ...p,
      ...(p.from || Object.keys(from).length ? { from } : {}),
      design: { ...p.design, ...next },
      origins: {
        ...p.origins,
        ...Object.fromEntries(Object.keys(next).map((k) => [k, origin])),
      },
    };
  }
  // A value equal to the general direction isn't a departure from it.
  const own = Object.fromEntries(
    Object.entries({ ...p.projects[project], ...next }).filter(
      ([k, v]) => v !== p.design[k as Field],
    ),
  );
  const lent = { ...p.lent?.[project] };
  for (const k of Object.keys(next) as Field[])
    if (origin === "style" || origin === "tip") lent[k] = origin;
    else delete lent[k];
  return withOwn(p, project, own, lent);
}
/** Puts back one project’s values, and forgets where any that left came from. */
function withOwn(
  p: Profile,
  project: Project,
  own: Partial<Design>,
  lent: Partial<Record<Field, Lent>> = {},
): Profile {
  const { [project]: _, ...rest } = p.projects;
  const { [project]: __, ...others } = p.lent ?? {};
  const mine = Object.fromEntries(
    Object.entries(lent).filter(([k]) => k in own),
  );
  const all = Object.keys(mine).length
    ? { ...others, [project]: mine }
    : others;
  return {
    ...p,
    projects: Object.keys(own).length ? { ...rest, [project]: own } : rest,
    ...(p.lent || Object.keys(all).length ? { lent: all } : {}),
  };
}
/** Lets a project follow the general direction again. */
export function follow(
  p: Profile,
  project: Project,
  list: readonly Field[] = fields,
): Profile {
  const own = { ...p.projects[project] };
  for (const field of list) delete own[field];
  return withOwn(p, project, own, p.lent?.[project]);
}

/** Puts values back to what the taste says, or to where everyone starts. */
export function reset(p: Profile, list: readonly Field[]): Profile {
  const from = p.taste
    ? designFrom(p.taste, p.board)
    : { design: start, origins: {} as Origins };
  const design = { ...p.design };
  const origins = { ...p.origins };
  const styled = { ...p.from };
  for (const field of list) {
    delete styled[field];
    (design as Record<Field, unknown>)[field] = from.design[field];
    if (from.origins[field]) origins[field] = from.origins[field];
    else delete origins[field];
  }
  return {
    ...p,
    design: settle(design),
    origins,
    ...(p.from ? { from: styled } : {}),
  };
}
/** Only what a patch would really change. */
export const changesIn = (d: Design, patch: Partial<Design>) =>
  Object.fromEntries(
    Object.entries(patch).filter(([k, v]) => v !== d[k as Field]),
  ) as Partial<Design>;
export const copyOf = (p: Profile, now = Date.now()): Profile => ({
  ...p,
  id: crypto.randomUUID(),
  name: cleanName(`${p.name.slice(0, 43)} copy`),
  created: now,
  updated: now,
  rev: 0,
  // Opening the same result again should still find the original.
  source: undefined,
});

/** Which side of a trait a design shows. Undefined when it sits in between. */
export function shows(key: TraitKey, d: Design): Side | undefined {
  const paper = toLch(d.paper);
  const accent = toLch(d.accent);
  switch (key) {
    case "light":
      return paper.L < 0.58 ? 1 : paper.L > 0.65 ? 0 : undefined;
    case "color":
      return paper.C > 0.1
        ? 1
        : Math.max(paper.C, accent.C) < 0.06
          ? 0
          : undefined;
    case "hue":
      return accent.C < 0.03 ? undefined : Math.cos(accent.h - 0.9) > 0 ? 1 : 0;
    case "type": {
      const { kind } = fontOf(d.display);
      return kind === "serif" && d.italic
        ? 1
        : kind === "sans" && d.weight >= 600
          ? 0
          : undefined;
    }
    case "layout":
      return d.align === "center" ? 1 : 0;
    case "space":
      return d.space > 1 ? 0 : d.space < 1 ? 1 : undefined;
    case "image":
      return d.image === "none" ? undefined : d.image === "graphic" ? 1 : 0;
  }
}
const governs: Record<TraitKey, Field[]> = {
  light: ["paper"],
  color: ["paper", "accent"],
  hue: ["accent"],
  type: ["display", "italic", "weight"],
  layout: ["align"],
  space: ["space"],
  image: ["image"],
};
/**
 * The traits after any changes made by hand. A changed one becomes a direct answer, and
 * goes away when the exact value says more than either end could.
 */
export function traitsOf(p: Profile): Trait[] {
  const d = designFor(p);
  return (p.taste?.traits ?? []).flatMap((trait) => {
    if (!governs[trait.key].some((f) => p.origins[f] === "set")) return [trait];
    const side = shows(trait.key, d);
    return side === undefined
      ? []
      : [weigh(trait.key, side, trait.side ?? undefined, trait.detail)];
  });
}

/** The strongest color that stands apart from the background, then one unlike it. */
function pickAccents(colors: string[], [paper, ink]: Colors) {
  const far = (a: string, b: string) => {
    const [x, y] = [toLch(a), toLch(b)];
    return Math.hypot(
      x.L - y.L,
      x.C * Math.cos(x.h) - y.C * Math.cos(y.h),
      x.C * Math.sin(x.h) - y.C * Math.sin(y.h),
    );
  };
  const ranked = colors
    .filter((c) => toLch(c).C > 0.05 && far(c, paper) > 0.18)
    .sort(
      (a, b) =>
        toLch(b).C * Math.min(0.5, far(b, paper)) -
        toLch(a).C * Math.min(0.5, far(a, paper)),
    );
  const accent = ranked[0] ?? ink;
  const support =
    ranked.find((c) => far(c, accent) > 0.16) ?? mix(accent, paper, 0.55);
  return { accent, support };
}
/** A first design from a taste. Only traits with a side count as coming from it. */
export function designFrom(taste: Taste, board: Reference[] = []) {
  const design: Design = { ...start };
  const origins: Origins = {};
  const put = (part: Partial<Design>) => {
    Object.assign(design, part);
    for (const key of Object.keys(part)) origins[key as Field] = "taste";
  };
  const side = (key: TraitKey) => sideOf(taste.traits, key);
  const light = side("light");
  const pair = taste.pairs.find((x) => x.light === (light ?? 0))?.colors;
  if (pair) {
    const colors = { paper: pair[0], ink: readable(pair[1], pair[0]) };
    if (light === null) Object.assign(design, colors);
    else put(colors);
    put(pickAccents(taste.colors, [design.paper, design.ink]));
  }
  const type = side("type");
  if (type === 1)
    put({ display: "bodoni-moda", italic: true, weight: 500, tracking: -0.03 });
  if (type === 0)
    put({ display: "archivo", italic: false, weight: 700, tracking: -0.045 });
  const space = side("space");
  if (space !== null) put({ space: space ? 0.75 : 1.25 });
  const layout = side("layout");
  if (layout !== null)
    put(
      layout
        ? { align: "center", arrange: "stack" }
        : { align: "start", arrange: "split" },
    );
  const image = side("image");
  if (image !== null) put({ image: image ? "graphic" : "photo" });
  // Sites can also show their fonts and corners, which no trait covers.
  const styles = board.flatMap((r) => (r.site?.style ? [r.site.style] : []));
  const most = <T extends string>(list: T[]) => {
    const top = [...new Set(list)]
      .map((v) => [v, list.filter((x) => x === v).length] as const)
      .sort((a, b) => b[1] - a[1])[0];
    return top && top[1] > list.length / 2 ? top[0] : undefined;
  };
  const known = (names: (string | undefined)[], wanted?: FontKind) =>
    names.flatMap((n) => {
      const found = fonts.find(
        (f) =>
          n?.toLowerCase().replace(/ (variable|vf|var)$/, "") ===
          f.name.toLowerCase(),
      );
      return found && (!wanted || found.kind === wanted) ? [found.id] : [];
    });
  const heading = known(
    styles.map((s) => s.heading?.name),
    type === null ? undefined : type ? "serif" : "sans",
  )[0];
  if (heading) put({ display: heading });
  const text = known(styles.map((s) => s.body?.name))[0];
  if (text) put({ text, label: text });
  const corners = most(styles.flatMap((s) => (s.corners ? [s.corners] : [])));
  if (corners)
    put({
      radius: { square: 0, soft: 8, pill: 12 }[corners],
      controls: corners === "pill" ? "pill" : "match",
    });
  return { design: settle(design), origins };
}

/** Adds what the board shows to an earlier taste. Direct answers always stay. */
export function mergeTaste(old: Taste | null, board: Taste): Taste {
  if (!old) return board;
  const traits = old.traits.map((t) => {
    const seen = board.traits.find((x) => x.key === t.key);
    return t.side === null && t.detail !== "it depends" && seen?.side != null
      ? seen
      : t;
  });
  const missing = board.traits.filter(
    (t) => !old.traits.some((x) => x.key === t.key),
  );
  const light = sideOf(traits, "light");
  const pairs = [...board.pairs, ...old.pairs].filter(
    (x) => light === null || x.light === light,
  );
  return {
    ...old,
    traits: [...traits, ...missing],
    colors: [...new Set([...board.colors, ...old.colors])].slice(0, 8),
    pairs: pairs.length ? pairs : old.pairs,
  };
}
/** Follows the board wherever nothing was chosen by hand. */
export function matchBoard(p: Profile): Profile {
  const taste = {
    ...mergeTaste(p.taste, tasteFrom(p.board, {})),
    references: [],
  };
  const { design, origins } = designFrom(taste, p.board);
  const next = {
    ...p,
    taste,
    design: { ...p.design },
    origins: { ...p.origins },
    ...(p.from ? { from: { ...p.from } } : {}),
  };
  for (const field of fields)
    if (p.origins[field] !== "set") {
      (next.design as Record<Field, unknown>)[field] = design[field];
      delete next.from?.[field];
      if (origins[field]) next.origins[field] = origins[field];
      else delete next.origins[field];
    }
  return { ...next, design: settle(next.design) };
}
/** Previews need a background and text color. This makes them from loose colors. */
export function pairsFrom(colors: string[], traits: Trait[]): Taste["pairs"] {
  const found = accents(
    colors.map((hex, i) => ({
      id: String(i),
      measured: { palette: [{ hex, share: 1 }], light: 0, vivid: null },
    })),
  );
  const light = sideOf(traits, "light");
  const loud = sideOf(traits, "color") === 1;
  return (light === null ? ([0, 1] as Side[]) : [light]).map((side) => ({
    light: side,
    colors: colorsFor(found[0], !!side, loud),
  }));
}

export function newProfile(
  name: string,
  taste: Taste | null = null,
  board: BoardItem[] = [],
  now = Date.now(),
): Profile {
  const made = taste
    ? designFrom(taste, board)
    : { design: start, origins: {} };
  return {
    version: 1,
    id: crypto.randomUUID(),
    name: cleanName(name),
    created: now,
    updated: now,
    rev: 0,
    ...made,
    projects: {},
    taste: taste && { ...taste, references: [] },
    board,
    brief: startBrief,
    ...(taste
      ? {
          source: JSON.stringify([
            taste.traits,
            taste.colors,
            board.map((r) => r.id),
          ]),
        }
      : {}),
  };
}
export const cleanName = (name: string) =>
  name
    .replace(/[^\p{L}\p{N} .,&’'–-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 48) || "Untitled";

// ---- Tokens. The previews and tokens.css both come from here.

/** Colors worked out from the four chosen ones. */
export function palette(d: Design) {
  const c = d.contrast / 100;
  const dark = toLch(d.paper).L < 0.5;
  const surface = mix(d.paper, d.ink, (dark ? 0.05 : 0.025) + c * 0.05);
  // Softer than the main text, but readable on both backgrounds, or at least on the page.
  const soft = mix(d.ink, d.paper, 0.42 - c * 0.3);
  const both = readable(soft, surface);
  return {
    paper: d.paper,
    surface,
    ink: d.ink,
    muted: contrast(both, d.paper) >= 4.5 ? both : readable(soft, d.paper),
    line: mix(d.paper, d.ink, 0.08 + c * 0.24),
    accent: d.accent,
    "on-accent": legible(d.accent, [d.paper, d.ink, "#ffffff", "#000000"]),
    support: d.support,
    "on-support": legible(d.support, [d.ink, d.paper, "#ffffff", "#000000"]),
    ...block(d, dark, c),
  };
}
const legible = (on: string, options: string[]) =>
  options.find((x) => contrast(x, on) >= 4.5) ??
  [...options].sort((a, b) => contrast(b, on) - contrast(a, on))[0];
/** Whole sections in color, either the accent or a quiet step from the background. */
function block(d: Design, dark: boolean, c: number) {
  const fill =
    d.coverage === "blocks"
      ? d.accent
      : mix(d.paper, d.ink, (dark ? 0.09 : 0.06) + c * 0.06);
  return {
    block: fill,
    "on-block": legible(fill, [d.ink, d.paper, "#ffffff", "#000000"]),
  };
}
export const typeSteps = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl"];
const spaceSteps = [4, 8, 12, 16, 24, 40, 64, 104];
const round = (v: number) => Number(v.toFixed(2));
export const typeSize = (d: Design, i: number) =>
  // The two small sizes stay legible at any scale.
  round(
    i < 2
      ? Math.max(11, d.size * [0.75, 0.875][i])
      : d.size * d.ratio ** (i - 2),
  );
export const spaceSize = (d: Design, i: number) =>
  Math.max(2, Math.round(spaceSteps[i] * d.space));
/** Headings tighten as they grow, so one line height would never fit them all. */
export const displayLeading = (d: Design) =>
  round(Math.max(0.98, 1.22 - (d.ratio - 1.12) * 0.5));
const alpha = (hex: string, a: number) =>
  hex +
  Math.round(a * 255)
    .toString(16)
    .padStart(2, "0");
export function texture(d: Design) {
  const a = d.amount / 100;
  const dot = alpha(d.ink, 0.05 + a * 0.3);
  switch (d.texture) {
    case "none":
      return "none";
    case "dots":
      return `radial-gradient(${dot} 1px, transparent 1.2px) 0 0 / 14px 14px`;
    case "lines":
      // A gradient this thin disappears when the page is shown smaller.
      return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><path d='M0 .5h22' stroke='${dot}'/></svg>`)}")`;
    case "grid":
      return `linear-gradient(${dot} 1px, transparent 1px) 0 0 / 40px 40px, linear-gradient(90deg, ${dot} 1px, transparent 1px) 0 0 / 40px 40px`;
    case "checks": {
      const tint = alpha(d.accent, 0.04 + a * 0.26);
      return `repeating-conic-gradient(${tint} 0 25%, transparent 0 50%) 0 0 / 48px 48px`;
    }
    case "glow":
      return `radial-gradient(60% 520px at 82% 0, ${alpha(d.accent, 0.12 + a * 0.6)}, transparent), radial-gradient(50% 460px at 0 380px, ${alpha(d.support, 0.08 + a * 0.45)}, transparent)`;
    case "grain": {
      const [r, g, b] = [1, 3, 5].map((i) =>
        round(parseInt(d.ink.slice(i, i + 2), 16) / 255),
      );
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 ${round(0.12 + a * 0.75)} -.18'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>`;
      return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    }
  }
}
/** What a main button looks like under the pointer. */
function hoverTokens(d: Design, c: ReturnType<typeof palette>) {
  const solid = d.button === "solid";
  const fills = d.hover === "fill";
  return {
    "--button-hover-fill": fills
      ? solid
        ? c.ink
        : c.accent
      : solid
        ? c.accent
        : "transparent",
    "--button-hover-text": fills
      ? solid
        ? c.paper
        : c["on-accent"]
      : solid
        ? c["on-accent"]
        : c.ink,
    "--button-hover-move": {
      lift: "0 -2px",
      fill: "0",
      underline: "0",
      tilt: "0",
    }[d.hover],
    "--button-hover-turn": d.hover === "tilt" ? "-2deg" : "0deg",
    "--button-hover-line":
      d.hover === "underline"
        ? `inset 0 -4px ${solid ? c["on-accent"] : c.accent}`
        : "none",
  };
}
/** Large sizes shrink on a phone, so a long word still fits. */
export const phoneSize = (d: Design, i: number) =>
  Math.min(typeSize(d, i), [99, 99, 99, 26, 28, 32, 40, 50][i]);
const imageShapes: Record<Design["shape"], string | undefined> = {
  match: undefined,
  arch: "999px 999px 0 0",
  blob: "58% 42% 38% 62% / 48% 56% 44% 52%",
};
const imageRatios = { square: "1", tall: "4 / 5", wide: "3 / 2" };
export const moves: Record<Design["motion"], [number, number[]]> = {
  still: [0, [0, 0, 1, 1]],
  gentle: [360, [0.2, 0.7, 0.2, 1]],
  quick: [140, [0.3, 0, 0.2, 1]],
  springy: [420, [0.3, 1.6, 0.5, 1]],
};
export function tokens(d: Design): Record<string, string> {
  const px = (v: number) => `${v}px`;
  const c = palette(d);
  const { ink } = c;
  const stroke = px(d.stroke);
  const [duration, ease] = moves[d.motion];
  return {
    ...Object.fromEntries(
      Object.entries(palette(d)).map(([k, v]) => [`--color-${k}`, v]),
    ),
    "--font-display": fontList(d.display),
    "--font-display-weight": String(d.weight),
    "--font-display-style": d.italic ? "italic" : "normal",
    "--font-display-case": d.casing,
    "--font-text": fontList(d.text),
    "--font-label": fontList(d.label),
    "--font-label-case": d.labels,
    "--font-label-tracking": d.labels === "uppercase" ? "0.05em" : "0em",
    ...Object.fromEntries(
      typeSteps.map((s, i) => [`--text-${s}`, px(typeSize(d, i))]),
    ),
    "--leading-text": String(d.leading),
    "--leading-display": String(displayLeading(d)),
    "--tracking-display": `${d.tracking}em`,
    "--measure": `${d.measure}ch`,
    ...Object.fromEntries(
      spaceSteps.map((_, i) => [`--space-${i + 1}`, px(spaceSize(d, i))]),
    ),
    "--radius-sm": px(Math.round(d.radius / 2)),
    "--radius-md": px(d.radius),
    "--radius-lg": px(Math.round(d.radius * 1.75)),
    "--radius-control": d.controls === "pill" ? "999px" : px(d.radius),
    "--radius-image": imageShapes[d.shape] ?? px(d.radius),
    "--image-ratio": imageRatios[d.crop],
    "--border-width":
      d.surface === "line" || d.surface === "hard" ? stroke : "0px",
    "--border-color": d.surface === "hard" ? ink : c.line,
    "--rule-width": { none: "0px", thin: "1px", heavy: "3px" }[d.rules],
    "--rule-color": d.rules === "heavy" ? ink : c.line,
    "--shift": px(d.shift),
    "--shadow":
      d.surface === "raised"
        ? `0 1px 2px ${alpha(ink, 0.1)}, 0 10px 28px ${alpha(ink, 0.12)}`
        : d.surface === "hard"
          ? `${px(3 + d.stroke)} ${px(3 + d.stroke)} 0 ${ink}`
          : "none",
    "--button-fill": d.button === "solid" ? c.accent : "transparent",
    "--button-text": d.button === "solid" ? c["on-accent"] : ink,
    "--button-border":
      d.button === "outline"
        ? `${px(Math.max(1, d.stroke))} solid ${ink}`
        : d.button === "solid"
          ? `${px(d.surface === "hard" ? d.stroke : 1)} solid ${d.surface === "hard" ? ink : c.accent}`
          : "0px solid transparent",
    "--button-line": d.button === "plain" ? "underline" : "none",
    ...hoverTokens(d, c),
    "--focus-ring": `2px solid ${contrast(c.accent, c.paper) >= 3 ? c.accent : ink}`,
    "--field-fill":
      d.field === "filled"
        ? c.surface
        : d.field === "box"
          ? c.paper
          : "transparent",
    "--field-border": d.field === "filled" ? "0px" : stroke,
    "--field-sides": d.field === "box" ? stroke : "0px",
    "--field-radius":
      d.field === "underline"
        ? "0px"
        : d.controls === "pill"
          ? "999px"
          : px(d.radius),
    "--link-line": d.link === "underline" ? "underline" : "none",
    "--link-mark":
      d.link === "marker"
        ? `linear-gradient(transparent 62%, ${alpha(d.accent, 0.42)} 62%)`
        : "none",
    "--duration": `${duration}ms`,
    "--ease": `cubic-bezier(${ease.join(", ")})`,
    "--texture": texture(d),
  };
}

/** Pairs a reader has to be able to see, with the ratio WCAG 2 AA asks for. */
export function checks(d: Design) {
  const c = palette(d);
  return [
    { name: "Text on background", ratio: contrast(c.ink, c.paper), needs: 4.5 },
    {
      name: "Label on accent",
      ratio: contrast(c["on-accent"], c.accent),
      needs: 4.5,
    },
    {
      name: "Accent on background",
      ratio: contrast(c.accent, c.paper),
      needs: 3,
    },
  ].map((x) => ({ ...x, ok: x.ratio >= x.needs }));
}
/** The least change to text and accent that passes every check. */
export const fixContrast = (d: Design): Partial<Design> => ({
  ink: readable(d.ink, d.paper),
  accent: readable(d.accent, d.paper, 3),
});

// ---- Words, for the interface and TASTE.md.

export const words = {
  coverage: { touches: "small touches", blocks: "whole sections" },
  casing: { none: "as written", uppercase: "capitals", lowercase: "lowercase" },
  labels: { none: "as written", uppercase: "capitals" },
  align: { start: "to one side", center: "centered" },
  arrange: {
    split: "side by side",
    stack: "stacked",
    full: "image across the page",
  },
  frame: {
    open: "open page",
    hang: "hung from a column",
    framed: "boxed in lines",
    panels: "separate panels",
  },
  lead: { even: "both", type: "words", image: "picture" },
  nav: {
    bar: "bar",
    center: "centered",
    pill: "floating",
    side: "down the side",
  },
  rules: { none: "none", thin: "thin", heavy: "heavy" },
  controls: { match: "same as corners", pill: "pill-shaped" },
  surface: {
    flat: "flat",
    line: "outlined",
    raised: "soft shadow",
    hard: "hard shadow",
  },
  button: { solid: "filled", outline: "outlined", plain: "underlined text" },
  field: { box: "boxed", underline: "underlined", filled: "filled" },
  link: { underline: "underlined", plain: "plain", marker: "highlighted" },
  chart: { line: "lines", bars: "solid bars", dots: "dots" },
  image: {
    photo: "one-color photographs",
    color: "full-color pictures",
    duotone: "two-color photographs",
    screen: "photographs printed in dots",
    graphic: "graphic shapes",
    none: "type only",
  },
  crop: { square: "square", tall: "tall", wide: "wide" },
  shape: { match: "same as corners", arch: "arched", blob: "soft, uneven" },
  texture: {
    none: "none",
    grain: "grain",
    dots: "dots",
    lines: "ruled lines",
    grid: "graph paper",
    checks: "checks",
    glow: "soft glow",
  },
  motion: {
    still: "none",
    gentle: "slow and smooth",
    quick: "short and direct",
    springy: "with a small bounce",
  },
  hover: {
    lift: "lifts",
    fill: "fills with color",
    underline: "draws a line",
    tilt: "tilts",
  },
} as const;
/** Longer wording for the file, where there is no picture to explain it. */
export const frames: Record<Design["frame"], string> = {
  open: "open, sections run into each other on one background",
  hang: "hung from a column. Labels sit in a narrow column on the left and everything else starts at the same line to its right",
  framed:
    "boxed. Sections and cells share ruled borders with no gaps, like a printed form",
  panels:
    "separate panels. Each section is its own rounded block with a gap around it",
};
export const leads: Record<Design["lead"], string> = {
  even: "words and picture share it",
  type: "the headline takes most of it, very large. Any picture comes after",
  image: "one large picture takes most of it, with modest words beside it",
};
export const navs: Record<Design["nav"], string> = {
  bar: "one plain bar across the top",
  center: "name centered, links on a line below it",
  pill: "a small floating bar, no wider than its links",
  side: "a narrow column down the left side. On a phone it becomes a bar",
};
export const charts: Record<Design["chart"], string> = {
  line: "thin lines with a faint fill",
  bars: "solid bars, no gaps wider than the bars",
  dots: "columns of dots, one dot for each unit",
};
export const hovers: Record<Design["hover"], string> = {
  lift: "rises 2px, presses down 1px",
  fill: "swaps fill and text color at once",
  underline: "a thick line draws in underneath, nothing moves",
  tilt: "leans about 2 degrees and grows slightly",
};
const between = (v: number, names: string[], stops: number[]) =>
  names[stops.filter((s) => v > s).length];
export const spaceWord = (v: number) =>
  between(
    v,
    ["tight", "snug", "even", "generous", "very open"],
    [0.75, 0.95, 1.05, 1.3],
  );
export const signed = (v: number) => String(v).replace("-", "−");
export const lineOf: Record<
  Group,
  (d: Design, has: (f: Field) => boolean) => string[]
> = {
  color: (d, has) =>
    [
      has("paper") && `Background: ${d.paper}`,
      has("ink") && `Text: ${d.ink}`,
      has("accent") && `Accent: ${d.accent}, for actions and emphasis`,
      has("support") && `Second accent: ${d.support}, used sparingly`,
      has("contrast") &&
        `Contrast between text, lines and surfaces: ${between(d.contrast, ["soft", "moderate", "strong"], [33, 66])}`,
      has("coverage") &&
        (d.coverage === "blocks"
          ? "Accent use: fills whole sections as well as buttons"
          : "Accent use: buttons and small touches only, never whole sections"),
    ].filter((x) => x !== false),
  type: (d, has) => {
    const weight = d.italic
      ? `italic, weight ${d.weight}`
      : `weight ${d.weight}`;
    const heading = [
      (has("display") || has("italic")) && fontOf(d.display).name,
      (has("weight") || has("italic") || has("display")) && weight,
      has("tracking") && `letter spacing ${signed(d.tracking)}em`,
      has("ratio") && `each size ${d.ratio}× the last`,
      has("casing") &&
        d.casing !== "none" &&
        (d.casing === "uppercase" ? "all capitals" : "all lowercase"),
    ].filter(Boolean);
    const text = [
      has("text") && fontOf(d.text).name,
      has("size") && `${d.size}px`,
      has("leading") && `line height ${d.leading}`,
      has("measure") && `lines up to ${d.measure} characters`,
    ].filter(Boolean);
    return [
      ...(heading.length ? [`Headings: ${heading.join(", ")}`] : []),
      ...(text.length ? [`Text: ${text.join(", ")}`] : []),
      ...(has("label")
        ? [`Labels, navigation and data: ${fontOf(d.label).name}`]
        : []),
      ...(has("labels") && d.labels === "uppercase"
        ? ["Label case: capitals"]
        : []),
    ];
  },
  space: (d) => [`Spacing: ${spaceWord(d.space)}, ${d.space}× a 4px base`],
  layout: (d, has) =>
    [
      has("frame") && `Page frame: ${frames[d.frame]}`,
      has("lead") && `First screen: ${leads[d.lead]}`,
      has("nav") && `Navigation: ${navs[d.nav]}`,
      has("align") && `Heading position: ${words.align[d.align]}`,
      has("arrange") && `Main image and text: ${words.arrange[d.arrange]}`,
      has("rules") &&
        `Dividing lines: ${d.rules === "none" ? "none, separate with space" : d.rules === "thin" ? "thin, between sections and rows" : "heavy, in the text color"}`,
      has("shift") &&
        `Grid: ${d.shift ? `step alternate items ${d.shift}px off the line` : "keep items on the line"}`,
    ].filter((x) => x !== false),
  corners: (d, has) =>
    [
      (has("radius") || has("controls")) &&
        `Corners: ${d.radius ? `${d.radius}px` : "square"}${d.controls === "pill" ? ", with pill-shaped buttons" : ""}`,
      has("surface") && `Surfaces: ${words.surface[d.surface]}`,
      has("stroke") &&
        (d.surface === "line" || d.surface === "hard") &&
        `Borders: ${d.stroke}px`,
    ].filter((x) => x !== false),
  parts: (d, has) =>
    [
      has("button") && `Main buttons: ${words.button[d.button]}`,
      has("field") && `Form fields: ${words.field[d.field]}`,
      has("link") && `Links in text: ${words.link[d.link]}`,
      has("chart") && `Charts: ${charts[d.chart]}`,
    ].filter((x) => x !== false),
  image: (d, has) =>
    [
      has("image") && `Imagery: ${words.image[d.image]}`,
      d.image !== "none" && has("crop") && `Image crop: ${words.crop[d.crop]}`,
      d.image !== "none" &&
        has("shape") &&
        d.shape !== "match" &&
        `Image edges: ${words.shape[d.shape]}`,
    ].filter((x) => x !== false),
  texture: (d) => [
    d.texture === "none"
      ? "Texture: none"
      : `Texture: ${between(d.amount, ["faint", "light", "heavy"], [33, 66])} ${words.texture[d.texture]}`,
  ],
  motion: (d, has) =>
    [
      has("motion") &&
        `Motion: ${words.motion[d.motion]}${d.motion === "still" ? "" : `, ${moves[d.motion][0]}ms`}. Respect reduced motion.`,
      has("hover") && `Hover and press: ${hovers[d.hover]}`,
    ].filter((x) => x !== false),
};
/** One line for each part of the design that includes any of these fields. */
export const describe = (d: Design, list: Field[]) =>
  groupNames.flatMap((g) => {
    const mine = list.filter((f) => groupOf(f) === g);
    return mine.length ? lineOf[g](d, (f) => mine.includes(f)) : [];
  });
export const traitLine = ({ key, side }: Trait) => endsOf(key)[side ?? 0];

export const changedGroups = (changes: Partial<Design>) =>
  groupNames.filter((g) =>
    Object.keys(changes).some((k) => groupOf(k as Field) === g),
  );
export const only = (changes: Partial<Design>, list: readonly Field[]) =>
  Object.fromEntries(
    Object.entries(changes).filter(([k]) => list.includes(k as Field)),
  ) as Partial<Design>;
/** One value in words, for comparing two designs. */
export function valueOf(field: Field, d: Design) {
  const v = d[field];
  if (field === "display" || field === "text" || field === "label")
    return fontOf(v as string).name;
  if (field === "italic") return v ? "italic" : "upright";
  if (Object.hasOwn(words, field))
    return (words[field as keyof typeof words] as Record<string, string>)[
      v as string
    ];
  const unit: Partial<Record<Field, string>> = {
    tracking: "em",
    ratio: "×",
    size: "px",
    space: "×",
    shift: "px",
    radius: "px",
    stroke: "px",
    amount: "%",
  };
  return signed(v as number) + (unit[field] ?? "");
}
export const fieldNames: Record<Field, string> = {
  paper: "background",
  ink: "text color",
  accent: "accent",
  support: "second accent",
  contrast: "contrast",
  coverage: "accent use",
  display: "heading font",
  italic: "heading style",
  weight: "weight",
  tracking: "letter spacing",
  ratio: "size steps",
  casing: "heading case",
  text: "text font",
  size: "text size",
  leading: "line height",
  measure: "line length",
  label: "label font",
  labels: "label case",
  space: "spacing",
  align: "headings",
  arrange: "image and text",
  rules: "dividing lines",
  shift: "off the grid",
  frame: "page frame",
  lead: "what leads",
  nav: "navigation",
  radius: "corner radius",
  controls: "button corners",
  surface: "surfaces",
  stroke: "border",
  button: "main buttons",
  field: "form fields",
  link: "links",
  chart: "charts",
  image: "pictures",
  crop: "picture crop",
  shape: "picture edges",
  texture: "texture",
  amount: "texture amount",
  motion: "motion",
  hover: "hover",
};
