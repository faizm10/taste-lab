import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { download } from "../../lib/download";
import { fileOf } from "../../lib/reference";
import { studioFile, tokensCss, tokensJson } from "../../lib/studio-export";
import type { Profile } from "../../lib/studio";
import { zip } from "../../lib/zip";

const line =
  "Before designing or changing any interface, read TASTE.md and use the variables in tokens.css.";
const agents = [
  ["CLAUDE.md", "Claude Code"],
  ["AGENTS.md", "Codex and Cursor"],
];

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
  useEffect(() => dialog.current?.showModal(), []);
  const pictures = p.board.filter((r) => r.image);
  async function all() {
    const out: [string, Uint8Array<ArrayBuffer>][] = Object.entries(files).map(
      ([file, text]) => [file, new TextEncoder().encode(text)],
    );
    for (const r of pictures)
      out.push([
        `references/${fileOf(p.board, r)}`,
        new Uint8Array(await r.image!.blob.arrayBuffer()),
      ]);
    const slug = p.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    download(`${slug || "taste"}-design.zip`, zip(out));
    setNote("Downloaded.");
  }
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
      <h2 id="st-export-title">take it with you</h2>
      <p>
        Unzip this into the root of your project. TASTE.md says how it should
        look and behave, and the other two hold the exact values.
        {pictures.length > 0 &&
          ` It includes ${pictures.length === 1 ? "your reference image" : `your ${pictures.length} reference images`}.`}
      </p>
      <div className="st-export-row">
        <button className="st-primary" onClick={all}>
          download everything
        </button>
        <span role="status">{note}</span>
      </div>
      <div className="st-agents">
        <p>
          Then tell your agent once. Add this line to{" "}
          {agents.map(([file, who], i) => (
            <span key={file}>
              <code>{file}</code> for {who}
              {i < agents.length - 1 ? ", " : ". "}
            </span>
          ))}
          For anything else, start your request with it.
        </p>
        <div>
          <code>{line}</code>
          <button
            className="st-link"
            onClick={() =>
              navigator.clipboard.writeText(line).then(
                () => setNote("Line copied."),
                () => setNote("Copying is blocked. Select the line instead."),
              )
            }
          >
            copy
          </button>
        </div>
      </div>
      <div className="st-tabs" role="group" aria-label="File to show">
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
          onClick={() =>
            navigator.clipboard.writeText(files[name]).then(
              () => setNote(`${name} copied.`),
              () => setNote("Copying is blocked. Download it instead."),
            )
          }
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
