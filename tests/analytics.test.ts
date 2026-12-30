import test from "node:test";
import assert from "node:assert/strict";
import { clean, kindOf, track } from "../lib/analytics";

test("analytics drops unknown events, fields and values", () => {
  assert.equal(clean("$autocapture", {}), null);
  assert.equal(clean("constructor", {}), null);
  assert.deepEqual(
    clean("vote_recorded", {
      phase: "training",
      position: 3,
      kind: "pick",
      edition: 2,
      length: "quick",
      challenge: false,
      choice: "a",
      id: 7,
      value: 96,
      toString: "x",
    }),
    {
      phase: "training",
      position: 3,
      kind: "pick",
      edition: 2,
      length: "quick",
      challenge: false,
    },
  );
  assert.deepEqual(clean("vote_recorded", { kind: "a", position: -1 }), {});
});

test("both sides of a pair report the same kind of vote", () => {
  assert.equal(kindOf("a"), "pick");
  assert.equal(kindOf("b"), "pick");
  assert.equal(kindOf("tie"), "tie");
  assert.equal(kindOf("skip"), "skip");
});

test("tracking without a loader does nothing", () => {
  assert.doesNotThrow(() => track("help_opened"));
});
