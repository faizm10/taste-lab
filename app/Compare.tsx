"use client";
import { useState } from "react";
import "./compare.css";

export type Shot = { src: string; alt: string };
/** Two pictures of the same size in one frame. The range under them moves the line between. */
export function Compare({
  before,
  after,
  width,
  height,
  names = ["without", "with TASTE.md"],
  start = 35,
}: {
  before: Shot;
  after: Shot;
  width: number;
  height: number;
  names?: [string, string];
  /** Where the line begins, from 0 to 100. */
  start?: number;
}) {
  const [at, setAt] = useState(start);
  const picture = ({ src, alt }: Shot, name: string) => (
    // The files are already sized and compressed, and the offline build has no image server.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={name}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
  return (
    <div
      className="compare"
      style={{ "--at": `${at}%`, aspectRatio: `${width}/${height}` } as object}
    >
      {picture(before, "compare-before")}
      {picture(after, "compare-after")}
      <span className="compare-line" aria-hidden />
      <span
        className="compare-name"
        aria-hidden
        data-off={at < 18 || undefined}
      >
        {names[0]}
      </span>
      <span
        className="compare-name"
        aria-hidden
        data-off={at > 78 || undefined}
      >
        {names[1]}
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={at}
        aria-label={`Line between ${names[0]} on the left and ${names[1]} on the right`}
        aria-valuetext={`${at}% ${names[0]}`}
        onChange={(e) => setAt(Number(e.target.value))}
      />
    </div>
  );
}
