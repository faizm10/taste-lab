// What each kind of project does differently, in one place.
import { X } from "lucide-react";
import {
  changesIn,
  colorFields,
  designFor,
  edit,
  fieldNames,
  follow,
  only as pick,
  projectNames,
  projects,
  valueOf,
  type Design,
  type Field,
  type Profile,
  type Project,
} from "../../lib/studio";
import { advice } from "../../lib/studio-styles";
import { templates, type TemplateId } from "../../lib/studio-templates";
import type { Change } from "./useProfile";

/** Suggested settings being looked at. Nothing is kept until they are used. */
export type Tip = { project: Project; fields: Field[] };
export const tipChanges = (p: Profile, x: Project) =>
  changesIn(designFor(p, x), advice[x].part);
export const applyTip = (p: Profile, t: Tip) =>
  edit(p, pick(tipChanges(p, t.project), t.fields), t.project, "tip");
const identity: [string, readonly Field[]][] = [
  ["colors", colorFields],
  ["fonts", ["display", "text", "label"]],
];

export const keepLayout = (
  p: Profile,
  view: Project,
  page?: TemplateId,
): Profile => {
  const { [view]: _, ...rest } = p.layouts ?? {};
  return { ...p, layouts: page ? { ...rest, [view]: page } : rest };
};
const isColor = (v: unknown) => typeof v === "string" && v.startsWith("#");
export function Shift({
  field,
  from,
  to,
}: {
  field: Field;
  from: Design;
  to: Design;
}) {
  const one = (d: Design) =>
    isColor(d[field]) ? (
      <i style={{ background: String(d[field]) }} title={String(d[field])} />
    ) : (
      valueOf(field, d)
    );
  return (
    <span className="st-shift">
      <span>{fieldNames[field]}</span>
      <small>
        {one(from)}
        <span>
          <span aria-hidden>→ </span>
          <span className="sr">to</span>
          <b>{one(to)}</b>
        </span>
      </small>
    </span>
  );
}
export function Kinds({
  p,
  change,
  view,
  page,
  tip,
  setTip,
  onUseTip,
  onView,
}: {
  p: Profile;
  change: Change;
  view: Project;
  page: TemplateId;
  tip: Tip | null;
  setTip: (tip: Tip | null) => void;
  onUseTip: () => void;
  onView: (project: Project) => void;
}) {
  const shared = designFor(p);
  return (
    <div className="st-kinds">
      <p className="st-hint">
        Every kind follows your shared design. Change one here and only it
        differs.
      </p>
      {projects.map((x) => {
        const mine = designFor(p, x);
        const own = Object.keys(p.projects[x] ?? {}) as Field[];
        const layout = p.layouts?.[x];
        const open = x === view;
        const name = projectNames[x].toLowerCase();
        const tips = advice[x];
        const useful = Object.keys(tipChanges(p, x)) as Field[];
        const tried = { ...mine, ...tips.part };
        const looking = tip?.project === x ? tip : null;
        const kept = identity.filter(
          ([, list]) => !list.some((f) => own.includes(f)),
        );
        const others = projects.filter((o) => o !== x && p.projects[o]);
        return (
          <section key={x} data-open={open || undefined}>
            <h3>
              <button aria-expanded={open} onClick={() => onView(x)}>
                <span>{name}</span>
                <small>
                  {[
                    layout && "layout kept",
                    own.length &&
                      `${own.length} ${own.length === 1 ? "change" : "changes"}`,
                  ]
                    .filter(Boolean)
                    .join(", ") || "shared"}
                </small>
              </button>
            </h3>
            {open && (
              <div>
                <p className="st-line">
                  <span>
                    layout:{" "}
                    {layout ? templates[layout].name.toLowerCase() : "open"}
                  </span>
                  {layout !== page && (
                    <button
                      className="st-link"
                      onClick={() => change((q) => keepLayout(q, x, page))}
                    >
                      keep “{templates[page].name.toLowerCase()}”
                    </button>
                  )}
                  {layout === page && (
                    <button
                      className="st-link"
                      onClick={() => change((q) => keepLayout(q, x))}
                    >
                      let go
                    </button>
                  )}
                </p>
                {own.length > 0 && (
                  <p className="st-hint">
                    {kept.length
                      ? `Keeps your shared ${kept.map(([k]) => k).join(" and ")}.`
                      : "Has its own colors and fonts, so little ties it to your shared design."}
                  </p>
                )}
                {own.length > 0 && (
                  <ul>
                    {own.map((f) => (
                      <li key={f}>
                        <span
                          className="st-who"
                          data-kind={p.lent?.[x]?.[f] ? "lent" : "yours"}
                          title={
                            {
                              tip: "Suggested",
                              style: "From a style",
                              taste: "From your references",
                              set: "Set by you",
                            }[p.lent?.[x]?.[f] ?? "set"]
                          }
                        >
                          <span className="sr">
                            {
                              {
                                tip: "suggested",
                                style: "from a style",
                                taste: "from your references",
                                set: "set by you",
                              }[p.lent?.[x]?.[f] ?? "set"]
                            }
                          </span>
                        </span>
                        <Shift field={f} from={shared} to={mine} />
                        <button
                          aria-label={`Use the shared ${fieldNames[f]}`}
                          onClick={() => change((q) => follow(q, x, [f]))}
                        >
                          <X />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {useful.length > 0 && (
                  <div className="st-tip">
                    <p>{tips.why}</p>
                    {!looking && (
                      <button
                        className="st-link"
                        onClick={() => setTip({ project: x, fields: useful })}
                      >
                        look at {useful.length} suggested{" "}
                        {useful.length === 1 ? "setting" : "settings"}
                      </button>
                    )}
                    {looking && (
                      <>
                        {useful.map((f) => (
                          <label className="st-pick" key={f}>
                            <input
                              type="checkbox"
                              checked={looking.fields.includes(f)}
                              onChange={() =>
                                setTip({
                                  ...looking,
                                  fields: useful.filter((y) =>
                                    y === f
                                      ? !looking.fields.includes(y)
                                      : looking.fields.includes(y),
                                  ),
                                })
                              }
                            />
                            <Shift field={f} from={mine} to={tried} />
                          </label>
                        ))}
                        <div className="st-actions">
                          <button
                            className="st-primary"
                            disabled={!looking.fields.length}
                            onClick={onUseTip}
                          >
                            {looking.fields.length === useful.length
                              ? "use these"
                              : `use ${looking.fields.length} of ${useful.length}`}
                          </button>
                          <button
                            className="st-link"
                            onClick={() => setTip(null)}
                          >
                            cancel
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
                {others.map((o) => (
                  <button
                    key={o}
                    className="st-link"
                    onClick={() => change((q) => edit(q, q.projects[o]!, x))}
                  >
                    copy changes from {projectNames[o].toLowerCase()}
                  </button>
                ))}
                {own.length > 1 && (
                  <button
                    className="st-link"
                    onClick={() => change((q) => follow(q, x))}
                  >
                    use the shared design again
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
