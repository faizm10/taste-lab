import type { ComponentProps, ReactNode } from "react";
import { inspiredBy, moreIds, readOn, siteIds } from "../../lib/studio-looks";
import { Shelf } from "./Shelf";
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
import {
  blend,
  linkOf,
  styleIds,
  styles,
  type StyleId,
} from "../../lib/studio-styles";
import { applyLook, lookParts, wearLook } from "../../lib/studio-look";
import { Slider } from "./controls";
import { countSources, groupTitles } from "./Inspector";
import { Yours } from "./Yours";

const shelves: {
  name: string;
  ids: readonly StyleId[];
  first?: number;
  about: ReactNode;
}[] = [
  {
    name: "styles",
    ids: styleIds,
    about:
      "Try a style on, then take only the parts you want. Mix as many as you like.",
  },
  {
    name: "from sites",
    ids: siteIds,
    first: 4,
    about: `Our reading of eight home pages on ${readOn}, in the closest fonts we have. None of these companies is involved.`,
  },
  {
    name: "more styles",
    ids: moreIds,
    first: 4,
    about: (
      <>
        Inspired by{" "}
        <a href={inspiredBy.url} target="_blank" rel="noopener noreferrer">
          {inspiredBy.name}
        </a>{" "}
        by {inspiredBy.by}. Thank you.
      </>
    ),
  },
];

/** A style, or the look of someone’s own references, being tried on. Nothing is kept until it is used. */
export type Trial = { id: StyleId | "yours"; parts: Group[]; amount: number };

/** Parts already set by hand start switched off, so trying a style never costs them. */
export const tryOn = (p: Profile, id: StyleId, scope?: Project): Trial => {
  const free = groupNames.filter((g) =>
    scope
      ? true
      : !(groups[g] as readonly Field[]).some((f) => p.origins[f] === "set"),
  );
  return { id, parts: free.length ? free : [...groupNames], amount: 100 };
};
/** Nothing when the references would change nothing. */
export const tryYours = (p: Profile, scope?: Project): Trial | null => {
  const parts = lookParts(p, scope);
  return parts.length ? { id: "yours", parts, amount: 100 } : null;
};
export const trialName = (t: Trial) =>
  t.id === "yours" ? "yours" : styles[t.id].name.toLowerCase();
export function tried(p: Profile, t: Trial, scope?: Project) {
  const { id, parts, amount } = t;
  return id === "yours"
    ? wearLook(p, parts, amount / 100, scope)
    : blend(
        designFor(p, scope),
        Object.fromEntries(parts.map((g) => [g, id])),
        amount / 100,
      );
}
export function applyTrial(p: Profile, t: Trial, scope?: Project): Profile {
  if (t.id === "yours") return applyLook(p, t.parts, t.amount / 100, scope);
  const next = tried(p, t, scope);
  const changes = changesIn(designFor(p, scope), next);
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
  waiting,
  onTry,
  onThings,
  onOpen,
}: {
  p: Profile;
  scope?: Project;
  trial: Trial | null;
  setTrial: (t: Trial | null) => void;
  onUse: () => void;
  onGroup: (g: Group) => void;
  /** Takes everything one style lent back out. */
  onDrop: (id: StyleId) => void;
} & Pick<
  ComponentProps<typeof Yours>,
  "waiting" | "onTry" | "onThings" | "onOpen"
>) {
  const moved = trial
    ? changedGroups(changesIn(designFor(p, scope), tried(p, trial, scope)))
    : [];
  const all = trial?.id === "yours" ? lookParts(p, scope) : groupNames;
  const link = trial && trial.id !== "yours" ? linkOf(trial.id) : undefined;
  const parts = trial && (
    <div className="st-trial-parts">
      <h3>{trialName(trial)}</h3>
      <p className="st-hint">
        {trial.id === "yours"
          ? "Only what your references show. Anything you set yourself stays."
          : styles[trial.id].note}
        {link && (
          <>
            {" "}
            Inspired by{" "}
            <a href={link} target="_blank" rel="noopener noreferrer">
              their site
            </a>
            . Not affiliated.
          </>
        )}
      </p>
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
        {all.map((g) => (
          <label key={g}>
            <input
              type="checkbox"
              checked={trial.parts.includes(g)}
              onChange={() =>
                setTrial({
                  ...trial,
                  parts: all.filter((x) =>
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
      {trial.parts.length < all.length && (
        <button
          className="st-link"
          onClick={() => setTrial({ ...trial, parts: [...all] })}
        >
          take everything
        </button>
      )}
      <div className="st-actions">
        <button className="st-primary" disabled={!moved.length} onClick={onUse}>
          use this mix
        </button>
        <button className="st-link" onClick={() => setTrial(null)}>
          cancel
        </button>
      </div>
    </div>
  );
  return (
    <div className="st-mix">
      <Yours {...{ p, scope, trial, waiting, onTry, onThings, onOpen }} />
      {trial?.id === "yours" && parts}
      {shelves.map(({ name, ids, first, about }) => (
        <section className="st-rack" key={name}>
          <Shelf
            {...{ name, ids, first }}
            picked={trial?.id}
            using={(id) => fields.some((f) => p.from?.[f] === id)}
            onPick={(id) =>
              setTrial(trial?.id === id ? null : tryOn(p, id, scope))
            }
          >
            {about}
          </Shelf>
          {trial && (ids as readonly string[]).includes(trial.id) && parts}
        </section>
      ))}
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
          {(Object.keys(styles) as StyleId[])
            .filter((id) => fields.some((f) => p.from?.[f] === id))
            .map((id) => (
              <button key={id} className="st-link" onClick={() => onDrop(id)}>
                take {styles[id].name.toLowerCase()} out
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
