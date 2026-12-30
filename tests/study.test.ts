import test from "node:test";
import assert from "node:assert/strict";
import { rounds, exam } from "../lib/gallery";
import {
  vote,
  empty,
  report,
  seal,
  measure,
  restore,
  interval,
  type Session,
} from "../lib/study";

function train() {
  let s = empty;
  for (let i = 0; i < rounds; i++) s = vote(s, i % 3 ? "a" : "b");
  return s;
}
test("forecasts sealed before first answer, stable on reload and independent of test votes", () => {
  const s = seal(train()),
    saved = JSON.stringify(s.lock);
  assert.equal(s.answers.length, 0);
  assert.equal(s.lock?.length, 3);
  const run = (c: "a" | "b") =>
    exam.reduce<Session>((state) => restore(JSON.stringify(vote(state, c))), s);
  const a = run("a"),
    b = run("b");
  assert.equal(JSON.stringify(a.lock), saved);
  assert.deepEqual(a.lock, b.lock);
  assert.equal(report(a).final!.hits + report(b).final!.hits, exam.length);
  assert.deepEqual(vote(a, "b"), a);
  a.lock![2][0] = 0;
  assert.throws(() => restore(JSON.stringify(a)));
});
test("honest denominator, calibration and Wilson bounds", () => {
  assert.equal(measure([0.4, 0.8], ["skip", "tie"]), null);
  const r = measure([0.75, 0.75, 0.9, 0.1], ["a", "b", "tie", "skip"])!;
  assert.equal(r.n, 2);
  assert.equal(r.hits, 1);
  assert.equal(r.brier, 0.3125);
  assert.equal(r.confidence, 0.75);
  assert.ok(Math.abs(interval(6, 8)[0] - 0.4093) < 0.001);
  assert.ok(Math.abs(interval(6, 8)[1] - 0.9285) < 0.001);
});
test("skipping every pair yields no predictions and an unfinished test cannot be scored", () => {
  let s = empty;
  for (let i = 0; i < rounds; i++) s = vote(s, "skip");
  assert.equal(seal(s).lock, null);
  assert.throws(() => report(seal(train())));
});
