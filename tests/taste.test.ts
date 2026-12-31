import test from "node:test";
import assert from "node:assert/strict";
import { exam, rounds } from "../lib/gallery";
import { markdown, profile, tasteOf } from "../lib/profile";
import { restore, seal, vote, empty, type Session } from "../lib/study";
import {
  endsOf,
  nameOf,
  previews,
  tasteFile,
  traitList,
  weigh,
  withoutImages,
} from "../lib/taste";

const play = (pick: (i: number) => "a" | "b" | "tie" | "skip"): Session => {
  let s = empty;
  for (let i = 0; i < rounds; i++) s = vote(s, pick(i));
  return exam.reduce((state) => vote(state, "a"), seal(s));
};
const section = (file: string, title: string) =>
  file.split(`\n## ${title}\n`)[1].split("\n## ")[0];

test("only an answer confirms a trait, and an open trait never has a side", () => {
  assert.equal(weigh("light", undefined, 1, "").status, "inferred");
  assert.deepEqual(weigh("light", 0, 1, "x"), {
    key: "light",
    status: "confirmed",
    side: 0,
    detail: "",
    against: true,
  });
  for (const t of [
    weigh("light", -1, 1, "x"),
    weigh("light", undefined, undefined, "x"),
  ])
    assert.deepEqual([t.status, t.side], ["open", null]);
});

test("unclear traits stay out of the name, the preferences and the file", () => {
  // One pick leaves almost everything unclear.
  const s = play((i) => (i ? "skip" : "a"));
  const taste = tasteOf(s);
  const open = taste.traits.filter((t) => t.status === "open");
  assert.ok(open.length > 0);
  assert.equal(taste.traits.filter((t) => t.status === "confirmed").length, 0);
  const file = markdown(s);
  for (const { key } of open) {
    const [low, high] = endsOf(key);
    assert.doesNotMatch(
      section(file, "Inferred"),
      new RegExp(`${low}, not|${high}, not`),
    );
    assert.match(section(file, "Open"), new RegExp(`${low} or`));
  }
  assert.equal(nameOf(open), "Open Palette");
  assert.doesNotMatch(file, /undefined|null|NaN/);
});

test("previews follow every settled trait and show open ones both ways", () => {
  const taste = tasteOf(play((i) => (i % 3 ? "a" : "b")));
  for (const confirmed of [
    taste.traits,
    taste.traits.map((t) => weigh(t.key, -1, undefined, "")),
  ]) {
    const t = {
      ...taste,
      traits: confirmed,
      pairs: ([0, 1] as const).map((light) => ({
        light,
        colors: ["#ffffff", "#000000"] as [string, string],
      })),
    };
    const looks = previews(t);
    assert.equal(new Set(looks.map((l) => l.kind)).size, 6);
    for (const { key, bit } of traitList) {
      const side = confirmed.find((x) => x.key === key)!.side;
      const shown = new Set(looks.map((l) => (l.code & bit ? 1 : 0)));
      assert.deepEqual([...shown].sort(), side === null ? [0, 1] : [side], key);
    }
  }
});

test("confirming a trait changes the file and colors but never the model or score", () => {
  const s = play((i) => (i % 2 ? "a" : "b"));
  const before = profile(s);
  for (const side of [0, 1] as const) {
    const sure = { ...s, confirmed: { light: side } };
    const after = profile(sure);
    assert.deepEqual(after.inferred, before.inferred);
    assert.deepEqual(after.evaluation, before.evaluation);
    assert.deepEqual(after.observed, before.observed);
    assert.ok(
      section(markdown(sure), "Confirmed").includes(
        endsOf("light")[side] + ", not",
      ),
    );
    const taste = tasteOf(sure);
    assert.ok(taste.pairs.length && taste.pairs.every((p) => p.light === side));
    assert.ok(previews(taste).every((l) => !!(l.code & 4) === !!side));
  }
});

test("saves with and without confirmed traits load, and bad ones are refused", () => {
  const s = play(() => "a");
  assert.deepEqual(restore(JSON.stringify(s)), s);
  const sure = { ...s, confirmed: { light: 1, space: -1 } };
  assert.deepEqual(restore(JSON.stringify(sure)), sure);
  assert.deepEqual(restore(JSON.stringify(sure)).lock, s.lock);
  for (const confirmed of [{ light: 2 }, { mood: 1 }, [], "light", null])
    assert.throws(() => restore(JSON.stringify({ ...s, confirmed })));
  // Nothing can be confirmed before the test is over.
  assert.throws(() =>
    restore(JSON.stringify({ ...empty, confirmed: { light: 1 } })),
  );
});

test("the file keeps one structure", () => {
  const s = play(() => "a");
  const file = tasteFile(tasteOf(s));
  assert.equal(file.match(/^# /gm)!.length, 1);
  assert.deepEqual(
    [...file.matchAll(/^## (.+)$/gm)].map((m) => m[1]),
    [
      "How to use this file",
      "Confirmed",
      "Inferred",
      "Open",
      "Colors",
      "Evidence",
    ],
  );
});

test("a file without its images never mentions them", () => {
  const taste = {
    ...tasteOf(play(() => "a")),
    from: "references" as const,
    references: [
      {
        title: "a.com",
        url: "https://a.com/",
        file: "reference-1.jpg",
        notes: ["Pill"],
        colors: ["#111111"],
      },
      {
        title: "reference-2.jpg",
        file: "reference-2.jpg",
        notes: [],
        colors: ["#222222"],
      },
    ],
  };
  assert.match(tasteFile(taste), /references\/reference-2\.jpg/);
  const alone = tasteFile(withoutImages(taste));
  assert.doesNotMatch(alone, /reference-\d|references\/|look closely/i);
  for (const kept of ["### a.com", "- Pill", "### Image 1", "#222222"])
    assert.ok(alone.includes(kept), kept);
});
