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
  LockKeyhole,
  Download,
} from "lucide-react";
import { type Choice, exam, rounds, briefs } from "../lib/gallery";
import { nextPair } from "../lib/model";
import { Print, describe } from "./Print";

import {
  key,
  empty,
  vote,
  seal,
  restore,
  decisive,
  type Session,
} from "../lib/study";
import { download } from "../lib/download";
import { Board } from "./Board";
export default function Home() {
  const [session, setSession] = useState<Session>(empty);
  const [overlay, show] = useState(""),
    dialog = useRef<HTMLDialogElement>(null);
  const [warning, warn] = useState("");
  const [challenge, setChallenge] = useState(false);
  const [ready, setReady] = useState(false);
  const saved = useRef<string | null>(null);
  useEffect(() => {
    try {
      saved.current = localStorage.getItem(key);
      if (saved.current !== null) setSession(restore(saved.current));
    } catch {
      warn(
        "Save unavailable or incompatible. This session will stay in memory until you reset.",
      );
    }
    setChallenge(
      location.protocol === "file:" || location.hash === "#challenge-v1",
    );
    setReady(true);
  }, []);
  function update(s: Session, reset = false) {
    setSession(s);
    if (warning && !reset) return;
    try {
      if (reset) {
        localStorage.removeItem(key);
        saved.current = null;
        warn("");
        return;
      }
      if (saved.current !== localStorage.getItem(key)) {
        warn(
          "Another tab changed this study. Reload to see its choices. This tab is now in memory only.",
        );
        return;
      }
      const raw = JSON.stringify(s);
      localStorage.setItem(key, raw);
      saved.current = raw;
    } catch {
      warn("Storage unavailable. Keep this tab open to preserve your work.");
    }
  }
  const testing = !!session.lock;
  const votes = session.train;
  const n = testing ? session.answers.length : votes.length,
    total = testing ? exam.length : rounds;
  const done = n === total,
    pair = testing ? exam[n] : nextPair(votes);
  const picks = votes.filter((v) => decisive(v.choice)).length;
  function undo() {
    if (!testing) update({ ...empty, train: votes.slice(0, -1) });
  }
  function choose(choice: Choice) {
    if (ready && !done && !overlay) update(vote(session, choice));
  }
  useEffect(() => {
    if (ready && done) {
      document
        .querySelector<HTMLElement>("main h1")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [done, ready]);
  useEffect(() => {
    if (overlay) dialog.current?.showModal();
    else dialog.current?.close();
  }, [overlay]);
  useEffect(() => {
    function press(e: KeyboardEvent) {
      if (done || overlay || e.altKey || e.ctrlKey || e.metaKey || e.repeat)
        return;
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
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={n + 1}
            aria-label={`Comparison ${n + 1} of ${total}`}
          >
            <span className="ticks">
              {Array.from({ length: total }, (_, i) => (
                <i key={i} className={i < n ? "past" : i === n ? "now" : ""} />
              ))}
            </span>
            <strong>{String(n + 1).padStart(2, "0")}</strong> / {total}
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
      {warning && (
        <p className="warning" role="alert">
          {warning}
        </p>
      )}
      <main className={done ? "result" : ""}>
        {done ? (
          testing ? (
            <>
              <Board session={session} update={update} />
            </>
          ) : (
            <div className="gate">
              <div className="fan">
                {votes.slice(-3).map((v) => (
                  <Print
                    key={v.id}
                    id={v.id}
                    value={v.choice === "b" ? v.b : v.a}
                  />
                ))}
              </div>
              <h1 tabIndex={-1}>
                {picks
                  ? "Can AI predict your taste?"
                  : "Choose a favorite first"}
              </h1>
              <p>
                {picks
                  ? `You made ${picks} decisive ${picks === 1 ? "pick" : "picks"} in 24 pairs. Lock the model’s predictions, then try 8 unseen pairs. Test votes are final and never train the model.`
                  : "All pairs were tied or skipped. Revise a comparison before testing."}
              </p>
              {picks > 0 && (
                <button
                  className="primary"
                  onClick={() => update(seal(session))}
                >
                  <LockKeyhole />
                  Lock predictions &amp; play
                </button>
              )}
              <button onClick={() => show("Revise choices")}>
                Revise choices
              </button>
            </div>
          )
        ) : (
          <>
            <h1>{testing ? "Put AI to the test" : "Which do you prefer?"}</h1>
            <p>
              {testing ? (
                <>
                  <LockKeyhole /> Predictions locked. Pick your favorite.
                </>
              ) : challenge ? (
                "Friend challenge · Pick your favorite design."
              ) : (
                "Pick a design to teach the AI your visual taste."
              )}
            </p>
            <section className="pair" aria-label="Designs">
              {(["a", "b"] as const).map((side) => (
                <button
                  className="choice"
                  key={side}
                  aria-keyshortcuts={
                    side === "a" ? "A ArrowLeft" : "B ArrowRight"
                  }
                  onClick={() => choose(side)}
                >
                  <span className="sr">
                    Choose design {side.toUpperCase()}.{" "}
                    {describe(pair.id, pair[side])}
                  </span>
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
              {!testing && (
                <button disabled={!n} onClick={undo}>
                  <Undo2 />
                  Undo
                </button>
              )}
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
              Comparison {n + 1} of {total}, {describe(pair.id, pair.a)} versus{" "}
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
          <>
            <p>
              Pick your favorite in 24 pairs. Click, tap or use A/B or the left
              and right arrows. A tie teaches equal preference. Skip adds no
              evidence.
            </p>
            <p>
              A local model learns which visual details matter to you. It locks
              8 predictions before the test. Only decisive test picks count
              toward accuracy.
            </p>
            <p>
              Your choices stay in this browser. You can export or reset them
              under Options.
            </p>
          </>
        ) : overlay === "Reset study?" ? (
          <>
            <p>
              This clears Taste Lab choices and results in this browser,
              including any earlier save.
            </p>
            <button
              className="primary"
              onClick={() => {
                update(empty, true);
                show("");
              }}
            >
              Reset study
            </button>
            <button onClick={() => show("")}>Cancel</button>
          </>
        ) : overlay === "Revise choices" ? (
          <>
            <p>
              Return to a pair and redo it. Later pairs will be cleared because
              they depend on earlier choices.
            </p>
            {votes.map((v, i) => (
              <button
                key={v.id}
                className="revision"
                onClick={() => {
                  update({ ...empty, train: votes.slice(0, i) });
                  show("");
                }}
              >
                {i + 1} · {briefs[v.id][0]}
                <span>{v.choice.toUpperCase()}</span>
              </button>
            ))}
          </>
        ) : (
          <>
            {!testing && n > 0 && (
              <button onClick={() => show("Revise choices")}>
                <Undo2 />
                Revise choices
              </button>
            )}
            <button
              onClick={() =>
                download(
                  "taste-local.json",
                  JSON.stringify(
                    {
                      ...session,
                      ...(!session.demo ? { conditioned: undefined } : {}),
                      ...(testing && !done
                        ? { lock: "Hidden during test" }
                        : {}),
                    },
                    null,
                    2,
                  ),
                )
              }
            >
              <Download />
              Export private session
            </button>
            <button onClick={() => show("Reset study?")}>
              <RotateCcw />
              Reset study
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
