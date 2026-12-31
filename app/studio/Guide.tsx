// A first walk through the workspace, one line at a time. Each step is done by doing it.
import { useState } from "react";

const steps = [
  [
    "mix",
    "Mix in a second style.",
    "Choose one in styles to try it on. If you like it, use it.",
  ],
  [
    "own",
    "Now overrule it.",
    "Choose anything on the page to open its controls, then change one value.",
  ],
  [
    "project",
    "A dashboard needs other things than a shop.",
    "Look at the suggested settings in projects and use the ones you agree with.",
  ],
  [
    "export",
    "Hand it over.",
    "Export writes the files and tells you what to say to your agent.",
  ],
] as const;
export type Step = (typeof steps)[number][0];
const where = "taste-lab:studio-guide";
const over = "done";
const read = () => {
  try {
    return localStorage.getItem(where);
  } catch {
    return null;
  }
};
const write = (v: string) => {
  try {
    localStorage.setItem(where, v);
  } catch {
    // Without storage the walkthrough starts over next time.
  }
};

/** Shown to newcomers, and to anyone who asks for it. It remembers how far they got. */
export function useGuide(newcomer: boolean) {
  const [step, setStep] = useState<Step | null>(() => {
    const at = read();
    if (at === over || (!at && !newcomer)) return null;
    return steps.find(([id]) => id === at)?.[0] ?? steps[0][0];
  });
  const go = (next: Step | null) => {
    write(next ?? over);
    setStep(next);
  };
  const after = (id: Step) =>
    steps[steps.findIndex(([x]) => x === id) + 1]?.[0] ?? null;
  return {
    step,
    restart: () => go(steps[0][0]),
    skip: () => go(null),
    next: () => step && go(after(step)),
    /** Moves on only when this was the step being shown. */
    did: (id: Step) => {
      if (step === id) go(after(id));
    },
  };
}

export function Guide({
  guide,
  onShow,
}: {
  guide: ReturnType<typeof useGuide>;
  onShow: (step: Step) => void;
}) {
  const at = steps.findIndex(([id]) => id === guide.step);
  if (at < 0) return null;
  const [id, what, how] = steps[at];
  return (
    <section className="st-guide" aria-label="Walkthrough">
      <p role="status">
        <span aria-label={`Step ${at + 1} of ${steps.length}`}>
          {at + 1}/{steps.length}
        </span>
        <b>{what}</b> {how}
      </p>
      <div>
        <button onClick={() => onShow(id)}>show me</button>
        {id !== "export" && <button onClick={guide.next}>next</button>}
        <button onClick={guide.skip}>
          {id === "export" ? "finish" : "skip all"}
        </button>
      </div>
    </section>
  );
}
