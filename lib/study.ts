import {
  exam,
  heldOut,
  type Edition,
  difference,
  rounds,
  type Vote,
  type Choice,
} from "./gallery";
import { fit, nextPair, sigmoid, dot } from "./model";

export const key = "taste-lab:v2";
export const originalKey = "taste-lab:v1";
export const checkpoints = [8, 16, rounds];
export type Session = {
  edition: Edition;
  train: Vote[];
  lock: number[][] | null;
  answers: Choice[];
  conditioned?: "a" | "b";
  demo?: Choice;
};
export const empty: Session = {
  edition: 2,
  train: [],
  lock: null,
  answers: [],
};
export function predictions(train: Vote[], penalty = 2, edition: Edition = 2) {
  const { weights } = fit(train, penalty);
  return heldOut(edition).map((pair) =>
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
    if (s.answers.length >= exam.length) return s;
    return { ...s, answers: [...s.answers, choice] };
  }
  if (s.train.length >= rounds) return s;
  const train = [...s.train, { ...nextPair(s.train, s.edition), choice }];
  return { ...s, train };
}
export function seal(s: Session): Session {
  if (
    s.lock ||
    s.train.length !== rounds ||
    !s.train.some((v) => decisive(v.choice))
  )
    return s;
  return {
    ...s,
    lock: checkpoints.map((k) =>
      predictions(s.train.slice(0, k), 2, s.edition),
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
  if (!s.lock || s.answers.length !== exam.length)
    throw Error("Incomplete study");
  const stages = s.lock.map((ps) => measure(ps, s.answers));
  return {
    stages,
    final: stages.at(-1)!,
    baseline: measure(
      exam.map(() => 0.5),
      s.answers,
    ),
  };
}
export const percent = (n: number) => Math.round(n * 100) + "%";

// Never silently replace an unrecognized save or accept a changed test forecast.
export function restore(raw: string): Session {
  const s = JSON.parse(raw) as Session;
  const valid = (c: Choice) => ["a", "b", "skip", "tie"].includes(c);
  if (
    !Array.isArray(s.train) ||
    s.train.length > rounds ||
    !Array.isArray(s.answers) ||
    s.answers.length > exam.length ||
    !s.answers.every(valid)
  )
    throw Error("Invalid session");
  if (s.edition === undefined) s.edition = 1;
  if (s.edition !== 1 && s.edition !== 2) throw Error("Unknown edition");
  let replay = { ...empty, edition: s.edition };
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
    (s.answers.length !== exam.length || !decisive(s.conditioned))
  )
    throw Error("Invalid presentation");
  if (s.demo !== undefined && (!s.conditioned || !valid(s.demo)))
    throw Error("Invalid response");
  return s;
}
