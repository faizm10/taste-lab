import { useEffect, useMemo, useRef, useState } from "react";
import { Redo2, Undo2 } from "lucide-react";
import { TasteMark } from "../TasteMark";
import { ThemeButton } from "../ThemeButton";
import {
  cleanName,
  copyOf,
  designFor,
  projectNames,
  projects,
  startBrief,
  type Brief,
  type Group,
  type Profile,
  type Project,
} from "../../lib/studio";
import { load } from "../../lib/studio-store";
import { Entry, useNote } from "./controls";
import {
  DirectionsCanvas,
  DirectionsPanel,
  firstSearch,
  type Search,
} from "./Directions";
import { Export } from "./Export";
import { Inspector } from "./Inspector";
import { Preview } from "./Preview";
import { References, useReferences } from "./References";
import { useProfile } from "./useProfile";

type Mode = "page" | "all" | "directions";
const modes: Record<Mode, string> = {
  page: "one page",
  all: "all four",
  directions: "directions",
};
const briefFields: [keyof Brief, string, number][] = [
  ["name", "name", 24],
  ["headline", "headline", 60],
  ["line", "one line", 140],
];
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  !!target.closest("input:not([type=range], [type=radio], [type=checkbox])");

export function Workspace({
  profile,
  onLeave,
  onOpen,
}: {
  profile: Profile;
  onLeave: () => void;
  /** Opens a new profile, such as a copy. */
  onOpen: (p: Profile) => void;
}) {
  const { p, change, undo, redo, canUndo, canRedo, status } = useProfile(
    profile,
    profile.rev > 0,
  );
  const [view, setView] = useState<Project>("landing");
  const [mode, setMode] = useState<Mode>("page");
  const [actual, setActual] = useState(false);
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState<Group | null>("color");
  const [search, setSearch] = useState<Search>(firstSearch);
  const [exporting, setExporting] = useState(false);
  // Small screens show one panel at a time below the page.
  const [side, setSide] = useState<"references" | "design">("design");
  const [note, say] = useNote();
  const adding = useReferences(p, change, say);
  const canvas = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || typing(e.target)) return;
      if (document.querySelector("dialog[open]")) return;
      const k = e.key.toLowerCase();
      if (k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (k === "y") {
        e.preventDefault();
        redo();
      }
    };
    const paste = (e: ClipboardEvent) => {
      if (typing(e.target) || document.querySelector("dialog[open]")) return;
      if (e.clipboardData?.files.length) adding.addFiles(e.clipboardData.files);
      else {
        const text = e.clipboardData?.getData("text").trim();
        if (text) adding.addLinks(text);
      }
    };
    window.addEventListener("keydown", press);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("paste", paste);
    };
  });
  useEffect(() => {
    canvas.current?.scrollTo(0, 0);
  }, [view, mode, search.picked]);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [mode, search.picked]);
  useEffect(() => {
    // Closing a longer section above moves this one, so bring it back, heading first.
    const section = open && panel.current?.querySelector(`#st-${open}`);
    if (!section) return;
    section.scrollIntoView({ block: "nearest" });
    section.querySelector("h3")?.scrollIntoView({ block: "nearest" });
  }, [open, side]);
  const goTo = (group: Group) => {
    setOpen(group);
    setSide("design");
  };
  const swatches = useMemo(
    () =>
      [
        ...new Set([
          ...p.board.flatMap((r) =>
            r.measured.palette.slice(0, 3).map((c) => c.hex),
          ),
          ...(p.taste?.colors ?? []),
        ]),
      ].slice(0, 16),
    [p.board, p.taste],
  );
  const departs = (x: Project) => !!p.projects[x];
  return (
    <div
      className="st"
      data-side={side}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setSide("references");
        adding.addFiles([...e.dataTransfer.files]);
      }}
    >
      <header className="st-bar">
        <button
          className="st-home"
          aria-label="studio, all profiles"
          onClick={onLeave}
        >
          <TasteMark />
          <span>studio</span>
        </button>
        <h1 className="sr">{p.name}, Taste Studio</h1>
        <Entry
          className="st-name"
          aria-label="Profile name"
          value={p.name}
          maxLength={48}
          onCommit={(name) => change((x) => ({ ...x, name: cleanName(name) }))}
        />
        <span className="st-status" role="status">
          {
            {
              saved: "saved in this browser",
              saving: "saving",
              failed: "not saved",
              conflict: "not saved",
            }[status]
          }
        </span>
        <button aria-label="Undo" disabled={!canUndo} onClick={undo}>
          <Undo2 />
        </button>
        <button aria-label="Redo" disabled={!canRedo} onClick={redo}>
          <Redo2 />
        </button>
        <ThemeButton />
        <button className="st-primary" onClick={() => setExporting(true)}>
          export
        </button>
      </header>
      {status === "failed" && (
        <p className="st-alert" role="alert">
          This browser isn’t saving your work. Export before you leave, and you
          can open the file here again.
        </p>
      )}
      {status === "conflict" && (
        <p className="st-alert" role="alert">
          This profile changed in another tab.
          <button
            onClick={async () => {
              const other = await load(p.id).catch(() => null);
              if (other) location.reload();
              else say("It was deleted there. Save yours as a copy instead.");
            }}
          >
            use that version
          </button>
          <button onClick={() => onOpen(copyOf(p))}>save mine as a copy</button>
        </p>
      )}
      <aside className="st-left" aria-label="References and brief">
        <h2>references</h2>
        <References p={p} change={change} say={say} adding={adding} />
        <details className="st-brief">
          <summary>words on the page</summary>
          {briefFields.map(([key, label, max]) => (
            <label className="st-field" key={key}>
              {label}
              <Entry
                value={p.brief[key]}
                maxLength={max}
                onCommit={(text) =>
                  change((x) => ({
                    ...x,
                    brief: {
                      ...x.brief,
                      [key]:
                        text.replace(/\s+/g, " ").trim() || startBrief[key],
                    },
                  }))
                }
              />
            </label>
          ))}
        </details>
      </aside>
      <main className="st-stage">
        <div className="st-tools">
          <div className="st-tabs" role="group" aria-label="Kind of project">
            {projects.map((x) => (
              <button
                key={x}
                aria-pressed={mode !== "all" && x === view}
                onClick={() => {
                  setView(x);
                  if (mode === "all") setMode("page");
                }}
              >
                {x}
                {departs(x) && (
                  <i title="Has its own changes">
                    <span className="sr">, has its own changes</span>
                  </i>
                )}
              </button>
            ))}
          </div>
          <div className="st-tabs" role="group" aria-label="What to show">
            {(Object.keys(modes) as Mode[]).map((m) => (
              <button
                key={m}
                aria-pressed={m === mode}
                onClick={() => {
                  setMode(m);
                  setSearch({ ...search, picked: null });
                  if (m === "directions") setSide("design");
                }}
              >
                {modes[m]}
              </button>
            ))}
            <span aria-hidden>/</span>
            <button
              className="st-zoom"
              aria-pressed={actual}
              disabled={mode !== "page"}
              onClick={() => setActual(!actual)}
            >
              actual size
            </button>
          </div>
        </div>
        <div
          className="st-canvas"
          ref={canvas}
          tabIndex={0}
          role="region"
          aria-label="Live pages"
        >
          {mode === "page" && (
            <Preview
              design={designFor(p, view)}
              project={view}
              brief={p.brief}
              actual={actual}
              label={`${projectNames[view]} in this design`}
              onPart={goTo}
            />
          )}
          {mode === "all" && (
            <div className="st-four">
              {projects.map((x) => (
                <figure key={x}>
                  <figcaption>
                    <button
                      onClick={() => {
                        setView(x);
                        setMode("page");
                      }}
                    >
                      {projectNames[x].toLowerCase()}
                    </button>
                    {departs(x) && <small>has its own changes</small>}
                  </figcaption>
                  <Preview
                    design={designFor(p, x)}
                    project={x}
                    brief={p.brief}
                    label={`${projectNames[x]} in this design`}
                    onPart={(group) => {
                      setView(x);
                      goTo(group);
                    }}
                  />
                </figure>
              ))}
            </div>
          )}
          {mode === "directions" && (
            <DirectionsCanvas {...{ p, view, only, search, setSearch }} />
          )}
        </div>
        <p className="st-note" role="status">
          {note}
        </p>
      </main>
      <nav className="st-switch st-tabs" aria-label="Panel">
        {(["references", "design"] as const).map((s) => (
          <button key={s} aria-pressed={s === side} onClick={() => setSide(s)}>
            {s}
          </button>
        ))}
      </nav>
      <aside className="st-right" aria-label="Design" ref={panel}>
        {mode === "directions" ? (
          <DirectionsPanel
            {...{ p, view, only, search, setSearch, change }}
            onUsed={(name) => {
              setMode("page");
              setSearch({ ...search, picked: null });
              say(`${name} is now your design. Undo goes back.`);
            }}
          />
        ) : (
          <Inspector
            {...{ p, change, view, only, setOnly, open, setOpen, swatches }}
          />
        )}
      </aside>
      {exporting && <Export p={p} onClose={() => setExporting(false)} />}
    </div>
  );
}
