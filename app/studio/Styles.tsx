import {
  changedGroups,
  changesIn,
  designFor,
  edit,
  fields,
  groupNames,
  groups,
  only as pick,
  reset,
  type Design,
  type Field,
  type Group,
  type Profile,
  type Project,
} from "../../lib/studio";
import { blend, styleIds, styles, type StyleId } from "../../lib/studio-styles";
import { Slider } from "./controls";
import { countSources, groupTitles } from "./Inspector";
import { Specimen } from "./Specimen";

/** A style being tried on. Nothing is kept until it is used. */
export type Trial = { id: StyleId; parts: Group[]; amount: number };

/** Parts already set by hand start switched off, so trying a style never costs them. */
export const tryOn = (p: Profile, id: StyleId, scope?: Project): Trial => {
  const free = groupNames.filter((g) =>
    scope
      ? true
      : !(groups[g] as readonly Field[]).some((f) => p.origins[f] === "set"),
  );
  return { id, parts: free.length ? free : [...groupNames], amount: 100 };
};
export const tried = (base: Design, t: Trial) =>
  blend(
    base,
    Object.fromEntries(t.parts.map((g) => [g, t.id])),
    t.amount / 100,
  );
export function applyStyle(p: Profile, t: Trial, scope?: Project): Profile {
  const base = designFor(p, scope);
  const next = tried(base, t);
  const changes = changesIn(base, next);
  const taken = t.parts.flatMap((g) => groups[g] as readonly Field[]);
  // Values that already matched count as part of the style too, unless chosen by hand.
  const patch = {
    ...pick(
      next,
      taken.filter((f) => p.origins[f] !== "set"),
    ),
    ...changes,
  };
  return edit(p, patch, scope, "style", t.id);
}

export const takeOut = (p: Profile, id: StyleId) =>
  reset(
    p,
    fields.filter((f) => p.from?.[f] === id),
  );

export function Styles({
  p,
  scope,
  trial,
  setTrial,
  onUse,
  onGroup,
  onDrop,
}: {
  p: Profile;
  scope?: Project;
  trial: Trial | null;
  setTrial: (t: Trial | null) => void;
  onUse: () => void;
  onGroup: (g: Group) => void;
  /** Takes everything one style lent back out. */
  onDrop: (id: StyleId) => void;
}) {
  const moved = trial
    ? changedGroups(
        changesIn(designFor(p, scope), tried(designFor(p, scope), trial)),
      )
    : [];
  return (
    <div className="st-mix">
      <p className="st-hint">
        Try a style on, then take only the parts you want. Mix as many as you
        like.
      </p>
      <div className="st-shelf" role="group" aria-label="Styles">
        {styleIds.map((id) => {
          const d: Design = styles[id].design;
          return (
            <button
              key={id}
              aria-pressed={trial?.id === id}
              onClick={() =>
                setTrial(trial?.id === id ? null : tryOn(p, id, scope))
              }
            >
              <Specimen design={d} />
              {styles[id].name.toLowerCase()}
            </button>
          );
        })}
      </div>
      {!trial && !scope && (
        <div className="st-trial-parts">
          <h3>in the mix</h3>
          <ul className="st-recipe">
            {groupNames.map((g) => (
              <li key={g}>
                <button onClick={() => onGroup(g)}>
                  <span>{groupTitles[g]}</span>
                  <small>
                    {countSources(p, groups[g])
                      .map(([who]) => who)
                      .join(", ")}
                  </small>
                </button>
              </li>
            ))}
          </ul>
          {styleIds
            .filter((id) => fields.some((f) => p.from?.[f] === id))
            .map((id) => (
              <button key={id} className="st-link" onClick={() => onDrop(id)}>
                take {styles[id].name.toLowerCase()} out
              </button>
            ))}
        </div>
      )}
      {trial && (
        <div className="st-trial-parts">
          <h3>{styles[trial.id].name.toLowerCase()}</h3>
          <p className="st-hint">{styles[trial.id].note}</p>
          <Slider
            name="how much"
            value={trial.amount}
            range={[10, 100, 5]}
            unit="%"
            onChange={(v) =>
              setTrial({ ...trial, amount: Math.min(100, Math.max(10, v)) })
            }
          />
          <fieldset className="st-parts">
            <legend>take its</legend>
            {groupNames.map((g) => (
              <label key={g}>
                <input
                  type="checkbox"
                  checked={trial.parts.includes(g)}
                  onChange={() =>
                    setTrial({
                      ...trial,
                      parts: groupNames.filter((x) =>
                        x === g
                          ? !trial.parts.includes(x)
                          : trial.parts.includes(x),
                      ),
                    })
                  }
                />
                <span>{groupTitles[g]}</span>
              </label>
            ))}
          </fieldset>
          {trial.parts.length < groupNames.length && (
            <button
              className="st-link"
              onClick={() => setTrial({ ...trial, parts: [...groupNames] })}
            >
              take everything
            </button>
          )}
          <div className="st-actions">
            <button
              className="st-primary"
              disabled={!moved.length}
              onClick={onUse}
            >
              use this mix
            </button>
            <button className="st-link" onClick={() => setTrial(null)}>
              cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
