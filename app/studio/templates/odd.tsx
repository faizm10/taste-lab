import { useState } from "react";
import { Art, Button, fit, Tap, type Page } from "./bits";

export function Poster({ w }: Page) {
  const [first, ...rest] = w.name.split(" ");
  const second = rest.join(" ") || first;
  return (
    <div className="tp-poster" data-part="color">
      <div
        data-loose
        className="po-first"
        data-part="type"
        style={fit(first, 96, 40)}
      >
        {first}
      </div>
      <div className="po-cut" data-part="image">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ "--i": i } as React.CSSProperties}>
            <Art of="window" shape={1} />
          </div>
        ))}
      </div>
      <div
        data-loose
        className="po-second"
        data-part="type"
        style={fit(second, 74, 34)}
      >
        {second}
      </div>
      <div className="po-side pv-lab" data-part="type">
        {w.line}
      </div>
      <div className="po-tag" data-part="color">
        <span className="pv-t4" data-part="type">
          {w.headline}
        </span>
      </div>
      <div className="po-bill" data-part="space">
        {[
          ["Low Tide", 3],
          ["with a borrowed drum", 6],
          ["Vera Lune", 2],
          ["Six Trucks Idling", 4],
          ["Glasshouse", 3],
          ["the caretaker’s radio", 6],
          ["Paper Moons", 2],
          ["Ode & Co.", 4],
          ["a long quiet", 6],
        ].map(([x, size]) => (
          <span
            key={x}
            className={size === 6 ? "pv-mut" : `pv-t${size}`}
            data-part="type"
          >
            {x}{" "}
          </span>
        ))}
      </div>
      <div className="po-buy">
        <Button>Get in, €22</Button>
        <span className="pv-link" data-part="parts">
          Can’t afford it? Carry chairs
        </span>
      </div>
    </div>
  );
}
const rooms = [
  ["Shells", "Things that were houses first.", "shell", 0],
  ["Moon", "The one place nobody has tidied.", "moon", 4],
  ["Knots", "Forty ways to stay put.", "knot", 1],
  ["Quilts", "Every shirt the family ever owned.", "quilt", 6],
  ["Seeds", "What the gardener kept in his coat.", "fern", 2],
] as const;
export function Rooms({ w }: Page) {
  const [open, setOpen] = useState(0);
  return (
    <div className="tp-rooms">
      <div className="rm-top" data-part="layout">
        <b className="pv-t4" data-part="type">
          {w.name}
        </b>
        <span>{w.headline}</span>
        <span className="pv-mut">{w.line}</span>
      </div>
      <div className="rm-doors" data-part="layout">
        {rooms.map(([name, text, of, shape], i) => (
          <Tap
            key={name}
            part="color"
            on={i === open}
            onPress={() => setOpen(i)}
            className={`rm-door d${i}`}
            label={name}
          >
            <span className="rm-name pv-t2" data-part="type">
              {name}
            </span>
            <span className="rm-in">
              <Art of={of} shape={shape} />
              <span className="pv-t4" data-part="type">
                {text}
              </span>
              <span className="pv-lab">Room {i + 1}, open until ten</span>
            </span>
          </Tap>
        ))}
      </div>
    </div>
  );
}
