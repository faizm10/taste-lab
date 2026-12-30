import {
  deckCount,
  heldOut,
  type Edition,
  difference,
  rounds,
  type Vote,
  type Choice,
} from "./gallery";
import { fit, nextPair, sigmoid, dot } from "./model";
import { isAnswers, type Answers } from "./taste";

export const key = "taste-lab:v2";
export const originalKey = "taste-lab:v1";
export const checkpoints = [8, 16, rounds];
export type Session = {
  edition: Edition;
  run?: number;
  quick?: boolean;
  train: Vote[];
  lock: number[][] | null;
  answers: Choice[];
  conditioned?: "a" | "b";
  demo?: Choice;
  /** Traits the person settled on their result. Never read by the model or the test. */
  confirmed?: Answers;
};
export const empty: Session = {
  edition: 2,
  train: [],
  lock: null,
  answers: [],
};
export const lengthOf = (s: Session) => (s.quick ? 12 : rounds);
export const stagesOf = (s: Session) => (s.quick ? [4, 8, 12] : checkpoints);
export const examOf = (s: Session) => heldOut(s.edition, s.run, s.quick);
export const newStudy = (s: Session): Session => ({
  ...empty,
  edition: s.edition,
  quick: s.quick,
  run: ((s.run ?? 0) + 1) % deckCount,
});
export function challengeCode(s: Session) {
  if (!s.run && !s.quick) return "challenge-v" + s.edition;
  return "challenge-v3-" + s.edition + "-" + (s.run ?? 0) + "-" + lengthOf(s);
}
export function challengeStudy(code: string): Session | null {
  if (code === "challenge-v1" || code === "challenge-v2")
    return { ...empty, edition: code.endsWith("1") ? 1 : 2 };
  const m = /^challenge-v3-([12])-(\d{1,2})-(12|24)$/.exec(code);
  if (!m || Number(m[2]) >= deckCount) return null;
  return {
    ...empty,
    edition: m[1] === "1" ? 1 : 2,
    run: Number(m[2]),
    quick: m[3] === "12",
  };
}
export function predictions(
  train: Vote[],
  penalty = 2,
  edition: Edition = 2,
  run = 0,
  quick = false,
) {
  const { weights } = fit(train, penalty);
  return heldOut(edition, run, quick).map((pair) =>
    Number(sigmoid(dot(weights, difference(pair))).toFixed(8)),
  );
}
export function decisive(c: Choice) {
  return c === "a" || c === "b";
}
export function decision(p: number) {
  return p >= 0.5 ? "a" : "b";
}
export function vote(s: Session, choice: Choice): Session {
  if (s.lock) {
    if (s.answers.length >= examOf(s).length) return s;
    return { ...s, answers: [...s.answers, choice] };
  }
  if (s.train.length >= lengthOf(s)) return s;
  const train = [
    ...s.train,
    { ...nextPair(s.train, s.edition, s.run), choice },
  ];
  return { ...s, train };
}
export function seal(s: Session): Session {
  if (
    s.lock ||
    s.train.length !== lengthOf(s) ||
    !s.train.some((v) => decisive(v.choice))
  )
    return s;
  return {
    ...s,
    lock: stagesOf(s).map((k) =>
      predictions(s.train.slice(0, k), 2, s.edition, s.run, s.quick),
    ),
  };
}
export function interval(hits: number, n: number) {
  const z = 1.96,
    p = hits / n,
    d = 1 + (z * z) / n,
    center = p + (z * z) / (2 * n);
  const spread = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n);
  return [
    Math.max(0, (center - spread) / d),
    Math.min(1, (center + spread) / d),
  ];
}
export function measure(probabilities: number[], answers: Choice[]) {
  const rows = answers.flatMap((c, i) =>
    decisive(c) ? [{ p: probabilities[i], actual: c }] : [],
  );
  const n = rows.length;
  if (!n) return null;
  const hits = rows.filter((v) => decision(v.p) === v.actual).length;
  const brier =
    rows.reduce((a, v) => a + (v.p - Number(v.actual === "a")) ** 2, 0) / n;
  const confidence = rows.reduce((a, v) => a + Math.max(v.p, 1 - v.p), 0) / n;
  return {
    n,
    hits,
    accuracy: hits / n,
    interval: interval(hits, n),
    confidence,
    brier,
  };
}
export function report(s: Session) {
  if (!s.lock || s.answers.length !== examOf(s).length)
    throw Error("Incomplete study");
  const stages = s.lock.map((ps) => measure(ps, s.answers));
  return {
    stages,
    final: stages.at(-1)!,
    baseline: measure(
      s.answers.map(() => 0.5),
      s.answers,
    ),
  };
}
export const percent = (n: number) => Math.round(n * 100) + "%";

// Never silently replace an unrecognized save or accept a changed test forecast.
export function restore(raw: string): Session {
  const s = JSON.parse(raw) as Session;
  if (s.edition === undefined) s.edition = 1;
  if (
    (s.run !== undefined &&
      (!Number.isInteger(s.run) || s.run < 0 || s.run >= deckCount)) ||
    (s.quick !== undefined && typeof s.quick !== "boolean")
  )
    throw Error("Invalid deck");
  const valid = (c: Choice) => ["a", "b", "skip", "tie"].includes(c);
  if (
    !Array.isArray(s.train) ||
    s.train.length > lengthOf(s) ||
    !Array.isArray(s.answers) ||
    s.answers.length > examOf(s).length ||
    !s.answers.every(valid)
  )
    throw Error("Invalid session");

  if (s.edition !== 1 && s.edition !== 2) throw Error("Unknown edition");
  let replay: Session = {
    ...empty,
    edition: s.edition,
    run: s.run,
    quick: s.quick,
  };
  for (const v of s.train) {
    if (!valid(v.choice)) throw Error("Invalid vote");
    replay = vote(replay, v.choice);
  }
  if (s.lock !== null) replay = seal(replay);
  if (
    JSON.stringify(replay.train) !== JSON.stringify(s.train) ||
    JSON.stringify(replay.lock) !== JSON.stringify(s.lock) ||
    (!replay.lock && s.answers.length)
  )
    throw Error("Invalid lock");
  if (
    s.conditioned !== undefined &&
    (s.answers.length !== examOf(s).length || !decisive(s.conditioned))
  )
    throw Error("Invalid presentation");
  if (s.demo !== undefined && (!s.conditioned || !valid(s.demo)))
    throw Error("Invalid response");
  if (
    s.confirmed !== undefined &&
    (s.answers.length !== examOf(s).length || !isAnswers(s.confirmed))
  )
    throw Error("Invalid answers");
  return s;
}
