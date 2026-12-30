"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Download, X } from "lucide-react";
import { DesignSample } from "../Design";
import { Links } from "../Links";
import { TasteMark } from "../TasteMark";
import { track } from "../../lib/analytics";
import { download } from "../../lib/download";
import { cleanLink, hostOf, openSite } from "../../lib/link";
import { measure } from "../../lib/measure";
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
  styleCode,
  tasteFile,
  type Answers,
  type Reference,
} from "../../lib/reference";
import { zip } from "../../lib/zip";
import "./drop.css";

const words = ["no", "one", "two", "three", "four", "five", "six"];
const prompt =
  "Read TASTE.md and look at every image in references/ before you design anything.";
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
    return { measured, image: { blob, url: URL.createObjectURL(blob) } };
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
        brief={["Yours", "Good Things", "Everywhere", "Today", 4]}
        colors={colors}
      />
    </span>
  );
}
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
        <span
          className="drop-card"
          style={{
            background: site?.style?.background,
            color: site?.style?.text ?? undefined,
          }}
          aria-hidden
        >
          Aa
        </span>
      )}
      {site && (
        <span className="drop-site">
          {site.logo && <img src={site.logo} alt="" />}
          <span>{name}</span>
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
  const [waiting, setWaiting] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const opened = useRef(false);
  const visit = useRef(0);
  useEffect(() => {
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
  const room = MAX - refs.length - waiting.length;

  async function addFiles(list: FileList | File[]) {
    const files = [...list];
    if (!files.length) return;
    const turn = visit.current;
    setReading(true);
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
    setReading(false);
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
      (u) => !waiting.includes(u) && !refs.some((r) => r.site?.url === u),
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
    setNote("");
    setWaiting((old) => [...old, ...list]);
    await Promise.all(
      list.map(async (url) => {
        const site = await openSite(url);
        const picture = site?.picture
          ? await readImage(site.picture).catch(() => null)
          : null;
        if (turn !== visit.current) return;
        const measured =
          picture?.measured ?? (site?.style ? fromStyle(site.style) : null);
        if (site && measured)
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
        else
          setNote(
            `${hostOf(url)} couldn’t be read. Paste a screenshot of it instead.`,
          );
        setWaiting((old) => old.filter((u) => u !== url));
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
  const file = step === "result" ? tasteFile(refs, answers) : "";

  function answer(side: 0 | 1 | -1) {
    setAnswers({ ...answers, [q.key]: side });
    if (n + 1 < questions.length) go("ask", n + 1);
    else {
      track("drop_completed");
      go("result");
    }
  }
  function restart() {
    visit.current++;
    for (const r of refs) if (r.image) URL.revokeObjectURL(r.image.url);
    setRefs([]);
    setWaiting([]);
    setAnswers({});
    setNote("");
    setSaved("");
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
      ["TASTE.md", new TextEncoder().encode(file)],
    ];
    for (const r of refs)
      if (r.image)
        files.push([
          `references/${fileOf(refs, r)}`,
          new Uint8Array(await r.image.blob.arrayBuffer()),
        ]);
    download("my-taste.zip", zip(files));
    track("drop_exported");
    setSaved("Saved. Unzip it into your project.");
  }
  return (
    <>
      <header>
        <a className="wordmark" href="/">
          <TasteMark />
          taste lab
        </a>
        <nav>
          <a href="/">play the game</a>
        </nav>
      </header>
      <main className="drop">
        {step === "drop" && (
          <>
            <h1 ref={heading} tabIndex={-1}>
              drop {refs.length || waiting.length ? "a few" : "three"} things
              you love
            </h1>
            <p className="drop-lead">
              A site, a poster, a record sleeve, a room. Get a TASTE.md your
              coding agent can follow.
            </p>
            <div
              className={`drop-box${over ? " over" : ""}${refs.length + waiting.length ? " has" : ""}`}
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
                <figure key={r.id}>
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
              {waiting.map((u) => (
                <div className="drop-wait" key={u}>
                  reading {hostOf(u)}…
                </div>
              ))}
              {room > 0 && (
                <button
                  className="drop-add"
                  onClick={() => input.current?.click()}
                >
                  <span aria-hidden>+</span>
                  {refs.length || waiting.length
                    ? "add an image"
                    : "choose images"}
                  {!refs.length && !waiting.length && (
                    <small>or drop images and links here</small>
                  )}
                </button>
              )}
            </div>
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
                value={link}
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
                disabled={refs.length < MIN || reading || waiting.length > 0}
                onClick={() => {
                  track("drop_compared", {
                    images: refs.filter((r) => !r.site).length,
                    links: refs.filter((r) => r.site).length,
                  });
                  go("seen");
                }}
              >
                {reading || waiting.length ? "reading…" : "continue"}
                <ArrowRight />
              </button>
              {!refs.length && !waiting.length && (
                <button onClick={examples}>try it with ours</button>
              )}
              {refs.length === 1 && !waiting.length && (
                <span>one more to compare</span>
              )}
            </div>
            <p className="drop-note" role="status">
              {note ||
                "Images stay in this browser. For a link, our server reads the page and Microlink takes its picture. We don’t save either."}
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
                  <li key={r.id}>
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
              Six quick questions will get to why you like them.
            </p>
            <div className="drop-row">
              <button className="primary" onClick={() => go("ask")}>
                continue
                <ArrowRight />
              </button>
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
            <h1 ref={heading} tabIndex={-1}>
              this looks like you
            </h1>
            <p className="drop-lead">Made from your colors and your answers.</p>
            <div className="drop-final">
              <Sample code={code} colors={colors(code)} />
            </div>
            <div className="drop-row">
              <button className="primary" onClick={save}>
                <Download />
                download my taste
              </button>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(prompt);
                    setSaved("Copied. Paste it to your agent.");
                  } catch {
                    setSaved(`Tell your agent: ${prompt}`);
                  }
                }}
              >
                copy the prompt
              </button>
            </div>
            <p className="drop-note" role="status">
              {saved ||
                "A zip with TASTE.md and your images. Put it in your project and your coding agent does the rest."}
            </p>
            <div className="drop-play">
              <h2>now see if we can guess your picks</h2>
              <p>12 quick pairs, then we predict the next four.</p>
              <a className="primary" href="/">
                play the game
                <ArrowRight />
              </a>
            </div>
            <h2>Your TASTE.md</h2>
            <pre tabIndex={0} aria-label="TASTE.md preview">
              {file}
            </pre>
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
