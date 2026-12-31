import { useEffect, useRef, useState } from "react";
import { Download, Share2, X, RotateCcw, ArrowUpRight } from "lucide-react";
import { markdown, profile, representatives, tasteOf } from "../lib/profile";
import { type Session, challengeCode } from "../lib/study";
import { download } from "../lib/download";
import { track } from "../lib/analytics";
import { Design, describe } from "./Design";
import { Reveal } from "./Reveal";
import { Score } from "./Score";
import { Share } from "./Share";

import { Sketchbook } from "./Sketchbook";
import { Blind } from "./Blind";
export function Board({
  session,
  update,
  restart,
}: {
  session: Session;
  restart: () => void;
  update: (session: Session) => void;
}) {
  const p = profile(session);
  const { observed: o } = p;
  const [book, openBook] = useState<number | null | undefined>();
  const [sharing, setSharing] = useState(false);
  const [blind, setBlind] = useState(!!session.conditioned && !session.demo);
  const viewed = useRef(false);
  useEffect(() => {
    // A reload during the blind vote opens that page instead.
    if (blind || viewed.current) return;
    viewed.current = true;
    track("profile_viewed");
  }, [blind]);
  function remix(id: number | null) {
    track("sketchbook_opened", { from: id === null ? "button" : "design" });
    openBook(id);
  }
  function start() {
    if (!session.demo) track("blind_opened");
    if (!session.conditioned)
      update({
        ...session,
        conditioned:
          crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? "a" : "b",
      });
    setBlind(true);
  }
  if (blind)
    return (
      <Blind
        restart={restart}
        session={session}
        update={update}
        close={() => {
          setBlind(false);
          window.scrollTo(0, 0);
        }}
      />
    );
  return (
    <div className="board">
      <Reveal
        taste={tasteOf(session, p)}
        heading={
          <div className="result-row">
            <div>
              <div className="eyebrow">Your visual profile</div>
              <h1 tabIndex={-1}>{p.name}</h1>
            </div>
            <button onClick={restart}>
              <RotateCcw />
              Restart
            </button>
          </div>
        }
        lead={`New designs, drawn from your ${o.decisive} ${o.decisive === 1 ? "pick" : "picks"}.`}
        save={{
          label: "download TASTE.md",
          run: () => {
            track("profile_exported", { format: "markdown" });
            download("TASTE.md", markdown(session));
          },
        }}
        onTextTaken={() => track("profile_exported", { format: "markdown" })}
        studio={async () =>
          (await import("../lib/open-studio")).openStudio(
            p.name,
            tasteOf(session, p),
          )
        }
        onAnswer={(key, answer) => {
          const { [key]: _, ...rest } = session.confirmed ?? {};
          update({
            ...session,
            confirmed: answer === undefined ? rest : { ...rest, [key]: answer },
          });
        }}
      />
      <div className="columns">
        <Score session={session} />
        <section>
          <h2>What you picked</h2>
          <p>
            You picked a favorite {o.decisive}{" "}
            {o.decisive === 1 ? "time" : "times"}, tied {o.ties} and skipped{" "}
            {o.skips}. These fit our guess best.
          </p>
          <div className="prints">
            {representatives(session).map(({ id, value }) => (
              <button key={id} onClick={() => remix(id)}>
                <span className="sr">
                  Remix {describe({ id, value, edition: session.edition })}
                </span>
                <Design edition={session.edition} id={id} value={value} />
              </button>
            ))}
          </div>
          <button className="primary" onClick={() => remix(null)}>
            Open sketchbook <ArrowUpRight />
          </button>
          <details className="evidence">
            <summary>See choice counts</summary>
            <p>
              Only decisive pairs that differed on each attribute count. Other
              details may have changed at the same time.
            </p>
            {o.contrasts.map(({ axis, counts, total }) => (
              <div className="contrast" key={axis[0]}>
                <div>
                  {axis[0]} · {counts[0]}
                </div>
                <div>
                  {counts[1]} · {axis[1]}
                </div>
                <span>
                  {total > 0 && (
                    <i style={{ width: (100 * counts[0]) / total + "%" }} />
                  )}
                </span>
              </div>
            ))}
          </details>
        </section>
      </div>
      <div className="tools">
        <button onClick={start}>
          {session.demo ? "View blind vote" : "Try a blind vote"}
          <ArrowUpRight />
        </button>
        <button
          onClick={() => {
            track("share_opened");
            setSharing(true);
          }}
        >
          <Share2 />
          Share profile
        </button>
        <button
          onClick={() => {
            track("profile_exported", { format: "json" });
            download("taste-profile.json", JSON.stringify(p, null, 2));
          }}
        >
          <Download />
          JSON
        </button>
      </div>
      {book !== undefined && (
        <Sketchbook
          initial={book}
          session={session}
          close={() => openBook(undefined)}
        />
      )}
      {sharing && (
        <dialog
          aria-labelledby="share-title"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => setSharing(false)}
        >
          <button
            className="circle dismiss"
            aria-label="Close"
            onClick={() => setSharing(false)}
          >
            <X />
          </button>
          <h2 id="share-title">Share your taste</h2>
          <Share profile={p} code={challengeCode(session)} />
        </dialog>
      )}
    </div>
  );
}
