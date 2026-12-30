import { kindOf, track } from "../lib/analytics";
import { useEffect, useRef, useState } from "react";
import { X, Expand, RotateCcw, ArrowLeft } from "lucide-react";
import { type Choice, bits, palette, dimensions } from "../lib/gallery";
import { type Session } from "../lib/study";
import { fit } from "../lib/model";
import { Photo } from "./Print";
import "./blind.css";

type Side = "a" | "b";
const sides = ["a", "b"] as const;

// Independent brief. The stock palette and wave are exclusive to the demo.
function Landing({
  styleCode,
  expanded = false,
}: {
  styleCode: number | null;
  expanded?: boolean;
}) {
  const [, , , serif, center, dense, geo] = bits(styleCode ?? 0);
  const [bg, fg] =
    styleCode === null ? ["#e4edf0", "#163946"] : palette(38, styleCode);
  const [room, setRoom] = useState(0);
  const rooms = ["Cove", "Dune", "Headland"];
  const descriptions = [
    "A sheltered courtyard, a reading chair and morning sun.",
    "A private path through the dunes to the water.",
    "A wide terrace overlooking the Atlantic.",
  ];
  const scroll = (to: string) =>
    document.getElementById(to)?.scrollIntoView({ block: "start" });
  return (
    <div
      className={`landing ${center ? "axis" : ""} ${dense ? "compact" : ""} ${serif ? "classic" : ""}`}
      style={{ background: bg, color: fg }}
    >
      <div className="demo">
        <div className="mast">
          <b>≋ Brine</b>
          {expanded ? (
            <>
              <button onClick={() => scroll("rooms")}>Rooms</button>
              <button onClick={() => scroll("guide")}>Guide</button>
            </>
          ) : (
            <>
              <span>Rooms</span>
              <span>Guide</span>
            </>
          )}
        </div>
        <div className="coast">
          {geo ? (
            <svg viewBox="0 0 350 350">
              <clipPath id={expanded ? "open-coast" : "coast"}>
                <circle cx="175" cy="175" r="175" />
              </clipPath>
              <g
                clipPath={expanded ? "url(#open-coast)" : "url(#coast)"}
                fill="currentColor"
              >
                <circle cx="185" cy="101" r="81" />
                {Array.from({ length: 14 }, (_, i) => (
                  <path
                    key={i}
                    stroke={bg}
                    strokeWidth={3}
                    d={`M-20 ${160 + i * 16} q100 -80 200 0t200 0v70H-20Z`}
                  />
                ))}
              </g>
            </svg>
          ) : (
            <Photo plate={8} />
          )}
        </div>
        <div className="headline">
          Stay by <br />
          the sea.
        </div>
        <div className="location">12 rooms on the Cornish coast</div>
        {expanded ? (
          <button
            className="visit"
            onClick={() => scroll("rooms")}
            style={{ background: fg, color: bg }}
          >
            Explore rooms ↗
          </button>
        ) : (
          <span className="visit" style={{ background: fg, color: bg }}>
            Explore rooms ↗
          </span>
        )}
      </div>
      {expanded && (
        <div className="inside">
          <section id="rooms">
            <h2>Find your room</h2>
            {rooms.map((r, i) => (
              <button
                key={r}
                aria-pressed={i === room}
                onClick={() => setRoom(i)}
              >
                {r}
              </button>
            ))}
            <p aria-live="polite">{descriptions[room]}</p>
          </section>
          <section id="guide">
            <h2>A day at Brine</h2>
            <p>
              Wake up to warm bread and coffee. Follow the harbor path to the
              tidal pool, then head back for supper on the terrace.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

export function Blind({
  session,
  update,
  close,
  restart,
}: {
  restart: () => void;
  session: Session;
  update: (s: Session) => void;
  close: () => void;
}) {
  const code = fit(session.train, 2).weights.reduce(
    (n, w, i) => n + (w > 0 ? 1 << i : 0),
    0,
  );
  const [zoom, setZoom] = useState<Side | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const chosen = session.demo;
  function choose(c: Choice) {
    if (chosen || zoom) return;
    track("blind_completed", { kind: kindOf(c) });
    update({ ...session, demo: c });
  }
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [chosen]);
  useEffect(() => {
    if (zoom) dialog.current?.showModal();
    else dialog.current?.close();
  }, [zoom]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (["arrowleft", "a"].includes(e.key.toLowerCase())) choose("a");
      if (["arrowright", "b"].includes(e.key.toLowerCase())) choose("b");
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const title =
    chosen === undefined
      ? "Which site do you prefer?"
      : chosen === "skip"
        ? "You skipped this pair"
        : chosen === "tie"
          ? "It’s a tie"
          : chosen === session.conditioned
            ? "You chose the tailored site"
            : "You chose the baseline";
  return (
    <div className="blind">
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      <p>
        {chosen
          ? "One blind vote. Your profile and test score are unchanged."
          : "One of these pages uses your taste profile."}
      </p>
      <div className="pair">
        {sides.map((side) => {
          const tailored = session.conditioned === side;
          const caption = chosen
            ? tailored
              ? "Tailored"
              : "Baseline"
            : "Site " + side.toUpperCase();
          const description = tailored
            ? bits(code)
                .map((v, i) => dimensions[i][v])
                .join(", ")
            : "cool mist, dark sans type, offset grid, wave photograph";
          return (
            <div key={side} className="site">
              <button
                className="choice"
                disabled={!!chosen}

                onClick={() => choose(side)}
              >
                <span className="sr">
                  {chosen ? "" : "Choose "}
                  {caption}. {description}
                </span>
                <span className="frame">
                  <Landing styleCode={tailored ? code : null} />
                </span>
              </button>
              <div className="site-label">
                {caption}
                <button
                  onClick={() => setZoom(side)}
                  aria-label={`Explore ${caption}`}
                >
                  <Expand />
                  Explore
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {!chosen && (
        <div className="actions">
          <button onClick={() => choose("tie")}>Tie</button>
          <button onClick={() => choose("skip")}>Skip</button>
        </div>
      )}
      <div className="result-row">
        <button className="back" onClick={close}>
          <ArrowLeft />
          Back to profile
        </button>
        {chosen && (
          <button onClick={restart}>
            <RotateCcw />
            Restart
          </button>
        )}
      </div>
      <dialog
        className="explore"
        aria-label="Brine landing page"
        ref={dialog}
        onCancel={() => setZoom(null)}
      >
        <button
          className="dismiss circle"
          aria-label="Close preview"
          onClick={() => setZoom(null)}
        >
          <X />
        </button>
        {zoom && (
          <Landing
            expanded
            styleCode={zoom === session.conditioned ? code : null}
          />
        )}
      </dialog>
    </div>
  );
}
