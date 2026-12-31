import { useState, type ReactNode } from "react";
import { styles, type StyleId } from "../../lib/studio-styles";
import { Specimen } from "./Specimen";

/** Cards to try on. A long shelf starts short, but never hides one that is in use. */
export function Shelf({
  name,
  ids,
  first = ids.length,
  using,
  picked,
  onPick,
  children,
}: {
  name: string;
  ids: readonly StyleId[];
  /** How many to show before someone asks for the rest. */
  first?: number;
  using: (id: StyleId) => boolean;
  picked?: string;
  onPick: (id: StyleId) => void;
  children: ReactNode;
}) {
  const [all, setAll] = useState(false);
  const open =
    all ||
    first >= ids.length ||
    ids.slice(first).some((id) => id === picked || using(id));
  return (
    <>
      <h3>{name}</h3>
      <p className="st-hint">{children}</p>
      <div className="st-shelf" role="group" aria-label={name}>
        {ids.slice(0, open ? ids.length : first).map((id) => (
          <button
            key={id}
            aria-pressed={picked === id}
            onClick={() => onPick(id)}
          >
            <Specimen design={styles[id].design} />
            {styles[id].name.toLowerCase()}
          </button>
        ))}
      </div>
      {!open && (
        <button
          className="st-link"
          aria-label={`show all ${ids.length} ${name}`}
          onClick={() => setAll(true)}
        >
          show all {ids.length}
        </button>
      )}
    </>
  );
}
