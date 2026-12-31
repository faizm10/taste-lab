"use client";
import { useState } from "react";
import { ArrowRight, Check, Minus } from "lucide-react";
import { agents, type AgentId } from "../../lib/agents";
import { Compare } from "../Compare";
import { notes } from "./notes";

type Row = { name: string; value: string; without: number; with: number };
export type Example = {
  brief: string;
  profile: string;
  agent: string;
  rows: Row[];
  match: number[];
  faults: number[];
  missing: string[][];
};
export type Profiles = Record<
  string,
  { name: string; sentence: string; colors: string[] }
>;
export type Brief = { title: string; industry: string; text: string };
const nameOf = (id: string) => agents[id as AgentId].name;

const Mark = ({ value }: { value: number }) =>
  value === 1 ? (
    <>
      <Check aria-hidden />
      <span className="sr">yes</span>
    </>
  ) : value === 0 ? (
    <>
      <Minus aria-hidden />
      <span className="sr">no</span>
    </>
  ) : (
    <>{Math.round(value * 100)}%</>
  );

export function ExampleView({
  id,
  brief,
  profiles,
  examples,
}: {
  id: string;
  brief: Brief;
  profiles: Profiles;
  examples: Example[];
}) {
  const [profile, setProfile] = useState(examples[0].profile);
  const [agent, setAgent] = useState(examples[0].agent);
  const [phone, setPhone] = useState(false);
  const shown = examples.find(
    (e) => e.profile === profile && e.agent === agent,
  )!;
  const unique = (key: "profile" | "agent") => [
    ...new Set(examples.map((e) => e[key])),
  ];
  const at = `${id}-${profile}-${agent}`;
  const src = (version: string) =>
    `/showcase/${at}-${version}${phone ? "-phone" : ""}.webp`;
  const { name } = profiles[profile];
  const what = brief.title.toLowerCase();
  return (
    <section className="example" id={id}>
      <h2>{what}</h2>
      <p>{brief.text}</p>
      <div className="example-picks">
        <div role="group" aria-label={`Taste profile for the ${what}`}>
          {unique("profile").map((x) => (
            <button
              key={x}
              aria-pressed={x === profile}
              onClick={() => setProfile(x)}
            >
              <span className="example-colors" aria-hidden>
                {profiles[x].colors.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              {profiles[x].name.toLowerCase()}
            </button>
          ))}
        </div>
        {unique("agent").length > 1 && (
          <div role="group" aria-label={`Agent for the ${what}`}>
            {unique("agent").map((x) => (
              <button
                key={x}
                aria-pressed={x === agent}
                onClick={() => setAgent(x)}
              >
                {nameOf(x)}
              </button>
            ))}
          </div>
        )}
        <div role="group" aria-label={`Width for the ${what}`}>
          {[false, true].map((x) => (
            <button
              key={String(x)}
              aria-pressed={x === phone}
              onClick={() => setPhone(x)}
            >
              {x ? "phone" : "desktop"}
            </button>
          ))}
        </div>
      </div>
      <div className={phone ? "example-phone" : undefined}>
        <Compare
          key={String(phone)}
          width={phone ? 390 : 1000}
          height={phone ? 844 : 1000}
          before={{
            src: src("none"),
            alt: `The ${what} page ${nameOf(agent)} made from the request alone`,
          }}
          after={{
            src: src("export"),
            alt: `The ${what} page ${nameOf(agent)} made with the ${name} profile`,
          }}
        />
      </div>
      {notes[at] && <p className="example-note">{notes[at]}</p>}
      <table>
        <caption className="sr">
          What {name} asked for and whether each page did it
        </caption>
        <thead>
          <tr>
            <th scope="col">{name} asked for</th>
            <td />
            <th scope="col">without</th>
            <th scope="col">with</th>
          </tr>
        </thead>
        <tbody>
          {shown.rows.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th>
              <td>
                {r.value.startsWith("#") && (
                  <i style={{ background: r.value }} aria-hidden />
                )}
                {r.value}
              </td>
              <td>
                <Mark value={r.without} />
              </td>
              <td>
                <Mark value={r.with} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.missing.some((m) => m.length > 0) && (
        <p>
          Left out of the page:{" "}
          {(["without", "with"] as const)
            .flatMap((v, i) =>
              shown.missing[i].length
                ? [`${v} the profile, ${shown.missing[i].join(", ")}`]
                : [],
            )
            .join("; ")}
          .
        </p>
      )}
      <a className="example-open" href={`/studio#try-${profile}`}>
        remix {name.toLowerCase()} in Studio <ArrowRight />
      </a>
    </section>
  );
}
