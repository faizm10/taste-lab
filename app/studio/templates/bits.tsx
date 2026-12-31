import {
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Photo, Sculpture } from "../../Print";
import {
  fontOf,
  type Brief,
  type Design,
  type Group,
} from "../../../lib/studio";

/** `live` pages respond to clicks. Otherwise a click opens the controls for that part. */
export const Mode = createContext<{ image: Design["image"]; live: boolean }>({
  image: "photo",
  live: false,
});
export type Page = { w: Brief };

// Only pictures from the training designs. The ones held back for testing stay out.
export function Art({
  plate,
  shape = plate,
  className = "",
  children,
}: {
  plate: 0 | 1 | 2 | 3 | 4 | 5;
  shape?: number;
  className?: string;
  children?: ReactNode;
}) {
  const { image } = useContext(Mode);
  return (
    <div
      className={`pv-art pv-${image} ${className}`}
      data-part={image === "none" ? "color" : "image"}
    >
      {image === "graphic" ? (
        <Sculpture id={shape} paper="var(--color-surface)" />
      ) : (
        image !== "none" && <Photo plate={plate} />
      )}
      {children}
    </div>
  );
}
/** Something to press. A real control on a live page, and plain text otherwise. */
export function Tap({
  children,
  onPress,
  className = "",
  part = "parts",
  on,
  label,
  style,
}: {
  children?: ReactNode;
  onPress?: () => void;
  className?: string;
  part?: Group;
  /** For things that switch on and off. */
  on?: boolean;
  label?: string;
  style?: CSSProperties;
}) {
  const { live } = useContext(Mode);
  return (
    <span
      className={`pv-tap ${on ? "on" : ""} ${className}`}
      data-part={part}
      style={style}
      {...(live && {
        role: "button",
        tabIndex: 0,
        "aria-label": label,
        "aria-pressed": on,
        onClick: onPress,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          onPress?.();
        },
      })}
    >
      {children}
    </span>
  );
}
export const Button = ({
  children,
  second,
  ...rest
}: Parameters<typeof Tap>[0] & { second?: boolean }) => (
  <Tap
    {...rest}
    className={`${second ? "pv-second" : "pv-button"} ${rest.className ?? ""}`}
  >
    {children}
  </Tap>
);
export const Field = ({ children }: { children: ReactNode }) => (
  <span className="pv-field" data-part="parts">
    {children}
  </span>
);
/** Fills a width with one line of display type. `--fit` allows for wide and narrow fonts. */
export const fit = (text: string, width: number, most = width) =>
  ({
    fontSize: `min(${most}cqw, ${((width * 1.62) / Math.max(3, text.length)).toFixed(2)}cqw * var(--fit))`,
  }) as CSSProperties;
/** How much room a font needs next to a plain sans. Only the previews use it. */
export const fitOf = (d: Design) =>
  ((
    ({ unbounded: 0.88, syne: 0.9, caprasimo: 0.88, anton: 1.25 }) as Record<
      string,
      number
    >
  )[d.display] ?? (fontOf(d.display).kind === "mono" ? 0.8 : 1)) *
  (d.casing === "uppercase" ? 0.82 : 1);
