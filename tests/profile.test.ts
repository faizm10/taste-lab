import test from "node:test";
import assert from "node:assert/strict";
import { empty, seal, vote } from "../lib/study";
import { markdown, profile, representatives } from "../lib/profile";
import { exam, rounds, studio } from "../lib/gallery";
test("exports use only training picks and aggregates", () => {
  let s = empty;
  for (let i = 0; i < rounds; i++) s = vote(s, i === 0 ? "b" : "tie");
  s = seal(s);
  const a = exam.reduce((state) => vote(state, "a"), s);
  const b = exam.reduce((state) => vote(state, "b"), s);
  const p = profile(a);
  assert.deepEqual(p.inferred, profile(b).inferred);
  assert.deepEqual(p.observed.swatches, ["#c4d3ff", "#13318a"]);
  assert.deepEqual(representatives(a), [{ id: 0, value: 16 }]);
  assert.ok(!JSON.stringify(p).includes("answers"));
  assert.ok(!markdown(p).includes(studio[0][0]));
});
test("raw contrasts count only decisive pairs that differ on the axis", () => {
  let s = vote(empty, "a");
  for (let i = 1; i < rounds; i++) s = vote(s, "skip");
  const p = profile(exam.reduce((state) => vote(state, "skip"), seal(s)));
  assert.deepEqual(p.observed.contrasts[0].counts, [0, 1]);
  assert.equal(p.observed.contrasts[2].total, 0);
  assert.equal(p.evaluation.final, null);
});
