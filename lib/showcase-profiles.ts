// The taste profiles in the benchmark and on the showcase page. Each is made the way a
// person would make it in the Studio: take parts of styles, then set some values by hand.
import {
  edit,
  groups,
  newProfile,
  only,
  type Design,
  type Field,
  type Group,
  type Profile,
} from "./studio";
import { blend, styles, type StyleId } from "./studio-styles";

type Sample = {
  name: string;
  /** What someone might type instead of exporting anything. The benchmark uses it as a control. */
  sentence: string;
  mix: [StyleId, Group[]][];
  set: Partial<Design>;
};
const every = Object.keys(groups) as Group[];
export const samples = {
  "cold-press": {
    name: "Cold press",
    sentence:
      "Make it look like a well-printed newspaper: serif headings, a cool pale blue-gray background, dark ink, one brick red accent, thin lines, square corners and no shadows.",
    mix: [
      ["editorial", every],
      ["swiss", ["layout"]],
    ],
    set: {
      paper: "#e6ecf0",
      ink: "#14202b",
      accent: "#a8321c",
      support: "#4d6a7c",
      weight: 500,
    },
  },
  "night-shift": {
    name: "Night shift",
    sentence:
      "Make it dark and technical: warm black background, wide bold headings, monospaced labels, an amber accent, thin lines around everything and outlined buttons.",
    mix: [
      ["futuristic", every],
      ["swiss", ["corners"]],
    ],
    set: {
      paper: "#14110d",
      ink: "#f3ead9",
      accent: "#ffb02e",
      support: "#5fc9b8",
      surface: "line",
      texture: "none",
    },
  },
  "loud-market": {
    name: "Loud market",
    sentence:
      "Make it loud and raw: pink background, huge condensed uppercase headings, monospaced text, thick black outlines with hard shadows, and a dark green accent.",
    mix: [["brutalist", every]],
    set: {
      paper: "#ffc9de",
      ink: "#17110f",
      accent: "#0b5b38",
      support: "#ffd23f",
      stroke: 2,
      image: "graphic",
    },
  },
  "soft-ground": {
    name: "Soft ground",
    sentence:
      "Make it warm and friendly: sage green background, chunky rounded serif headings, clay red accent, very round shapes, pill buttons and lots of space.",
    mix: [
      ["organic", every],
      ["retro", ["type"]],
    ],
    set: {
      paper: "#dfe8d2",
      ink: "#2b2118",
      accent: "#a13d22",
      support: "#e2a93b",
      text: "nunito",
      label: "nunito",
      shift: 0,
    },
  },
} satisfies Record<string, Sample>;
export type SampleId = keyof typeof samples;
export const isSample = (v: unknown): v is SampleId =>
  typeof v === "string" && Object.hasOwn(samples, v);

/** The same profile every time, apart from its id and dates. */
export function sampleProfile(id: SampleId): Profile {
  const sample: Sample = samples[id];
  let p = newProfile(sample.name);
  for (const [style, parts] of sample.mix)
    p = edit(
      p,
      only(
        blend(p.design, Object.fromEntries(parts.map((g) => [g, style]))),
        parts.flatMap((g) => groups[g] as readonly Field[]),
      ),
      undefined,
      "style",
      style,
    );
  p = edit(p, sample.set);
  return { ...p, source: `sample:${id}` };
}
