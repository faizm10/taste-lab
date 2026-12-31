import { useMemo } from "react";
import {
  changedGroups,
  designFor,
  edit,
  groupNames,
  groupOf,
  only as pick,
  settle,
  type Field,
  type Group,
  type Profile,
  type Project,
} from "../../lib/studio";
import { directions, strengths, type Strength } from "../../lib/studio-styles";
import type { TemplateId } from "../../lib/studio-templates";
import { Options } from "./controls";
import { groupTitles } from "./Inspector";
import { Shift } from "./Kinds";
import { Preview, type Width } from "./Preview";
import type { Change } from "./useProfile";

export type Search = {
  round: number;
  strength: Strength;
  kept: Group[];
  /** The direction being looked at closely, and which of its changes to use. */
  picked: number | null;
  parts: Field[];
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
  page: TemplateId;
  only: boolean;
  search: Search;
  setSearch: (s: Search) => void;
};
type Look = Pick<Props, "p" | "view" | "only" | "search">;
function useDirections({ p, view, only, search }: Look) {
  // On a project of its own, a shared change could be hidden by what differs there.
  const base = designFor(p, only ? view : undefined);
  const own = only ? {} : p.projects[view];
  const { round, strength, kept } = search;
  const code = JSON.stringify(base);
  const list = useMemo(
    () => directions(base, round, strength, kept),
    // `code` stands for every value in `base`.
    [code, round, strength, kept],
  );
  return {
    list,
    base,
    now: designFor(p, view),
    show: (i: number, parts?: Field[]) =>
      settle({
        ...base,
        ...(parts ? pick(list[i].changes, parts) : list[i].changes),
        ...own,
      }),
  };
}
const say = (list: Group[]) => list.map((g) => groupTitles[g]).join(", ");
const all = (changes: object) => Object.keys(changes) as Field[];

export function DirectionsCanvas(props: Props & { width: Width }) {
  const { p, page, width, search, setSearch } = props;
  const { list, now, show } = useDirections(props);
  const { picked, parts } = search;
  const chosen = picked === null ? undefined : list[picked];
  const card = (label: string, design: typeof now) => (
    <Preview
      design={design}
      page={page}
      brief={p.brief}
      width={width}
      label={label}
    />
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
      {list.map((v, i) => {
        const open = () =>
          setSearch({ ...search, picked: i, parts: all(v.changes) });
        return (
          <figure key={v.name}>
            <figcaption>
              <button onClick={open}>{v.name.toLowerCase()}</button>
              <small>{say(changedGroups(v.changes))}</small>
            </figcaption>
            <div className="st-open" onClick={open}>
              {card(v.name, show(i))}
            </div>
          </figure>
        );
      })}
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
}: Look &
  Pick<Props, "setSearch"> & {
    change: Change;
    onUsed: (name: string) => void;
  }) {
  const { view, only, search, setSearch } = props;
  const { list, base } = useDirections(props);
  const { round, strength, kept, picked, parts } = search;
  const chosen = picked === null ? undefined : list[picked];
  if (chosen) {
    const fields = all(chosen.changes);
    const to = settle({ ...base, ...chosen.changes });
    return (
      <div className="st-inspector st-directions">
        <h2>{chosen.name.toLowerCase()}</h2>
        <p className="st-hint">
          {chosen.why} Take all of it, or only what you like.
        </p>
        {changedGroups(chosen.changes).map((g) => {
          const mine = fields.filter((f) => groupOf(f) === g);
          const some = mine.filter((f) => parts.includes(f)).length;
          return (
            <fieldset className="st-picks" key={g}>
              <legend className="sr">{groupTitles[g]}</legend>
              <label className="st-pick">
                <input
                  type="checkbox"
                  checked={some === mine.length}
                  ref={(box) => {
                    if (box) box.indeterminate = !!some && some < mine.length;
                  }}
                  onChange={() =>
                    setSearch({
                      ...search,
                      parts: [
                        ...parts.filter((f) => !mine.includes(f)),
                        ...(some === mine.length ? [] : mine),
                      ],
                    })
                  }
                />
                <b>{groupTitles[g]}</b>
              </label>
              {mine.map((f) => (
                <label className="st-pick" key={f}>
                  <input
                    type="checkbox"
                    checked={parts.includes(f)}
                    onChange={() =>
                      setSearch({
                        ...search,
                        parts: parts.includes(f)
                          ? parts.filter((x) => x !== f)
                          : [...parts, f],
                      })
                    }
                  />
                  <Shift field={f} from={base} to={to} />
                </label>
              ))}
            </fieldset>
          );
        })}
        <div className="st-actions">
          <button
            className="st-primary"
            disabled={!parts.length}
            onClick={() => {
              const patch = pick(chosen.changes, parts);
              change((x) => edit(x, patch, only ? view : undefined));
              onUsed(chosen.name);
            }}
          >
            {parts.length === fields.length
              ? "use this"
              : `use ${parts.length} of ${fields.length}`}
          </button>
          <button
            className="st-link"
            onClick={() => setSearch({ ...search, picked: null })}
          >
            back to all three
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="st-inspector st-directions">
      <h2>other directions</h2>
      <p className="st-hint">
        One stays close, one changes the structure and one borrows a style. Open
        one to choose what to use.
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
              onChange={() =>
                setSearch({
                  ...search,
                  kept: groupNames.filter((x) =>
                    x === g ? !kept.includes(x) : kept.includes(x),
                  ),
                })
              }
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
