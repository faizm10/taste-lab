import { useContext, useState } from "react";
import { templates } from "../../../lib/studio-templates";
import { Art, Button, Field, Mode, Tap, type Page } from "./bits";

const spans = {
  Week: [30, 42, 36, 58, 47, 22, 18],
  Month: [62, 58, 66, 52, 49, 55, 41, 44, 38, 42, 31, 35, 28, 33],
  Year: [88, 82, 70, 51, 38, 30, 26, 28, 39, 55, 71, 80],
};
const line = (list: number[]) =>
  list
    .map(
      (v, i) =>
        `${i ? "L" : "M"}${(i / (list.length - 1)) * 1000} ${220 - v * 2}`,
    )
    .join("");
/** Every word about the period changes with it. Words the person wrote stay theirs. */
const periods = {
  Week: [
    "318",
    "Energy used this week",
    "12% under plan. Sunday barely counted.",
  ],
  Month: ["1,284", templates.meter.words.headline, templates.meter.words.line],
  Year: ["15,902", "Energy used this year", "2% over plan. January did it."],
};
const axes = {
  Week: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  Month: ["1 May", "8 May", "15 May", "22 May", "31 May"],
  Year: ["Jan", "Apr", "Jul", "Oct", "Dec"],
};
export function Meter({ w }: Page) {
  const { chart } = useContext(Mode);
  const [span, setSpan] = useState<keyof typeof spans>("Month");
  const [number, headline, text] = periods[span];
  const own = {
    headline: w.headline !== templates.meter.words.headline,
    line: w.line !== templates.meter.words.line,
  };
  const path = line(spans[span]);
  const wide = 1000 / spans[span].length;
  return (
    <div className="tp-meter pv-sided">
      <div className="mt-side pv-nav pv-lab" data-part="layout">
        <b className="pv-t5" data-part="type">
          {w.name}
        </b>
        {["Usage", "Rooms", "Bills", "Alerts"].map((x, i) => (
          <span key={x} className={i ? "" : "on"}>
            {x}
          </span>
        ))}
        <span className="mt-who">Alba House</span>
      </div>
      <div className="mt-main">
        <div className="mt-head" data-part="layout">
          <div>
            <span className="pv-mut">
              {own.headline ? w.headline : headline}
            </span>
            <span className="mt-number" data-part="type">
              {number}
              <small>kWh</small>
            </span>
            <span>{own.line ? w.line : text}</span>
          </div>
          <div className="pv-segment">
            {(Object.keys(spans) as (keyof typeof spans)[]).map((x) => (
              <Tap key={x} on={x === span} onPress={() => setSpan(x)}>
                {x}
              </Tap>
            ))}
          </div>
        </div>
        <div className="mt-plot">
          <svg
            aria-hidden
            className="mt-chart"
            viewBox="0 0 1000 230"
            preserveAspectRatio="none"
            data-part="color"
          >
            {[40, 100, 160, 220].map((y) => (
              <path key={y} d={`M0 ${y}H1000`} className="grid" />
            ))}
            {chart === "line" && (
              <path d={`${path}L1000 220L0 220Z`} className="area" />
            )}
            {chart === "bars" &&
              spans[span].map((v, i) => (
                <rect
                  key={i}
                  className={v === Math.max(...spans[span]) ? "bar top" : "bar"}
                  x={i * wide + 2}
                  width={wide - 4}
                  y={220 - v * 2}
                  height={v * 2}
                />
              ))}
            {chart === "dots" &&
              spans[span].map((v, i) => (
                <path
                  key={i}
                  className={
                    v === Math.max(...spans[span]) ? "dots top" : "dots"
                  }
                  d={`M${(i + 0.5) * wide} 216V${220 - v * 2}`}
                />
              ))}
            <path d="M0 96L1000 150" className="plan" />
            {chart === "line" && <path d={path} className="line" />}
          </svg>
          <div className="mt-axis mt-days pv-lab pv-mut" aria-hidden>
            {axes[span].map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
          <div className="mt-key pv-lab pv-mut">
            <span>
              <i /> Used
            </span>
            <span>
              <i className="plan" /> Plan
            </span>
          </div>
        </div>
        <div className="mt-low pv-cells">
          <div data-part="space">
            <b>Where it went</b>
            {[
              ["Heating", 46],
              ["Hot water", 23],
              ["Kitchen", 17],
              ["Everything else", 14],
            ].map(([name, v]) => (
              <div className="mt-bar" key={name}>
                <span>{name}</span>
                <span data-part="color">
                  <i style={{ width: `${Number(v) * 2}%` }} />
                </span>
                <span>{v}%</span>
              </div>
            ))}
          </div>
          <div data-part="color">
            <b>When it went</b>
            <div className="mt-hours">
              {Array.from({ length: 84 }, (_, i) => {
                const hour = i % 12;
                const v =
                  0.12 +
                  0.8 * Math.exp(-((hour - 3) ** 2) / 4) +
                  0.7 * Math.exp(-((hour - 9) ** 2) / 5) -
                  (Math.floor(i / 12) > 4 ? 0.12 : 0) +
                  ((i * 37) % 11) / 90;
                return (
                  <i
                    key={i}
                    style={{ opacity: Math.max(0.06, Math.min(1, v)) }}
                  />
                );
              })}
            </div>
            <div className="mt-axis pv-lab pv-mut">
              <span>Midnight</span>
              <span>Noon</span>
              <span>Midnight</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
const lanes: [string, [string, number, number, string][]][] = [
  [
    "Launch",
    [
      ["Write the page", 1, 2, "a"],
      ["Crit", 3, 1, "c"],
      ["Send", 5, 1, "a"],
    ],
  ],
  [
    "Hiring",
    [
      ["Read 40 letters", 1, 3, "b"],
      ["Call Tomo", 4, 1, "c"],
    ],
  ],
  [
    "House",
    [
      ["Tiler", 2, 1, "c"],
      ["Paint the hall", 3, 3, "b"],
    ],
  ],
];
export function Planner({ w }: Page) {
  const [done, setDone] = useState([0]);
  const list = [
    "Water the fern",
    "Finish the page",
    "Reply to Ines",
    "Book the room",
    "Go home",
  ];
  return (
    <div className="tp-planner pv-sided">
      <div className="pl-top pv-nav" data-part="layout">
        <b className="pv-t5" data-part="type">
          {w.name}
        </b>
        <span className="on">Week</span>
        <span>Someday</span>
        <span>People</span>
        <Field>Jump to anything</Field>
        <Button>Add</Button>
      </div>
      <div className="pl-body">
        <div className="pl-today" data-part="space">
          <span className="pv-t2" data-part="type">
            {w.headline}
          </span>
          <span className="pv-mut">{w.line}</span>
          {list.map((x, i) => (
            <Tap
              key={x}
              className="pl-task"
              on={done.includes(i)}
              onPress={() =>
                setDone(
                  done.includes(i) ? done.filter((n) => n !== i) : [...done, i],
                )
              }
            >
              <i className="pv-check" />
              <span>{x}</span>
            </Tap>
          ))}
        </div>
        <div className="pl-week pv-card" data-part="corners">
          <div className="pl-days pv-lab">
            <span />
            {["Mon 12", "Tue 13", "Wed 14", "Thu 15", "Fri 16"].map((d, i) => (
              <span key={d} className={i === 1 ? "on" : ""}>
                {d}
              </span>
            ))}
          </div>
          {lanes.map(([name, bars]) => (
            <div className="pl-lane" key={name}>
              <b>{name}</b>
              <div>
                {bars.map(([text, from, long, kind]) => (
                  <span
                    key={text}
                    className={`pl-bar ${kind}`}
                    style={{ gridColumn: `${from} / span ${long}` }}
                    data-part="color"
                  >
                    {text}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="pl-load">
            <b>Load</b>
            <div>
              {[70, 95, 60, 45, 30].map((h, i) => (
                <span key={i} data-part="color">
                  <i style={{ height: `${h}%` }} />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
const wave = Array.from({ length: 44 }, (_, i) =>
  Math.round(
    24 +
      60 * Math.abs(Math.sin(i * 0.52) * Math.cos(i * 0.19)) +
      ((i * 29) % 13),
  ),
);
export function Listen({ w }: Page) {
  const [at, setAt] = useState(17);
  const [on, setOn] = useState(true);
  return (
    <div className="pv-phones">
      <div className="pv-phone li-list" data-part="layout">
        <div className="pv-between">
          <b className="pv-t5" data-part="type">
            {w.name}
          </b>
          <span className="pv-lab pv-mut">21:40</span>
        </div>
        <span className="pv-t2" data-part="type">
          {w.headline}
        </span>
        <span className="pv-mut">{w.line}</span>
        <div className="li-names" data-part="type">
          {[
            "Low Tide",
            "Vera Lune",
            "Glasshouse",
            "Paper Moons",
            "Ode & Co.",
          ].map((x, i) => (
            <span key={x} className={`pv-t3 ${i === 1 ? "on" : ""}`}>
              {x}
            </span>
          ))}
        </div>
      </div>
      <div className="pv-phone li-play" data-part="corners">
        <Art of="rain" shape={0} />
        <div className="li-body">
          <span className="pv-t3" data-part="type">
            Vera Lune
          </span>
          <span className="pv-mut">Seven Bridges, side two</span>
          <div className="li-wave" data-part="color">
            {wave.map((h, i) => (
              <i
                key={i}
                className={i <= at ? "on" : ""}
                style={{ height: `${h}%` }}
                onClick={() => setAt(i)}
              />
            ))}
          </div>
          <div className="pv-between pv-lab pv-mut">
            <span>1:{String(at + 10).padStart(2, "0")}</span>
            <span>4:06</span>
          </div>
          <div className="li-keys">
            <span className="pv-lab">Back</span>
            <Tap
              className="li-go"
              label={on ? "Pause" : "Play"}
              onPress={() => setOn(!on)}
            >
              <svg aria-hidden viewBox="0 0 24 24" fill="currentColor">
                <path
                  d={on ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z"}
                />
              </svg>
            </Tap>
            <span className="pv-lab">Next</span>
          </div>
        </div>
      </div>
      <div className="pv-phone li-night pv-block" data-part="color">
        <span className="pv-lab">Tonight</span>
        <span className="li-big" data-part="type">
          40
        </span>
        <span className="pv-t4" data-part="type">
          minutes from the station to your door
        </span>
        <div className="li-steps">
          {["Slow start", "Uphill", "Last corner"].map((x, i) => (
            <span key={x} className="pv-lab">
              {x} <span>{[12, 18, 10][i]} min</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
const route =
  "M52 372C96 330 60 268 118 236S214 236 226 176 168 92 234 54 330 62 338 24";
export function Trail({ w }: Page) {
  const [got, setGot] = useState([0, 1, 3]);
  return (
    <div className="pv-phones">
      <div className="pv-phone tr-map" data-part="layout">
        <svg
          aria-hidden
          viewBox="0 0 370 420"
          preserveAspectRatio="xMidYMid slice"
          data-part="color"
        >
          {Array.from({ length: 11 }, (_, i) => (
            <ellipse
              key={i}
              cx={250 - i * 6}
              cy={150 + i * 5}
              rx={24 + i * 34}
              ry={16 + i * 27}
              transform={`rotate(${-24 + i * 3} 250 150)`}
              className="hill"
            />
          ))}
          <path d="M-10 330C90 300 130 410 390 330V430H-10Z" className="lake" />
          <path d={route} className="route under" />
          <path d={route} className="route" />
          <circle cx="226" cy="176" r="11" className="here" />
        </svg>
        <div className="tr-sheet" data-part="corners">
          <span className="pv-t3" data-part="type">
            {w.headline}
          </span>
          <span className="pv-mut">{w.line}</span>
          <div className="pv-between">
            <Button>Set off</Button>
            <span className="pv-link" data-part="parts">
              Save for Sunday
            </span>
          </div>
        </div>
      </div>
      <div className="pv-phone tr-climb" data-part="space">
        <div className="pv-between">
          <b className="pv-t5" data-part="type">
            {w.name}
          </b>
          <span className="pv-lab pv-mut">On the way</span>
        </div>
        <span className="tr-big" data-part="type">
          5.2<small>km</small>
        </span>
        <svg aria-hidden viewBox="0 0 320 130" data-part="color">
          <path
            d="M0 118C40 110 50 74 92 70S140 24 178 18 214 56 246 60 292 104 320 112V130H0Z"
            className="ground"
          />
          <path d="M0 118C40 110 50 74 92 70S140 24 178 18" className="route" />
          <circle cx="178" cy="18" r="7" className="here" />
        </svg>
        <div className="tr-next pv-card" data-part="corners">
          <b>Top in 6 minutes</b>
          <span className="pv-mut">
            Water on the left, past the second gate.
          </span>
        </div>
        <Art of="hills" shape={2} />
      </div>
      <div className="pv-phone tr-stamps" data-part="color">
        <span className="pv-t2" data-part="type">
          {got.length} of 9 summits
        </span>
        <div>
          {[
            "Alto",
            "Bern",
            "Crag",
            "Dune",
            "Edge",
            "Fell",
            "Gap",
            "Hut",
            "Isle",
          ].map((x, i) => (
            <Tap
              key={x}
              part="color"
              on={got.includes(i)}
              label={x}
              onPress={() =>
                setGot(
                  got.includes(i) ? got.filter((n) => n !== i) : [...got, i],
                )
              }
            >
              {x}
            </Tap>
          ))}
        </div>
        <span className="pv-mut">Press a stamp when you reach the top.</span>
        <Button second>Share the list</Button>
      </div>
    </div>
  );
}
