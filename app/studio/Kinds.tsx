// What each kind of project does differently, in one place.
import { X } from "lucide-react";
import {
  designFor,
  edit,
  fieldNames,
  follow,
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
        <span aria-hidden>→</span>
        <span className="sr">to</span>
        <b>{one(to)}</b>
      </small>
    </span>
  );
}
export function Kinds({
  p,
  change,
  view,
  page,
  onView,
}: {
  p: Profile;
  change: Change;
  view: Project;
  page: TemplateId;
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
        const useful = (Object.keys(tips.part) as Field[]).filter(
          (f) => tips.part[f] !== mine[f],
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
                  <ul>
                    {own.map((f) => (
                      <li key={f}>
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
                    <button
                      className="st-link"
                      onClick={() => change((q) => edit(q, tips.part, x))}
                    >
                      suggest settings for {name}
                    </button>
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
