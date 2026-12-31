// The whole benchmark on one page: which runs are made, and exactly what each agent is told.
import { readFileSync } from "node:fs";
import {
  sampleProfile,
  samples,
  type SampleId,
} from "../lib/showcase-profiles";
import { studioFile, tokensCss, tokensJson } from "../lib/studio-export";

export type Brief = {
  title: string;
  industry: string;
  brief: string;
  /** Text that must appear. A bar separates accepted spellings. */
  facts: string[];
  /** Selectors that must match something. */
  parts: Record<string, string>;
};
export const here = new URL(".", import.meta.url).pathname;
export const briefs: Record<string, Brief> = JSON.parse(
  readFileSync(here + "briefs.json", "utf8"),
);
/** Two contrasting profiles for each brief. Each profile is used three times. */
export const cells: [string, SampleId][] = [
  ["clinic", "soft-ground"],
  ["clinic", "cold-press"],
  ["festival", "loud-market"],
  ["festival", "night-shift"],
  ["logs", "night-shift"],
  ["logs", "cold-press"],
  ["shop", "soft-ground"],
  ["shop", "loud-market"],
  ["foodbank", "loud-market"],
  ["foodbank", "night-shift"],
  ["article", "cold-press"],
  ["article", "soft-ground"],
];
export const agents = ["claude", "codex"] as const;
export type Agent = (typeof agents)[number];
export const versions = ["none", "sentence", "export"] as const;
export type Version = (typeof versions)[number];
export type Run = {
  id: string;
  brief: string;
  profile: SampleId;
  agent: Agent;
  version: Version;
};
// The sentence is a smaller check, so it uses the first profile of each brief only.
export const runs: Run[] = cells.flatMap(([brief, profile], i) =>
  agents.flatMap((agent) =>
    versions
      .filter((v) => v !== "sentence" || i % 2 === 0)
      .map((version) => ({
        id: `${brief}-${profile}-${agent}-${version}`,
        brief,
        profile,
        agent,
        version,
      })),
  ),
);

export const minutes = 10;
const rules =
  "Write the whole page as one file, index.html, in the current folder. Use plain HTML, CSS and a little JavaScript, with no build step. You may load fonts from Google Fonts. Load nothing else from the network, so draw any pictures yourself in SVG or CSS. It must work at 1280px and 390px wide. Don't open a browser and don't ask questions. Finish the page and stop.";
export const promptFor = (r: Run) =>
  [
    briefs[r.brief].brief,
    ...(r.version === "sentence" ? [samples[r.profile].sentence] : []),
    // The line the export window tells people to use.
    ...(r.version === "export"
      ? [
          "Before designing or changing any interface, read TASTE.md and use the variables in tokens.css.",
        ]
      : []),
    rules,
  ].join("\n\n");
export function filesFor(r: Run): Record<string, string> {
  if (r.version !== "export") return {};
  const p = sampleProfile(r.profile);
  return {
    "TASTE.md": studioFile(p),
    "tokens.css": tokensCss(p),
    "design-tokens.json": tokensJson(p) + "\n",
  };
}
