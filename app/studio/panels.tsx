// The room around the canvas: how wide each panel is, and which ones are open. It is a
// habit of this browser, not part of any design, so it stays out of profiles and files.
import { useEffect, useState } from "react";

const limits = { left: [208, 420, 248], right: [248, 460, 288] } as const;
export type Edge = keyof typeof limits;
export type Room = Record<Edge, number> & {
  hidden: ("left" | "right" | "strip")[];
  /** Single-key shortcuts get in the way of some speech and switch software. */
  keys: boolean;
};
const where = "taste-lab:studio-room";
const first: Room = {
  left: limits.left[2],
  right: limits.right[2],
  hidden: [],
  keys: true,
};
const clamp = (edge: Edge, v: number) =>
  Math.round(Math.min(limits[edge][1], Math.max(limits[edge][0], v)));
export function readRoom(raw: string | null): Room {
  try {
    const v = JSON.parse(raw ?? "null") as Partial<Room> | null;
    if (typeof v !== "object" || !v) return first;
    const wide = (edge: Edge) =>
      Number.isFinite(v[edge]) ? clamp(edge, v[edge]!) : first[edge];
    return {
      left: wide("left"),
      right: wide("right"),
      hidden: (["left", "right", "strip"] as const).filter(
        (x) => Array.isArray(v.hidden) && v.hidden.includes(x),
      ),
      keys: v.keys !== false,
    };
  } catch {
    return first;
  }
}
export function useRoom() {
  const [room, setRoom] = useState<Room>(() => {
    try {
      return readRoom(localStorage.getItem(where));
    } catch {
      return first;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(where, JSON.stringify(room));
    } catch {
      // Without storage the panels still move. They just start over next time.
    }
  }, [room]);
  const toggle = (x: Room["hidden"][number]) =>
    setRoom((r) => ({
      ...r,
      hidden: r.hidden.includes(x)
        ? r.hidden.filter((y) => y !== x)
        : [...r.hidden, x],
    }));
  return { room, setRoom, toggle };
}

/** The line between a panel and the canvas. Drag it, or focus it and use the arrow keys. */
export function Divider({
  edge,
  room,
  setRoom,
}: {
  edge: Edge;
  room: Room;
  setRoom: ReturnType<typeof useRoom>["setRoom"];
}) {
  const [low, high, usual] = limits[edge];
  const put = (v: number) => setRoom((r) => ({ ...r, [edge]: clamp(edge, v) }));
  // Toward the canvas makes a panel wider, whichever side it is on.
  const out = edge === "left" ? 1 : -1;
  return (
    <div
      className={`st-divider at-${edge}`}
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={
        edge === "left" ? "Sources panel width" : "Design panel width"
      }
      aria-valuemin={low}
      aria-valuemax={high}
      aria-valuenow={room[edge]}
      title="Drag to resize. Double-click for the usual width."
      onDoubleClick={() => put(usual)}
      onKeyDown={(e) => {
        const step = { ArrowRight: 16 * out, ArrowLeft: -16 * out }[e.key];
        const to =
          step !== undefined
            ? room[edge] + step
            : { Home: low, End: high }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        put(to);
      }}
      onPointerDown={(e) => {
        if (e.button) return;
        const [x, width] = [e.clientX, room[edge]];
        const line = e.currentTarget;
        line.setPointerCapture(e.pointerId);
        const move = (m: PointerEvent) => put(width + (m.clientX - x) * out);
        const stop = () => {
          line.removeEventListener("pointermove", move);
          line.removeEventListener("pointerup", stop);
          line.removeEventListener("pointercancel", stop);
        };
        line.addEventListener("pointermove", move);
        line.addEventListener("pointerup", stop);
        line.addEventListener("pointercancel", stop);
      }}
    />
  );
}
