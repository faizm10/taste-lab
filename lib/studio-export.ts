// What Taste Studio hands over: TASTE.md, tokens.css and design-tokens.json. The JSON also
// carries the editable profile, so the same file can be opened in the Studio again.
import { channels } from "./measure";
import { fileOf, siteLines } from "./reference";
import { hostOf } from "./link";
import {
  cleanName,
  cleanPart,
  describe,
  designFor,
  displayLeading,
  fields,
  fontOf,
  newProfile,
  pairsFrom,
  palette,
  projectNames,
  projects,
  settle,
  spaceSize,
  start,
  startBrief,
  tokens,
  traitsOf,
  typeSize,
  typeSteps,
  type Design,
  type Field,
  type Origins,
  type Profile,
  type Project,
} from "./studio";
import { isHex } from "./color";
import {
  nameOf,
  tasteFile,
  traitList,
  weigh,
  type Taste,
  type Trait,
} from "./taste";

const sources: Record<string, Field[]> = {
  "--color-paper": ["paper"],
  "--color-surface": ["paper", "ink", "contrast"],
  "--color-ink": ["ink"],
  "--color-muted": ["paper", "ink", "contrast"],
  "--color-line": ["paper", "ink", "contrast"],
  "--color-accent": ["accent"],
  "--color-on-accent": ["accent"],
  "--color-support": ["support"],
  "--font-display": ["display"],
  "--font-display-weight": ["weight"],
  "--font-display-style": ["italic"],
  "--font-text": ["text"],
  "--text-base": ["size"],
  "--text-4xl": ["ratio", "size"],
  "--leading-text": ["leading"],
  "--tracking-display": ["tracking"],
  "--space-4": ["space"],
  "--radius-md": ["radius"],
  "--radius-control": ["controls", "radius"],
};
/** A worked-out value is only as firm as the least certain value behind it. */
function statusOf(p: Profile, list: Field[]): Trait["status"] {
  const all = list.map((f) => p.origins[f]);
  return all.every((o) => o === "set")
    ? "confirmed"
    : all.every(Boolean)
      ? "inferred"
      : "open";
}
const usedProjects = (p: Profile) => projects.filter((x) => p.projects[x]);
/** Only the tokens a project changes. */
function changed(p: Profile, project: Project) {
  const base = tokens(designFor(p));
  return Object.entries(tokens(designFor(p, project))).filter(
    ([k, v]) => base[k] !== v,
  );
}

/** The refined profile as the same Taste that every other path builds. */
export function studioTaste(p: Profile): Taste {
  const d = designFor(p);
  const traits = traitsOf(p);
  // Traits already say these two in words.
  const said = traits.flatMap((t) =>
    t.side === null
      ? []
      : t.key === "layout"
        ? ["align"]
        : t.key === "image"
          ? ["image"]
          : [],
  );
  const from = (origin?: "set" | "taste") =>
    describe(
      d,
      fields.filter((f) => p.origins[f] === origin && !said.includes(f)),
    );
  const values = tokens(d);
  return {
    from: "studio",
    name: p.name,
    traits,
    colors: p.taste?.colors ?? [],
    pairs: [],
    references: p.board.map((r) => ({
      title: r.site ? hostOf(r.site.url) : fileOf(p.board, r),
      url: r.site?.url,
      file: r.image && fileOf(p.board, r),
      notes: [
        ...(r.take.length ? [`Take from it: ${r.take.join(", ")}`] : []),
        ...(r.note.trim() ? [`My note: ${r.note.trim()}`] : []),
        ...(r.site?.style ? siteLines(r.site.style) : []),
      ],
      colors: r.image ? r.measured.palette.map((c) => c.hex) : [],
    })),
    evidence: p.taste?.evidence ?? [],
    system: {
      confirmed: from("set"),
      inferred: from("taste").map((line) => `${line} (from my earlier taste)`),
      open: from(),
      tokens: Object.entries(sources).map(([name, list]) => ({
        name,
        value: values[name],
        status: statusOf(p, list),
      })),
      projects: usedProjects(p).map((x) => ({
        title: projectNames[x],
        lines: describe(
          designFor(p, x),
          Object.keys(p.projects[x]!) as Field[],
        ),
      })),
    },
  };
}
export const studioFile = (p: Profile) => tasteFile(studioTaste(p));

const packages = (p: Profile) => {
  const all = [undefined, ...usedProjects(p)].flatMap((x) => {
    const d = designFor(p, x);
    return [d.display, d.text];
  });
  return [...new Set(all)].map(fontOf);
};
export function tokensCss(p: Profile) {
  const block = (selector: string, list: [string, string][]) =>
    `${selector} {\n${list.map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}`;
  const list = packages(p);
  const open = list.filter((f) => !f.id.startsWith("own:"));
  const mine = list.filter((f) => f.id.startsWith("own:"));
  return [
    "/* Design tokens from Taste Studio.",
    ...(open.length
      ? [
          `   Load these fonts yourself: ${open.map((f) => f.name).join(", ")}. All use the SIL Open Font License.`,
        ]
      : []),
    ...(mine.length
      ? [
          `   Check your license before using: ${mine.map((f) => f.name).join(", ")}.`,
        ]
      : []),
    ...(usedProjects(p).length
      ? [
          `   For a kind of project, add its name to the page: <html data-project="${usedProjects(p)[0]}">.`,
        ]
      : []),
    "*/",
    block(":root", Object.entries(tokens(designFor(p)))),
    ...usedProjects(p).map((x) =>
      block(`[data-project="${x}"]`, changed(p, x)),
    ),
    "",
  ].join("\n");
}

type Json = Record<string, unknown>;
const vendor = "ca.faizm.tastelab";
const px = (value: number) => ({ value, unit: "px" });
const color = (hex: string) => ({
  colorSpace: "srgb",
  components: channels(hex).map((v) => Number((v / 255).toFixed(4))),
  alpha: 1,
  hex,
});
/** One set of tokens in the 2025.10 Design Tokens format. */
function tokenGroups(d: Design): Record<string, Json> {
  const group = (type: string, entries: [string, unknown][]) => ({
    $type: type,
    ...Object.fromEntries(entries.map(([k, $value]) => [k, { $value }])),
  });
  const families = (id: string) => {
    const { name, family, kind } = fontOf(id);
    const generic = { serif: "serif", sans: "sans-serif", mono: "monospace" };
    return [...new Set([name, family, generic[kind]])];
  };
  const heading = (step: number) => ({
    fontFamily: families(d.display),
    fontSize: px(typeSize(d, step)),
    fontWeight: d.weight,
    // The format has no em unit, so spacing is worked out for each size.
    letterSpacing: px(Number((d.tracking * typeSize(d, step)).toFixed(2))),
    lineHeight: displayLeading(d),
  });
  const ink = channels(d.ink).map((v) => Number((v / 255).toFixed(4)));
  const shadow = (y: number, blur: number, a: number) => ({
    color: { colorSpace: "srgb", components: ink, alpha: a, hex: d.ink },
    offsetX: px(0),
    offsetY: px(y),
    blur: px(blur),
    spread: px(0),
  });
  return {
    color: group(
      "color",
      Object.entries(palette(d)).map(([k, v]) => [k, color(v)]),
    ),
    font: group("fontFamily", [
      ["display", families(d.display)],
      ["text", families(d.text)],
    ]),
    text: group(
      "dimension",
      typeSteps.map((s, i) => [s, px(typeSize(d, i))]),
    ),
    typography: group("typography", [
      ["title", heading(7)],
      ["heading", heading(5)],
      ["subheading", heading(4)],
      [
        "body",
        {
          fontFamily: families(d.text),
          fontSize: px(d.size),
          fontWeight: 400,
          letterSpacing: px(0),
          lineHeight: d.leading,
        },
      ],
    ]),
    space: group(
      "dimension",
      Array.from({ length: 8 }, (_, i) => [String(i + 1), px(spaceSize(d, i))]),
    ),
    radius: group("dimension", [
      ["sm", px(Math.round(d.radius / 2))],
      ["md", px(d.radius)],
      ["lg", px(Math.round(d.radius * 1.75))],
      ["control", px(d.controls === "pill" ? 999 : d.radius)],
    ]),
    border: group("dimension", [["width", px(d.surface === "line" ? 1 : 0)]]),
    ...(d.surface === "raised"
      ? {
          shadow: group("shadow", [
            ["raised", [shadow(1, 2, 0.1), shadow(10, 28, 0.12)]],
          ]),
        }
      : {}),
  };
}
export function tokensJson(p: Profile) {
  const base = tokenGroups(designFor(p));
  const same = (a: unknown, b: unknown) =>
    JSON.stringify(a) === JSON.stringify(b);
  const project = (x: Project) =>
    Object.fromEntries(
      Object.entries(tokenGroups(designFor(p, x))).flatMap(([name, group]) => {
        const own = Object.entries(group).filter(
          ([k, v]) => k !== "$type" && !same(v, base[name]?.[k]),
        );
        return own.length
          ? [[name, { $type: group.$type, ...Object.fromEntries(own) }]]
          : [];
      }),
    );
  return JSON.stringify(
    {
      $description:
        "Design tokens from Taste Studio. Read TASTE.md for how firm each choice is.",
      ...base,
      ...(usedProjects(p).length
        ? {
            project: Object.fromEntries(
              usedProjects(p).map((x) => [
                x,
                { $description: projectNames[x], ...project(x) },
              ]),
            ),
          }
        : {}),
      $extensions: {
        [vendor]: {
          format: "taste-studio/1",
          name: p.name,
          design: p.design,
          origins: p.origins,
          projects: p.projects,
          brief: p.brief,
          taste: p.taste && {
            traits: p.taste.traits,
            colors: p.taste.colors,
          },
        },
      },
    },
    null,
    2,
  );
}

const isRecord = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);
/**
 * Traits from a file. Their wording is replaced, because it ends up in TASTE.md, where a
 * coding agent would read it.
 */
function cleanTraits(value: unknown): Trait[] {
  if (!Array.isArray(value)) return [];
  return traitList.flatMap(({ key }) => {
    const t = value.find((x) => isRecord(x) && x.key === key);
    if (!t) return [];
    const side = t.side === 0 || t.side === 1 ? t.side : undefined;
    if (t.status === "confirmed" && side !== undefined)
      return [weigh(key, side, undefined, "")];
    if (t.status === "inferred" && side !== undefined)
      return [weigh(key, undefined, side, "from my earlier taste")];
    return [
      t.detail === "it depends"
        ? weigh(key, -1, undefined, "")
        : weigh(key, undefined, undefined, "not clear yet"),
    ];
  });
}
/** What an older taste-profile.json knew, before it listed traits. */
const oldTraits = (list: unknown) =>
  Array.isArray(list) && list.length === traitList.length
    ? traitList.map(({ key }, i) => ({
        key,
        status: list[i]?.strength === "unclear" ? "open" : "inferred",
        side: Number(list[i]?.weight) >= 0 ? 1 : 0,
      }))
    : [];
const cleanColors = (v: unknown) =>
  Array.isArray(v) ? v.filter(isHex).slice(0, 8) : [];
const cleanText = (v: unknown, fallback: string, max: number) =>
  typeof v === "string"
    ? v.replace(/\s+/g, " ").trim().slice(0, max) || fallback
    : fallback;

/** Opens design-tokens.json or taste-profile.json. Null means it is neither. */
export function openFile(raw: string): Profile | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  const make = (traits: Trait[], colors: string[]): Taste => ({
    from: "studio",
    traits,
    colors,
    pairs: pairsFrom(colors, traits),
    references: [],
    evidence: [],
  });
  if (data.schema === "taste-lab/1") {
    const observed = isRecord(data.observed) ? data.observed : {};
    const inferred = isRecord(data.inferred) ? data.inferred : {};
    const traits = cleanTraits(data.traits ?? oldTraits(inferred.attributes));
    if (!traits.length) return null;
    return newProfile(
      nameOf(traits),
      make(traits, cleanColors(observed.swatches)),
    );
  }
  const saved = isRecord(data.$extensions) ? data.$extensions[vendor] : null;
  if (!isRecord(saved) || saved.format !== "taste-studio/1") return null;
  const origins: Origins = {};
  if (isRecord(saved.origins))
    for (const f of fields) {
      const o = saved.origins[f];
      if (o === "set" || o === "taste") origins[f] = o;
    }
  const taste = isRecord(saved.taste) ? saved.taste : null;
  const brief = isRecord(saved.brief) ? saved.brief : {};
  const own = isRecord(saved.projects) ? saved.projects : {};
  return {
    ...newProfile(cleanName(typeof saved.name === "string" ? saved.name : "")),
    design: settle({ ...start, ...cleanPart(saved.design) }),
    origins,
    projects: Object.fromEntries(
      projects.flatMap((x) => {
        const part = cleanPart(own[x]);
        return Object.keys(part).length ? [[x, part]] : [];
      }),
    ),
    taste: taste && make(cleanTraits(taste.traits), cleanColors(taste.colors)),
    brief: {
      name: cleanText(brief.name, startBrief.name, 24),
      headline: cleanText(brief.headline, startBrief.headline, 60),
      line: cleanText(brief.line, startBrief.line, 140),
    },
  };
}
