import {
  difference,
  heldOut,
  deckCount,
  rounds,
  type Vote,
} from "../lib/gallery";
import { dot, sigmoid, nextPair } from "../lib/model";
import { predictions, measure, stagesOf, empty } from "../lib/study";
const edition = process.argv[3] === "original" ? 1 : 2;
const quick = process.argv[3] === "quick";
const rotate = quick || process.argv[3] === "rotate";
const checkpoints = stagesOf({ ...empty, quick });
let seed = Number(process.argv[2] ?? 31);
console.log("Synthetic benchmark, seed", seed);
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const variants = [0, 0.5, 1, 2, 4];
const count = 400;
const learning = checkpoints.map(() => [0, 0]);
const totals = variants.map(() => [0, 0, 0]);
for (let i = 0; i < count; i++) {
  const run = rotate ? i % deckCount : 0;
  const exam = heldOut(edition, run, quick);
  const weights = Array.from({ length: 7 }, () => 3 * (random() - 0.5));
  function sample(pair: (typeof exam)[number]) {
    return random() < sigmoid(dot(weights, difference(pair))) ? "a" : "b";
  }
  const votes: Vote[] = [];
  for (let j = 0; j < (quick ? 12 : rounds); j++) {
    const pair = nextPair(votes, edition, run);
    votes.push({ ...pair, choice: sample(pair) });
  }
  const answers = exam.map(sample);
  checkpoints.forEach((n, k) => {
    const r = measure(
      predictions(votes.slice(0, n), 2, edition, run, quick),
      answers,
    )!;
    learning[k][0] += r.accuracy / count;
    learning[k][1] += r.brier / count;
  });
  variants.forEach((l, k) => {
    const r = measure(
      l ? predictions(votes, l, edition, run, quick) : exam.map(() => 0.5),
      answers,
    )!;
    totals[k][0] += r.accuracy / count;
    totals[k][1] += r.brier / count;
    totals[k][2] += r.confidence / count;
  });
}
console.table(
  variants.map((l, i) => ({
    penalty: l || "always A",
    accuracy: totals[i][0],
    brier: totals[i][1],
    confidence: totals[i][2],
  })),
);

console.table(
  checkpoints.map((n, i) => ({
    comparisons: n,
    accuracy: learning[i][0],
    brier: learning[i][1],
  })),
);
