"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Equal,
  SkipForward,
  Undo2,
  Ellipsis,
  CircleHelp,
  X,
  RotateCcw,
} from "lucide-react";
import { type Choice, type Vote, rounds } from "../lib/gallery";
import { nextPair } from "../lib/model";
import { Print, describe } from "./Print";

export default function Home() {
  const [votes, setVotes] = useState<Vote[]>([]);
  const [overlay, show] = useState(""),
    dialog = useRef<HTMLDialogElement>(null);
  const n = votes.length,
    done = n === rounds,
    pair = nextPair(votes);
  function undo() {
    setVotes(votes.slice(0, -1));
  }
  function choose(choice: Choice) {
    if (!done) setVotes([...votes, { ...pair, choice }]);
  }
  useEffect(() => {
    if (overlay) dialog.current?.showModal();
    else dialog.current?.close();
  }, [overlay]);
  useEffect(() => {
    function press(e: KeyboardEvent) {
      if (overlay || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const key = e.key.toLowerCase();
      if (["a", "arrowleft"].includes(key)) choose("a");
      if (["b", "arrowright"].includes(key)) choose("b");
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });
  return (
    <>
      <header>
        <div className="wordmark">
          <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden>
            <path
              d="M20 1v38M1 20h38M10 3l20 34M3 10l34 20M30 3L10 37M37 10L3 30"
              stroke="currentColor"
              strokeWidth="5"
            />
          </svg>
          Taste Lab
        </div>
        {!done && (
          <div
            className="progress"
            aria-label={`Comparison ${n + 1} of ${rounds}`}
          >
            <span className="ticks">
              {Array.from({ length: rounds }, (_, i) => (
                <i key={i} className={i < n ? "past" : i === n ? "now" : ""} />
              ))}
            </span>
            <strong>{String(n + 1).padStart(2, "0")}</strong> / {rounds}
          </div>
        )}
        <nav>
          <button
            aria-label="How it works"
            onClick={() => show("How it works")}
          >
            <CircleHelp />
            <span>How it works</span>
          </button>
          <button
            className="circle"
            aria-label="Options"
            onClick={() => show("Options")}
          >
            <Ellipsis />
          </button>
        </nav>
      </header>
      <main>
        {done ? (
          <>
            <h1>24 comparisons complete</h1>
            <button onClick={undo}>Revise last choice</button>
          </>
        ) : (
          <>
            <h1>Which do you prefer?</h1>
            <p>Pick a design to teach the AI your visual taste.</p>
            <section className="pair" aria-label="Designs">
              {(["a", "b"] as const).map((side) => (
                <button
                  className="choice"
                  key={side}
                  aria-label={`Choose ${side.toUpperCase()}. ${describe(pair.id, pair[side])}`}
                  onClick={() => choose(side)}
                >
                  <span className="frame" key={n}>
                    <Print id={pair.id} value={pair[side]} />
                  </span>
                  <span className="binding">
                    {side === "a" && (
                      <kbd>
                        <ArrowLeft />
                      </kbd>
                    )}
                    Design {side.toUpperCase()}
                    {side === "b" && (
                      <kbd>
                        <ArrowRight />
                      </kbd>
                    )}
                  </span>
                </button>
              ))}
            </section>
            <div className="actions">
              <button disabled={!n} onClick={undo}>
                <Undo2 />
                Undo
              </button>
              <button onClick={() => choose("tie")}>
                <Equal />
                Tie
              </button>
              <button onClick={() => choose("skip")}>
                Skip
                <SkipForward />
              </button>
            </div>
            <span className="sr" role="status">
              Comparison {n + 1} of {rounds}, {describe(pair.id, pair.a)} versus{" "}
              {describe(pair.id, pair.b)}
            </span>
          </>
        )}
      </main>
      <dialog
        aria-labelledby="dialog-title"
        ref={dialog}
        onCancel={() => show("")}
      >
        <button
          className="circle dismiss"
          aria-label="Close"
          onClick={() => show("")}
        >
          <X />
        </button>
        <h2 id="dialog-title">{overlay}</h2>
        {overlay === "How it works" ? (
          <p>
            Choose the print you prefer in each of 24 pairs. Click, tap or use
            the left and right arrow keys. A tie means you like both equally.
            Skip gives the model no information.
          </p>
        ) : (
          <button
            onClick={() => {
              setVotes([]);
              show("");
            }}
          >
            <RotateCcw />
            Start over
          </button>
        )}
      </dialog>
    </>
  );
}
