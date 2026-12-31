import { useMemo } from "react";
import {
  changedGroups,
  designFor,
  edit,
  groupNames,
  onlyGroups,
  settle,
  strengths,
  variations,
  type Group,
  type Profile,
  type Project,
  type Strength,
} from "../../lib/studio";
import { Options } from "./controls";
import { groupTitles } from "./Inspector";
import { Preview } from "./Preview";
import type { Change } from "./useProfile";

export type Search = {
  round: number;
  strength: Strength;
  kept: Group[];
  /** The direction being looked at closely, and the parts of it to use. */
  picked: number | null;
  parts: Group[];
};
export const firstSearch: Search = {
  round: 0,
  strength: "clear",
  kept: [],
  picked: null,
  parts: [],
};
type Props = {
  p: Profile;
  view: Project;
  only: boolean;
  search: Search;
  setSearch: (s: Search) => void;
};
function useDirections({ p, view, only, search }: Omit<Props, "setSearch">) {
  // On a project of its own, a shared change could be hidden by what differs there.
  const base = designFor(p, only ? view : undefined);
  const own = only ? {} : p.projects[view];
  const { round, strength, kept } = search;
  const code = JSON.stringify(base);
  const list = useMemo(
    () => variations(base, round, strength, kept),
    // `code` stands for every value in `base`.
    [code, round, strength, kept],
  );
  return {
    list,
    now: designFor(p, view),
    show: (i: number, parts?: Group[]) =>
      settle({
        ...base,
        ...(parts ? onlyGroups(list[i].changes, parts) : list[i].changes),
        ...own,
      }),
  };
}
const say = (list: Group[]) => list.map((g) => groupTitles[g]).join(", ");

export function DirectionsCanvas(props: Props) {
  const { p, view, search, setSearch } = props;
  const { list, now, show } = useDirections(props);
  const { picked, parts } = search;
  const chosen = picked === null ? undefined : list[picked];
  const card = (label: string, design: typeof now) => (
    <Preview design={design} project={view} brief={p.brief} label={label} />
  );
  if (chosen)
    return (
      <div className="st-compare st-now-last">
        <figure>
          <figcaption>now</figcaption>
          {card("Your current design", now)}
        </figure>
        <figure>
          <figcaption>{chosen.name.toLowerCase()}</figcaption>
          {card(chosen.name, show(picked!, parts))}
        </figure>
      </div>
    );
  return (
    <div className="st-four st-now-last">
      <figure>
        <figcaption>now</figcaption>
        {card("Your current design", now)}
      </figure>
      {list.map((v, i) => (
        <figure key={v.name}>
          <figcaption>
            <button
              onClick={() =>
                setSearch({
                  ...search,
                  picked: i,
                  parts: changedGroups(v.changes),
                })
              }
            >
              {v.name.toLowerCase()}
            </button>
            <small>{say(changedGroups(v.changes))}</small>
          </figcaption>
          <div
            className="st-open"
            onClick={() =>
              setSearch({
                ...search,
                picked: i,
                parts: changedGroups(v.changes),
              })
            }
          >
            {card(v.name, show(i))}
          </div>
        </figure>
      ))}
      {!list.length && (
        <p className="st-hint">
          Everything is being kept, so there’s nothing left to change. Let go of
          a part to see directions.
        </p>
      )}
    </div>
  );
}
export function DirectionsPanel({
  change,
  onUsed,
  ...props
}: Props & { change: Change; onUsed: (name: string) => void }) {
  const { view, only, search, setSearch } = props;
  const { list } = useDirections(props);
  const { round, strength, kept, picked, parts } = search;
  const chosen = picked === null ? undefined : list[picked];
  const toggle = (from: Group[], g: Group) =>
    groupNames.filter((x) => (x === g ? !from.includes(x) : from.includes(x)));
  if (chosen)
    return (
      <div className="st-inspector st-directions">
        <h2>{chosen.name.toLowerCase()}</h2>
        <p className="st-hint">Take all of it, or only the parts you like.</p>
        <fieldset className="st-parts">
          <legend>use its</legend>
          {changedGroups(chosen.changes).map((g) => (
            <label key={g}>
              <input
                type="checkbox"
                checked={parts.includes(g)}
                onChange={() =>
                  setSearch({ ...search, parts: toggle(parts, g) })
                }
              />
              <span>{groupTitles[g]}</span>
            </label>
          ))}
        </fieldset>
        <button
          className="st-primary"
          disabled={!parts.length}
          onClick={() => {
            const patch = onlyGroups(chosen.changes, parts);
            change((x) => edit(x, patch, only ? view : undefined));
            onUsed(chosen.name);
          }}
        >
          use{" "}
          {parts.length === changedGroups(chosen.changes).length
            ? "this"
            : "these parts"}
        </button>
        <button
          className="st-link"
          onClick={() => setSearch({ ...search, picked: null })}
        >
          back to all three
        </button>
      </div>
    );
  return (
    <div className="st-inspector st-directions">
      <h2>other directions</h2>
      <p className="st-hint">
        The same page and words, taken three ways from where you are now. Open
        one to compare it and choose what to use.
      </p>
      <Options
        name="how far to go"
        value={strength}
        options={(Object.keys(strengths) as Strength[]).map((value) => ({
          value,
          label: value,
        }))}
        onChange={(v) => setSearch({ ...search, strength: v })}
      />
      <fieldset className="st-parts">
        <legend>keep my</legend>
        {groupNames.map((g) => (
          <label key={g}>
            <input
              type="checkbox"
              checked={kept.includes(g)}
              onChange={() => setSearch({ ...search, kept: toggle(kept, g) })}
            />
            <span>{groupTitles[g]}</span>
          </label>
        ))}
      </fieldset>
      <button
        className="st-primary"
        onClick={() => setSearch({ ...search, round: round + 1 })}
      >
        show three more
      </button>
      {round > 0 && (
        <button
          className="st-link"
          onClick={() => setSearch({ ...search, round: round - 1 })}
        >
          back to the last three
        </button>
      )}
    </div>
  );
}
