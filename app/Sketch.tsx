import { hostOf } from "../lib/link";
import type { SiteStyle } from "../lib/styles";
import "./sketch.css";

/** A stand-in for a page without a picture, drawn from the styles we read. */
export function Sketch({
  url,
  style,
}: {
  url: string;
  style: SiteStyle | null;
}) {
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
      </span>
    </span>
  );
}
