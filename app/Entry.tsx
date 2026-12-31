import type { ComponentProps } from "react";
import { ArrowRight } from "lucide-react";
import { DesignSample } from "./Design";
import { Compare } from "./Compare";
import "./entry.css";

type Sample = ComponentProps<typeof DesignSample>;
// These display briefs are independent of the training and test pools.
const compare: Sample[] = [
  {
    id: 3,
    kind: "art",
    brief: ["Trace", "Monoprint Studies", "", "", 0],
    colors: ["#ff5024", "#241510"],
    value: 96,
  },
  {
    id: 5,
    kind: "art",
    brief: ["Strata", "Relief Prints", "", "", 3],
    colors: ["#d3e1d6", "#143933"],
    value: 0,
  },
];
/** Sample pages from the Studio, each in one of its styles. */
const mixed = ["organic", "brutalist", "futuristic"];

export function Entry({
  progress,
  waiting,
  onCompare,
}: {
  /** What a saved study will open, if there is one. */
  progress: string | null;
  waiting: boolean;
  onCompare: () => void;
}) {
  return (
    <div className={`entry${waiting ? " waiting" : ""}`}>
      <h1 tabIndex={-1}>teach your coding agent your taste, once</h1>
      <p>
        You get a TASTE.md that Claude Code, Codex and Cursor read before they
        design anything.
      </p>
      <div className="entry-paths">
        <button onClick={onCompare} disabled={waiting}>
          <span className="entry-art entry-compare" aria-hidden>
            {compare.map((sample) => (
              <span key={sample.id}>
                <DesignSample {...sample} />
              </span>
            ))}
          </span>
          <span className="entry-name">
            find your taste <ArrowRight />
          </span>
          <span className="entry-note">
            {progress ?? "Simple mode. Pick between 12 quick pairs."}
          </span>
        </button>
        <a href="/studio">
          <span className="entry-art entry-mix" aria-hidden>
            {mixed.map((name) => (
              <span key={name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/showcase/style-${name}.webp`}
                  alt=""
                  width={560}
                  height={400}
                />
              </span>
            ))}
          </span>
          <span className="entry-name">
            build it by hand <ArrowRight />
          </span>
          <span className="entry-note">
            Taste Studio. Mix styles on live pages.
          </span>
        </a>
      </div>
      <p className="entry-more">
        Have examples already?{" "}
        <a href="/drop">Add sites and images you love</a>
      </p>
      <section className="entry-proof">
        <h2>one request, with and without it</h2>
        <p>PROOF</p>
        <Compare
          width={1280}
          height={800}
          before={{ src: "/showcase/BEFORE.webp", alt: "" }}
          after={{ src: "/showcase/AFTER.webp", alt: "" }}
        />
      </section>
    </div>
  );
}
