import { difference, exam, rounds, type Vote } from "../lib/gallery";
import { dot, sigmoid, nextPair } from "../lib/model";
import { predictions, measure } from "../lib/study";
let seed = 31;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const variants = [0, 0.5, 1, 2, 4];
const count = 400;
const totals = variants.map(() => [0, 0, 0]);
for (let i = 0; i < count; i++) {
  const weights = Array.from({ length: 7 }, () => 3 * (random() - 0.5));
  function sample(pair: (typeof exam)[number]) {
    return random() < sigmoid(dot(weights, difference(pair))) ? "a" : "b";
  }
  const votes: Vote[] = [];
  for (let j = 0; j < rounds; j++) {
    const pair = nextPair(votes);
    votes.push({ ...pair, choice: sample(pair) });
  }
  const answers = exam.map(sample);
  variants.forEach((l, k) => {
    const r = measure(
      l ? predictions(votes, l) : exam.map(() => 0.5),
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
