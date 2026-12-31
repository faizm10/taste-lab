import { useState, type ReactNode } from "react";
import { fromLch, isHex, toLch, type Lch } from "../../lib/color";
import {
  changesIn,
  checks,
  colorFields,
  designFor,
  edit,
  fieldNames,
  fixContrast,
  follow,
  fontList,
  fontOf,
  fonts,
  groupNames,
  groups,
  moves,
  ownFont,
  projectNames,
  ranges,
  reset,
  spaceSize,
  spaceWord,
  typeSize,
  words,
  type ColorField,
  type Design,
  type Field,
  type Group,
  type Profile,
  type Project,
} from "../../lib/studio";
import { styles } from "../../lib/studio-styles";
import { Entry, Mark, Options, Slider, Sources, type Source } from "./controls";
import type { Change } from "./useProfile";

export const groupTitles: Record<Group, string> = {
  color: "color",
  type: "type",
  space: "spacing",
  layout: "composition",
  corners: "corners and surfaces",
  parts: "buttons and fields",
  image: "imagery",
  texture: "texture",
  motion: "motion",
};
const colorNames: Record<ColorField, string> = {
  paper: "background",
  ink: "text",
  accent: "accent",
  support: "second accent",
};
type Set = (patch: Partial<Design>, tag?: string) => void;
type Panel = { d: Design; set: Set };

const list = <T extends string>(from: Record<T, string>) =>
  (Object.keys(from) as T[]).map((value) => ({ value, label: from[value] }));

function Mix({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  // A gray has no hue of its own, so remember the last one while it is adjusted.
  const [kept, setKept] = useState<Lch>(() => toLch(value));
  const now = fromLch(kept.L, kept.C, kept.h) === value ? kept : toLch(value);
  const put = (part: Partial<Lch>) => {
    const next = { ...now, ...part };
    setKept(next);
    onChange(fromLch(next.L, next.C, next.h));
  };
  const degrees = ((((now.h * 180) / Math.PI) % 360) + 360) % 360;
  return (
    <>
      <Slider
        name="lightness"
        value={Math.round(now.L * 100)}
        range={[0, 100, 1]}
        unit="%"
        onChange={(v) => put({ L: Math.min(100, Math.max(0, v)) / 100 })}
      />
      <Slider
        name="strength"
        value={Math.round(now.C * 100)}
        range={[0, 32, 1]}
        onChange={(v) => put({ C: Math.min(32, Math.max(0, v)) / 100 })}
      />
      <Slider
        name="hue"
        value={Math.round(degrees)}
        range={[0, 360, 1]}
        unit="°"
        onChange={(v) => put({ h: (v * Math.PI) / 180 })}
      />
    </>
  );
}
function Color({ d, set, swatches }: Panel & { swatches: string[] }) {
  const [field, setField] = useState<ColorField>("accent");
  const value = d[field];
  const pick = (hex: string) => set({ [field]: hex }, field);
  const failing = checks(d).some((c) => !c.ok);
  return (
    <>
      <div className="st-wells" role="group" aria-label="Color to edit">
        {colorFields.map((f) => (
          <button
            key={f}
            aria-pressed={f === field}
            onClick={() => setField(f)}
          >
            <i style={{ background: d[f] }} />
            {colorNames[f]}
          </button>
        ))}
      </div>
      <div className="st-hex">
        <Mark of={field} name={colorNames[field]} />
        <input
          type="color"
          aria-label={`Pick the ${colorNames[field]} color`}
          value={value}
          onChange={(e) => pick(e.target.value)}
        />
        <Entry
          key={field}
          aria-label={`${colorNames[field]} hex value`}
          value={value}
          spellCheck={false}
          maxLength={9}
          onCommit={(text) => {
            let hex = "#" + text.trim().replace(/^#/, "").toLowerCase();
            if (/^#[0-9a-f]{3}$/.test(hex))
              hex = "#" + [...hex.slice(1)].map((c) => c + c).join("");
            if (isHex(hex)) pick(hex);
          }}
        />
      </div>
      <Mix key={field} value={value} onChange={pick} />
      {swatches.length > 0 && (
        <div className="st-swatches">
          <span>from your references and taste</span>
          <div>
            {swatches.map((hex) => (
              <button
                key={hex}
                aria-label={`Use ${hex} for ${colorNames[field]}`}
                title={hex}
                onClick={() => set({ [field]: hex })}
              >
                <i style={{ background: hex }} />
              </button>
            ))}
          </div>
        </div>
      )}
      <Slider
        of="contrast"
        name="contrast"
        value={d.contrast}
        range={ranges.contrast}
        onChange={(contrast) => set({ contrast }, "contrast")}
      />
      <p className="st-hint">
        Softens or sharpens secondary text, lines and surfaces.
      </p>
      <dl className="st-checks">
        {checks(d).map((c) => (
          <div key={c.name} className={c.ok ? "" : "bad"}>
            <dt>{c.name}</dt>
            <dd>
              {(Math.floor(c.ratio * 10) / 10).toFixed(1)}
              <span>{c.ok ? " passes" : ` needs ${c.needs}`}</span>
            </dd>
          </div>
        ))}
      </dl>
      <Options
        of="coverage"
        name="accent use"
        value={d.coverage}
        options={list(words.coverage)}
        onChange={(coverage) => set({ coverage })}
      />
      {failing && (
        <button
          className="st-link"
          onClick={() => set(changesIn(d, fixContrast(d)))}
        >
          fix with the smallest change
        </button>
      )}
    </>
  );
}
function FontPicker({
  of,
  name,
  value,
  onChange,
}: {
  of: Field;
  name: string;
  value: string;
  onChange: (id: string) => void;
}) {
  const now = fontOf(value);
  const own = value.startsWith("own:");
  return (
    <div className="st-font-row">
      <Mark of={of} name={`${name} font`} />
      <details className="st-font">
        <summary>
          <span>{name}</span>
          <b style={{ fontFamily: fontList(value) }}>{now.name}</b>
        </summary>
        <div role="group" aria-label={`${name} font`}>
          {fonts.map((f) => (
            <button
              key={f.id}
              aria-pressed={f.id === value}
              style={{ fontFamily: fontList(f.id) }}
              onClick={() => onChange(f.id)}
            >
              {f.name}
            </button>
          ))}
          <label>
            a font you have
            <Entry
              value={own ? now.name : ""}
              placeholder="Its name"
              maxLength={40}
              onCommit={(text) => {
                const id = ownFont(text);
                if (id.length > 4) onChange(id);
              }}
            />
          </label>
          <p className="st-hint">
            Shows here only if it’s installed on this device. Check its license
            before you use it.
          </p>
        </div>
      </details>
    </div>
  );
}
function Type({ d, set }: Panel) {
  const face = fontOf(d.display);
  const [light, heavy] = face.weights;
  return (
    <>
      <FontPicker
        of="display"
        name="headings"
        value={d.display}
        onChange={(display) => set({ display })}
      />
      <div className="st-scale" aria-hidden>
        {[7, 5, 4, 2].map((i) => (
          <span
            key={i}
            style={
              i === 2
                ? { fontFamily: fontList(d.text), fontSize: typeSize(d, i) }
                : {
                    fontFamily: fontList(d.display),
                    fontWeight: d.weight,
                    fontStyle: d.italic ? "italic" : undefined,
                    letterSpacing: `${d.tracking}em`,
                    fontSize: Math.min(64, typeSize(d, i)),
                  }
            }
          >
            Ag <small>{typeSize(d, i)}</small>
          </span>
        ))}
      </div>
      {light < heavy ? (
        <Slider
          of="weight"
          name="weight"
          value={d.weight}
          range={[light, heavy, 10]}
          onChange={(weight) =>
            set({ weight: Math.min(heavy, Math.max(light, weight)) }, "weight")
          }
        />
      ) : (
        <p className="st-hint">
          {face.name} comes in one weight, {light}.
        </p>
      )}
      {face.italic && (
        <Options
          of="italic"
          name="style"
          value={d.italic ? "italic" : "upright"}
          options={[
            { value: "upright", label: "upright" },
            { value: "italic", label: "italic" },
          ]}
          onChange={(v) => set({ italic: v === "italic" })}
        />
      )}
      <Slider
        of="tracking"
        name="letter spacing"
        value={d.tracking}
        range={ranges.tracking}
        unit="em"
        onChange={(tracking) => set({ tracking }, "tracking")}
      />
      <Slider
        of="ratio"
        name="size steps"
        value={d.ratio}
        range={ranges.ratio}
        unit="×"
        onChange={(ratio) => set({ ratio }, "ratio")}
      />
      <Options
        of="casing"
        name="case"
        value={d.casing}
        options={list(words.casing)}
        onChange={(casing) => set({ casing })}
      />
      <FontPicker
        of="text"
        name="text"
        value={d.text}
        onChange={(text) => set({ text })}
      />
      <Slider
        of="size"
        name="text size"
        value={d.size}
        range={ranges.size}
        unit="px"
        onChange={(size) => set({ size }, "size")}
      />
      <Slider
        of="leading"
        name="line height"
        value={d.leading}
        range={ranges.leading}
        onChange={(leading) => set({ leading }, "leading")}
      />
      <Slider
        of="measure"
        name="line length"
        value={d.measure}
        range={ranges.measure}
        unit="ch"
        onChange={(measure) => set({ measure }, "measure")}
      />
      <FontPicker
        of="label"
        name="labels"
        value={d.label}
        onChange={(label) => set({ label })}
      />
      <Options
        of="labels"
        name="label case"
        value={d.labels}
        options={list(words.labels)}
        onChange={(labels) => set({ labels })}
      />
    </>
  );
}
function Space({ d, set }: Panel) {
  return (
    <>
      <Slider
        of="space"
        name={spaceWord(d.space)}
        value={d.space}
        range={ranges.space}
        unit="×"
        onChange={(space) => set({ space }, "space")}
      />
      <div className="st-steps" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i}>
            <i style={{ width: spaceSize(d, i) }} />
            {spaceSize(d, i)}
          </span>
        ))}
      </div>
    </>
  );
}
/** Little plans: filled boxes are pictures or color, strokes are words and lines. */
const plan = (path: string, box = "") => (
  <svg viewBox="0 0 40 28" aria-hidden>
    {box && <path d={box} fill="currentColor" />}
    <path d={path} stroke="currentColor" strokeWidth="1.6" fill="none" />
  </svg>
);
const framePlans: Record<Design["frame"], ReactNode> = {
  open: plan("M4 7h20M4 12h14M4 20h30M4 25h24"),
  hang: plan("M3 5h6M3 18h6M14 5h22M14 10h18M14 18h22M14 23h14"),
  framed: plan("M2 2h36v24H2zM2 9h36M2 18h36M16 9v17M28 18v8"),
  panels: plan("", "M2 2h36v9H2zM2 13h17v13H2zM21 13h17v13H21z"),
};
const leadPlans: Record<Design["lead"], ReactNode> = {
  even: plan("M3 9h13M3 14h10M3 19h6", "M21 4h16v20H21z"),
  type: plan("M3 6h34M3 12h28", "M3 19h34v6H3z"),
  image: plan("M3 11h7M3 16h5", "M14 2h24v24H14z"),
};
const navPlans: Record<Design["nav"], ReactNode> = {
  bar: plan("M3 6h8M24 6h4M31 6h5M2 11h36"),
  center: plan("M14 5h12M8 11h6M17 11h6M26 11h6"),
  pill: plan("M10 3h20a4 4 0 0 1 0 9H10a4 4 0 0 1 0-9M11 7.5h5M22 7.5h6"),
  side: plan("M3 5h6M3 11h5M3 15h5M3 19h5M13 1v26"),
};
const drawn = <T extends string>(
  from: Record<T, string>,
  plans: Record<T, ReactNode>,
) =>
  list(from).map(({ value, label }) => ({
    value,
    label: (
      <>
        {plans[value]}
        {label}
      </>
    ),
  }));
const drawings: Record<Design["arrange"], [number, number, number, number]> = {
  split: [21, 4, 15, 20],
  stack: [4, 14, 32, 10],
  full: [0, 0, 40, 14],
};
function Layout({ d, set }: Panel) {
  return (
    <>
      <Options
        of="frame"
        name="page frame"
        value={d.frame}
        options={drawn(words.frame, framePlans)}
        onChange={(frame) => set({ frame })}
      />
      <Options
        of="lead"
        name="what leads"
        value={d.lead}
        options={drawn(words.lead, leadPlans)}
        onChange={(lead) => set({ lead })}
      />
      <Options
        of="nav"
        name="navigation"
        value={d.nav}
        options={drawn(words.nav, navPlans)}
        onChange={(nav) => set({ nav })}
      />
      <Options
        of="arrange"
        name="image and text"
        value={d.arrange}
        options={(["split", "stack", "full"] as const).map((value) => {
          const [x, y, width, height] = drawings[value];
          const text = { split: [8, 13], stack: [4, 8], full: [18, 23] }[value];
          return {
            value,
            label: (
              <>
                <svg viewBox="0 0 40 28" aria-hidden>
                  <rect {...{ x, y, width, height }} fill="currentColor" />
                  {text.map((at, i) => (
                    <path
                      key={at}
                      d={`M4 ${at}h${i ? 8 : 13}`}
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  ))}
                </svg>
                {
                  {
                    split: "side by side",
                    stack: "stacked",
                    full: "full width",
                  }[value]
                }
              </>
            ),
          };
        })}
        onChange={(arrange) => set({ arrange })}
      />
      <Options
        of="align"
        name="headings"
        value={d.align}
        options={list(words.align)}
        onChange={(align) => set({ align })}
      />
      <Options
        of="rules"
        name="dividing lines"
        value={d.rules}
        options={list(words.rules)}
        onChange={(rules) => set({ rules })}
      />
      <Slider
        of="shift"
        name="off the grid"
        value={d.shift}
        range={ranges.shift}
        unit="px"
        onChange={(shift) => set({ shift }, "shift")}
      />
    </>
  );
}
function Corners({ d, set }: Panel) {
  return (
    <>
      <Slider
        of="radius"
        name="corner radius"
        value={d.radius}
        range={ranges.radius}
        unit="px"
        onChange={(radius) => set({ radius }, "radius")}
      />
      <Options
        of="controls"
        name="buttons"
        value={d.controls}
        options={list(words.controls)}
        onChange={(controls) => set({ controls })}
      />
      <Options
        of="surface"
        name="surfaces"
        value={d.surface}
        options={list(words.surface)}
        onChange={(surface) => set({ surface })}
      />
      {(d.surface === "line" || d.surface === "hard") && (
        <Slider
          of="stroke"
          name="border"
          value={d.stroke}
          range={ranges.stroke}
          unit="px"
          onChange={(stroke) => set({ stroke }, "stroke")}
        />
      )}
    </>
  );
}
function Pieces({ d, set }: Panel) {
  return (
    <>
      <Options
        of="button"
        name="main buttons"
        value={d.button}
        options={list(words.button)}
        onChange={(button) => set({ button })}
      />
      <Options
        of="field"
        name="form fields"
        value={d.field}
        options={list(words.field)}
        onChange={(field) => set({ field })}
      />
      <Options
        of="link"
        name="links in text"
        value={d.link}
        options={list(words.link)}
        onChange={(link) => set({ link })}
      />
      <Options
        of="chart"
        name="charts"
        value={d.chart}
        options={list(words.chart)}
        onChange={(chart) => set({ chart })}
      />
    </>
  );
}
function Motion({ d, set }: Panel) {
  return (
    <>
      <Options
        of="motion"
        name="movement"
        value={d.motion}
        options={list(words.motion)}
        onChange={(motion) => set({ motion })}
      />
      <div
        className="st-motion"
        key={d.motion}
        aria-hidden
        style={{
          animationDuration: `${moves[d.motion][0] * 2 || 1}ms`,
          animationTimingFunction: `cubic-bezier(${moves[d.motion][1].join()})`,
        }}
      />
      <Options
        of="hover"
        name="under the pointer"
        value={d.hover}
        options={list(words.hover)}
        onChange={(hover) => set({ hover })}
      />
      <p className="st-hint">
        Turn on “use the page” above the canvas to feel it on real controls.
      </p>
    </>
  );
}
function Imagery({ d, set }: Panel) {
  return (
    <>
      <Options
        of="image"
        name="pictures"
        value={d.image}
        options={list(words.image)}
        onChange={(image) => set({ image })}
      />
      {d.image !== "none" && (
        <>
          <Options
            of="crop"
            name="crop"
            value={d.crop}
            options={list(words.crop)}
            onChange={(crop) => set({ crop })}
          />
          <Options
            of="shape"
            name="edges"
            value={d.shape}
            options={list(words.shape)}
            onChange={(shape) => set({ shape })}
          />
        </>
      )}
      <p className="st-hint">
        The pictures are stand-ins. Your file describes the kind to use.
      </p>
    </>
  );
}
function Texture({ d, set }: Panel) {
  return (
    <>
      <Options
        of="texture"
        name="background"
        value={d.texture}
        options={list(words.texture)}
        onChange={(texture) => set({ texture })}
      />
      {d.texture !== "none" && (
        <Slider
          of="amount"
          name="amount"
          value={d.amount}
          range={ranges.amount}
          unit="%"
          onChange={(amount) => set({ amount }, "amount")}
        />
      )}
    </>
  );
}
const panels = {
  type: Type,
  space: Space,
  layout: Layout,
  corners: Corners,
  parts: Pieces,
  motion: Motion,
  image: Imagery,
  texture: Texture,
};
/** A short value for the closed row, so the whole direction can be read at once. */
const summary = (g: Group, d: Design) =>
  g === "type"
    ? fontOf(d.display).name +
      (d.text === d.display ? "" : ` / ${fontOf(d.text).name}`)
    : g === "space"
      ? `${spaceWord(d.space)}, ${d.space}×`
      : g === "layout"
        ? `${words.frame[d.frame]}, ${words.nav[d.nav]} navigation`
        : g === "corners"
          ? `${d.radius ? `${d.radius}px` : "square"}, ${words.surface[d.surface]}`
          : g === "image"
            ? words.image[d.image]
            : g === "texture"
              ? words.texture[d.texture]
              : g === "parts"
                ? `${words.button[d.button]}, ${words.field[d.field]}`
                : g === "motion"
                  ? `${words.motion[d.motion]}, ${words.hover[d.hover]}`
                  : "";

/** Who decided a value, in the fewest words. */
export function sourceOf(p: Profile, f: Field) {
  const o = p.origins[f];
  const id = p.from?.[f];
  return o === "set"
    ? "yours"
    : o === "taste"
      ? "your taste"
      : o === "style"
        ? id
          ? styles[id].name.toLowerCase()
          : "a style"
        : "undecided";
}
/** How many values each source decided, most first. */
export function countSources(p: Profile, list: readonly Field[]) {
  const all = new Map<string, number>();
  for (const f of list)
    all.set(sourceOf(p, f), (all.get(sourceOf(p, f)) ?? 0) + 1);
  return [...all].sort((a, b) => b[1] - a[1]);
}

export function Inspector({
  p,
  change,
  view,
  only,
  setOnly,
  open,
  setOpen,
  swatches,
}: {
  p: Profile;
  change: Change;
  view: Project;
  /** Edits apply to the project on screen instead of every project. */
  only: boolean;
  setOnly: (only: boolean) => void;
  open: Group | null;
  setOpen: (group: Group | null) => void;
  swatches: string[];
}) {
  const scope = only ? view : undefined;
  const d = designFor(p, scope);
  const set: Set = (patch, tag) =>
    change((x) => edit(x, patch, scope), tag && `${scope ?? "all"}:${tag}`);
  const own = Object.keys(p.projects[view] ?? {}) as Field[];
  const name = projectNames[view].toLowerCase();
  const keep = (f: Field, project?: Project) =>
    change((x) => edit(x, { [f]: designFor(x, project)[f] }, project));
  const source = (f: Field): Source | null => {
    if (only) {
      if (!own.includes(f)) return null;
      const lent = p.lent?.[view]?.[f];
      return lent
        ? {
            kind: "lent",
            says:
              lent === "tip"
                ? `Suggested for ${name}.`
                : lent === "taste"
                  ? `From your references, for ${name}.`
                  : `From a style, for ${name}.`,
            does: "Press to keep it as yours.",
            act: () => keep(f, view),
          }
        : {
            kind: "yours",
            says: `Set by you for ${name}.`,
            does: "Press to use the shared one.",
            act: () => change((x) => follow(x, view, [f])),
          };
    }
    const who = sourceOf(p, f);
    return who === "undecided"
      ? null
      : who === "yours"
        ? {
            kind: "yours",
            says: "Set by you.",
            does: "Press to reset it.",
            act: () => change((x) => reset(x, [f])),
          }
        : {
            kind: "lent",
            says: `From ${who}.`,
            does: "Press to keep it as yours.",
            act: () => keep(f),
          };
  };
  return (
    <Sources.Provider value={source}>
      <div className="st-inspector">
        <h2 className="sr">design</h2>
        <Options
          name="changes apply to"
          value={only ? "one" : "all"}
          options={[
            { value: "all", label: "every project" },
            { value: "one", label: `only ${name}` },
          ]}
          onChange={(v) => setOnly(v === "one")}
        />
        {groupNames.map((g) => {
          const mine = groups[g] as readonly Field[];
          const departs = mine.filter((f) => own.includes(f));
          const origins = mine.map((f) => p.origins[f]);
          const state = only
            ? departs.length
              ? "own"
              : "shared"
            : origins.every((o) => o === "set")
              ? "set"
              : origins.some((o) => o === "set")
                ? "part"
                : origins.some(Boolean)
                  ? origins.some((o) => o === "taste")
                    ? "taste"
                    : "style"
                  : "start";
          const isOpen = open === g;
          const counted = countSources(p, mine);
          const mark = only
            ? departs.length
              ? departs.some((f) => !p.lent?.[view]?.[f])
                ? "yours"
                : "lent"
              : undefined
            : state === "set" || state === "part"
              ? "yours"
              : state === "start"
                ? undefined
                : "lent";
          const Panel = g === "color" ? null : panels[g];
          return (
            <section key={g} id={`st-${g}`} data-open={isOpen || undefined}>
              <h3>
                <button
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : g)}
                >
                  <span data-kind={mark}>{groupTitles[g]}</span>
                  {g === "color" ? (
                    <>
                      {checks(d).some((c) => !c.ok) && (
                        <span className="st-warn">hard to read</span>
                      )}
                      <span className="st-dots" aria-hidden>
                        {colorFields.map((f) => (
                          <i key={f} style={{ background: d[f] }} />
                        ))}
                      </span>
                    </>
                  ) : (
                    <small>{summary(g, d)}</small>
                  )}
                </button>
              </h3>
              {isOpen && (
                <div className="st-group">
                  <div className="st-origin">
                    <span>
                      {only
                        ? departs.length
                          ? `Different for ${name}.`
                          : "Same as every project."
                        : counted.length === 1
                          ? ({
                              yours: "Set by you.",
                              undecided:
                                "A starting value, not a preference yet.",
                            }[counted[0][0]] ??
                            `From ${counted[0][0]}, not confirmed yet.`)
                          : counted
                              .map(([who, n]) =>
                                who === "yours"
                                  ? `${n} set by you`
                                  : who === "undecided"
                                    ? `${n} undecided`
                                    : `${n} from ${who}`,
                              )
                              .join(", ") + "."}
                    </span>
                    {state === "own" && (
                      <button
                        onClick={() => change((x) => follow(x, view, mine))}
                      >
                        use the shared one
                      </button>
                    )}
                    {!only && state !== "set" && (
                      <button
                        onClick={() =>
                          change((x) =>
                            edit(
                              x,
                              Object.fromEntries(
                                mine.map((f) => [f, designFor(x)[f]]),
                              ),
                            ),
                          )
                        }
                      >
                        keep this
                      </button>
                    )}
                    {(state === "set" || state === "part") && (
                      <button onClick={() => change((x) => reset(x, mine))}>
                        reset
                      </button>
                    )}
                  </div>
                  {!only && departs.length > 0 && (
                    <p className="st-hint">
                      Different for {name}:{" "}
                      {departs.map((f) => fieldNames[f]).join(", ")}. Changing{" "}
                      {departs.length === 1 ? "it" : "them"} here won’t show on
                      this page.{" "}
                      <button className="st-link" onClick={() => setOnly(true)}>
                        Edit only {name}
                      </button>
                    </p>
                  )}
                  {Panel ? (
                    <Panel d={d} set={set} />
                  ) : (
                    <Color d={d} set={set} swatches={swatches} />
                  )}
                </div>
              )}
            </section>
          );
        })}
        <p className="st-hint st-legend">
          <i data-kind="yours" /> set by you <i data-kind="lent" /> borrowed or
          suggested. No mark means undecided.
        </p>
      </div>
    </Sources.Provider>
  );
}
