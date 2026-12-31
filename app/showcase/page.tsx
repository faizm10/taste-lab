import type { Metadata } from "next";
import data from "../../lib/showcase.json";
import { agents, type AgentId } from "../../lib/agents";
import { Links, links } from "../Links";
import { TasteMark } from "../TasteMark";
import { images, site } from "../site";
import {
  ExampleView,
  type Brief,
  type Example,
  type Profiles,
} from "./Examples";
import { Judged, Measured, Rounds, Short } from "./Results";
import "./showcase.css";

const title = "Showcase — Taste Lab";
const description =
  "Six website requests, each built by a coding agent with and without a Taste Lab profile. Compare the pages, read the scores and remix the profiles.";
const url = site && new URL("showcase", site);
export const metadata: Metadata = {
  title,
  description,
  alternates: url && { canonical: url },
  openGraph: {
    type: "website",
    siteName: "Taste Lab",
    title,
    description,
    url,
    images,
  },
  twitter: { card: "summary_large_image", title, description, images },
};
const examples: Example[] = data.examples;
const profiles: Profiles = data.profiles;
const briefs: Record<string, Brief> = data.briefs;
const used = Object.keys(data.totals) as AgentId[];
const names = used.map((id) => agents[id].name).join(" and ");

export default function Showcase() {
  return (
    <>
      <header>
        <a className="wordmark" href="/">
          <TasteMark />
          taste lab
        </a>
        <nav>
          <a href="/studio">studio</a>
        </nav>
      </header>
      <main className="about showcase">
        <h1>What changes when your agent knows your taste</h1>
        <p>
          We gave {names} six website requests. Each was built from the request
          alone, and again with a profile from Taste Studio beside it. Nobody
          edited the pages, and every pair is here, including the ones that went
          badly. Drag to compare.
        </p>
        <Short />
        {Object.entries(briefs).map(([id, brief]) => (
          <ExampleView
            key={id}
            id={id}
            brief={brief}
            profiles={profiles}
            examples={examples.filter((e) => e.brief === id)}
          />
        ))}
        <section id="results">
          <h2>What we measured</h2>
          <Measured />
        </section>
        <section>
          <h2>What two pages look like to a judge</h2>
          <Judged />
        </section>
        <section>
          <h2>What we changed along the way</h2>
          <Rounds />
        </section>
        <section id="method">
          <h2>How it was done, and what it can’t show</h2>
          <ul>
            <li>
              Every run got the same model, tools, ten-minute limit and
              instructions, in an empty folder. Only the profile files and the
              line that points to them differed. The requests, profiles and
              measurements were written before any page was made.
            </li>
            <li>
              Fidelity compares the page with the profile that one version was
              given. The other version never saw it, so its score shows how
              often an agent lands on those choices by itself, not that it did
              something wrong.
            </li>
            <li>
              TASTE.md also warns against habits of generated pages in general.
              Part of any gain in finish may come from those lines and not from
              the person’s taste.
            </li>
            <li>
              We made the profiles, the requests and the export. Each page was
              made once, so a single pair can be luck.
            </li>
            <li>
              The judge that is Claude Opus comes from the same family as Claude
              Code, and may favor pages like its own.
            </li>
            <li>
              The agents couldn’t open a browser. With one, they might catch
              more of their own mistakes.
            </li>
            <li>
              Automatic accessibility checks find only some problems. No people
              with disabilities, and no outside designers, reviewed these pages.
            </li>
          </ul>
          <p>
            The{" "}
            <a href={`${links.github}/tree/main/benchmark`}>
              requests, pages, scripts and raw scores
            </a>{" "}
            are public, so you can run it again.
          </p>
        </section>
      </main>
      <footer>
        <Links />
      </footer>
    </>
  );
}
