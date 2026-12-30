import type { Edition } from "./gallery";
import { decisive, lengthOf, type Session } from "./study";

// Next inlines these at build time. The offline bundle defines them as undefined.
export const analyticsConfigured =
  !!process.env.NEXT_PUBLIC_POSTHOG_KEY ||
  process.env.NEXT_PUBLIC_VERCEL_ANALYTICS === "1";
export const optOutKey = "taste-lab:analytics";

// Every event and value that may leave the browser. Add nothing here that
// identifies a design, a side, a color or an inferred preference.
const count = (v: unknown) => Number.isInteger(v) && Number(v) >= 0;
const oneOf =
  <const T extends string>(...values: T[]) =>
  (v: unknown): v is T =>
    values.includes(v as T);
const length = oneOf("quick", "full");
const kind = oneOf("pick", "tie", "skip");
const events = {
  page_viewed: { entry: oneOf("gallery", "posters", "challenge") },
  intro_shown: {},
  intro_ended: { reason: oneOf("completed", "dismissed") },
  study_started: {},
  study_resumed: { stage: oneOf("training", "gate", "test", "finished") },
  length_switched: { to: length },
  edition_switched: { to: oneOf("posters", "mixed") },
  vote_recorded: { phase: oneOf("training", "test"), position: count, kind },
  vote_undone: { position: count },
  choice_revised: { position: count },
  predictions_locked: { decisive: count },
  study_completed: { hits: count, decisive: count },
  profile_viewed: {},
  sketchbook_opened: { from: oneOf("button", "design") },
  sketchbook_filtered: {},
  sketchbook_edited: {},
  brief_saved: {},
  share_opened: {},
  challenge_link_copied: {},
  card_saved: {},
  offline_downloaded: {},
  profile_exported: { format: oneOf("markdown", "json") },
  session_exported: {},
  blind_opened: {},
  blind_completed: { kind },
  study_restarted: { from: oneOf("restart", "reset") },
  drop_opened: {},
  drop_compared: { images: count, links: count },
  drop_completed: {},
  drop_exported: {},
  help_opened: {},
  options_opened: {},
  save_warning: { reason: oneOf("load", "competing_tab", "write", "existing") },
} satisfies Record<string, Record<string, (v: unknown) => boolean>>;

type Value<T> = T extends (v: unknown) => v is infer V ? V : number;
export type EventName = keyof typeof events;
type Props<E extends EventName> = {
  [K in keyof (typeof events)[E]]: Value<(typeof events)[E][K]>;
};
type Rest<E extends EventName> = keyof (typeof events)[E] extends never
  ? []
  : [props: Props<E>];
export type Payload = Record<string, string | number | boolean>;
export type Sink = (name: EventName, props: Payload) => void;

export const studyProps = {
  edition: (v: unknown) => v === 1 || v === 2,
  length,
  challenge: (v: unknown) => typeof v === "boolean",
};
export const kindOf = (c: Session["answers"][number]) =>
  decisive(c) ? "pick" : (c as "tie" | "skip");

/** Keep only the listed properties with permitted values. */
export function clean(name: string, props: Record<string, unknown>) {
  if (!Object.hasOwn(events, name)) return null;
  const rules: Record<string, (v: unknown) => boolean> = {
    ...studyProps,
    ...events[name as EventName],
  };
  return Object.fromEntries(
    Object.entries(props).filter(
      ([k, v]) => Object.hasOwn(rules, k) && rules[k](v),
    ),
  ) as Payload;
}

let study: Payload = {};
let sink: Sink | null = null;
let loaders: (() => Promise<Sink>)[] = [];
let loading = false;
let on = false;
let queue: [EventName, Payload][] = [];

export function setStudy(s: Session, challenge: boolean) {
  const edition: Edition = s.edition;
  study = { edition, length: s.quick ? "quick" : "full", challenge };
}

export function track<E extends EventName>(name: E, ...rest: Rest<E>) {
  if (!on) return;
  try {
    const props = clean(name, { ...study, ...rest[0] });
    if (!props) return;
    if (sink) sink(name, props);
    else if (queue.length < 200) queue.push([name, props]);
  } catch {
    // Analytics must never interrupt the study.
  }
}

function start() {
  on = true;
  if (sink || loading || !loaders.length) return;
  loading = true;
  // One blocked provider must not stop the other.
  Promise.allSettled(loaders.map((load) => load()))
    .then((results) => {
      const ready = results.flatMap((r) =>
        r.status === "fulfilled" ? [r.value] : [],
      );
      if (!ready.length) throw Error("No analytics provider loaded");
      sink = (name, props) => {
        for (const send of ready)
          try {
            send(name, props);
          } catch {
            // Continue with the other provider.
          }
      };
      const pending = queue;
      queue = [];
      for (const [name, props] of pending) sink(name, props);
    })
    .catch(() => {
      on = false;
      queue = [];
    })
    .finally(() => {
      loading = false;
    });
}

/** The browser's own request not to be tracked takes priority. */
export function browserOptOut() {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.globalPrivacyControl === true || n.doNotTrack === "1";
}

export function startAnalytics(providers: (() => Promise<Sink>)[]) {
  loaders = providers;
  try {
    if (browserOptOut() || localStorage.getItem(optOutKey) === "off") return;
  } catch {
    // An unreadable preference could be an opt-out.
    return;
  }
  start();
}

export const analyticsOn = () => on;

/** Returns false if the preference could not be saved. */
export function setAnalytics(enabled: boolean) {
  if (enabled && browserOptOut()) return true;
  if (enabled) start();
  else {
    on = false;
    queue = [];
  }
  try {
    if (enabled) localStorage.removeItem(optOutKey);
    else localStorage.setItem(optOutKey, "off");
    return true;
  } catch {
    return false;
  }
}

export function stageOf(s: Session, exam: number) {
  if (s.lock) return s.answers.length === exam ? "finished" : "test";
  return s.train.length === lengthOf(s) ? "gate" : "training";
}
