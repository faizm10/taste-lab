// The live designs. Every value comes from the variables in tokens.css, so what is on
// screen is what the exported file says. `data-part` links a spot to its controls.
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { tokens, type Brief, type Design, type Group } from "../../lib/studio";
import {
  templates,
  wordsFor,
  type TemplateId,
} from "../../lib/studio-templates";
import { toLch } from "../../lib/color";
import { Parts } from "./Parts";
import { pages } from "./templates";
import { fitOf, Mode } from "./templates/bits";
import "./preview.css";

export const widths = { desktop: 1200, tablet: 780, phone: 390 } as const;
export type Width = keyof typeof widths;

const lightness = (hex: string) => toLch(hex).L;
/** What the page styles need to know that no single variable can say. */
export const structure = (d: Design) =>
  [
    d.align,
    d.arrange,
    d.surface,
    `frame-${d.frame}`,
    `lead-${d.lead}`,
    `nav-${d.nav}`,
    `hover-${d.hover}`,
    `chart-${d.chart}`,
    `art-${d.image}`,
    `button-${d.button}`,
    `shape-${d.shape}`,
    lightness(d.paper) < 0.5 ? "dark" : "",
    lightness(d.accent) > 0.65 ? "pale-accent" : "",
  ].join(" ");

/** A page at its real width, shrunk to fit the space it has. */
export function Preview({
  design,
  page,
  brief,
  width,
  live = false,
  label,
  onPart,
}: {
  design: Design;
  /** A sample page, or the sheet of small parts. */
  page: TemplateId | "parts";
  brief: Brief;
  /** How wide a screen the page is laid out for. */
  width?: Width;
  /** Lets the page itself be used instead of opening controls. */
  live?: boolean;
  label: string;
  onPart?: (group: Group) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useLayoutEffect(() => {
    const box = frame.current!;
    const read = () => setRoom(box.clientWidth);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);
  const real = widths[width ?? "desktop"];
  const mode = useMemo(
    () => ({ image: design.image, chart: design.chart, live }),
    [design.image, design.chart, live],
  );
  const words = useMemo(
    () => (page === "parts" ? brief : wordsFor(page, brief)),
    [page, brief.name, brief.headline, brief.line],
  );
  const View = page === "parts" ? null : pages[page];
  const project = page === "parts" ? "parts" : templates[page].project;
  return (
    <div
      ref={frame}
      className="pv-frame"
      style={width && real < 1000 ? { maxWidth: real } : undefined}
      {...(live
        ? { role: "region", "aria-label": label }
        : { role: "img", "aria-label": label })}
      onClick={(e) => {
        if (live) return;
        const part = (e.target as Element).closest<HTMLElement>("[data-part]");
        if (part) onPart?.(part.dataset.part as Group);
      }}
    >
      <div
        className={`pv pv-is-${project} ${structure(design)} ${live ? "live" : ""}`}
        style={
          {
            ...tokens(design),
            "--fit": fitOf(design),
            width: real,
            zoom: room ? Math.min(1.35, room / real) : 1,
          } as CSSProperties
        }
      >
        <Mode.Provider value={mode}>
          {View ? <View w={words} /> : <Parts />}
        </Mode.Provider>
      </div>
    </div>
  );
}
