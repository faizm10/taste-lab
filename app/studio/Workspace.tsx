import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Monitor,
  Redo2,
  Smartphone,
  Tablet,
  Undo2,
} from "lucide-react";
import { TasteMark } from "../TasteMark";
import { ThemeButton } from "../ThemeButton";
import {
  briefLimits,
  cleanBrief,
  cleanName,
  copyOf,
  designFor,
  projectNames,
  projects,
  settle,
  type Brief,
  type Group,
  type Profile,
  type Project,
} from "../../lib/studio";
import { styles } from "../../lib/studio-styles";
import { load } from "../../lib/studio-store";
import {
  templateIds,
  templates,
  templatesFor,
  wordsFor,
  type TemplateId,
} from "../../lib/studio-templates";
import { Entry, useNote } from "./controls";
import {
  DirectionsCanvas,
  DirectionsPanel,
  firstSearch,
  type Search,
} from "./Directions";
import { Export } from "./Export";
import { Inspector } from "./Inspector";
import { keepLayout, Kinds } from "./Kinds";
import { Preview, type Width } from "./Preview";
import { References, useReferences } from "./References";
import { Styles, tried, applyStyle, type Trial } from "./Styles";
import { useProfile } from "./useProfile";

type Mode = "page" | "wall" | "parts" | "directions";
const modes: Record<Mode, string> = {
  page: "page",
  wall: "wall",
  parts: "parts",
  directions: "directions",
};
const sizes = [
  ["desktop", Monitor],
  ["tablet", Tablet],
  ["phone", Smartphone],
] as const;
const sides = ["styles", "references", "projects", "words", "design"] as const;
type Side = (typeof sides)[number];
const briefFields: [keyof Brief, string][] = [
  ["name", "name"],
  ["headline", "headline"],
  ["line", "one line"],
];
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  !!target.closest("input:not([type=range], [type=radio], [type=checkbox])");

export function Workspace({
  profile,
  firstPage,
  onLeave,
  onOpen,
}: {
  profile: Profile;
  firstPage: TemplateId;
  onLeave: () => void;
  /** Opens a new profile, such as a copy. */
  onOpen: (p: Profile) => void;
}) {
  const { p, change, undo, redo, canUndo, canRedo, status } = useProfile(
    profile,
    profile.rev > 0,
  );
  const [page, setPage] = useState<TemplateId>(firstPage);
  const view = templates[page].project;
  const [mode, setMode] = useState<Mode>("page");
  const [width, setWidth] = useState<Width>(() =>
    matchMedia("(max-width: 560px)").matches ? "phone" : "desktop",
  );
  const [live, setLive] = useState(false);
  const [wide, setWide] = useState(false);
  const [trial, setTrial] = useState<Trial | null>(null);
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState<Group | null>("color");
  const [search, setSearch] = useState<Search>(firstSearch);
  const [exporting, setExporting] = useState(false);
  // Wide screens show the design beside one of these. Small screens show one panel at a time.
  const [side, setSide] = useState<Side>("styles");
  const [note, say] = useNote();
  const adding = useReferences(p, change, say);
  const canvas = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const strips = useRef<HTMLDivElement>(null);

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
  }, [page, mode, width, search.picked]);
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
  useEffect(() => {
    strips.current
      ?.querySelector("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [page]);
  const goTo = (group: Group) => {
    setOpen(group);
    setSide("design");
    setWide(false);
  };
  const goPage = (x: TemplateId) => {
    setPage(x);
    if (mode === "wall" || mode === "parts") setMode("page");
  };
  const scope = only ? view : undefined;
  // A style being tried shows everywhere it would apply.
  const shownFor = (x: Project) =>
    !trial || (only && x !== view)
      ? designFor(p, x)
      : settle({
          ...tried(designFor(p, scope), trial),
          ...(only ? {} : p.projects[x]),
        });
  const useTrial = () => {
    if (!trial) return;
    change((x) => applyStyle(x, trial, scope));
    say(`${styles[trial.id].name} is mixed in. Undo goes back.`);
    setTrial(null);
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
  // Small copies of every page can wait a moment while a slider moves.
  const strip = useDeferredValue({ p, trial, only, view });
  const thumbs = useMemo(
    () =>
      projects.map((x) => (
        <div key={x} role="group" aria-label={projectNames[x]}>
          <span>
            {projectNames[x].toLowerCase()}
            {p.projects[x] && (
              <i title="Has its own changes">
                <span className="sr">, has its own changes</span>
              </i>
            )}
          </span>
          {templatesFor(x).map((id) => (
            <span className="st-thumb" key={id}>
              <span aria-hidden>
                <Preview
                  design={shownFor(x)}
                  page={id}
                  brief={p.brief}
                  label=""
                />
              </span>
              <button
                aria-pressed={
                  id === page && mode !== "wall" && mode !== "parts"
                }
                aria-label={`${templates[id].name}, ${projectNames[x].toLowerCase()}`}
                title={templates[id].name}
                onClick={() => goPage(id)}
              />
            </span>
          ))}
        </div>
      )),
    // The rest follows from these.
    [strip.p, strip.trial, strip.only, strip.view, page, mode],
  );
  const kept = p.layouts?.[view] === page;
  return (
    <div
      className="st"
      data-side={side}
      data-wide={wide || undefined}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setSide("references");
        setWide(false);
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
      <aside className="st-left" aria-label="Sources">
        <nav className="st-tabs st-sides" aria-label="Sources panel">
          {sides.slice(0, 4).map((x) => (
            <button
              key={x}
              aria-pressed={x === side || (side === "design" && x === "styles")}
              onClick={() => setSide(x)}
            >
              {x}
            </button>
          ))}
        </nav>
        {(side === "styles" || side === "design") && (
          <>
            <h2 className="sr">styles</h2>
            <Styles {...{ p, scope, trial, setTrial }} onUse={useTrial} />
          </>
        )}
        {side === "references" && (
          <>
            <h2 className="sr">references</h2>
            <References p={p} change={change} say={say} adding={adding} />
          </>
        )}
        {side === "projects" && (
          <>
            <h2 className="sr">kinds of project</h2>
            <Kinds
              {...{ p, change, view, page }}
              onView={(x) => {
                if (x !== view) goPage(p.layouts?.[x] ?? templatesFor(x)[0]);
              }}
            />
          </>
        )}
        {side === "words" && (
          <>
            <h2 className="sr">words on the pages</h2>
            <p className="st-hint">
              Each page has its own words. Write yours to see them on every
              page.
            </p>
            {briefFields.map(([key, label]) => (
              <label className="st-field" key={key}>
                {label}
                <Entry
                  value={p.brief[key]}
                  placeholder={wordsFor(page, cleanBrief(null))[key]}
                  maxLength={briefLimits[key]}
                  onCommit={(text) =>
                    change((x) => ({
                      ...x,
                      brief: cleanBrief({ ...x.brief, [key]: text }),
                    }))
                  }
                />
              </label>
            ))}
          </>
        )}
      </aside>
      <main className="st-stage">
        <div className="st-tools">
          <div className="st-tabs" role="group" aria-label="What to show">
            {(Object.keys(modes) as Mode[]).map((m) => (
              <button
                key={m}
                aria-pressed={m === mode}
                onClick={() => {
                  setMode(m);
                  setSearch({ ...search, picked: null });
                  if (m === "directions") {
                    setTrial(null);
                    setSide("design");
                    setWide(false);
                  }
                }}
              >
                {modes[m]}
              </button>
            ))}
          </div>
          <div className="st-tabs st-view">
            <button
              aria-pressed={live}
              disabled={mode !== "page" && mode !== "parts"}
              title="Click through the page instead of opening its controls"
              onClick={() => setLive(!live)}
            >
              use the page
            </button>
            {sizes.map(([x, Icon]) => (
              <button
                key={x}
                className="st-size"
                aria-label={`${x} width`}
                title={`${x} width`}
                aria-pressed={x === width}
                disabled={mode === "wall"}
                onClick={() => setWidth(x)}
              >
                <Icon />
              </button>
            ))}
            <button
              className="st-size st-wide"
              aria-label="Hide the panels"
              title="Hide the panels"
              aria-pressed={wide}
              onClick={() => setWide(!wide)}
            >
              {wide ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
        <div
          className={`st-canvas${mode === "page" ? " st-solo" : ""}`}
          ref={canvas}
          tabIndex={0}
          role="region"
          aria-label="Live pages"
        >
          {(mode === "page" || mode === "parts") && (
            <Preview
              key={mode === "page" ? page : "parts"}
              design={shownFor(view)}
              page={mode === "page" ? page : "parts"}
              brief={p.brief}
              width={width}
              live={live}
              label={
                mode === "page"
                  ? `${templates[page].name} in this design`
                  : "Buttons, fields, cards and other parts in this design"
              }
              onPart={goTo}
            />
          )}
          {mode === "wall" && (
            <div className="st-wall">
              {templateIds.map((id) => {
                const x = templates[id].project;
                return (
                  <figure key={id}>
                    <figcaption>
                      <button onClick={() => goPage(id)}>
                        {templates[id].name.toLowerCase()}
                      </button>
                      <small>{projectNames[x].toLowerCase()}</small>
                    </figcaption>
                    <div className="st-open" onClick={() => goPage(id)}>
                      <Preview
                        design={shownFor(x)}
                        page={id}
                        brief={p.brief}
                        label={`${templates[id].name} in this design`}
                      />
                    </div>
                  </figure>
                );
              })}
            </div>
          )}
          {mode === "directions" && (
            <DirectionsCanvas
              {...{ p, view, page, only, search, setSearch, width }}
            />
          )}
        </div>
        <div className="st-dock">
          <div className="st-caption">
            <b>{templates[page].name.toLowerCase()}</b>
            <button
              className="st-link"
              onClick={() =>
                change((x) => keepLayout(x, view, kept ? undefined : page))
              }
            >
              {kept
                ? `layout kept for ${projectNames[view].toLowerCase()}`
                : "keep this layout"}
            </button>
          </div>
          <div className="st-strip-pages" ref={strips}>
            {thumbs}
          </div>
        </div>
        {trial ? (
          <div className="st-note st-trying" role="status">
            <span>trying {styles[trial.id].name.toLowerCase()}</span>
            <button onClick={useTrial}>use it</button>
            <button onClick={() => setTrial(null)}>leave</button>
          </div>
        ) : (
          <p className="st-note" role="status">
            {note}
          </p>
        )}
      </main>
      <nav className="st-switch st-tabs" aria-label="Panel">
        {sides.map((s) => (
          <button key={s} aria-pressed={s === side} onClick={() => setSide(s)}>
            {s}
          </button>
        ))}
      </nav>
      <aside
        className="st-right"
        aria-label="Design"
        ref={panel}
        inert={!!trial && mode !== "directions"}
      >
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
