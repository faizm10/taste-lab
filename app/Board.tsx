import { useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { markdown, profile, representatives } from "../lib/profile";
import { type Session } from "../lib/study";
import { download } from "../lib/download";
import { Print, describe } from "./Print";
import { Score } from "./Score";
import { Share } from "./Share";

export function Board({ session }: { session: Session }) {
  const p = profile(session);
  const {
    observed: o,
    inferred: { suggestedTokens: t, priorities },
  } = p;
  const [sharing, setSharing] = useState(false);
  return (
    <div className="board">
      <div className="eyebrow">Your visual profile</div>
      <h1 tabIndex={-1}>{p.name}</h1>
      <div className="prints">
        {representatives(session).map(({ id, value }) => (
          <div key={id} role="img" aria-label={describe(id, value)}>
            <Print id={id} value={value} />
          </div>
        ))}
      </div>
      <div className="palette">
        {o.swatches.map((color) => (
          <div key={color}>
            <div style={{ background: color }} />
            {color}
          </div>
        ))}
      </div>
      <div className="tools">
        <button className="primary" onClick={() => setSharing(true)}>
          <Share2 />
          Share profile
        </button>
        <button onClick={() => download("TASTE.md", markdown(p))}>
          <Download />
          TASTE.md
        </button>
        <button
          onClick={() =>
            download("taste-profile.json", JSON.stringify(p, null, 2))
          }
        >
          <Download />
          JSON
        </button>
      </div>
      <div className="columns">
        <section>
          <h2>What you picked</h2>
          <p>
            {o.decisive} favorites, {o.ties} ties and {o.skips} skips. The
            prints above are your picks closest to the model’s estimate. The
            palette samples your most frequent colors.
          </p>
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
          <Share profile={p} />
        </dialog>
      )}
    </div>
  );
}
