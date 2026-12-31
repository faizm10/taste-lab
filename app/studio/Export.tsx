import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  agents,
  everywhereCommand,
  line,
  projectCommand,
  type Agent,
  type AgentId,
} from "../../lib/agents";
import { download } from "../../lib/download";
import { fileOf } from "../../lib/reference";
import {
  skillFile,
  studioFile,
  tokensCss,
  tokensJson,
} from "../../lib/studio-export";
import type { Profile } from "../../lib/studio";
import { zip } from "../../lib/zip";

const reach = { project: "this project", all: "all my projects" } as const;

export function Export({ p, onClose }: { p: Profile; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const files = useMemo(
    () => ({
      "TASTE.md": studioFile(p),
      "tokens.css": tokensCss(p),
      "design-tokens.json": tokensJson(p) + "\n",
    }),
    [p],
  );
  type Name = keyof typeof files;
  const [name, setName] = useState<Name>("TASTE.md");
  const [note, setNote] = useState("");
  const [who, setWho] = useState<AgentId>("claude");
  const [where, setWhere] = useState<keyof typeof reach>("project");
  useEffect(() => dialog.current?.showModal(), []);
  const pictures = p.board.filter((r) => r.image);
  const agent: Agent = agents[who];
  const everywhere = where === "all" && !!agent.skills;
  const slug =
    p.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "taste";
  const pack = `${slug}-${everywhere ? "skill" : "design"}.zip`;
  async function all() {
    const folder = everywhere ? "taste/" : "";
    const out: [string, Uint8Array<ArrayBuffer>][] = Object.entries({
      ...(everywhere ? { "SKILL.md": skillFile() } : {}),
      ...files,
    }).map(([file, text]) => [folder + file, new TextEncoder().encode(text)]);
    for (const r of pictures)
      out.push([
        `${folder}references/${fileOf(p.board, r)}`,
        new Uint8Array(await r.image!.blob.arrayBuffer()),
      ]);
    download(pack, zip(out));
    setNote("Downloaded.");
  }
  const copy = (text: string, what: string, instead: string) =>
    navigator.clipboard.writeText(text).then(
      () => setNote(`${what} copied.`),
      () => setNote(`Copying is blocked. ${instead}`),
    );
  const Copied = ({ text, what }: { text: string; what: string }) => (
    <div className="st-copy">
      <code>{text}</code>
      <button
        className="st-link"
        aria-label={`Copy the ${what.toLowerCase()}`}
        onClick={() => copy(text, what, "Select the text instead.")}
      >
        copy
      </button>
    </div>
  );
  return (
    <dialog
      ref={dialog}
      className="st-export"
      aria-labelledby="st-export-title"
      onClose={onClose}
    >
      <button
        className="circle dismiss"
        aria-label="Close"
        onClick={() => dialog.current?.close()}
      >
        <X />
      </button>
      <h2 id="st-export-title">hand it to your agent</h2>
      <div className="st-tabs" role="group" aria-label="Your agent">
        {(Object.keys(agents) as AgentId[]).map((id) => (
          <button key={id} aria-pressed={id === who} onClick={() => setWho(id)}>
            {agents[id].name}
          </button>
        ))}
      </div>
      {agent.skills && (
        <div className="st-reach" role="group" aria-label="Where to use it">
          <span>use it in</span>
          {(Object.keys(reach) as (keyof typeof reach)[]).map((x) => (
            <button
              key={x}
              aria-pressed={x === where}
              onClick={() => setWhere(x)}
            >
              {reach[x]}
            </button>
          ))}
        </div>
      )}
      <ol className="st-agents">
        <li>
          <div className="st-export-row">
            <button className="st-primary" onClick={all}>
              download {everywhere ? "the skill" : "everything"}
            </button>
            <span role="status">{note}</span>
          </div>
          {pictures.length > 0 && (
            <p>
              It includes{" "}
              {pictures.length === 1
                ? "your reference image"
                : `your ${pictures.length} reference images`}
              .
            </p>
          )}
        </li>
        {everywhere ? (
          <>
            <li>
              <p>
                Unzip it into <code>{agent.skills}</code>. On a Mac or Linux,
                paste this in a terminal:
              </p>
              <Copied
                text={everywhereCommand(pack, agent.skills!)}
                what="Command"
              />
            </li>
            <li>
              <p>
                Ask for a page in any project. {agent.name} reads your taste
                when the work is visual, or when you type{" "}
                <code>{agent.call}</code>. A project with its own TASTE.md keeps
                it.
                {who !== "claude" &&
                  " Codex and Cursor share this folder, so do it once for both."}
              </p>
            </li>
          </>
        ) : agent.file ? (
          <>
            <li>
              <p>
                Unzip it into the root of your project, then add this line to{" "}
                <code>{agent.file}</code>:
              </p>
              <Copied text={line} what="Line" />
            </li>
            <li>
              <p>
                Or do both at once on a Mac or Linux, from the project’s folder:
              </p>
              <Copied text={projectCommand(pack, agent.file)} what="Command" />
            </li>
          </>
        ) : (
          <li>
            <p>
              Unzip it into the root of your project and start your request with
              this line. If your agent can’t read files, attach TASTE.md and
              tokens.css.
            </p>
            <Copied text={line} what="Line" />
          </li>
        )}
      </ol>
      <div className="st-tabs st-files" role="group" aria-label="File to show">
        {(Object.keys(files) as Name[]).map((f) => (
          <button
            key={f}
            aria-pressed={f === name}
            onClick={() => {
              setName(f);
              setNote("");
            }}
          >
            {f}
          </button>
        ))}
      </div>
      <pre tabIndex={0} aria-label={name}>
        {files[name]}
      </pre>
      <div className="st-export-row">
        <button
          className="st-link"
          onClick={() => copy(files[name], name, "Download it instead.")}
        >
          copy {name}
        </button>
        <button
          className="st-link"
          onClick={() => {
            download(
              name,
              name === "TASTE.md" ? studioFile(p, true) : files[name],
            );
            setNote(`${name} downloaded.`);
          }}
        >
          download it alone
        </button>
      </div>
    </dialog>
  );
}
