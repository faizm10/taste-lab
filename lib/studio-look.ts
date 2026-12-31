// The look of someone's own sites and images, tried on the way a style is. It only covers
// what the references show, and never a value set by hand.
import { contrast, fromLch, readable, toLch } from "./color";
import { tasteFrom } from "./reference";
import {
  changedGroups,
  changesIn,
  designFor,
  designFrom,
  edit,
  fixContrast,
  gives,
  groups,
  only,
  settle,
  type BoardItem,
  type Design,
  type Field,
  type Group,
  type Profile,
  type Project,
  type Take,
} from "./studio";
import { toward } from "./studio-styles";
import { sideOf, weigh, type Colors, type Side, type Taste } from "./taste";

const isDark = (hex: string) => toLch(hex).L < 0.5;
/** Set by hand, in the shared design or for this kind of project. */
const byHand = (p: Profile, project?: Project) => (f: Field) =>
  p.origins[f] === "set" ||
  (!!project && f in (p.projects[project] ?? {}) && !p.lent?.[project]?.[f]);

/** The color that covers most of the pictures, as a background text can sit on. */
function seenIn(board: BoardItem[], dark: boolean): Colors {
  const all = board
    .flatMap((r) => r.measured.palette)
    .map((c) => ({ ...c, ...toLch(c.hex) }));
  const covers = (a: (typeof all)[number]) =>
    all.reduce(
      (sum, b) =>
        Math.hypot(
          a.L - b.L,
          a.C * Math.cos(a.h) - b.C * Math.cos(b.h),
          a.C * Math.sin(a.h) - b.C * Math.sin(b.h),
        ) < 0.09
          ? sum + b.share
          : sum,
      0,
    );
  const fits = all.filter((c) => c.L < 0.5 === dark);
  const most = (fits.length ? fits : all)
    .map((c) => ({ c, area: covers(c) }))
    .sort((a, b) => b.area - a.area)[0].c;
  // A strong color is the point, so it stays. A dull middle tone only makes text hard to read.
  const lift = dark ? most.L > 0.3 : most.L < 0.9;
  const paper =
    fits.length && (most.C > 0.1 || !lift)
      ? most.hex
      : fromLch(dark ? 0.24 : 0.92, Math.min(most.C, 0.04), most.h);
  const ink = fromLch(dark ? 0.94 : 0.24, Math.min(most.C, 0.03), most.h);
  return [paper, readable(ink, paper)];
}
/** What the references say together. A reference with ticks speaks only for those parts. */
function read(board: BoardItem[], keep: Side | null, now: Side): Taste {
  const from = (t: Take) => board.filter((r) => gives(r, t));
  const color = from("color");
  const taste = tasteFrom(color, {});
  const others = {
    type: tasteFrom(from("type"), {}).traits,
    layout: tasteFrom(from("layout"), {}).traits,
  };
  const traits = taste.traits.map((t) =>
    t.key === "type" || t.key === "layout"
      ? others[t.key].find((x) => x.key === t.key)!
      : t,
  );
  if (!color.length) return { ...taste, traits, colors: [], pairs: [] };
  // References that disagree about light and dark leave it as it is.
  const light = keep ?? sideOf(traits, "light") ?? now;
  // A site says exactly which background and text it uses. Pictures only suggest them.
  const sites = color.flatMap((r) => (r.site?.style ? [r.site.style] : []));
  const site =
    sites.length > color.length / 2
      ? sites.find((s) => isDark(s.background) === !!light)
      : undefined;
  const colors: Colors = site
    ? [site.background, readable(site.text ?? taste.colors[0], site.background)]
    : seenIn(color, !!light);
  return {
    ...taste,
    traits,
    colors: [...new Set([...(site?.accents ?? []), ...taste.colors])].slice(
      0,
      8,
    ),
    pairs: [{ light, colors }],
  };
}

export function lookOf(p: Profile, project?: Project) {
  const now = designFor(p, project);
  const hand = byHand(p, project);
  const side: Side = isDark(now.paper) ? 1 : 0;
  const taste = read(p.board, hand("paper") || hand("ink") ? side : null, side);
  const light = taste.pairs[0]?.light;
  const { design, origins } = designFrom(
    {
      ...taste,
      traits: taste.traits.map((t) =>
        t.key === "light" && light !== undefined ? { ...t, side: light } : t,
      ),
    },
    p.board,
  );
  const shown = (Object.keys(origins) as Field[]).filter(
    (f) =>
      !hand(f) &&
      // These were read from a heading font that isn’t going to be used.
      !(hand("display") && ["italic", "weight", "tracking"].includes(f)),
  );
  const patch = only(design, shown);
  if (patch.paper && !patch.ink && contrast(patch.paper, now.ink) < 4.5)
    delete patch.paper;
  return { patch, taste };
}
/** The parts the references would change. */
export const lookParts = (p: Profile, project?: Project): Group[] =>
  changedGroups(changesIn(designFor(p, project), lookOf(p, project).patch));

const taken = (patch: Partial<Design>, parts: Group[]) =>
  (Object.keys(patch) as Field[]).filter((f) =>
    parts.some((g) => (groups[g] as readonly Field[]).includes(f)),
  );
export function wearLook(
  p: Profile,
  parts: Group[],
  amount = 1,
  project?: Project,
): Design {
  const { patch } = lookOf(p, project);
  const now = designFor(p, project);
  const list = taken(patch, parts);
  const next = toward(now, { ...now, ...patch }, list, amount);
  if (!parts.includes("color") || !list.length) return next;
  const hand = byHand(p, project);
  const fix = fixContrast(next);
  return settle({
    ...next,
    ...(hand("ink") ? {} : { ink: fix.ink }),
    ...(hand("accent") ? {} : { accent: fix.accent }),
  });
}
/** Keeps what was tried on. The shared taste learns it too, so the file can explain it. */
export function applyLook(
  p: Profile,
  parts: Group[],
  amount = 1,
  project?: Project,
): Profile {
  const { patch, taste } = lookOf(p, project);
  const now = designFor(p, project);
  const next = wearLook(p, parts, amount, project);
  const changes = {
    ...only(next, taken(patch, parts)),
    ...changesIn(now, next),
  };
  const done = edit(p, changes, project, "taste");
  if (project) return done;
  const used = (t: Taste["traits"][number]) =>
    t.side !== null &&
    parts.includes(
      t.key === "type" ? "type" : t.key === "layout" ? "layout" : "color",
    );
  const color = parts.includes("color") && taste.pairs.length > 0;
  const old = p.taste;
  const seen = new Set(taste.traits.map((t) => t.key));
  return {
    ...done,
    taste: {
      ...(old ?? taste),
      references: [],
      traits: [
        ...(old?.traits ?? []).filter((t) => !seen.has(t.key)),
        ...taste.traits.map(
          (t) =>
            (used(t) ? undefined : old?.traits.find((x) => x.key === t.key)) ??
            (used(t) || t.side === null
              ? t
              : weigh(t.key, undefined, undefined, "left out")),
        ),
      ],
      colors: color
        ? [...new Set([...taste.colors, ...(old?.colors ?? [])])].slice(0, 8)
        : (old?.colors ?? []),
      pairs: color ? taste.pairs : (old?.pairs ?? []),
    },
  };
}
