"use client";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ArrowRight, X } from "lucide-react";
import { DesignSample } from "../Design";
import { Links } from "../Links";
import { Reveal } from "../Reveal";
import { TasteMark } from "../TasteMark";
import { track } from "../../lib/analytics";
import { download } from "../../lib/download";
import { cleanLink, hostOf, openSite } from "../../lib/link";
import { measure } from "../../lib/measure";
import { studyHash } from "../../lib/entry";
import type { SiteStyle } from "../../lib/styles";
import { tasteFile, type Answers } from "../../lib/taste";
import {
  MAX,
  MIN,
  accent,
  colorsFor,
  evidence,
  fileOf,
  fromStyle,
  lean,
  questions,
  sharedColors,
  styleCode,
  tasteFrom,
  type Reference,
} from "../../lib/reference";
import { zip } from "../../lib/zip";
import "./drop.css";

const words = ["no", "one", "two", "three", "four", "five", "six"];
type Pending = { url: string; style?: SiteStyle; failed?: boolean };
const canvas = (image: HTMLImageElement, size: number) => {
  const scale = Math.min(
    1,
    size / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(image.naturalWidth * scale));
  c.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const g = c.getContext("2d", { willReadFrequently: size < 400 })!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(image, 0, 0, c.width, c.height);
  return { c, g };
};
/** Measure an image and keep a fresh copy, which leaves location and camera details behind. */
async function readImage(file: Blob) {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const small = canvas(image, 192);
    const measured = measure(
      small.g.getImageData(0, 0, small.c.width, small.c.height),
    );
    const blob = await new Promise<Blob>((done, fail) =>
      canvas(image, 1600).c.toBlob(
        (b) => (b ? done(b) : fail(Error())),
        "image/jpeg",
        0.86,
      ),
    );
    const ratio = image.naturalWidth / image.naturalHeight;
    return { measured, image: { blob, url: URL.createObjectURL(blob), ratio } };
  } finally {
    URL.revokeObjectURL(source);
  }
}
function Sample({ code, colors }: { code: number; colors: [string, string] }) {
  return (
    <span className="frame drop-frame" aria-hidden>
      <DesignSample
        id={34}
        value={code}
        kind="site"
        brief={["Yours", "Good Things", "Everywhere", "Today", 1]}
        colors={colors}
      />
    </span>
  );
}
/** A stand-in for a page without a picture, drawn from the styles we read. */
function Sketch({ url, style }: { url: string; style: SiteStyle | null }) {
  const { heading, body, text, background, accents, corners, centered } =
    style ?? {};
  const word = hostOf(url).split(".")[0];
  return (
    <span
      className={`drop-card${centered ? " centered" : ""}`}
      style={{ background, color: text ?? undefined }}
      aria-hidden
    >
      <span>
        {" "}
        <b
          style={{
            fontFamily: heading?.serif
              ? "Georgia, serif"
              : '"Inter Variable", sans-serif',
            fontWeight: heading?.weight,
            fontSize: `${Math.min(15, Math.max(8, (heading?.size ?? 48) / 5))}cqw`,
          }}
        >
          {word[0].toUpperCase() + word.slice(1)}
        </b>
        <i style={{ height: body && body.size > 17 ? "3cqw" : undefined }} />
        <i />
        <u
          style={{
            background: accents?.[0] ?? "currentColor",
            borderRadius:
              corners === "pill" ? 99 : corners === "square" ? 0 : "1.5cqw",
          }}
        />
      </span>{" "}
    </span>
  );
}
/** Natural proportions, except that very wide or tall pictures are trimmed. */
const shape = (item?: Reference) => {
  const ratio = item?.site ? 4 / 3 : (item?.image?.ratio ?? 4 / 3);
  return {
    "--ratio": Math.min(2.2, Math.max(0.7, ratio)),
  } as CSSProperties;
};
function Tile({ item }: { item: Reference }) {
  const { image, site } = item;
  const name = site && hostOf(site.url);
  return (
    <>
      {image ? (
        <img
          src={image.url}
          alt={name ? `Picture of ${name}` : "Your image"}
          className={site ? "page" : undefined}
        />
      ) : (
        site && <Sketch url={site.url} style={site.style} />
      )}
      {site && (
        <span className="drop-site">
          {site.logo && <img src={site.logo} alt="" />}
          <span>
            {name}
            {!image && " · sketch"}
          </span>
        </span>
      )}
    </>
  );
}

function Swatches({ item: { measured } }: { item: Reference }) {
  return (
    <span
      className="drop-swatches"
      role="img"
      aria-label={`Colors ${measured.palette.map((p) => p.hex).join(", ")}`}
    >
      {measured.palette.map((p) => (
        <i
          key={p.hex}
          style={{ background: p.hex, flexGrow: Math.sqrt(p.share) + 0.12 }}
        />
      ))}
    </span>
  );
}

export function Drop() {
  const [refs, setRefs] = useState<Reference[]>([]);
  const [step, setStep] = useState<"drop" | "seen" | "ask" | "result">("drop");
  const [n, setN] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [pending, setPending] = useState<Pending[]>([]);
  const [reading, setReading] = useState(0);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  // The page arrives before its code, and an earlier click would be lost.
  const [ready, setReady] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // The field keeps its own text, so a link typed before the code loads survives.
  const field = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const opened = useRef(false);
  const visit = useRef(0);
  useEffect(() => {
    setReady(true);
    setLink(field.current?.value ?? "");
    if (!opened.current) track("drop_opened");
    opened.current = true;
  }, []);
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step, n]);
  const go = (next: typeof step, question = 0) => {
    moved.current = true;
    setN(question);
    setStep(next);
  };
  const waiting = pending.filter((p) => !p.failed);
  const busy = reading > 0 || waiting.length > 0;
  const empty = !refs.length && !pending.length && !reading;
  const room = MAX - refs.length - waiting.length - reading;

  async function addFiles(list: FileList | File[]) {
    const files = [...list];
    if (!files.length) return;
    const turn = visit.current;
    setReading(Math.min(files.length, Math.max(0, room)));
    setNote("");
    const good: Reference[] = [];
    let unread = 0;
    let large = 0;
    for (const file of files.slice(0, Math.max(0, room))) {
      if (file.size > 25e6) {
        large++;
        continue;
      }
      try {
        good.push({ id: crypto.randomUUID(), ...(await readImage(file)) });
      } catch {
        unread++;
      }
    }
    setReading(0);
    if (turn !== visit.current) return;
    setRefs((old) => [...old, ...good].slice(0, MAX));
    setNote(
      [
        unread &&
          `${unread === 1 ? "One file" : `${unread} files`} couldn’t be opened. Try a JPG, PNG or WebP.`,
        large && "Images need to be under 25 MB.",
        files.length > room && "Six is the most it can compare.",
      ]
        .filter(Boolean)
        .join(" "),
    );
  }
  async function addLinks(text: string) {
    const urls = [
      ...new Set(text.split(/\s+/).filter(Boolean).map(cleanLink)),
    ].filter((u): u is string => !!u);
    const fresh = urls.filter(
      (u) =>
        !waiting.some((p) => p.url === u) &&
        !refs.some((r) => r.site?.url === u),
    );
    if (!fresh.length || room < 1) {
      setNote(
        room < 1
          ? "Six is the most it can compare."
          : urls.length
            ? "That one’s already here."
            : "That doesn’t look like a website link.",
      );
      return;
    }
    const turn = visit.current;
    const list = fresh.slice(0, room);
    setLink("");
    if (field.current) field.current.value = "";
    setNote("");
    // Trying again replaces the earlier failure.
    setPending((old) => [
      ...old.filter((p) => !list.includes(p.url)),
      ...list.map((url) => ({ url })),
    ]);
    await Promise.all(
      list.map(async (url) => {
        const site = await openSite(url, (style) => {
          if (turn === visit.current)
            setPending((old) =>
              old.map((p) => (p.url === url ? { ...p, style } : p)),
            );
        });
        const picture = site?.picture
          ? await readImage(site.picture).catch(() => null)
          : null;
        if (turn !== visit.current) return;
        const measured =
          picture?.measured ?? (site?.style ? fromStyle(site.style) : null);
        if (site && measured) {
          setPending((old) => old.filter((p) => p.url !== url));
          setRefs((old) =>
            [
              ...old,
              {
                id: crypto.randomUUID(),
                measured,
                image: picture?.image,
                site: { url, logo: site.logo, style: site.style },
              },
            ].slice(0, MAX),
          );
        } else {
          setPending((old) =>
            old.map((p) => (p.url === url ? { url, failed: true } : p)),
          );
          setNote(
            `${hostOf(url)} couldn’t be read. Paste a screenshot of it instead.`,
          );
        }
      }),
    );
  }
  useEffect(() => {
    function paste(e: ClipboardEvent) {
      if (step !== "drop" || (e.target as Element).closest?.("input")) return;
      if (e.clipboardData?.files.length) addFiles(e.clipboardData.files);
      else {
        const text = e.clipboardData?.getData("text").trim();
        if (text) addLinks(text);
      }
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  });
  async function examples() {
    try {
      const files = await Promise.all(
        [1, 2, 3].map(async (i) => {
          const res = await fetch(`/drop/example${i}.jpg`);
          if (!res.ok) throw Error();
          return new File([await res.blob()], "example.jpg");
        }),
      );
      await addFiles(files);
    } catch {
      setNote("The examples didn’t load. Try again.");
    }
  }
  const seen = useMemo(() => lean(refs), [refs]);
  const main = useMemo(() => accent(refs), [refs]);
  const code = styleCode(answers, seen);
  const colors = (value: number) =>
    colorsFor(main, !!(value & 4), !!(value & 2));
  const q = questions[n];
  const taste = useMemo(() => tasteFrom(refs, answers), [refs, answers]);
  const shared = useMemo(() => sharedColors(refs), [refs]);

  function answer(side: 0 | 1 | -1) {
    setAnswers({ ...answers, [q.key]: side });
    if (n + 1 < questions.length) go("ask", n + 1);
    else finish();
  }
  function finish() {
    track("drop_completed");
    go("result");
  }
  function restart() {
    visit.current++;
    for (const r of refs) if (r.image) URL.revokeObjectURL(r.image.url);
    setRefs([]);
    setPending([]);
    setAnswers({});
    setNote("");
    go("drop");
  }
  function summary() {
    const shared = questions
      .filter((x) => x.found && seen[x.key] !== undefined)
      .map(
        (x) => (x.key === "light" ? "mostly " : "") + x.found![seen[x.key]!],
      );
    const order = [
      ...shared.filter((s) => /^mostly|color/.test(s)),
      ...shared.filter((s) => !/^mostly|color/.test(s)),
    ];
    if (seen.light === undefined) order.push("a mix of light and dark");
    return order.join(", ") + ".";
  }
  function hint() {
    if (q.key === "color" && main.borrowed)
      return "your picks have almost no color. want some?";
    const votes = refs.filter((r) => evidence(r, q.key) !== undefined);
    const fromSites = q.key === "type" || q.key === "layout";
    if (!q.found || !votes.length)
      return "we can’t tell this from your picks, so it’s up to you";
    const side = seen[q.key];
    if (side === undefined) return "your picks are split on this";
    const agree = votes.filter((r) => evidence(r, q.key) === side).length;
    const total = fromSites ? votes.length : refs.length;
    const things = fromSites ? (total === 1 ? "site" : "sites") : "picks";
    const who =
      agree === total
        ? total === 1
          ? `your ${things}`
          : total === 2
            ? `both ${things}`
            : `all ${words[total]} ${things}`
        : `${words[agree]} of your ${words[total]} ${things}`;
    const verb = fromSites
      ? total === 1 || agree === 1
        ? "uses"
        : "use"
      : agree === 1
        ? "is"
        : "are";
    const what =
      fromSites || q.key === "light" ? q.found[side] : ["quiet", "loud"][side];
    return `${who} ${verb} ${what}. is that the part you like?`;
  }
  async function save() {
    const files: [string, Uint8Array<ArrayBuffer>][] = [
      ["TASTE.md", new TextEncoder().encode(tasteFile(taste))],
    ];
    for (const r of refs)
      if (r.image)
        files.push([
          `references/${fileOf(refs, r)}`,
          new Uint8Array(await r.image.blob.arrayBuffer()),
        ]);
    download("my-taste.zip", zip(files));
    track("drop_exported");
  }
  return (
    <>
      <header>
        <a className="wordmark" href="/">
          <TasteMark />
          taste lab
        </a>
        <nav>
          <a href={"/" + studyHash}>compare designs</a>
        </nav>
      </header>
      <main className="drop">
        {step === "drop" && (
          <>
            <h1 ref={heading} tabIndex={-1}>
              drop {empty ? "three" : "a few"} things you love
            </h1>
            <p className="drop-lead">
              A site, a poster, a record sleeve, a room.
            </p>
            <div
              className={`drop-box${over ? " over" : ""}${empty ? "" : " has"}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                  setOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
                else {
                  const text =
                    e.dataTransfer.getData("text/uri-list") ||
                    e.dataTransfer.getData("text");
                  if (text) addLinks(text);
                }
              }}
            >
              {refs.map((r, i) => (
                <figure key={r.id} style={shape(r)}>
                  <Tile item={r} />
                  <button
                    className="drop-remove"
                    aria-label={`Remove ${r.site ? hostOf(r.site.url) : `image ${i + 1}`}`}
                    onClick={() => {
                      if (r.image) URL.revokeObjectURL(r.image.url);
                      setRefs(refs.filter((x) => x !== r));
                    }}
                  >
                    <X />
                  </button>
                </figure>
              ))}
              {pending.map(({ url, style, failed }) => (
                <div
                  className={`drop-wait${failed ? " failed" : ""}`}
                  key={url}
                  style={shape()}
                >
                  {style && <Sketch url={url} style={style} />}
                  {failed ? (
                    <>
                      <span>couldn’t read {hostOf(url)}</span>
                      <button onClick={() => addLinks(url)}>try again</button>
                      <button
                        className="drop-remove"
                        aria-label={`Remove ${hostOf(url)}`}
                        onClick={() =>
                          setPending(pending.filter((p) => p.url !== url))
                        }
                      >
                        <X />
                      </button>
                    </>
                  ) : (
                    <span className={style ? "drop-site" : undefined}>
                      {style
                        ? "getting its picture…"
                        : `reading ${hostOf(url)}…`}
                    </span>
                  )}
                </div>
              ))}
              {Array.from({ length: reading }, (_, i) => (
                <div className="drop-wait" key={i} style={shape()}>
                  <span>opening…</span>
                </div>
              ))}
              {room > 0 && (
                <button
                  className="drop-add"
                  disabled={!ready}
                  onClick={() => input.current?.click()}
                >
                  <span aria-hidden>+</span>
                  {empty ? "choose images" : "add an image"}
                  {empty && <small>or drop images and links here</small>}
                </button>
              )}
            </div>
            {shared.length > 0 && (
              <div
                className="drop-shared"
                role="img"
                aria-label={`Colors on your board: ${shared.join(", ")}`}
              >
                {shared.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </div>
            )}
            <input
              ref={input}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <form
              className="drop-link"
              onSubmit={(e) => {
                e.preventDefault();
                addLinks(link);
              }}
            >
              <input
                ref={field}
                defaultValue={link || undefined}
                onChange={(e) => setLink(e.target.value)}
                placeholder="or paste a website link"
                aria-label="Website link"
                inputMode="url"
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
              />
              <button disabled={!link.trim()}>add</button>
            </form>
            <div className="drop-row">
              <button
                className="primary"
                disabled={refs.length < MIN || busy}
                onClick={() => {
                  track("drop_compared", {
                    images: refs.filter((r) => !r.site).length,
                    links: refs.filter((r) => r.site).length,
                  });
                  go("seen");
                }}
              >
                {busy ? "reading…" : "continue"}
                <ArrowRight />
              </button>
              {empty && (
                <button disabled={!ready} onClick={examples}>
                  try it with ours
                </button>
              )}
              {refs.length === 1 && !busy && <span>one more to compare</span>}
            </div>
            <p className="drop-note" role="status">
              {note ||
                "Your board lasts until you leave this page. Images stay in this browser. For a link, our server reads the page and Microlink takes its picture. We don’t save either."}
            </p>
          </>
        )}
        {step === "seen" && (
          <>
            <h1 ref={heading} tabIndex={-1}>
              here’s what they share
            </h1>
            <p className="drop-lead">{summary()}</p>
            <ul className="drop-seen">
              {refs.map((r) => {
                const s = r.site?.style;
                return (
                  <li key={r.id} style={shape(r)}>
                    <Tile item={r} />
                    <Swatches item={r} />
                    {s && (
                      <dl>
                        {s.heading && (
                          <div>
                            <dt>headings</dt>
                            <dd>
                              {s.heading.name} {s.heading.size}
                            </dd>
                          </div>
                        )}
                        {s.body && (
                          <div>
                            <dt>text</dt>
                            <dd>
                              {s.body.name} {s.body.size}
                            </dd>
                          </div>
                        )}
                        {s.corners && (
                          <div>
                            <dt>corners</dt>
                            <dd>{s.corners}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="drop-lead">
              Six quick questions turn our guesses into your choices.
            </p>
            <div className="drop-row">
              <button className="primary" onClick={() => go("ask")}>
                continue
                <ArrowRight />
              </button>
              <button onClick={finish}>skip the questions</button>
              <button onClick={() => go("drop")}>change picks</button>
            </div>
          </>
        )}
        {step === "ask" && (
          <>
            <div className="question">
              <h1 ref={heading} tabIndex={-1}>
                {q.ask}
              </h1>
              <span
                className="progress"
                aria-label={`Question ${n + 1} of ${questions.length}`}
              >
                <strong>0{n + 1}</strong> / 0{questions.length}
              </span>
            </div>
            <p className="drop-lead">{hint()}</p>
            <div className="drop-pair">
              {([0, 1] as const).map((side) => {
                const value = side ? code | q.bit : code & ~q.bit;
                return (
                  <button key={side} onClick={() => answer(side)}>
                    <Sample code={value} colors={colors(value)} />
                    <span>{q.ends[side].toLowerCase()}</span>
                  </button>
                );
              })}
            </div>
            <div className="drop-row small">
              <button onClick={() => (n ? go("ask", n - 1) : go("seen"))}>
                back
              </button>
              <span aria-hidden>/</span>
              <button onClick={() => answer(-1)}>depends</button>
            </div>
          </>
        )}
        {step === "result" && (
          <>
            <Reveal
              taste={taste}
              heading={
                <h1 ref={heading} tabIndex={-1}>
                  this looks like you
                </h1>
              }
              lead={`New designs, drawn from your ${words[refs.length]} references${Object.keys(answers).length ? " and your answers" : ""}.`}
              save={{ label: "download my taste", run: save }}
              onTextTaken={() => track("drop_exported")}
              onAnswer={(key, answer) => {
                const { [key]: _, ...rest } = answers;
                setAnswers(
                  answer === undefined ? rest : { ...rest, [key]: answer },
                );
              }}
            />
            <p className="drop-play">
              Want to see if we can guess your picks?{" "}
              <a className="link" href={"/" + studyHash}>
                compare designs
              </a>
            </p>
            <div className="drop-row small">
              <button onClick={() => go("ask")}>answer again</button>
              <span aria-hidden>/</span>
              <button onClick={restart}>start over</button>
            </div>
          </>
        )}
      </main>
      <footer>
        <Links />
      </footer>
    </>
  );
}
