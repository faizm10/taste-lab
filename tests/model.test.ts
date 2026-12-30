import test from "node:test";
import assert from "node:assert/strict";
import {
  bits,
  briefs,
  difference,
  exam,
  opening,
  pool,
  rounds,
  studio,
  type Vote,
} from "../lib/gallery";
import { dot, fit, nextPair } from "../lib/model";

test("training and holdout have disjoint briefs and photographic subjects", () => {
  const subjects = new Set(studio.map((b) => Number(b[4])));
  assert.equal(new Set(briefs.map((b) => b[0])).size, briefs.length);
  assert.ok(
    exam.every((p) => p.id >= studio.length && !subjects.has(briefs[p.id][4])),
  );
  assert.ok(pool.every((p) => p.id < studio.length && p.a !== p.b));
});
test("adaptive schedule covers all dimensions and never repeats a family", () => {
  const votes: Vote[] = [];
  for (let i = 0; i < rounds; i++) {
    const pair = nextPair(votes);
    assert.ok(!votes.some((v) => pair.id === v.id));
    votes.push({ ...pair, choice: bits(pair.a)[1] ? "a" : "b" });
  }
  assert.ok(bits(0).every((_, i) => votes.some((v) => difference(v)[i])));
  assert.ok(fit(votes).weights[1] > 0);
  assert.deepEqual(
    nextPair(votes.slice(0, 8)),
    pool.find(
      (p) => p.id === votes[8].id && p.a === votes[8].a && p.b === votes[8].b,
    ),
  );
});
test("ties add evidence of equality, skips add none, reversing votes reverses utility", () => {
  const single = (choice: Vote["choice"]) => fit([{ ...opening, choice }]);
  assert.deepEqual(single("skip"), fit([]));
  assert.equal(dot(single("tie").weights, difference(opening)), 0);
  assert.ok(single("tie").covariance[0][0] < 1);
  assert.ok(
    single("a").weights.every(
      (x, i) => Math.abs(x + single("b").weights[i]) < 1e-10,
    ),
  );
});
