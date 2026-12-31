// Someone's own sites and images, first on the shelf of styles.
import { useRef, useState } from "react";
import { hostOf } from "../../lib/link";
import { boardLimit, type Profile, type Project } from "../../lib/studio";
import { lookParts, wearLook } from "../../lib/studio-look";
import { Picture, titleOf, type useReferences } from "./References";
import { Specimen } from "./Specimen";
import type { Things } from "./dropping";
import type { Trial } from "./Styles";

export const privacy =
  "Images stay in this browser. For a link, our server reads the page and Microlink takes its picture. We don’t save either.";

/** A place to drop on, which also opens the file picker, with a field for links. */
export function AddThings({
  onThings,
  disabled,
  children,
}: {
  /** Says whether the link could be used, so a mistake stays in the field. */
  onThings: (things: Things) => boolean | void | Promise<boolean | void>;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const [link, setLink] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="st-things">
      <button
        className="st-box"
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {children}
      </button>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (link.trim() && (await onThings(link)) !== false) setLink("");
        }}
      >
        <input
          aria-label="Link to a site you love"
          placeholder="or paste a link"
          value={link}
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          onChange={(e) => setLink(e.target.value)}
        />
        <button disabled={disabled}>add</button>
      </form>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Your images"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          if (files.length) onThings(files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

const few = 3;
export function Yours({
  p,
  scope,
  trial,
  onTry,
  onThings,
  onOpen,
  waiting,
}: {
  p: Profile;
  scope?: Project;
  trial: Trial | null;
  onTry: () => void;
  onThings: (things: Things) => boolean | void | Promise<boolean | void>;
  /** Opens one reference, to say what to take from it. */
  onOpen: (id: string | null) => void;
  waiting: ReturnType<typeof useReferences>["waiting"];
}) {
  const { board } = p;
  const more = board.length - few;
  return (
    <section className="st-yours" aria-label="Your own">
      <h3>your own</h3>
      {board.length > 0 && (
        <div className="st-yours-row">
          <button
            className="st-try"
            aria-pressed={trial?.id === "yours"}
            onClick={onTry}
          >
            <Specimen design={wearLook(p, lookParts(p, scope), 1, scope)} />
            try yours on
          </button>
          <ul>
            {board.slice(0, more > 1 ? few : few + 1).map((r, i) => (
              <li key={r.id}>
                <button
                  aria-label={`Open ${titleOf(r, i)}`}
                  onClick={() => onOpen(r.id)}
                >
                  <Picture r={r} />
                </button>
              </li>
            ))}
            {more > 1 && (
              <li>
                <button
                  aria-label={`See all ${board.length} references`}
                  onClick={() => onOpen(null)}
                >
                  +{more}
                </button>
              </li>
            )}
          </ul>
        </div>
      )}
      {waiting.length > 0 && (
        <p className="st-hint" role="status">
          reading {waiting.map(hostOf).join(", ")}
        </p>
      )}
      {board.length + waiting.length < boardLimit && (
        <AddThings onThings={onThings}>
          {board.length ? "add more" : "drop sites and images you love"}
          {!board.length && <small>or choose images</small>}
        </AddThings>
      )}
      {!board.length && <p className="st-hint">{privacy}</p>}
    </section>
  );
}
