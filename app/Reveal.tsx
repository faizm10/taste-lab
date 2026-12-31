import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, Copy, Download } from "lucide-react";
import {
  endsOf,
  previews,
  promptFor,
  tasteFile,
  withoutImages,
  type Answer,
  type Taste,
  type Trait,
  type TraitKey,
} from "../lib/taste";
import type { Format } from "../lib/gallery";
import { download } from "../lib/download";
import { DesignSample } from "./Design";
import "./reveal.css";

// Sample copy for the previews. The photographs never come from the test designs.
const briefs: Record<
  Format,
  {
    brief: [string, string, string, string, number];
    id: number;
    detail?: string;
  }
> = {
  site: { id: 34, brief: ["Yours", "Good Things", "Everywhere", "Today", 1] },
  record: { id: 1, brief: ["Encore", "Side A", "", "", 0] },
  can: { id: 4, brief: ["Fizz", "", "", "", 4], detail: "Lemon" },
  journal: {
    id: 7,
    brief: ["Notes", "Things Worth Keeping", "Issue 01", "Spring", 5],
    detail:
      "A few pages about the colors, shapes and spaces you keep going back to.",
  },
  ticket: { id: 6, brief: ["Tonight", "Front Row", "Doors 7pm", "Friday", 3] },
  art: { id: 5, brief: ["Print", "", "", "", 2] },
};
const statuses = {
  confirmed: "you told us",
  inferred: "our guess",
  open: "still open",
} as const;
const names: Record<TraitKey, string> = {
  hue: "Temperature",
  color: "Color",
  light: "Background",
  type: "Lettering",
  layout: "Layout",
  space: "Spacing",
  image: "Images",
};
const rank = { confirmed: 0, inferred: 1, open: 2 };
// The file speaks as the person. The page speaks to them.
const toYou = (text: string) => text.replace(/\bmy\b/g, "your");

function Row({
  trait,
  onAnswer,
}: {
  trait: Trait;
  onAnswer: (answer?: Answer) => void;
}) {
  const { key, status, side, detail } = trait;
  const ends = endsOf(key);
  const depends = status === "open" && detail === "it depends";
  const option = (value: Answer, label: string) => {
    const pressed =
      value === -1 ? depends : status === "confirmed" && side === value;
    return (
      <button
        aria-pressed={pressed}
        className={!pressed && side === value ? "guess" : undefined}
        onClick={() => onAnswer(pressed ? undefined : value)}
      >
        {pressed && <Check />}
        {label.toLowerCase()}
      </button>
    );
  };
  const guess = status === "inferred" ? `, ${ends[side!].toLowerCase()}` : "";
  return (
    <li>
      <div
        className="trait"
        role="group"
        aria-label={`${names[key]}: ${statuses[status]}${guess}`}
        data-status={status}
      >
        <span className="trait-ends">
          {option(0, ends[0])}
          {option(-1, "depends")}
          {option(1, ends[1])}
        </span>
        <span className="trait-status">
          <b>{statuses[status]}</b>
          {detail && !depends && <> · {toYou(detail)}</>}
        </span>
      </div>
    </li>
  );
}

/** The result of either path: designs in this taste, what we know, and the file. */
export function Reveal({
  taste,
  heading,
  lead,
  save,
  onTextTaken,
  onAnswer,
  studio,
}: {
  taste: Taste;
  heading: ReactNode;
  lead: string;
  save: { label: string; run: () => void | Promise<void> };
  /** The file left on its own, copied or downloaded without images. */
  onTextTaken: () => void;
  onAnswer: (key: TraitKey, answer?: Answer) => void;
  /** Carries this result into Taste Studio. */
  studio: () => Promise<void>;
}) {
  // The offline file has no Studio beside it.
  const [online, setOnline] = useState(false);
  useEffect(() => setOnline(location.protocol !== "file:"), []);
  const [blocked, setBlocked] = useState(false);
  // Keep the order from the first look, so a row never moves away under a tap.
  const [order] = useState(() =>
    [...taste.traits]
      .sort((a, b) => rank[a.status] - rank[b.status])
      .map((t) => t.key),
  );
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [alone, setAlone] = useState(false);
  const preview = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const hasImages = taste.references.some((r) => r.file);
  // Shown and copied text is the same, and never points to images it came without.
  const text = withoutImages(taste);
  const file = tasteFile(text);
  // The steps follow whichever way the person took the file.
  const zipped = hasImages && !alone;
  const prompt = promptFor(zipped ? taste : text);
  const count = (status: Trait["status"]) =>
    taste.traits.filter((t) => t.status === status).length;
  const known = taste.traits
    .filter((t) => t.side !== null)
    .map((t) => endsOf(t.key)[t.side!].toLowerCase());
  async function copy(words: string, done: string) {
    try {
      await navigator.clipboard.writeText(words);
      setNote(done);
      return true;
    } catch {
      setNote("Copying is blocked here. Select the text below instead.");
      if (preview.current) preview.current.open = true;
      return false;
    }
  }
  async function copyFile() {
    if (!(await copy(file, "Copied. Now step 1."))) return;
    setCopied(true);
    setAlone(true);
    onTextTaken();
  }
  return (
    <div className="reveal">
      {heading}
      <p className="reveal-lead">{lead}</p>
      <div
        className="looks"
        role="img"
        aria-label={`Six sample designs in your taste${known.length ? `: ${known.join(", ")}` : ""}`}
      >
        {previews(taste).map(({ kind, code, colors }) => (
          <DesignSample
            key={kind}
            {...briefs[kind]}
            kind={kind}
            value={code}
            colors={colors}
          />
        ))}
      </div>
      {count("open") > 0 && (
        <p className="reveal-note">
          Anything still open is drawn both ways above.
        </p>
      )}
      <section>
        <h2>what we know</h2>
        <p>Tap a side to settle it. The designs and your file follow.</p>
        <ul className="traits">
          {order.map((key) => (
            <Row
              key={key}
              trait={taste.traits.find((t) => t.key === key)!}
              onAnswer={(answer) => onAnswer(key, answer)}
            />
          ))}
        </ul>
        <div className="palette">
          {taste.colors.map((color, i) => (
            <div key={color}>
              <div
                style={{
                  background: color,
                  animationDelay: 250 + i * 45 + "ms",
                }}
              />
              {color}
            </div>
          ))}
        </div>
      </section>
      <section className="take">
        <h2>take it with you</h2>
        <div className="take-row">
          <button
            className="pill"
            onClick={async () => {
              await save.run();
              setAlone(false);
              setNote("Saved. Now step 1.");
            }}
          >
            <Download />
            {save.label}
          </button>
          <button onClick={copyFile}>
            <Copy />
            copy the text
          </button>
          {hasImages && (
            <button
              onClick={() => {
                download("TASTE.md", file);
                setAlone(true);
                setNote("Saved. Now step 1.");
                onTextTaken();
              }}
            >
              <Download />
              just TASTE.md
            </button>
          )}
        </div>
        <p className="reveal-note" role="status">
          {note}
        </p>
        <ol>
          <li>
            {zipped
              ? "Unzip it into your project’s main folder. Keep TASTE.md beside references/."
              : "Put TASTE.md in your project’s main folder, or paste the text straight into your agent."}
          </li>
          <li>
            Tell your agent: <q>{prompt}</q>{" "}
            <button
              onClick={() => copy(prompt, "Copied. Paste it to your agent.")}
            >
              copy the prompt
            </button>
          </li>
          <li>
            To use it every time, add <code>@TASTE.md</code> to{" "}
            <code>CLAUDE.md</code> for Claude Code. For Codex or Cursor, add{" "}
            <q>Read TASTE.md before any design work.</q> to{" "}
            <code>AGENTS.md</code>.
          </li>
        </ol>
        <details ref={preview}>
          <summary>Read your TASTE.md</summary>
          <div className="take-file">
            <pre tabIndex={0} aria-label="TASTE.md preview">
              {file}
            </pre>
            <button
              className="take-copy"
              aria-label={copied ? "Copied TASTE.md" : "Copy TASTE.md"}
              title="Copy TASTE.md"
              onClick={copyFile}
            >
              {copied ? <Check /> : <Copy />}
            </button>
          </div>
        </details>
      </section>
      {online && (
        <section className="to-studio">
          <h2>keep refining</h2>
          <p>
            Set exact colors, type and spacing, and give each kind of project
            its own direction. This result stays as it is.
          </p>
          <button
            className="studio-link"
            onClick={() => studio().catch(() => setBlocked(true))}
          >
            open in Taste Studio <ArrowRight />
          </button>
          {blocked && (
            <p className="reveal-note" role="alert">
              Your browser is blocking storage, so this can’t be carried over.
              Download the file above instead.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
