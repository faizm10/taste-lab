"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Links } from "../Links";
import { TasteMark } from "../TasteMark";
import { studyHash } from "../../lib/entry";
import { tasteOf, profile as resultOf } from "../../lib/profile";
import {
  empty,
  examOf,
  key,
  originalKey,
  restore,
  type Session,
} from "../../lib/study";
import {
  copyOf,
  edit,
  fontList,
  newProfile,
  start,
  type Profile,
} from "../../lib/studio";
import { openFile } from "../../lib/studio-export";
import { list, load, remove, save, type Summary } from "../../lib/studio-store";
import { isSample, sampleProfile } from "../../lib/showcase-profiles";
import { styles, type StyleId } from "../../lib/studio-styles";
import type { TemplateId } from "../../lib/studio-templates";
import { cleanLink } from "../../lib/link";
import { useDropping, type Things } from "./dropping";
import { inspiredBy, moreIds, readOn, siteIds } from "../../lib/studio-looks";
import { Preview } from "./Preview";
import { Specimen } from "./Specimen";
import { AddThings, privacy } from "./Yours";
import { Workspace } from "./Workspace";
import "./studio.css";

/** The newest finished study in this browser. It is only read, never changed. */
function finishedStudy(): Session {
  for (const k of [key, originalKey])
    try {
      const raw = localStorage.getItem(k);
      const s = raw && restore(raw);
      if (s && s.lock && s.answers.length === examOf(s).length) return s;
    } catch {
      // Unreadable saves belong to the study page, which explains them.
    }
  return empty;
}
/** The page that shows each starting style at its best. */
const shown: Record<StyleId, TemplateId> = {
  vercel: "terminal",
  linear: "planner",
  stripe: "terminal",
  notion: "bento",
  github: "meter",
  apple: "house",
  spotify: "listen",
  airbnb: "market",
  terracotta: "essay",
  clay: "bento",
  matrix: "terminal",
  riso: "poster",
  cafe: "house",
  neon: "rooms",
  brutalist: "poster",
  futuristic: "terminal",
  organic: "trail",
  editorial: "front",
  playful: "market",
  minimalist: "index",
  retro: "rooms",
  swiss: "agency",
};
const basics: StyleId[] = [
  "brutalist",
  "futuristic",
  "organic",
  "editorial",
  "playful",
  "minimalist",
  "retro",
  "swiss",
];
const noWords = { name: "", headline: "", line: "" };
const ago = (time: number) =>
  new Date(time).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year:
      new Date(time).getFullYear() === new Date().getFullYear()
        ? undefined
        : "numeric",
  });

export function Studio() {
  const [open, setOpen] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<Summary[]>([]);
  const [unread, setUnread] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [study, setStudy] = useState<Session>(empty);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const current = useRef<string | null>(null);
  const firstPage = useRef<TemplateId>("terminal");
  const newcomer = useRef(false);
  const bring = useRef<Things | null>(null);

  const show = (p: Profile | null, things: Things | null = null) => {
    bring.current = things;
    current.current = p?.id ?? null;
    setOpen(p);
    setAsking(null);
  };
  async function refresh() {
    try {
      const found = await list();
      setSaved(found.profiles);
      setUnread(found.unread);
    } catch {
      setBlocked(true);
    }
  }
  useEffect(() => {
    setStudy(finishedStudy());
    const follow = async () => {
      const id = location.hash.slice(1);
      if (id && id === current.current) return;
      // The showcase links to a profile by name. A copy opens, and the same copy next time.
      const sample = id.replace(/^try-/, "");
      if (id !== sample && isSample(sample)) {
        const made = sampleProfile(sample);
        const known = await list().catch(() => null);
        const mine = known?.profiles.find((p) => p.source === made.source);
        newcomer.current = !known?.profiles.length;
        const kept = mine && (await load(mine.id).catch(() => null));
        const rev = kept ? 0 : await save(made, 0).catch(() => 0);
        const opened = kept || { ...made, rev };
        if (opened.rev) history.replaceState(null, "", `#${opened.id}`);
        show(opened);
        delete document.documentElement.dataset.opening;
        return setReady(true);
      }
      const found = id ? await load(id).catch(() => null) : null;
      if (id !== location.hash.slice(1)) return;
      setNote(id && !found ? "That profile isn’t saved in this browser." : "");
      if (id && !found) history.replaceState(null, "", "/studio");
      const left = current.current;
      if (found)
        newcomer.current = await list().then(
          (all) => all.profiles.length < 2,
          () => false,
        );
      show(found);
      if (!found) await refresh();
      delete document.documentElement.dataset.opening;
      setReady(true);
      if (left && !found) heading.current?.focus();
    };
    follow();
    window.addEventListener("hashchange", follow);
    window.addEventListener("popstate", follow);
    return () => {
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("popstate", follow);
    };
  }, []);

  /** Without storage the profile still opens, and the workspace says it isn’t saved. */
  async function begin(
    p: Profile,
    page: TemplateId = "terminal",
    things: Things | null = null,
  ) {
    firstPage.current = page;
    newcomer.current = !saved.length;
    try {
      const rev = await save(p, 0);
      show({ ...p, rev }, things);
      history.pushState(null, "", `#${p.id}`);
    } catch {
      show(p, things);
    }
    window.scrollTo(0, 0);
  }
  /** Checked here first, so a mistake doesn’t leave an empty profile behind. */
  function beginWith(things: Things) {
    const good =
      typeof things === "string"
        ? things.split(/\s+/).some(cleanLink)
        : things.some((f) => f.type.startsWith("image/"));
    setNote(
      good
        ? ""
        : typeof things === "string"
          ? "That doesn’t look like a website link."
          : "Use a JPG, PNG or WebP image.",
    );
    if (good) begin(newProfile("Untitled"), "terminal", things);
    return good;
  }
  const { over, zone } = useDropping(beginWith, ready && !open);
  const beginFrom = (id: StyleId) =>
    begin(
      edit(newProfile("Untitled"), styles[id].design, undefined, "style", id),
      shown[id],
    );
  async function bringResult() {
    const made = newProfile(resultOf(study).name, tasteOf(study));
    const known = saved.find((p) => p.source === made.source);
    if (known) location.hash = known.id;
    else await begin(made);
  }
  async function read(chosen?: File) {
    if (!chosen) return;
    const p = chosen.size < 2e6 ? openFile(await chosen.text()) : null;
    if (p) await begin(p);
    else
      setNote(
        "That file can’t be opened. Choose a design-tokens.json from here, or a taste-profile.json from your result.",
      );
  }
  if (open)
    return (
      <Workspace
        key={open.id}
        profile={open}
        firstPage={firstPage.current}
        newcomer={newcomer.current}
        bring={bring.current}
        onLeave={() => {
          if (location.hash) history.pushState(null, "", "/studio");
          show(null);
          refresh().then(() => heading.current?.focus());
        }}
        onOpen={(p) => begin(p)}
      />
    );
  const finished = study !== empty;
  return (
    <div className="st-start" data-over={over || undefined} {...zone}>
      <header>
        <a className="wordmark" href="/">
          <TasteMark />
          taste lab
        </a>
      </header>
      <main>
        <h1 ref={heading} tabIndex={-1}>
          taste studio
        </h1>
        <p>
          Mix styles on fourteen live pages, change anything, and hand the
          result to your coding agent. Or{" "}
          <a className="link" href="/showcase">
            open a profile we tested
          </a>
          .
        </p>
        {blocked && (
          <p className="warning" role="alert">
            Your browser is blocking storage. You can still work here, but
            export before you leave.
          </p>
        )}
        {note && (
          <p className="warning" role="alert">
            {note}
          </p>
        )}
        {saved.length > 0 && (
          <section>
            <h2>your profiles</h2>
            <ul className="st-saved">
              {saved.map((p) => (
                <li key={p.id}>
                  <a href={`#${p.id}`}>
                    <span
                      className="st-chip"
                      aria-hidden
                      style={{
                        background: p.design.paper,
                        color: p.design.ink,
                        fontFamily: fontList(p.design.display),
                        fontWeight: p.design.weight,
                        fontStyle: p.design.italic ? "italic" : undefined,
                      }}
                    >
                      Aa
                      <i style={{ background: p.design.accent }} />
                    </span>
                    <span className="st-saved-name">{p.name}</span>
                  </a>
                  <small suppressHydrationWarning>{ago(p.updated)}</small>
                  {asking === p.id ? (
                    <span className="st-ask">
                      <button
                        autoFocus
                        onClick={async () => {
                          await remove(p.id).catch(() => setBlocked(true));
                          setAsking(null);
                          await refresh();
                          heading.current?.focus();
                        }}
                      >
                        delete for good
                      </button>
                      <button onClick={() => setAsking(null)}>keep</button>
                    </span>
                  ) : (
                    <span className="st-ask">
                      <button
                        aria-label={`Duplicate ${p.name}`}
                        onClick={async () => {
                          const whole = await load(p.id).catch(() => null);
                          if (!whole) return;
                          await save(copyOf(whole), 0).catch(() =>
                            setNote("The copy couldn’t be saved."),
                          );
                          await refresh();
                        }}
                      >
                        duplicate
                      </button>
                      <button
                        aria-label={`Delete ${p.name}`}
                        onClick={() => setAsking(p.id)}
                      >
                        delete
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        {unread > 0 && (
          <p>
            {unread === 1 ? "One profile was" : `${unread} profiles were`} saved
            by a newer version. Reload to open {unread === 1 ? "it" : "them"}.
          </p>
        )}
        <section>
          <h2>start from things you love</h2>
          <AddThings onThings={beginWith} disabled={!ready}>
            {over ? "drop to start" : "drop sites and images here"}
            <small>or choose images</small>
          </AddThings>
          <p>
            You’ll see their look on a live page before you use it. {privacy}
          </p>
        </section>
        <section>
          <h2>
            {saved.length ? "or another from a style" : "or from a style"}
          </h2>
          <ul className="st-styles">
            {basics.map((id) => (
              <li key={id}>
                <button disabled={!ready} onClick={() => beginFrom(id)}>
                  <span
                    className="st-style-art"
                    aria-hidden
                    style={{ background: styles[id].design.paper }}
                  >
                    <Preview
                      design={styles[id].design}
                      page={shown[id]}
                      brief={noWords}
                      label=""
                    />
                  </span>
                  <span>{styles[id].name.toLowerCase()}</span>
                </button>
                <p>{styles[id].note}</p>
              </li>
            ))}
          </ul>
        </section>
        {(
          [
            [
              "or from a site you know",
              siteIds,
              <>
                Our reading of eight home pages on {readOn}, in the closest
                fonts we have. None of these companies is involved.
              </>,
            ],
            [
              "or from more styles",
              moreIds,
              <>
                Inspired by{" "}
                <a className="link" href={inspiredBy.url}>
                  {inspiredBy.name}
                </a>{" "}
                by {inspiredBy.by}. Thank you.
              </>,
            ],
          ] as [string, StyleId[], ReactNode][]
        ).map(([title, ids, about]) => (
          <section key={title} className="st-more">
            <h2>{title}</h2>
            <p>{about}</p>
            <ul>
              {ids.map((id) => (
                <li key={id}>
                  <button
                    disabled={!ready}
                    title={styles[id].note}
                    onClick={() => beginFrom(id)}
                  >
                    <Specimen design={styles[id].design} />
                    {styles[id].name.toLowerCase()}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <h2>or from something of yours</h2>
          <ul className="st-ways">
            {finished && (
              <li>
                <button disabled={!ready} onClick={bringResult}>
                  bring in your result <ArrowRight />
                </button>
                <p>
                  Your study said “{resultOf(study).name}”. It comes in as is,
                  and the study won’t change.
                </p>
              </li>
            )}
            <li>
              <button
                disabled={!ready}
                onClick={() => begin(newProfile("Untitled"))}
              >
                start from scratch <ArrowRight />
              </button>
              <p>
                Plain starting values. Nothing counts as yours until you set it.
              </p>
            </li>
            <li>
              <button disabled={!ready} onClick={() => file.current?.click()}>
                open a file <ArrowRight />
              </button>
              <p>
                A <code>design-tokens.json</code> from here, or a{" "}
                <code>taste-profile.json</code> from your result.
              </p>
              <input
                ref={file}
                type="file"
                accept=".json,application/json"
                hidden
                aria-label="Profile file"
                onChange={(e) => {
                  read(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </li>
          </ul>
          {!finished && (
            <p>
              Not sure what you like yet?{" "}
              <a className="link" href="/drop">
                Add things you love
              </a>{" "}
              or{" "}
              <a className="link" href={"/" + studyHash}>
                compare designs
              </a>{" "}
              first. Both results open here.
            </p>
          )}
        </section>
      </main>
      <footer>
        <Links />
      </footer>
    </div>
  );
}
