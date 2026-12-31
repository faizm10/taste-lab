import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  Keyboard,
  Monitor,
  PanelBottom,
  PanelLeft,
  PanelRight,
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
  only as pick,
  projectNames,
  projects,
  type Field,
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
import { Guide, useGuide, type Step } from "./Guide";
import { Inspector } from "./Inspector";
import { applyTip, keepLayout, Kinds, tipChanges, type Tip } from "./Kinds";
import { Divider, useRoom } from "./panels";
import { Preview, type Width } from "./Preview";
import { References, useReferences } from "./References";
import { Shortcuts } from "./Shortcuts";
import {
  applyTrial,
  Styles,
  takeOut,
  tried,
  trialName,
  tryYours,
  type Trial,
} from "./Styles";
import { useDropping, type Things } from "./dropping";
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
const rooms = [
  ["left", "Sources", PanelLeft],
  ["strip", "Pages", PanelBottom],
  ["right", "Design", PanelRight],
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
  newcomer,
  bring,
  onLeave,
  onOpen,
}: {
  profile: Profile;
  firstPage: TemplateId;
  /** Offers the walkthrough, unless it was finished or skipped before. */
  newcomer: boolean;
  /** Sites or images to read and try on as soon as it opens. */
  bring: Things | null;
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
  const { room, setRoom, toggle } = useRoom();
  const guide = useGuide(newcomer);
  const bare = room.hidden.length === 3;
  const reveal = (x: "left" | "right") => room.hidden.includes(x) && toggle(x);
  // A style or some suggested settings can be tried on, one at a time.
  const [trial, putTrial] = useState<Trial | null>(null);
  const [tip, putTip] = useState<Tip | null>(null);
  const [before, setBefore] = useState(false);
  const setTrial = (t: Trial | null) => {
    putTrial(t);
    putTip(null);
    setBefore(false);
  };
  const setTip = (t: Tip | null) => {
    putTip(t);
    putTrial(null);
    setBefore(false);
    if (t && mode !== "page") setMode("page");
  };
  const trying = trial
    ? trialName(trial)
    : tip
      ? `settings for ${projectNames[tip.project].toLowerCase()}`
      : "";
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState<Group | null>("color");
  const [search, setSearch] = useState<Search>(firstSearch);
  const [exporting, setExporting] = useState(false);
  const [helping, setHelping] = useState(false);
  // Wide screens show the design beside one of these. Small screens show one panel at a time.
  const [side, setSide] = useState<Side>("styles");
  const [note, say] = useNote();
  const adding = useReferences(p, change, say);
  const [reference, setReference] = useState<string | null>(null);
  const tryOwn = () => {
    if (trial?.id === "yours") return setTrial(null);
    const t = tryYours(p, scope);
    if (t) {
      if (mode === "directions") goMode("page");
      setTrial(t);
    } else
      say(
        "Your design already matches these, or you set those parts yourself.",
      );
  };
  const bringIn = (things: Things) => {
    if (side !== "references") setSide("styles");
    reveal("left");
    return typeof things === "string"
      ? adding.addLinks(things)
      : adding.addFiles(things);
  };
  const { over, zone } = useDropping(bringIn, !exporting && !helping);
  const brought = useRef(false);
  useEffect(() => {
    if (bring && !brought.current) bringIn(bring);
    brought.current = true;
  }, []);
  // Something new is tried on at once, unless that would interrupt other work.
  useEffect(() => {
    if (!adding.arrived) return;
    const t = tryYours(p, scope);
    const busy =
      tip ||
      (trial && trial.id !== "yours") ||
      mode === "directions" ||
      exporting ||
      panel.current?.contains(document.activeElement);
    if (busy) return say("Added to your own, in styles. Try it on from there.");
    if (t) setTrial(t);
    else
      say(
        "Your design already matches these, or you set those parts yourself.",
      );
  }, [adding.arrived]);
  useEffect(() => {
    // Removing the last reference leaves nothing to try.
    if (trial?.id === "yours" && !p.board.length) setTrial(null);
  }, [p.board.length]);
  const canvas = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const strips = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.altKey || typing(e.target)) return;
      if (document.querySelector("dialog[open]")) return;
      const k = e.key.toLowerCase();
      if (k === "escape" && trying) return setTrial(null);
      if (!(e.metaKey || e.ctrlKey)) {
        if (room.keys && !e.repeat) single(e);
        return;
      }
      if (k === "e") {
        e.preventDefault();
        setExporting(true);
      }
      if (k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (k === "y") {
        e.preventDefault();
        redo();
      }
    };
    const single = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const m = (Object.keys(modes) as Mode[])[Number(k) - 1];
      const at = templateIds.indexOf(page);
      const step = { "[": -1, "]": 1 }[k];
      const size = { d: "desktop", t: "tablet", p: "phone" }[k];
      if (m) goMode(m);
      else if (step)
        goPage(
          templateIds[(at + step + templateIds.length) % templateIds.length],
        );
      else if (size) setWidth(size as Width);
      else if (k === "u") setLive(!live);
      else if (k === "\\") hideAll();
      else if (k === "b" && trying) setBefore(true);
      else if (k === "?") setHelping(true);
      else return;
      e.preventDefault();
    };
    const lift = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "b") setBefore(false);
    };
    const paste = (e: ClipboardEvent) => {
      if (typing(e.target) || document.querySelector("dialog[open]")) return;
      if (e.clipboardData?.files.length) bringIn([...e.clipboardData.files]);
      else {
        const text = e.clipboardData?.getData("text").trim();
        if (text) bringIn(text);
      }
    };
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", lift);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", lift);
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
  // Any value set by hand counts, shared or for one kind of project.
  const byHand =
    Object.values(p.origins).filter((o) => o === "set").length +
    projects.reduce(
      (n, x) =>
        n +
        (Object.keys(p.projects[x] ?? {}) as Field[]).filter(
          (f) => !p.lent?.[x]?.[f],
        ).length,
      0,
    );
  const hands = useRef(byHand);
  useEffect(() => {
    if (byHand > hands.current) guide.did("own");
    hands.current = byHand;
  }, [byHand]);
  useEffect(() => {
    if (exporting) guide.did("export");
  }, [exporting]);
  const goTo = (group: Group) => {
    setOpen(group);
    setSide("design");
    reveal("right");
  };
  const goMode = (m: Mode) => {
    setMode(m);
    setSearch({ ...search, picked: null });
    if (m !== "page" && tip) setTip(null);
    if (m === "directions") {
      setTrial(null);
      setSide("design");
      reveal("right");
    }
  };
  const hideAll = () =>
    setRoom((r) => ({ ...r, hidden: bare ? [] : ["left", "right", "strip"] }));
  const goPage = (x: TemplateId) => {
    setPage(x);
    // Suggestions belong to one kind of project.
    if (tip && tip.project !== templates[x].project) setTip(null);
    if (mode === "wall" || mode === "parts") setMode("page");
  };
  const showStep = (step: Step) => {
    if (step === "export") return setExporting(true);
    if (step === "own") {
      setTrial(null);
      if (mode !== "page") goMode("page");
      return goTo("color");
    }
    setSide(step === "mix" ? "styles" : "projects");
    reveal("left");
    if (step === "project" && view !== "dashboard")
      goPage(p.layouts?.dashboard ?? templatesFor("dashboard")[0]);
  };
  const scope = only ? view : undefined;
  // A style being tried shows everywhere it would apply.
  const shownFor = (x: Project) =>
    tip && !before && x === tip.project
      ? settle({ ...designFor(p, x), ...pick(tipChanges(p, x), tip.fields) })
      : before || !trial || (only && x !== view)
        ? designFor(p, x)
        : settle({
            ...tried(p, trial, scope),
            ...(only ? {} : p.projects[x]),
          });
  const useTrial = () => {
    if (tip) {
      change((x) => applyTip(x, tip));
      guide.did("project");
      say(
        `Used for ${projectNames[tip.project].toLowerCase()}. Undo goes back.`,
      );
      return setTip(null);
    }
    if (!trial) return;
    change((x) => applyTrial(x, trial, scope));
    guide.did("mix");
    say(
      trial.id === "yours"
        ? "Your references are mixed in. Undo goes back."
        : `${styles[trial.id].name} is mixed in. Undo goes back.`,
    );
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
  const strip = useDeferredValue({ p, trial, tip, before, only, view });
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
    [
      strip.p,
      strip.trial,
      strip.tip,
      strip.before,
      strip.only,
      strip.view,
      page,
      mode,
    ],
  );
  const kept = p.layouts?.[view] === page;
  return (
    <div
      className="st"
      data-side={side}
      data-hide={room.hidden.join(" ") || undefined}
      style={
        {
          "--left": `${room.left}px`,
          "--right": `${room.right}px`,
        } as CSSProperties
      }
      data-over={over || undefined}
      {...zone}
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
        <button
          className="st-help"
          aria-label="Shortcuts"
          title="Shortcuts"
          onClick={() => setHelping(true)}
        >
          <Keyboard />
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
        {trying && note && (
          <p className="st-hint" role="status">
            {note}
          </p>
        )}
        {(side === "styles" || side === "design") && (
          <>
            <h2 className="sr">styles</h2>
            <Styles
              {...{ p, scope, trial, setTrial }}
              onUse={useTrial}
              waiting={adding.waiting}
              onTry={tryOwn}
              onThings={bringIn}
              onOpen={(id) => {
                setReference(id);
                setSide("references");
              }}
              onGroup={goTo}
              onDrop={(id) => {
                change((x) => takeOut(x, id));
                say(`${styles[id].name} is out. Undo goes back.`);
              }}
            />
          </>
        )}
        {side === "references" && (
          <>
            <h2 className="sr">references</h2>
            <References
              {...{ p, change, say, adding }}
              open={reference}
              setOpen={setReference}
              trying={trial?.id === "yours"}
              onTry={tryOwn}
            />
          </>
        )}
        {side === "projects" && (
          <>
            <h2 className="sr">kinds of project</h2>
            <Kinds
              {...{ p, change, view, page, tip, setTip }}
              onUseTip={useTrial}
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
        <Divider edge="left" {...{ room, setRoom }} />
        <Divider edge="right" {...{ room, setRoom }} />
        <div className="st-tools">
          <div className="st-tabs" role="group" aria-label="What to show">
            {(Object.keys(modes) as Mode[]).map((m) => (
              <button
                key={m}
                aria-pressed={m === mode}
                onClick={() => goMode(m)}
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
                className={`st-size is-${x}`}
                aria-label={`${x} width`}
                title={`${x} width`}
                aria-pressed={x === width}
                disabled={mode === "wall"}
                onClick={() => setWidth(x)}
              >
                <Icon />
              </button>
            ))}
            <span className="st-rooms" role="group" aria-label="Panels">
              {rooms.map(([x, name, Icon]) => (
                <button
                  key={x}
                  className="st-size"
                  aria-label={`${name} panel`}
                  title={`${name} panel`}
                  aria-pressed={!room.hidden.includes(x)}
                  onClick={() => toggle(x)}
                >
                  <Icon />
                </button>
              ))}
            </span>
          </div>
        </div>
        <Guide guide={guide} onShow={showStep} />
        {over && (
          <p className="st-over" aria-hidden>
            drop to try it on
          </p>
        )}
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
        {trying ? (
          <div className="st-note st-trying">
            <span role="status">
              {before ? "before" : "trying"} {trying}
            </span>
            <button
              aria-pressed={before}
              onPointerDown={() => setBefore(true)}
              onPointerUp={() => setBefore(false)}
              onPointerLeave={() => setBefore(false)}
              onPointerCancel={() => setBefore(false)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") setBefore(true);
              }}
              onKeyUp={() => setBefore(false)}
              onBlur={() => setBefore(false)}
            >
              hold for before
            </button>
            <button
              disabled={tip ? !tip.fields.length : !trial?.parts.length}
              onClick={useTrial}
            >
              use it
            </button>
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
        inert={!!trying && mode !== "directions"}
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
      {helping && (
        <Shortcuts
          on={room.keys}
          setOn={(keys) => setRoom((r) => ({ ...r, keys }))}
          onGuide={guide.restart}
          onClose={() => setHelping(false)}
        />
      )}
      {exporting && <Export p={p} onClose={() => setExporting(false)} />}
    </div>
  );
}
