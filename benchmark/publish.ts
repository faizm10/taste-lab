// Turns measured.json and the judged files into what the showcase page shows:
// npx tsx benchmark/publish.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { sampleProfile, samples } from "../lib/showcase-profiles";
import { fontOf } from "../lib/studio";
import { agents, briefs, cells, here, versions, type Run } from "./plan";

type Measured = Run & {
  fidelity: Record<string, number>;
  match: number;
  axe: Record<string, [string, number]>;
  overflow: Record<string, number>;
  small: number;
  targets: number;
  tight: number;
  asked: number;
  missing: string[];
  habits: string[];
  looks: { paper: string; heading: string; text: string };
};
const measured: Record<string, Measured> = JSON.parse(
  readFileSync(here + "measured.json", "utf8"),
);
const shots = here + "../artifacts/benchmark/";
const out = here + "../public/showcase/";
mkdirSync(out, { recursive: true });
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
const round = (v: number, n = 2) => Number(v.toFixed(n));

/** Only pages from pairs count, so every version is compared on the same briefs. */
const made = agents.filter((agent) =>
  cells.every(([b, p]) =>
    ["none", "export"].every((v) => measured[`${b}-${p}-${agent}-${v}`]),
  ),
);
const sum = (list: Measured[]) => ({
  pages: list.length,
  match: round(mean(list.map((m) => m.match))),
  accessible: list.filter((m) => !Object.keys(m.axe).length).length,
  faults: list.reduce(
    (n, m) => n + Object.values(m.axe).reduce((a, [, c]) => a + c, 0),
    0,
  ),
  overflow: list.filter((m) => m.overflow["390"] > 0 || m.overflow["320"] > 0)
    .length,
  complete: list.filter((m) => !m.missing.length).length,
  habits: round(mean(list.map((m) => m.habits.length)), 1),
});
const totals = Object.fromEntries(
  made.map((agent) => [
    agent,
    {
      all: Object.fromEntries(
        (["none", "export"] as const).map((version) => [
          version,
          sum(
            Object.values(measured).filter(
              (m) => m.agent === agent && m.version === version,
            ),
          ),
        ]),
      ),
      // One sentence was only tried on the first profile of each brief.
      half: Object.fromEntries(
        versions.map((version) => [
          version,
          sum(
            cells
              .filter((_, i) => i % 2 === 0)
              .map(([b, p]) => measured[`${b}-${p}-${agent}-${version}`])
              .filter(Boolean),
          ),
        ]),
      ),
    },
  ]),
);

type Tally = { won: number; lost: number; even: number };
const score = (measuredFile: string, judgedFile: string) => {
  const list = (
    Object.values(JSON.parse(readFileSync(measuredFile, "utf8"))) as Measured[]
  ).filter((m) => m.agent === "claude" && m.version === "export");
  const answers: Record<string, Record<string, string>> | null = existsSync(
    judgedFile,
  )
    ? JSON.parse(readFileSync(judgedFile, "utf8"))
    : null;
  const won = (q: string) =>
    answers &&
    list.filter((m) => {
      const other = m.id.replace(/-export$/, "-none");
      return (
        answers[`${other}|${m.id}`]?.[q] === "2" &&
        answers[`${m.id}|${other}`]?.[q] === "1"
      );
    }).length;
  const { match, overflow } = sum(list);
  return {
    match,
    fits: list.length - overflow,
    quality: won("quality"),
    brief: won("brief"),
  };
};
/** The export changed twice because of what the benchmark showed. Every round stays. */
const rounds = [1, 2, 3].map((n) => {
  const from = n < 3 ? `${here}round-${n}/` : here;
  return score(from + "measured.json", from + "judged-claude.json");
});
const judges = ["claude", "codex"].filter((j) =>
  existsSync(`${here}judged-${j}.json`),
);
const judged = Object.fromEntries(
  judges.map((judge) => {
    const answers: Record<string, Record<string, string>> = JSON.parse(
      readFileSync(`${here}judged-${judge}.json`, "utf8"),
    );
    const against = (other: string) => {
      const tally: Record<string, Tally> = {};
      for (const agent of made)
        for (const [b, p] of cells) {
          const [x, y] = [
            `${b}-${p}-${agent}-${other}`,
            `${b}-${p}-${agent}-export`,
          ];
          const [first, second] = [answers[`${x}|${y}`], answers[`${y}|${x}`]];
          if (!first || !second) continue;
          for (const q of Object.keys(first)) {
            const t = (tally[q] ??= { won: 0, lost: 0, even: 0 });
            // A win needs the same page to win from both sides.
            if (first[q] === "2" && second[q] === "1") t.won++;
            else if (first[q] === "1" && second[q] === "2") t.lost++;
            else t.even++;
          }
        }
      return tally;
    };
    return [judge, { none: against("none"), sentence: against("sentence") }];
  }),
);

const asked = (id: Run["profile"]) => {
  const d = sampleProfile(id).design;
  return {
    "heading font": fontOf(d.display).name,
    "text font": fontOf(d.text).name,
    background: d.paper,
    accent: d.accent,
    corners: d.radius < 2 ? "square" : `${d.radius}px`,
    shadows: {
      hard: "hard offset",
      raised: "soft",
      line: "none",
      flat: "none",
    }[d.surface],
    "heading case": d.casing === "none" ? "as written" : d.casing,
  };
};
async function main() {
  const examples = [];
  for (const [brief, profile] of cells)
    for (const agent of made) {
      const at = `${brief}-${profile}-${agent}`;
      const pair = (["none", "export"] as const).map(
        (v) => measured[`${at}-${v}`],
      );
      for (const m of pair) {
        // A page shorter than the frame keeps its size and ends in its own background.
        const page = sharp(`${shots}${m.id}-full.png`);
        const height = Math.min(1280, (await page.metadata()).height!);
        const top = await page
          .extract({ left: 0, top: 0, width: 1280, height })
          .extend({ bottom: 1280 - height, background: m.looks.paper })
          .png()
          .toBuffer();
        await sharp(top)
          .resize(1000)
          .webp({ quality: 74 })
          .toFile(`${out}${m.id}.webp`);
        await sharp(`${shots}${m.id}-390.png`)
          .resize(390, 844, { fit: "cover", position: "top" })
          .webp({ quality: 74 })
          .toFile(`${out}${m.id}-phone.webp`);
      }
      examples.push({
        brief,
        profile,
        agent,
        rows: Object.entries(asked(profile)).map(([name, value]) => ({
          name,
          value,
          without: round(pair[0].fidelity[name]),
          with: round(pair[1].fidelity[name]),
        })),
        match: pair.map((m) => round(m.match)),
        faults: pair.map((m) => Object.keys(m.axe).length),
        missing: pair.map((m) => m.missing),
      });
    }
  writeFileSync(
    here + "../lib/showcase.json",
    JSON.stringify(
      {
        briefs: Object.fromEntries(
          Object.entries(briefs).map(([id, b]) => [
            id,
            { title: b.title, industry: b.industry, text: b.brief },
          ]),
        ),
        profiles: Object.fromEntries(
          Object.entries(samples).map(([id, s]) => {
            const d = sampleProfile(id as Run["profile"]).design;
            return [
              id,
              {
                name: s.name,
                sentence: s.sentence,
                colors: [d.paper, d.ink, d.accent, d.support],
              },
            ];
          }),
        ),
        examples,
        totals,
        judged,
        rounds,
      },
      null,
      1,
    ) + "\n",
  );
  console.log(made, JSON.stringify(totals, null, 1), JSON.stringify(judged));
}
void main();
