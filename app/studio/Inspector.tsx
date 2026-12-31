import { useState } from "react";
import { fromLch, isHex, toLch, type Lch } from "../../lib/color";
import {
  changesIn,
  checks,
  colorFields,
  designFor,
  edit,
  fixContrast,
  follow,
  fontList,
  fontOf,
  fonts,
  groupNames,
  groups,
  lineOf,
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
import { Entry, Options, Slider } from "./controls";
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
  name,
  value,
  onChange,
}: {
  name: string;
  value: string;
  onChange: (id: string) => void;
}) {
  const now = fontOf(value);
  const own = value.startsWith("own:");
  return (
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
  );
}
function Type({ d, set }: Panel) {
  const face = fontOf(d.display);
  const [light, heavy] = face.weights;
  return (
    <>
      <FontPicker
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
        name="letter spacing"
        value={d.tracking}
        range={ranges.tracking}
        unit="em"
        onChange={(tracking) => set({ tracking }, "tracking")}
      />
      <Slider
        name="size steps"
        value={d.ratio}
        range={ranges.ratio}
        unit="×"
        onChange={(ratio) => set({ ratio }, "ratio")}
      />
      <Options
        name="case"
        value={d.casing}
        options={list(words.casing)}
        onChange={(casing) => set({ casing })}
      />
      <FontPicker
        name="text"
        value={d.text}
        onChange={(text) => set({ text })}
      />
      <Slider
        name="text size"
        value={d.size}
        range={ranges.size}
        unit="px"
        onChange={(size) => set({ size }, "size")}
      />
      <Slider
        name="line height"
        value={d.leading}
        range={ranges.leading}
        onChange={(leading) => set({ leading }, "leading")}
      />
      <Slider
        name="line length"
        value={d.measure}
        range={ranges.measure}
        unit="ch"
        onChange={(measure) => set({ measure }, "measure")}
      />
      <FontPicker
        name="labels"
        value={d.label}
        onChange={(label) => set({ label })}
      />
      <Options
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
const drawings: Record<Design["arrange"], [number, number, number, number]> = {
  split: [21, 4, 15, 20],
  stack: [4, 14, 32, 10],
  full: [0, 0, 40, 14],
};
function Layout({ d, set }: Panel) {
  return (
    <>
      <Options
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
        name="headings"
        value={d.align}
        options={list(words.align)}
        onChange={(align) => set({ align })}
      />
      <Options
        name="dividing lines"
        value={d.rules}
        options={list(words.rules)}
        onChange={(rules) => set({ rules })}
      />
      <Slider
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
        name="corner radius"
        value={d.radius}
        range={ranges.radius}
        unit="px"
        onChange={(radius) => set({ radius }, "radius")}
      />
      <Options
        name="buttons"
        value={d.controls}
        options={list(words.controls)}
        onChange={(controls) => set({ controls })}
      />
      <Options
        name="surfaces"
        value={d.surface}
        options={list(words.surface)}
        onChange={(surface) => set({ surface })}
      />
      {(d.surface === "line" || d.surface === "hard") && (
        <Slider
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
        name="main buttons"
        value={d.button}
        options={list(words.button)}
        onChange={(button) => set({ button })}
      />
      <Options
        name="form fields"
        value={d.field}
        options={list(words.field)}
        onChange={(field) => set({ field })}
      />
      <Options
        name="links in text"
        value={d.link}
        options={list(words.link)}
        onChange={(link) => set({ link })}
      />
    </>
  );
}
function Motion({ d, set }: Panel) {
  return (
    <>
      <Options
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
        name="pictures"
        value={d.image}
        options={list(words.image)}
        onChange={(image) => set({ image })}
      />
      {d.image !== "none" && (
        <>
          <Options
            name="crop"
            value={d.crop}
            options={list(words.crop)}
            onChange={(crop) => set({ crop })}
          />
          <Options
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
        name="background"
        value={d.texture}
        options={list(words.texture)}
        onChange={(texture) => set({ texture })}
      />
      {d.texture !== "none" && (
        <Slider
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
        ? `${words.arrange[d.arrange]}, ${d.align === "center" ? "centered" : "to one side"}`
        : g === "corners"
          ? `${d.radius ? `${d.radius}px` : "square"}, ${words.surface[d.surface]}`
          : g === "image"
            ? words.image[d.image]
            : g === "texture"
              ? words.texture[d.texture]
              : g === "parts"
                ? `${words.button[d.button]}, ${words.field[d.field]}`
                : g === "motion"
                  ? words.motion[d.motion]
                  : "";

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
  return (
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
        const Panel = g === "color" ? null : panels[g];
        return (
          <section key={g} id={`st-${g}`} data-open={isOpen || undefined}>
            <h3>
              <button
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : g)}
              >
                <span>{groupTitles[g]}</span>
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
                    {
                      {
                        own: `Different for ${name}.`,
                        shared: "Same as every project.",
                        set: "Set by you.",
                        part: "Partly set by you.",
                        taste: "A guess from your taste.",
                        style: "From a style, not confirmed yet.",
                        start: "A starting value, not a preference yet.",
                      }[state]
                    }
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
                    {projectNames[view]} has its own{" "}
                    {lineOf[g](designFor(p, view), (f) => departs.includes(f))
                      .map((l) => l.split(":")[0].toLowerCase())
                      .join(" and ")}
                    , so some changes won’t show on this page.{" "}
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
    </div>
  );
}
