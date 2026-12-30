import { useEffect, useRef, useState } from "react";
import { Download, Share2, X, RotateCcw, ArrowUpRight } from "lucide-react";
import { markdown, profile, representatives } from "../lib/profile";
import { type Session, challengeCode } from "../lib/study";
import { download } from "../lib/download";
import { track } from "../lib/analytics";
import { Design, describe } from "./Design";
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
  const {
    observed: o,
    inferred: { suggestedTokens: t, priorities },
  } = p;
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
      <div className="palette">
        {o.swatches.map((color, i) => (
          <div key={color}>
            <div
              style={{ background: color, animationDelay: 250 + i * 45 + "ms" }}
            />
            {color}
          </div>
        ))}
      </div>
      <div className="tools">
        <button className="primary" onClick={start}>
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
            track("profile_exported", { format: "markdown" });
            download("TASTE.md", markdown(p));
          }}
        >
          <Download />
          TASTE.md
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
      <div className="columns">
        <section>
          <h2>What you picked</h2>
          <p>
            You picked a favorite {o.decisive}{" "}
            {o.decisive === 1 ? "time" : "times"}, tied {o.ties} and skipped{" "}
            {o.skips}. The gallery shows the model’s top matches among your
            picks and the colors you chose most often.
          </p>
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
          <h2>What the model infers</h2>
          {priorities.length ? (
            <>
              {priorities.map((a) => (
                <p className="lean" key={a.prefer}>
                  <b>{a.prefer}</b> over {a.less.toLowerCase()}{" "}
                  <small>{a.strength}</small>
                </p>
              ))}
            </>
          ) : (
            <p>No clear direction yet. Keep your options open.</p>
          )}
          <p>A proposed starting point for a new design</p>
          <p className={t.type.startsWith("Bodoni") ? "bodoni" : "archivo"}>
            {t.type}
          </p>
          <p>
            {t.spacing} · {t.composition}
          </p>
        </section>
        <Score session={session} />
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
