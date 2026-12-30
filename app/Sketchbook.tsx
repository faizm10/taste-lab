import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, X } from "lucide-react";
import {
  bits,
  briefs,
  byBrief,
  dimensions,
  formatNames,
  formats,
  palette,
  type Format,
} from "../lib/gallery";
import { winners } from "../lib/profile";
import type { Session } from "../lib/study";
import { download } from "../lib/download";
import { track } from "../lib/analytics";
import { Design, describe } from "./Design";
import "./sketchbook.css";

export function Sketchbook({
  session,
  initial,
  close,
}: {
  session: Session;
  initial: number | null;
  close: () => void;
}) {
  const { edition } = session;
  const picks = winners(session.train);
  const [medium, filter] = useState<Format | null>(null);
  const [selected, select] = useState(initial);
  const [drafts, setDrafts] = useState<Record<number, number>>({});
  const [compare, setCompare] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const last = useRef<number | null>(null);
  const pick = picks.find((p) => p.id === selected);
  const visible = picks.filter((p) => !medium || byBrief[p.id] === medium);
  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    el.scrollTop = 0;
    const previous =
      selected === null && last.current !== null
        ? el.querySelector<HTMLElement>(`[data-pick="${last.current}"]`)
        : null;
    (previous || el.querySelector("h2"))?.focus();
    last.current = selected;
  }, [selected]);

  function editor({ id, value: source }: (typeof picks)[number]) {
    const title = briefs[id][0];
    const value = drafts[id] ?? source;
    const changed = value !== source;
    const current = compare ? source : value;
    const preview = { edition, id, value: current };
    function edit(next: number) {
      setCompare(false);
      setDrafts({ ...drafts, [id]: next });
    }
    function save() {
      track("brief_saved");
      const [paper, ink] = palette(id, current);
      download(
        "sketch-" + title + ".md",
        [
          "# " + title,
          "A visual direction from Taste Lab’s sketchbook. Keep the subject and purpose of the design.",
          describe(preview),
          "Paper " + paper + " · Ink " + ink,
          "This is a design experiment. It carries no preference score.",
        ].join("\n\n") + "\n",
      );
    }
    return (
      <>
        <div className="book-heading">
          <button
            onClick={() => {
              select(null);
              setCompare(false);
            }}
          >
            <ArrowLeft />
            Back to picks
          </button>
          <h2 tabIndex={-1} id="book-title">
            {title}
          </h2>
        </div>
        <div className="book-editor">
          <div>
            <div role="img" aria-label={describe(preview)}>
              <Design {...preview} />
            </div>
            <div className="result-row">
              <span role="status">
                {compare || !changed ? "Your pick" : "Your remix"}
              </span>
              <button disabled={!changed} onClick={() => setCompare(!compare)}>
                {compare ? "Show remix" : "Show original"}
              </button>
            </div>
          </div>
          <div>
            {bits(current).map((bit, i) =>
              i === 3 && edition === 2 && byBrief[id] === "art" ? null : (
                <div className="book-axis" key={i}>
                  {dimensions[i].map((label, n) => (
                    <button
                      key={label}
                      disabled={compare}
                      aria-pressed={n === bit}
                      onClick={() => {
                        if (n !== bit) track("sketchbook_edited");
                        edit(n === bit ? value : value ^ (1 << i));
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ),
            )}
            <div className="result-row">
              <button disabled={!changed} onClick={() => edit(source)}>
                Revert
              </button>
              <button className="primary" onClick={save}>
                <Download />
                Save brief
              </button>
            </div>
          </div>
        </div>
        <p>
          Try a different color, layout or image. Edits last until you close the
          sketchbook. Your votes and score stay the same.
        </p>
      </>
    );
  }
  return (
    <dialog
      className="book"
      ref={dialog}
      aria-labelledby="book-title"
      onCancel={close}
    >
      <button
        className="dismiss circle"
        aria-label="Close sketchbook"
        onClick={close}
      >
        <X />
      </button>
      {pick ? (
        editor(pick)
      ) : (
        <>
          <div className="book-heading">
            <h2 tabIndex={-1} id="book-title">
              Your sketchbook
            </h2>
            <p>Revisit a pick and try a variation.</p>
          </div>
          <div className="book-catalog">
            {edition === 2 && (
              <div
                className="book-filters"
                role="group"
                aria-label="Filter by format"
              >
                <button
                  aria-pressed={!medium}
                  onClick={() => {
                    if (medium) track("sketchbook_filtered");
                    filter(null);
                  }}
                >
                  All picks · {picks.length}
                </button>
                {formats
                  .filter((f) => picks.some((p) => byBrief[p.id] === f))
                  .map((f) => (
                    <button
                      key={f}
                      aria-pressed={medium === f}
                      onClick={() => {
                        track("sketchbook_filtered");
                        filter(f);
                      }}
                    >
                      {formatNames[f]}
                    </button>
                  ))}
              </div>
            )}
            <div className="book-grid">
              {visible.map(({ id, value }) => (
                <button key={id} data-pick={id} onClick={() => select(id)}>
                  <Design edition={edition} id={id} value={value} />
                  <span>
                    {briefs[id][0]}{" "}
                    <small>
                      {drafts[id] !== undefined && drafts[id] !== value
                        ? "Remix in progress"
                        : edition === 1
                          ? "Poster"
                          : formatNames[byBrief[id]]}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
