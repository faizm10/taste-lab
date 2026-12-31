import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";
import type { Field } from "../../lib/studio";

/** Where one value came from, and the one thing worth doing about it. */
export type Source = {
  kind: "yours" | "lent";
  /** Such as “From Swiss”. */
  says: string;
  does: string;
  act: () => void;
};
export const Sources = createContext<(f: Field) => Source | null>(() => null);
/** A full dot is a choice made by hand. A ring is borrowed. Nothing means undecided. */
export function Mark({ of, name }: { of?: Field; name: string }) {
  const source = useContext(Sources);
  const s = of && source(of);
  if (!s) return null;
  return (
    <button
      type="button"
      className="st-mark"
      data-kind={s.kind}
      aria-label={`${name}: ${s.says} ${s.does}`}
      title={`${s.says} ${s.does}`}
      onClick={s.act}
    >
      <i />
    </button>
  );
}

/** A text field that keeps what is typed and hands it over on Enter or when left. */
export function Entry({
  value,
  onCommit,
  ...rest
}: {
  value: string;
  onCommit: (value: string) => void;
} & Omit<React.ComponentProps<"input">, "value" | "onChange">) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== value) onCommit(draft);
    setDraft(null);
  };
  return (
    <input
      {...rest}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape" && draft !== null) {
          e.stopPropagation();
          setDraft(null);
        }
      }}
    />
  );
}
export function Slider({
  of,
  name,
  value,
  range: [min, max, step],
  unit = "",
  show = (v) => v,
  read = (v) => v,
  onChange,
}: {
  of?: Field;
  name: string;
  value: number;
  range: readonly [number, number, number];
  unit?: string;
  /** Lets a control show a friendlier number than the one it stores. */
  show?: (v: number) => number;
  read?: (v: number) => number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="st-slider">
      <Mark of={of} name={name} />
      <label htmlFor={id}>{name}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${show(value)}${unit}`}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as object}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="st-number">
        <Entry
          value={String(show(value))}
          inputMode="decimal"
          aria-label={`${name}, exact`}
          onCommit={(text) => {
            const v = Number(text.replace("−", "-").replace(",", "."));
            if (text.trim() && Number.isFinite(v)) onChange(read(v));
          }}
        />
        <span aria-hidden>{unit}</span>
      </span>
    </div>
  );
}
export function Options<T extends string>({
  of,
  name,
  value,
  options,
  onChange,
}: {
  of?: Field;
  name: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <fieldset className="st-options">
      <legend>{name}</legend>
      <Mark of={of} name={name} />
      <div>
        {options.map((o) => (
          <label key={o.value}>
            <input
              type="radio"
              name={id}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
/** Says something once to a screen reader and on screen, then clears. */
export function useNote() {
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), 7000);
    return () => clearTimeout(timer);
  }, [note]);
  return [note, setNote] as const;
}
