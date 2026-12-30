"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Undo2,
  X,
  RotateCcw,
  LockKeyhole,
  ListPlus,
  Download,
} from "lucide-react";
import { type Choice, briefs, formatNames, byBrief } from "../lib/gallery";
import { nextPair } from "../lib/model";
import { Design, describe } from "./Design";

import {
  key as currentKey,
  originalKey,
  challengeStudy,
  examOf,
  lengthOf,
  newStudy,
  challengeCode,
  empty,
  vote,
  seal,
  restore,
  decisive,
  report,
  type Session,
} from "../lib/study";
import { download } from "../lib/download";
import { markdown } from "../lib/profile";
import { studyHash } from "../lib/entry";
import { Board } from "./Board";
import { Entry } from "./Entry";
import { Links } from "./Links";
import { TasteMark } from "./TasteMark";
import { UsageAnalytics } from "./UsageAnalytics";
import {
  analyticsConfigured,
  kindOf,
  setStudy,
  stageOf,
  track,
} from "../lib/analytics";
const itemNames = {
  art: "print",
  record: "record sleeve",
  can: "can",
  journal: "spread",
  site: "website",
  ticket: "ticket",
} as const;
export default function Home() {
  const [session, setSession] = useState<Session>({ ...empty, quick: true });
  const [overlay, show] = useState(""),
    dialog = useRef<HTMLDialogElement>(null);
  const [warning, warn] = useState("");
  const [challenge, setChallenge] = useState(false);
  const [ready, setReady] = useState(false);
  // The start page, for anyone without a study to open.
  const [entry, setEntry] = useState(
    () =>
      typeof document === "undefined" ||
      !document.documentElement.dataset.challenge,
  );
  const opened = useRef(false);
  const started = useRef(false);
  const [key, setKey] = useState(currentKey);
  const blank = {
    ...empty,
    edition: session.edition,
    quick: session.quick,
    run: session.run,
  };
  const saved = useRef<string | null>(null);
  useEffect(() => {
    const code =
      location.hash.slice(1) ||
      document.documentElement.dataset.challenge ||
      "";
    const invited = challengeStudy(code);
    const edition = invited?.edition ?? (code === "posters" ? 1 : 2);
    const storageKey = invited
      ? "taste-lab:" + code
      : edition === 1
        ? originalKey
        : currentKey;
    setKey(storageKey);
    const fresh = invited ?? { ...empty, edition, quick: edition === 2 };
    setSession(fresh);
    let direct = !!code || location.protocol === "file:";
    // React repeats effects in development. Report each page load once.
    const first = !opened.current;
    opened.current = true;
    const isChallenge = !!invited || location.protocol === "file:";
    setStudy(fresh, isChallenge);
    if (first)
      track("page_viewed", {
        entry: isChallenge
          ? "challenge"
          : edition === 1
            ? "posters"
            : "gallery",
      });
    try {
      saved.current = localStorage.getItem(storageKey);
      if (saved.current !== null) {
        direct = true;
        const restored = restore(saved.current);
        if (
          restored.edition !== edition ||
          (invited && challengeCode(restored) !== code)
        )
          throw Error("Wrong gallery");
        setSession(restored);
        setStudy(restored, isChallenge);
        if (first && restored.train.length)
          track("study_resumed", {
            stage: stageOf(restored, examOf(restored).length),
          });
      }
    } catch {
      if (first) track("save_warning", { reason: "load" });
      warn(
        "Save unavailable or incompatible. This session will stay in memory until you reset.",
      );
    }
    setChallenge(isChallenge);
    setEntry(!direct);
    setReady(true);
  }, []);
  useEffect(() => {
    // Back returns to the start page. Other addresses open a different study.
    function move() {
      if (key !== currentKey) return;
      if (!location.hash) setEntry(true);
      else if (location.hash === studyHash) setEntry(false);
    }
    window.addEventListener("popstate", move);
    return () => window.removeEventListener("popstate", move);
  }, [key]);
  const focusHeading = () =>
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>("main h1")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  function showEntry(next: boolean) {
    history.pushState(null, "", next ? location.pathname : studyHash);
    setEntry(next);
    focusHeading();
  }
  function update(s: Session, reset = false) {
    setSession(s);
    setStudy(s, challenge);
    if (warning && !reset) return;
    try {
      if (saved.current !== localStorage.getItem(key)) {
        track("save_warning", { reason: "competing_tab" });
        warn(
          "Another tab changed this study. Reload to see its choices. This tab is now in memory only.",
        );
        return;
      }
      let target = key;
      if (reset && challenge) {
        const code = challengeCode(s);
        target = "taste-lab:" + code;
        localStorage.removeItem(key);
        history.replaceState(null, "", "#" + code);
        setKey(target);
        if (localStorage.getItem(target) !== null) {
          track("save_warning", { reason: "existing" });
          warn(
            "This challenge already has a save. Playing in memory to preserve it.",
          );
          return;
        }
      }
      if (reset) warn("");
      const raw = JSON.stringify(s);
      localStorage.setItem(target, raw);
      saved.current = raw;
    } catch {
      track("save_warning", { reason: "write" });
      warn(
        reset
          ? "Restarted in memory only. The previous save may return when you reload."
          : "Storage unavailable. Keep this tab open to preserve your work.",
      );
    }
  }
  const restarting = overlay === "Restart study?";
  const exam = examOf(session);
  const testing = !!session.lock;
  const votes = session.train;
  const n = testing ? session.answers.length : votes.length,
    total = testing ? exam.length : lengthOf(session);
  const done = n === total,
    pair = testing ? exam[n] : nextPair(votes, session.edition, session.run);
  const picks = votes.filter((v) => decisive(v.choice)).length;
  function undo() {
    if (testing || !votes.length) return;
    track("vote_undone", { position: votes.length });
    update({ ...blank, train: votes.slice(0, -1) });
  }
  function choose(choice: Choice) {
    if (!ready || entry || done || overlay) return;
    const next = vote(session, choice);
    // Undoing the first vote does not start a second study.
    if (!testing && !n && !started.current) track("study_started");
    started.current = true;
    track("vote_recorded", {
      phase: testing ? "test" : "training",
      position: n + 1,
      kind: kindOf(choice),
    });
    if (testing && n + 1 === total) {
      const { final } = report(next);
      track("study_completed", {
        hits: final?.hits ?? 0,
        decisive: final?.n ?? 0,
      });
    }
    update(next);
  }
  useEffect(() => {
    if (ready && done && !entry) {
      document
        .querySelector<HTMLElement>("main h1")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [done, ready, entry]);
  useEffect(() => {
    if (overlay) dialog.current?.showModal();
    else dialog.current?.close();
  }, [overlay]);
  // Before paint, so a key pressed as the first pair appears is not missed.
  useLayoutEffect(() => {
    function press(e: KeyboardEvent) {
      if (
        entry ||
        done ||
        overlay ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat
      )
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
        {ready && key === currentKey && !entry ? (
          <button
            className="wordmark"
            aria-label="Taste Lab start page"
            onClick={() => showEntry(true)}
          >
            <TasteMark key={votes.length + session.answers.length} />
            taste lab
          </button>
        ) : (
          <div className="wordmark">
            <TasteMark key={votes.length + session.answers.length} />
            taste lab
          </div>
        )}
        <nav>
          <button
            aria-label="How it works"
            onClick={() => {
              track("help_opened");
              show("How it works");
            }}
          >
            how it works
          </button>
          <button
            aria-label="Options"
            onClick={() => {
              track("options_opened");
              show("Options");
            }}
          >
            options
          </button>
        </nav>
      </header>
      {warning && (
        <p className="warning" role="alert">
          {warning}
        </p>
      )}
      <main className={done && !entry ? "result" : ""}>
        {entry ? (
          <Entry
            waiting={!ready}
            progress={
              testing
                ? done
                  ? "See your result again."
                  : `Pick up the test at ${n + 1} of ${total}.`
                : n
                  ? done
                    ? "Your guesses are ready to test."
                    : `Pick up at ${n + 1} of ${total}.`
                  : null
            }
            onCompare={() => showEntry(false)}
          />
        ) : done ? (
          testing ? (
            <>
              <Board
                session={session}
                update={update}
                restart={() => show("Restart study?")}
              />
            </>
          ) : (
            <div className="gate">
              <div className="fan">
                {votes.slice(-3).map((v) => (
                  <Design
                    edition={session.edition}
                    key={v.id}
                    id={v.id}
                    value={v.choice === "b" ? v.b : v.a}
                  />
                ))}
              </div>
              <h1 tabIndex={-1}>
                {picks
                  ? `Can ${picks} ${picks === 1 ? "pick" : "picks"} predict your taste?`
                  : "Choose a favorite first"}
              </h1>
              <p>
                {picks
                  ? `Lock in our guesses, then pick from ${exam.length} new pairs. Those picks are final and never train the model.`
                  : "All pairs were tied or skipped. Revise a comparison before testing."}
              </p>
              {picks > 0 && (
                <button
                  className="pill"
                  onClick={() => {
                    track("predictions_locked", { decisive: picks });
                    update(seal(session));
                  }}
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
            <div className="question">
              <h1 tabIndex={-1}>
                {session.edition === 1
                  ? "which poster do you prefer?"
                  : `which ${itemNames[byBrief[pair.id]]} do you prefer?`}
              </h1>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={total}
                aria-valuenow={n + 1}
                aria-label={`Comparison ${n + 1} of ${total}`}
              >
                <strong key={n}>{String(n + 1).padStart(2, "0")}</strong> /{" "}
                {total}
              </div>
            </div>
            <p className="study-note">
              {testing ? (
                <>
                  <LockKeyhole /> Predictions locked. Pick your favorite.
                </>
              ) : challenge ? (
                "Friend challenge · Pick your favorite design."
              ) : session.edition === 1 ? (
                "original poster study · pick the one you like more."
              ) : (
                "Pick the one you like more."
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
                    {describe({
                      id: pair.id,
                      value: pair[side],
                      edition: session.edition,
                    })}
                  </span>
                  <span className="frame" key={pair.id}>
                    <Design
                      edition={session.edition}
                      id={pair.id}
                      value={pair[side]}
                    />
                  </span>
                </button>
              ))}
            </section>
            <div className="underprints">
              <div className="actions">
                {!testing && (
                  <button disabled={!n} aria-label="Undo" onClick={undo}>
                    Undo
                  </button>
                )}
                <button aria-label="Tie" onClick={() => choose("tie")}>
                  Tie
                </button>
                <button aria-label="Skip" onClick={() => choose("skip")}>
                  Skip
                </button>
              </div>
              <span className="binding">
                use
                <kbd>
                  <span className="sr">left arrow</span>
                  <ArrowLeft />
                </kbd>
                or
                <kbd>
                  <span className="sr">right arrow</span>
                  <ArrowRight />
                </kbd>
              </span>
            </div>
            <span className="sr" role="status">
              Comparison {n + 1} of {total},{" "}
              {describe({
                id: pair.id,
                value: pair.a,
                edition: session.edition,
              })}{" "}
              versus{" "}
              {describe({
                id: pair.id,
                value: pair.b,
                edition: session.edition,
              })}
            </span>
          </>
        )}
      </main>
      <footer>
        <Links />
      </footer>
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
              Pick your favorite in {lengthOf(session)} pairs. Click, tap or use
              A/B or the left and right arrows. A tie teaches equal preference.
              Skip adds no evidence.
            </p>
            {session.edition === 2 && (
              <p>
                Quick uses 12 picks and 4 test pairs. Full uses 24 and 8 for a
                more precise estimate. Before your first pick, you can switch
                under Options.
              </p>
            )}
            {session.edition === 2 && (
              <p>
                Compare {Object.values(formatNames).join(", ")}. Some pairs use
                the same typeface, so the model can learn what you like about
                the images, colors and layout.
              </p>
            )}
            <p>
              A local model learns which visual details matter to you. It locks{" "}
              {exam.length} predictions before the test. Only decisive test
              picks count toward accuracy.
            </p>
            <p>
              Your choices stay in this browser. You can export or reset them
              under Options.
            </p>
            {analyticsConfigured && (
              <p>
                Usage analytics record that a vote happened, whether it was a
                pick, tie or skip, and the final test score. They never include
                the designs you pick or your profile. Turn them off under
                Options.
              </p>
            )}
          </>
        ) : overlay === "Reset study?" || restarting ? (
          <>
            <p>
              {restarting
                ? "Starting over clears your choices, score and blind vote. You’ll get fresh designs and a new test."
                : "This clears this study’s choices and results and starts a fresh set of designs."}{" "}
              Downloaded files and the other study are kept.
            </p>
            {restarting && (
              <button
                onClick={() => {
                  track("profile_exported", { format: "markdown" });
                  download("TASTE.md", markdown(session));
                }}
              >
                <Download />
                Save profile first
              </button>
            )}
            <button
              className="primary"
              onClick={() => {
                track("study_restarted", {
                  from: restarting ? "restart" : "reset",
                });
                started.current = false;
                update(newStudy(session), true);
                focusHeading();
                show("");
              }}
            >
              {restarting ? "Restart study" : "Reset study"}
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
                  track("choice_revised", { position: i + 1 });
                  update({ ...blank, train: votes.slice(0, i) });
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
            {!testing && !n && !challenge && session.edition === 2 && (
              <button
                onClick={() => {
                  track("length_switched", {
                    to: session.quick ? "full" : "quick",
                  });
                  update({ ...session, quick: !session.quick });
                  show("");
                }}
              >
                <ListPlus />
                {session.quick ? "Switch to full" : "Switch to quick"}
                <small aria-hidden>
                  {session.quick ? "24 pairs" : "12 pairs"}
                </small>
              </button>
            )}
            <button
              onClick={() => {
                track("session_exported");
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
                );
              }}
            >
              <Download />
              Export private session
            </button>
            <button
              onClick={() => {
                track("edition_switched", {
                  to: session.edition === 1 ? "mixed" : "posters",
                });
                location.hash = session.edition === 1 ? "mixed" : "posters";
                location.reload();
              }}
            >
              {session.edition === 1
                ? "Open mixed gallery"
                : "Open original poster study"}
            </button>
            <button onClick={() => show("Reset study?")}>
              <RotateCcw />
              Reset study
            </button>
            {analyticsConfigured && overlay === "Options" && <UsageAnalytics />}
          </>
        )}
      </dialog>
    </>
  );
}
