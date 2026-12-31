import type { ComponentProps } from "react";
import { ArrowRight } from "lucide-react";
import { DesignSample } from "./Design";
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
const collect: Sample[] = [
  {
    id: 2,
    kind: "site",
    brief: ["Mora", "Paper Studies", "Leeds, UK", "12 Apr", 1],
    colors: ["#fe849f", "#430c1d"],
    value: 72,
  },
  {
    id: 7,
    kind: "journal",
    brief: ["Fringe", "Material Notes", "Gent, BE", "Volume 04", 4],
    colors: ["#b4a0ff", "#231950"],
    value: 72,
    detail: "A journal of edges, curves and the tools that shape them.",
  },
  {
    id: 1,
    kind: "record",
    brief: ["Vela", "Midnight Refrains", "", "", 3],
    colors: ["#f4d6d2", "#652831"],
    value: 8,
  },
  {
    id: 6,
    kind: "ticket",
    brief: ["Relay", "Sound Assembly", "Dublin, IE", "22 Jun", 1],
    colors: ["#3750ea", "#ffffff"],
    value: 64,
  },
];
const art = (samples: Sample[], name: string) => (
  <span className={`entry-art ${name}`} aria-hidden>
    {samples.map((sample) => (
      <span key={sample.id}>
        <DesignSample {...sample} />
      </span>
    ))}
  </span>
);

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
      <h1 tabIndex={-1}>find out what you like</h1>
      <p>Then hand it to your coding agent as a TASTE.md.</p>
      <div className="entry-paths">
        <button onClick={onCompare} disabled={waiting}>
          {art(compare, "entry-compare")}
          <span className="entry-name">
            compare designs <ArrowRight />
          </span>
          <span className="entry-note">
            {progress ?? "12 quick pairs. We learn as you pick."}
          </span>
        </button>
        <a href="/drop">
          {art(collect, "entry-collect")}
          <span className="entry-name">
            add what you love <ArrowRight />
          </span>
          <span className="entry-note">
            Sites and images. We find what they share.
          </span>
        </a>
      </div>
      <p className="entry-studio">
        Already know your taste?{" "}
        <a href="/studio">
          Mix it by hand in Taste Studio <ArrowRight />
        </a>
      </p>
    </div>
  );
}
