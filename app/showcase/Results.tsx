import data from "../../lib/showcase.json";
import { agents, type AgentId } from "../../lib/agents";

type Sum = {
  pages: number;
  match: number;
  accessible: number;
  faults: number;
  overflow: number;
  complete: number;
  habits: number;
};
const totals = data.totals as Record<
  string,
  { all: Record<string, Sum>; half: Record<string, Sum> }
>;
const percent = (v: number) => `${Math.round(v * 100)}%`;
const rows: [string, (s: Sum) => string][] = [
  ["Choices from the profile found on the page", (s) => percent(s.match)],
  ["Pages with everything the request asked for", (s) => of(s, s.complete)],
  ["Pages with no accessibility faults found", (s) => of(s, s.accessible)],
  ["Pages that fit a phone, down to 320px", (s) => of(s, s.pages - s.overflow)],
  [
    "Habits of generated pages, out of seven, on average",
    (s) => s.habits.toFixed(1),
  ],
];
const of = (s: Sum, n: number) => `${n} of ${s.pages}`;
const heads: Record<string, string> = {
  none: "request alone",
  sentence: "one sentence",
  export: "with the profile",
};
function Scores({ sums, name }: { sums: Record<string, Sum>; name: string }) {
  return (
    <table className="scores">
      <caption className="sr">{name}</caption>
      <thead>
        <tr>
          <td />
          {Object.keys(sums).map((v) => (
            <th key={v} scope="col">
              {heads[v]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([row, show]) => (
          <tr key={row}>
            <th scope="row">{row}</th>
            {Object.entries(sums).map(([v, s]) => (
              <td key={v}>{show(s)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export const Measured = () => (
  <>
    <p>
      A script opened every page and counted. It reads ten choices the profile
      makes, such as fonts, colors, corners and shadows. The seven habits are
      things like soft shadows, three equal cards and gradients.
    </p>
    {Object.entries(totals).map(([id, t]) => {
      const name = agents[id as AgentId].name;
      return (
        <div key={id}>
          <h3>{name}, all six requests with two profiles each</h3>
          <Scores sums={t.all} name={`${name}, all pages`} />
          <h3>{name}, against describing the taste in one sentence</h3>
          <Scores sums={t.half} name={`${name}, one profile per request`} />
        </div>
      );
    })}
  </>
);

const changes = [
  "First version",
  "Told to keep every page within the screen",
  "Told to keep pages complete, facts large and the main action in view",
];
export const Rounds = () => (
  <>
    <p>
      The first pages showed two faults in our own file, so we changed it and
      made every page with a profile again. Pages without one stayed the same.
      These are Claude Code’s twelve.
    </p>
    <table className="scores">
      <caption className="sr">Each version of the export</caption>
      <thead>
        <tr>
          <td />
          <th scope="col">choices found</th>
          <th scope="col">fit a phone</th>
          <th scope="col">better crafted</th>
          <th scope="col">serves better</th>
        </tr>
      </thead>
      <tbody>
        {data.rounds.map((r, i) => (
          <tr key={changes[i]}>
            <th scope="row">{changes[i]}</th>
            <td>{percent(r.match)}</td>
            <td>{r.fits}</td>
            <td>{r.quality ?? "not judged"}</td>
            <td>{r.brief ?? "not judged"}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p>
      The last two columns count wins against the request alone. We tuned the
      file on these same requests, so expect less on new ones.
    </p>
  </>
);

type Tally = { won: number; lost: number; even: number };
const judged = data.judged as unknown as Record<
  string,
  Record<"none" | "sentence", Record<string, Tally>>
>;
const questions: Record<string, string> = {
  quality: "Better crafted",
  original: "Less generic",
  brief: "Serves the request better",
  taste: "Fits the taste better",
};
const judges: Record<string, string> = {
  claude: "Claude Opus",
  codex: "Codex",
};
/** The answer before the evidence, from the same numbers as the tables. */
export function Short() {
  const pages = Object.values(totals);
  const mean = (v: string) =>
    percent(pages.reduce((n, t) => n + t.all[v].match, 0) / pages.length);
  const all = Object.values(judged).map((j) => j.none);
  const count = (q: string, side: keyof Tally) =>
    all.reduce((n, t) => n + t[q][side], 0);
  const asked = (q: string) =>
    count(q, "won") + count(q, "lost") + count(q, "even");
  return (
    <p className="showcase-short">
      <b>Short answer.</b> A profile makes the page look like yours. A script
      found {mean("export")} of its choices on the page, against {mean("none")}{" "}
      without it. Judging blind, language models found those pages less generic
      in {count("original", "won")} of {asked("original")} comparisons. They
      didn’t find them better made: for craft, the page without a profile won{" "}
      {count("quality", "lost")} of {asked("quality")}. Taste Lab gives an agent
      your taste, not more skill.
    </p>
  );
}
export const Judged = () => (
  <>
    <p>
      These are opinions, and they come from language models, not people. A
      judge saw two unlabelled pages with the request and the taste in one
      sentence. It was asked twice with the sides swapped, and a page only wins
      if it is chosen both times.
    </p>
    {Object.entries(judged).map(([judge, sides]) =>
      (["none", "sentence"] as const).map((side) => (
        <div key={judge + side}>
          <h3>
            {judges[judge]}, profile against{" "}
            {side === "none" ? "the request alone" : "one sentence"}
          </h3>
          <table className="scores">
            <caption className="sr">
              {judges[judge]}, {heads[side]}
            </caption>
            <thead>
              <tr>
                <td />
                <th scope="col">profile won</th>
                <th scope="col">no clear winner</th>
                <th scope="col">{heads[side]} won</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(sides[side]).map(([q, t]) => (
                <tr key={q}>
                  <th scope="row">{questions[q]}</th>
                  <td>{t.won}</td>
                  <td>{t.even}</td>
                  <td>{t.lost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )),
    )}
  </>
);
