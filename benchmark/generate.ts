// Makes every page that does not exist yet: npx tsx benchmark/generate.ts [at once] [filter]
// Each agent works in an empty folder outside this repository. The first page counts. A run
// is only repeated when no page came out, and the log says so.
import { spawn } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { filesFor, here, minutes, promptFor, runs, type Run } from "./plan";

const [atOnce = "4", filter = ""] = process.argv.slice(2);
const commands = {
  claude: (prompt: string) => [
    "claude",
    ...["-p", prompt, "--safe-mode", "--model", "sonnet"],
    ...["--permission-mode", "acceptEdits", "--no-session-persistence"],
    ...["--allowedTools", "Read,Write,Edit,Glob"],
  ],
  codex: (prompt: string) => [
    "codex",
    ...["exec", "--ignore-user-config", "--skip-git-repo-check", "--ephemeral"],
    ...["-s", "workspace-write", "-c", "model_reasoning_effort=medium", prompt],
  ],
};
function make(r: Run) {
  const folder = mkdtempSync(join(tmpdir(), "bench-"));
  for (const [name, text] of Object.entries(filesFor(r)))
    writeFileSync(join(folder, name), text);
  const [command, ...args] = commands[r.agent](promptFor(r));
  const began = Date.now();
  return new Promise<void>((done) => {
    const child = spawn(command, args, {
      cwd: folder,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let log = "";
    child.stdout.on("data", (d) => (log += d));
    child.stderr.on("data", (d) => (log += d));
    const late = setTimeout(
      () => process.kill(-child.pid!, "SIGKILL"),
      minutes * 60_000,
    );
    child.on("close", (code) => {
      clearTimeout(late);
      const page = join(folder, "index.html");
      const made = existsSync(page);
      const seconds = Math.round((Date.now() - began) / 1000);
      if (made) {
        mkdirSync(here + "pages", { recursive: true });
        writeFileSync(`${here}pages/${r.id}.html`, readFileSync(page));
      }
      const model = log.match(/^model: (.+)$/m)?.[1];
      appendFileSync(
        here + "log.jsonl",
        JSON.stringify({ id: r.id, made, code, seconds, model }) + "\n",
      );
      console.log(r.id, made ? "made" : "NO PAGE", code, seconds + "s");
      if (!made) console.log(log.slice(-600));
      done();
    });
  });
}
// A fixed shuffle, so no version always runs first or at a busier time.
let seed = 31;
const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const queue = runs
  .map((r) => ({ r, at: next() }))
  .sort((a, b) => a.at - b.at)
  .map(({ r }) => r)
  .filter(
    (r) => r.id.includes(filter) && !existsSync(`${here}pages/${r.id}.html`),
  );
void Promise.all(
  Array.from({ length: Number(atOnce) }, async () => {
    for (let r = queue.shift(); r; r = queue.shift()) await make(r);
  }),
);
