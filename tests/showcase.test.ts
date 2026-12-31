import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import data from "../lib/showcase.json";
import { agents, everywhereCommand, line, projectCommand } from "../lib/agents";
import { checks } from "../lib/studio";
import {
  openFile,
  skillFile,
  studioFile,
  tokensJson,
} from "../lib/studio-export";
import { isSample, sampleProfile, samples } from "../lib/showcase-profiles";
import { proof } from "../lib/entry";
import { briefs, cells, promptFor, runs } from "../benchmark/plan";

test("sample profiles repeat, pass contrast and open from their files", () => {
  for (const id of Object.keys(samples)) {
    assert.ok(isSample(id));
    const p = sampleProfile(id);
    assert.deepEqual(p.design, sampleProfile(id).design);
    assert.ok(
      checks(p.design).every((c) => c.ok),
      id,
    );
    assert.deepEqual(openFile(tokensJson(p))?.design, p.design);
  }
  assert.ok(!isSample("constructor"));
});
test("versions of a benchmark run differ only in the taste they are given", () => {
  assert.equal(new Set(runs.map((r) => r.id)).size, runs.length);
  for (const r of runs) {
    const plain = promptFor({ ...r, version: "none" });
    const [first, rest] = [briefs[r.brief].brief, promptFor(r)];
    assert.ok(rest.startsWith(first));
    assert.equal(
      rest
        .replace(samples[r.profile].sentence + "\n\n", "")
        .replace(line + "\n\n", ""),
      plain,
    );
  }
  assert.equal(new Set(cells.map(([b]) => b)).size, 6);
});
test("the showcase holds every pair that was made, with its pictures", () => {
  for (const agent of Object.keys(data.totals)) {
    const shown = data.examples.filter((e) => e.agent === agent);
    assert.equal(shown.length, cells.length);
    for (const e of shown)
      for (const version of ["none", "export"])
        for (const size of ["", "-phone"])
          assert.ok(
            existsSync(
              `public/showcase/${e.brief}-${e.profile}-${agent}-${version}${size}.webp`,
            ),
          );
  }
});
test("the skill has the fields every agent needs, and the commands work", () => {
  assert.match(skillFile(), /^---\nname: taste\ndescription: \S.{40,}\n---\n/);
  const folder = mkdtempSync(join(tmpdir(), "commands-"));
  const run = (command: string) =>
    // Skips the download itself, which the browser makes.
    execFileSync("sh", ["-c", command.replace(/unzip -o \S+/, "true")], {
      cwd: folder,
    });
  writeFileSync(join(folder, "CLAUDE.md"), "# Mine");
  for (let i = 0; i < 2; i++) run(projectCommand("a-design.zip", "CLAUDE.md"));
  assert.equal(
    readFileSync(join(folder, "CLAUDE.md"), "utf8"),
    `# Mine\n${line}\n`,
  );
  assert.match(
    everywhereCommand("a-skill.zip", agents.codex.skills),
    /^mkdir -p ~\/\.agents\/skills && unzip -o \S+ -d ~\/\.agents\/skills$/,
  );
});
test("the start page quotes the file that made its example", () => {
  const file = studioFile(sampleProfile("soft-ground"));
  for (const [says] of proof) assert.ok(file.includes(says), says);
});
