import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Profile } from "../../lib/studio";
import { Conflict, save } from "../../lib/studio-store";

type State = {
  now: Profile;
  past: Profile[];
  future: Profile[];
  /** Quick changes to the same control undo as one step. */
  tag?: string;
  at: number;
};
type Action =
  | { do: "change"; make: (p: Profile) => Profile; tag?: string; at: number }
  | { do: "undo" }
  | { do: "redo" };
const steps = 200;

function reduce(s: State, a: Action): State {
  if (a.do === "undo") {
    const back = s.past.at(-1);
    return back
      ? {
          now: back,
          past: s.past.slice(0, -1),
          future: [s.now, ...s.future],
          at: 0,
        }
      : s;
  }
  if (a.do === "redo") {
    const [next, ...future] = s.future;
    return next ? { now: next, past: [...s.past, s.now], future, at: 0 } : s;
  }
  const now = a.make(s.now);
  if (now === s.now) return s;
  const same = a.tag !== undefined && a.tag === s.tag && a.at - s.at < 900;
  return {
    now,
    past: same ? s.past : [...s.past, s.now].slice(-steps),
    future: [],
    tag: a.tag,
    at: a.at,
  };
}

export type Change = (make: (p: Profile) => Profile, tag?: string) => void;
export type SaveState = "saved" | "saving" | "failed" | "conflict";

/** The open profile with undo, saved to this browser shortly after each change. */
export function useProfile(first: Profile, kept: boolean) {
  const [state, dispatch] = useReducer(reduce, {
    now: first,
    past: [],
    future: [],
    at: 0,
  });
  const [status, setStatus] = useState<SaveState>(kept ? "saved" : "failed");
  const latest = useRef(first);
  const done = useRef<Profile | null>(kept ? first : null);
  const rev = useRef(first.rev);
  const busy = useRef(false);
  const stopped = useRef(false);
  latest.current = state.now;

  const flush = useCallback(async () => {
    if (busy.current || stopped.current) return;
    while (done.current !== latest.current) {
      const p = latest.current;
      busy.current = true;
      try {
        rev.current = await save({ ...p, updated: Date.now() }, rev.current);
        done.current = p;
        setStatus("saved");
      } catch (error) {
        stopped.current = error instanceof Conflict;
        setStatus(stopped.current ? "conflict" : "failed");
        break;
      } finally {
        busy.current = false;
      }
    }
  }, []);
  useEffect(() => {
    if (done.current === state.now || stopped.current) return;
    setStatus((s) => (s === "failed" ? s : "saving"));
    const timer = setTimeout(flush, 400);
    return () => clearTimeout(timer);
  }, [state.now, flush]);
  useEffect(() => {
    const leave = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const change: Change = useCallback(
    (make, tag) => dispatch({ do: "change", make, tag, at: Date.now() }),
    [],
  );
  return {
    p: state.now,
    change,
    undo: useCallback(() => dispatch({ do: "undo" }), []),
    redo: useCallback(() => dispatch({ do: "redo" }), []),
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    status,
  };
}
