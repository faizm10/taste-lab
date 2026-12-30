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

import {
  deckCount,
  trainingPool,
  byBrief,
  studio,
  briefs,
} from "../lib/gallery";
import {
  challengeCode,
  challengeStudy,
  examOf,
  lengthOf,
  newStudy,
} from "../lib/study";
test("consecutive decks never share a training design or a test family", () => {
  for (const edition of [1, 2] as const) {
    const exams = new Set<string>();
    for (let run = 0; run < deckCount; run++) {
      const next = newStudy({ ...empty, edition, run });
      const variants = new Set(
        trainingPool(edition, run).flatMap((p) => [
          p.id + "-" + p.a,
          p.id + "-" + p.b,
        ]),
      );
      for (const p of trainingPool(edition, next.run)) {
        assert.ok(
          !variants.has(p.id + "-" + p.a) && !variants.has(p.id + "-" + p.b),
        );
      }
      const current = examOf({ ...empty, edition, run });
      assert.ok(
        current.every(
          (p) => p.id >= studio.length && briefs[p.id][4] >= 6 && p.a !== p.b,
        ),
      );
      assert.ok(!examOf(next).some((p) => current.some((q) => q.id === p.id)));
      exams.add(JSON.stringify(current));
    }
    assert.equal(exams.size, deckCount);
  }
});
test("quick and full studies replay after restart, including shared exams", () => {
  for (const quick of [true, false])
    for (let run = 0; run < deckCount; run++) {
      let s: Session = { ...empty, quick, run };
      const exam = examOf(s);
      assert.equal(exam.length, quick ? 4 : 8);
      if (quick) assert.equal(new Set(exam.map((p) => byBrief[p.id])).size, 4);
      for (let i = 0; i < lengthOf(s); i++) s = vote(s, i % 2 ? "a" : "b");
      assert.equal(new Set(s.train.map((p) => p.id)).size, lengthOf(s));
      assert.deepEqual(examOf(challengeStudy(challengeCode(s))!), exam);
      s = seal(s);
      assert.equal(s.lock![2].length, exam.length);
      for (const _ of exam) s = vote(s, "a");
      assert.deepEqual(restore(JSON.stringify(s)), s);
      assert.equal(report(s).final?.n, exam.length);
    }
  assert.throws(() => restore(JSON.stringify({ ...empty, run: 64 })));
  assert.equal(challengeStudy("challenge-v3-2-99-12"), null);
});
