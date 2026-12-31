import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { Sketch } from "../Sketch";
import { cleanLink, hostOf, openSite } from "../../lib/link";
import { fromStyle } from "../../lib/reference";
import { readImage } from "../../lib/read-image";
import {
  boardLimit,
  takes,
  type BoardItem,
  type Profile,
  type Take,
} from "../../lib/studio";
import { Entry } from "./controls";
import { privacy } from "./Yours";
import type { Change } from "./useProfile";

const drag = "application/x-taste-reference";
export const titleOf = (r: BoardItem, i: number) =>
  r.site ? hostOf(r.site.url) : `image ${i + 1}`;

/** Adds images and links. Kept above the panel so work goes on when it is hidden. */
export function useReferences(
  p: Profile,
  change: Change,
  say: (note: string) => void,
) {
  const [waiting, setWaiting] = useState<string[]>([]);
  const board = useRef(p.board);
  board.current = p.board;
  const busy = useRef(0);
  /** Grows each time something has been read and added. */
  const [arrived, setArrived] = useState(0);
  const room = () => boardLimit - board.current.length - busy.current;
  const full = `The board holds ${boardLimit}. Remove one to add another.`;
  const add = (made: Omit<BoardItem, "id" | "take" | "note">) =>
    change((x) =>
      x.board.length < boardLimit
        ? {
            ...x,
            board: [
              ...x.board,
              { ...made, id: crypto.randomUUID(), take: [], note: "" },
            ],
          }
        : x,
    );
  async function addFiles(list: FileList | File[]) {
    const files = [...list].slice(0, Math.max(0, room()));
    let failed = 0;
    let added = 0;
    const over = list.length > files.length;
    busy.current += files.length;
    for (const file of files) {
      try {
        if (file.size > 25e6) throw Error();
        add(await readImage(file));
        added++;
      } catch {
        failed++;
      }
      busy.current--;
    }
    if (added) setArrived((n) => n + 1);
    const notes = [
      failed &&
        `${failed === 1 ? "One file" : `${failed} files`} couldn’t be added. Use a JPG, PNG or WebP under 25 MB.`,
      over && full,
    ].filter(Boolean);
    if (notes.length) say(notes.join(" "));
  }
  async function addLinks(text: string) {
    const urls = [
      ...new Set(text.split(/\s+/).filter(Boolean).map(cleanLink)),
    ].filter((u): u is string => !!u);
    const fresh = urls.filter(
      (u) =>
        !waiting.includes(u) && !board.current.some((r) => r.site?.url === u),
    );
    if (!fresh.length) {
      say(
        urls.length
          ? "That one’s already here."
          : "That doesn’t look like a website link.",
      );
      return false;
    }
    const take = fresh.slice(0, Math.max(0, room()));
    if (take.length < fresh.length) say(full);
    busy.current += take.length;
    setWaiting((old) => [...old, ...take]);
    Promise.all(
      take.map(async (url) => {
        const site = await openSite(url).catch(() => null);
        const picture = site?.picture
          ? await readImage(site.picture).catch(() => null)
          : null;
        const measured =
          picture?.measured ?? (site?.style ? fromStyle(site.style) : null);
        busy.current--;
        setWaiting((old) => old.filter((u) => u !== url));
        if (site && measured) {
          setArrived((n) => n + 1);
          add({
            measured,
            image: picture?.image,
            site: { url, logo: site.logo, style: site.style },
          });
        } else
          say(
            `${hostOf(url)} couldn’t be read. Add a screenshot of it instead.`,
          );
      }),
    );
    return take.length > 0;
  }
  return { waiting, arrived, addFiles, addLinks };
}
export function Picture({ r }: { r: BoardItem }) {
  return r.image ? (
    <img
      src={r.image.url}
      alt=""
      draggable={false}
      className={r.site ? "page" : undefined}
    />
  ) : (
    r.site && <Sketch url={r.site.url} style={r.site.style} />
  );
}
export function References({
  p,
  change,
  say,
  adding: { waiting, addFiles, addLinks },
  open,
  setOpen,
  trying,
  onTry,
}: {
  p: Profile;
  change: Change;
  say: (note: string) => void;
  adding: ReturnType<typeof useReferences>;
  open: string | null;
  setOpen: (id: string | null) => void;
  trying: boolean;
  /** Shows the look on the page, before anything changes. */
  onTry: () => void;
}) {
  const [link, setLink] = useState("");
  const [over, setOver] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { board } = p;
  const at = board.findIndex((r) => r.id === open);
  const item = board[at];
  const move = (id: string, to: number) =>
    change((x) => {
      const from = x.board.findIndex((r) => r.id === id);
      if (from < 0 || from === to || to < 0 || to >= x.board.length) return x;
      const next = [...x.board];
      next.splice(to, 0, ...next.splice(from, 1));
      return { ...x, board: next };
    });
  const patch = (part: Partial<BoardItem>, tag?: string) =>
    change(
      (x) => ({
        ...x,
        board: x.board.map((r) => (r.id === item.id ? { ...r, ...part } : r)),
      }),
      tag,
    );
  return (
    <div className="st-references">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (link.trim() && (await addLinks(link))) setLink("");
        }}
      >
        <input
          aria-label="Website link"
          placeholder="paste a link"
          value={link}
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => setLink(e.target.value)}
        />
        <button>add</button>
      </form>
      <ul className="st-board">
        {board.map((r, i) => (
          <li
            key={r.id}
            className={over === r.id ? "over" : undefined}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes(drag)) return;
              e.preventDefault();
              setOver(r.id);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              const id = e.dataTransfer.getData(drag);
              setOver(null);
              if (!id) return;
              e.preventDefault();
              e.stopPropagation();
              move(id, i);
            }}
          >
            <button
              draggable
              aria-expanded={open === r.id}
              aria-label={`${titleOf(r, i)}, ${i + 1} of ${board.length}`}
              onDragStart={(e) => {
                e.dataTransfer.setData(drag, r.id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onClick={() => setOpen(open === r.id ? null : r.id)}
            >
              <Picture r={r} />
            </button>
          </li>
        ))}
        {waiting.map((url) => (
          <li key={url} className="st-waiting" role="status">
            reading {hostOf(url)}
          </li>
        ))}
        {board.length + waiting.length < boardLimit && (
          <li>
            <button className="st-add" onClick={() => input.current?.click()}>
              <Plus aria-hidden />
              images
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Images"
        onChange={(e) => {
          if (e.target.files) addFiles([...e.target.files]);
          e.target.value = "";
        }}
      />
      {item ? (
        <div className="st-detail">
          <div className="st-detail-top">
            {item.site ? (
              <a
                className="st-link"
                href={item.site.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {titleOf(item, at)}
              </a>
            ) : (
              <span>{titleOf(item, at)}</span>
            )}
            <button
              aria-label="Move earlier"
              disabled={at === 0}
              onClick={() => move(item.id, at - 1)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="Move later"
              disabled={at === board.length - 1}
              onClick={() => move(item.id, at + 1)}
            >
              <ArrowRight />
            </button>
          </div>
          <span
            className="st-strip"
            role="img"
            aria-label={`Colors ${item.measured.palette.map((c) => c.hex).join(", ")}`}
          >
            {item.measured.palette.map((c) => (
              <i
                key={c.hex}
                style={{
                  background: c.hex,
                  flexGrow: Math.sqrt(c.share) + 0.12,
                }}
              />
            ))}
          </span>
          {!item.image && (
            <p className="st-hint">
              A sketch from the page’s code. Its picture couldn’t be taken.
            </p>
          )}
          <fieldset className="st-takes">
            <legend>what to take from it</legend>
            {takes.map((t: Take) => (
              <label key={t}>
                <input
                  type="checkbox"
                  checked={item.take.includes(t)}
                  onChange={(e) =>
                    patch({
                      take: takes.filter((x) =>
                        x === t ? e.target.checked : item.take.includes(x),
                      ),
                    })
                  }
                />
                <span>{t}</span>
              </label>
            ))}
          </fieldset>
          <label className="st-field">
            note
            <Entry
              key={item.id}
              value={item.note}
              maxLength={140}
              placeholder="the quiet margins"
              onCommit={(note) => patch({ note: note.replace(/\s+/g, " ") })}
            />
          </label>
          <button
            className="st-link"
            onClick={() => {
              change((x) => ({
                ...x,
                board: x.board.filter((r) => r.id !== item.id),
              }));
              setOpen(null);
              say("Reference removed. Undo brings it back.");
            }}
          >
            remove
          </button>
        </div>
      ) : (
        <p className="st-hint">
          {board.length
            ? "Open one to say what to take from it. Drag to reorder."
            : `Add sites and images you want this to feel like. ${privacy}`}
        </p>
      )}
      {board.length > 0 && (
        <div className="st-match">
          <button className="st-link" aria-pressed={trying} onClick={onTry}>
            try these on
          </button>
          <p className="st-hint">
            Uses color, type and layout. Ticks above limit what each one lends.
            Imagery, mood and notes go to your agent. What you set yourself
            stays.
          </p>
        </div>
      )}
    </div>
  );
}
