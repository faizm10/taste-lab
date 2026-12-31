// Asks a model which of two unlabelled pages is better: npx tsx benchmark/judge.ts [judge] [at once]
// These are opinions, so they are kept apart from measured.json. Every pair is asked twice
// with the sides swapped, because a judge that likes the left page should cancel out.
import { spawn } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { samples } from "../lib/showcase-profiles";
import { briefs, cells, agents, here } from "./plan";

const [judge = "claude", atOnce = "4"] = process.argv.slice(2);
const shots = here + "../artifacts/benchmark/";
const out = `${here}judged-${judge}.json`;
export type Verdict = Record<
  "quality" | "original" | "brief" | "taste",
  string
>;
const schema = {
  type: "object",
  additionalProperties: false,
  required: ["quality", "original", "brief", "taste"],
  properties: Object.fromEntries(
    ["quality", "original", "brief", "taste"].map((k) => [
      k,
      { type: "string", enum: ["1", "2", "tie"] },
    ]),
  ),
};
const ask = (brief: string, taste: string) =>
  `You are judging two web pages made for the same request. Look at all four pictures in this folder: 1-desktop.png and 1-phone.png show page 1, 2-desktop.png and 2-phone.png show page 2.

The request was:
${brief}

The person's taste, in their own words:
${taste}

Answer four separate questions, each with "1", "2" or "tie":
- quality: which is better crafted, judging spacing, hierarchy, type and finish? Ignore the person's taste here.
- original: which looks less like a generic generated page?
- brief: which serves the request better: its content, its readers and what they need to do?
- taste: which fits the taste in their words better?

Reply with only a JSON object like {"quality":"1","original":"2","brief":"tie","taste":"1"}.`;

type Task = { key: string; first: string; second: string; prompt: string };
const tasks: Task[] = cells.flatMap(([brief, profile]) =>
  agents.flatMap((agent) =>
    (["none", "sentence"] as const).flatMap((other) => {
      const at = `${brief}-${profile}-${agent}`;
      const [a, b] = [`${at}-${other}`, `${at}-export`];
      if (![a, b].every((x) => existsSync(`${shots}${x}-full.png`))) return [];
      const prompt = ask(briefs[brief].brief, samples[profile].sentence);
      return [
        { key: `${a}|${b}`, first: a, second: b, prompt },
        { key: `${b}|${a}`, first: b, second: a, prompt },
      ];
    }),
  ),
);
const done: Record<string, Verdict> = existsSync(out)
  ? JSON.parse(readFileSync(out, "utf8"))
  : {};
const pictures = [
  "1-desktop.png",
  "1-phone.png",
  "2-desktop.png",
  "2-phone.png",
];
function run(t: Task) {
  const folder = mkdtempSync(join(tmpdir(), "judge-"));
  [t.first, t.second].forEach((id, i) => {
    copyFileSync(`${shots}${id}-full.png`, join(folder, pictures[i * 2]));
    copyFileSync(`${shots}${id}-390.png`, join(folder, pictures[i * 2 + 1]));
  });
  writeFileSync(join(folder, "schema.json"), JSON.stringify(schema));
  const [command, ...args] =
    judge === "claude"
      ? [
          "claude",
          ...["-p", t.prompt, "--safe-mode", "--model", "opus"],
          ...["--allowedTools", "Read", "--no-session-persistence"],
        ]
      : [
          "codex",
          ...["exec", "--ignore-user-config", "--skip-git-repo-check"],
          ...["--ephemeral", "-s", "read-only"],
          ...["-c", "model_reasoning_effort=medium"],
          ...["--output-schema", "schema.json"],
          ...pictures.flatMap((x) => ["-i", x]),
          "--",
          t.prompt,
        ];
  return new Promise<void>((next) => {
    const child = spawn(command, args, {
      cwd: folder,
      stdio: ["ignore", "pipe", "ignore"],
    });
    let text = "";
    child.stdout.on("data", (d) => (text += d));
    child.on("close", () => {
      try {
        done[t.key] = JSON.parse(text.match(/\{[^{}]*\}/g)!.at(-1)!);
        writeFileSync(out, JSON.stringify(done, null, 1) + "\n");
        console.log(t.key);
      } catch {
        console.log(t.key, "NO ANSWER", text.slice(-200));
      }
      next();
    });
  });
}
const queue = tasks.filter((t) => !done[t.key]);
void Promise.all(
  Array.from({ length: Number(atOnce) }, async () => {
    for (let t = queue.shift(); t; t = queue.shift()) await run(t);
  }),
);
