import {
  bits,
  briefs,
  palette,
  dimensions,
  byBrief,
  formatNames,
  type Edition,
  type Format,
} from "../lib/gallery";
import { Print, Photo, Sculpture, describe as describePoster } from "./Print";
import type { CSSProperties } from "react";
import "./design.css";

type Props = { id: number; value: number; edition: Edition };
const drinks: Record<number, string> = {
  6: "Jasmine",
  16: "Sea salt",
  18: "Rose",
  22: "Yuzu",
  28: "Lime",
  30: "Cherry",
  38: "Wild cherry",
};
const excerpts: Record<number, string> = {
  39: "Sunlight through a cutting table reveals a second pattern in the weave. An afternoon in Lyon.",
  45: "At the end of the season, the last scraps of silk become samples for the next collection.",
  2: "By first light the ridge was clear. We packed the last of our ropes and set out across the ice.",
  8: "A path through the pines, a cold wind off the fjord. Notes from the first week of winter.",
  11: "How do we find our way through a city? Three artists retrace their routes from memory.",
  26: "On the western slope the snow held every step. By noon a cloud had swallowed the camp.",
  29: "The public life of a square begins at its edges. A study of corners, benches and passing time.",
  31: "Inside the studios where a new generation of weavers is returning to hand-dyed thread.",
  37: "A silk thread is stronger than it looks. In Como, we follow one from loom to finished cloth.",
};
const subjects = [
  "poppy",
  "chrome knot",
  "mountain",
  "dancer",
  "shell",
  "architecture",
  "cherries",
  "silk",
];
export function describe({ id, value, edition }: Props) {
  if (edition === 1) return describePoster(id, value);
  const kind = byBrief[id];
  return [
    formatNames[kind],
    briefs[id][0],
    ...bits(value).map((bit, i) =>
      i === 3 && kind === "art" ? null : dimensions[i][bit],
    ),
    value & 64 ? null : subjects[briefs[id][4]],
  ]
    .filter(Boolean)
    .join(", ");
}

export function Design({ id, value, edition }: Props) {
  if (edition === 1) return <Print id={id} value={value} />;
  return (
    <DesignSample
      id={id}
      value={value}
      brief={briefs[id]}
      colors={palette(id, value)}
      kind={byBrief[id]}
      detail={drinks[id] ?? excerpts[id]}
    />
  );
}

// A sample can also render a display brief outside the study catalogue.
export function DesignSample({
  id,
  value,
  brief: [name, sub, city, date, plate],
  colors: [paper, ink],
  kind,
  detail,
}: {
  id: number;
  value: number;
  brief: readonly [string, string, string, string, number];
  colors: readonly [string, string];
  kind: Format;
  detail?: string;
}) {
  const [, , , serif, center, dense, geo] = bits(value);
  const style = {
    "--stock": paper,
    "--pigment": ink,
    "--scale": Math.min(1, 5 / name.length),
  } as CSSProperties;
  const motif = (
    <span className="motif">
      {geo ? <Sculpture id={id} paper={paper} /> : <Photo plate={plate} />}
    </span>
  );
  const title = <span className="display">{name}</span>;
  const bars = <span className="bars" />;
  function render() {
    switch (kind) {
      case "art":
        return (
          <span className="artwork">
            {motif}
            {!!dense && <span className="reflection">{motif}</span>}
          </span>
        );
      case "site":
        return (
          <span className="web">
            <span className="web-nav">
              <b>{name}®</b>
              <span>About</span>
              <span>Program</span>
              <i />
            </span>
            <span className="web-main">
              {motif}
              <span className="web-copy">
                <span className="display">{sub}</span>
                <span>
                  {date} · {city}
                </span>
                <span className="web-link">Explore ↗</span>
              </span>
            </span>
          </span>
        );
      case "ticket":
        return (
          <span className="pass">
            <span className="pass-head">
              {sub}
              <span>Admit one</span>
            </span>
            <span className="pass-center">
              {title}
              {motif}
            </span>
            <span className="pass-foot">
              {date} · {city}
            </span>
            <span className="stub">
              {bars}
              <span>№ 0{id + 21}68</span>
            </span>
          </span>
        );
      case "can":
        return (
          <span className="product">
            <span className="lid" />
            <span className="aluminum" />
            <span className="label">
              {title}
              {motif}
              <span className="flavor">{detail}</span>
              <span className="volume">Sparkling water · 330 ml</span>
            </span>
            <span className="base" />
          </span>
        );
      case "record":
        return (
          <span className="album">
            <span className="disc">
              <span />
            </span>
            <span className="sleeve">
              {motif}
              {title}
              <span className="pressing">Stereo &nbsp; / &nbsp; 33⅓ rpm</span>
              <span className="liner">{sub}</span>
            </span>
          </span>
        );
      case "journal":
        return (
          <span className="spread">
            <span className="page-title">
              <b>{name}</b>
              <span>{date}</span>
            </span>
            <span className="article">
              <span className="display">{sub}</span>
              <span className="excerpt">{detail}</span>
            </span>
            {motif}
            <span className="folio">
              {city}
              <span>0{id + 10}</span>
            </span>
          </span>
        );
    }
  }
  return (
    <span
      aria-hidden
      className={`print sample format-${kind} ${serif ? "roman" : ""} ${center ? "axis-layout" : ""} ${dense ? "tight" : ""} ${geo ? "geometric" : ""}`}
      style={style}
      data-format={kind}
    >
      {render()}
    </span>
  );
}
