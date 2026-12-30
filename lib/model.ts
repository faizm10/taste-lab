import {
  briefs,
  dimensions,
  difference,
  opening,
  trainingPool,
  byBrief,
  formats,
  type Edition,
  type Vote,
} from "./gallery";
export const dot = (x: number[], y: number[]) =>
  x.reduce((s, v, i) => s + v * y[i], 0);
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const zero = () => dimensions.map(() => 0);
const product = (m: number[][], x: number[]) => m.map((row) => dot(row, x));

// Newton steps on the penalized Bradley–Terry likelihood. Update the
// inverse Hessian directly with rank-one Sherman–Morrison updates.
export function fit(votes: Vote[], penalty = 1) {
  let weights = zero();
  const rows = votes
    .filter((v) => v.choice !== "skip")
    .map((v) => ({
      x: difference(v),
      y: v.choice === "tie" ? 0.5 : v.choice === "a" ? 1 : 0,
    }));
  function step() {
    const gradient = weights.map((w) => -penalty * w);
    const covariance = zero().map((_, i) =>
      zero().map((_, j) => (i === j ? 1 / penalty : 0)),
    );
    for (const { x, y } of rows) {
      const p = sigmoid(dot(weights, x));
      const h = p * (1 - p);
      const u = product(covariance, x),
        factor = h / (1 + h * dot(x, u));
      for (let i = 0; i < x.length; i++) {
        gradient[i] += (y - p) * x[i];
        for (let j = 0; j < x.length; j++)
          covariance[i][j] -= factor * u[i] * u[j];
      }
    }
    return { covariance, delta: product(covariance, gradient) };
  }
  for (let i = 0; i < 12; i++) {
    const { delta } = step();
    weights = weights.map((w, j) => w + delta[j]);
    if (dot(delta, delta) < 1e-12) break;
  }
  return { weights, covariance: step().covariance };
}
export function nextPair(votes: Vote[], edition: Edition = 2, run = 0) {
  const candidates = trainingPool(edition, run);
  if (!votes.length) {
    if (!run) return candidates[0];
    const choices = candidates.filter(
      (p) => byBrief[p.id] === formats[run % formats.length],
    );
    return choices[Math.floor(run / formats.length) % choices.length];
  }
  // Spend one comparison on each format per block, choosing the most
  // informative remaining pair within this constraint.
  const used = new Set(
    votes
      .slice(votes.length - (votes.length % formats.length))
      .map((v) => byBrief[v.id]),
  );
  const previous = byBrief[votes[votes.length - 1].id];
  const seen = new Set(votes.map((v) => v.id));
  const { weights, covariance } = fit(votes);
  const recent = votes.slice(-2).map((v) => briefs[v.id][4]);
  let best = opening,
    high = -1;
  for (const pair of candidates) {
    if (
      edition === 2 &&
      (used.has(byBrief[pair.id]) || byBrief[pair.id] === previous)
    )
      continue;
    if (seen.has(pair.id)) continue;
    const x = difference(pair),
      p = sigmoid(dot(weights, x));
    const gain =
      Math.log1p(p * (1 - p) * dot(x, product(covariance, x))) *
      (recent.includes(briefs[pair.id][4]) ? 0.65 : 1);
    if (gain > high) {
      best = pair;
      high = gain;
    }
  }
  return best;
}
