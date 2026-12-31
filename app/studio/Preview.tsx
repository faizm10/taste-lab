// The live designs. Every value comes from the variables in tokens.css, so what is on
// screen is what the exported file says. `data-part` links a spot to its controls.
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Photo, Sculpture } from "../Print";
import {
  tokens,
  type Brief,
  type Design,
  type Group,
  type Project,
} from "../../lib/studio";
import "./preview.css";

// None of these pictures appear in the designs held back for testing.
function Art({
  d,
  plate,
  shape,
  className = "",
}: {
  d: Design;
  plate: number;
  shape: number;
  className?: string;
}) {
  if (d.image === "none") return null;
  return (
    <div className={`pv-art pv-${d.image} ${className}`} data-part="image">
      {d.image === "graphic" ? (
        <Sculpture id={shape} paper="var(--color-surface)" />
      ) : (
        <Photo plate={plate} />
      )}
    </div>
  );
}
const goods = [
  { name: "Spiral", note: "Edition of 40", price: "€180", plate: 4, shape: 0 },
  { name: "Curve", note: "Edition of 25", price: "€240", plate: 5, shape: 5 },
  { name: "Bloom", note: "Open edition", price: "€90", plate: 0, shape: 3 },
];
type Props = { d: Design; brief: Brief };

function Landing({ d, brief }: Props) {
  return (
    <>
      <div className="pv-nav">
        <b data-part="type">{brief.name}</b>
        <span>Shop</span>
        <span>Framing</span>
        <span>Journal</span>
        <span className="pv-button" data-part="corners">
          Visit us
        </span>
      </div>
      <div className="pv-hero" data-part="layout">
        <div className="pv-copy">
          <div className="pv-title" data-part="type">
            {brief.headline}
          </div>
          <div className="pv-lead" data-part="type">
            {brief.line}
          </div>
          <div className="pv-row">
            <span className="pv-button" data-part="corners">
              See the collection
            </span>
            <span className="pv-link" data-part="color">
              How we print
            </span>
          </div>
        </div>
        <Art d={d} plate={1} shape={1} />
      </div>
      <div className="pv-goods" data-part="space">
        {goods.map((g) => (
          <div className="pv-card" key={g.name} data-part="corners">
            <Art d={d} plate={g.plate} shape={g.shape} />
            <div className="pv-between">
              <b>{g.name}</b>
              <span>{g.price}</span>
            </div>
            <span className="pv-muted">{g.note}</span>
          </div>
        ))}
      </div>
      <div className="pv-band" data-part="color">
        <div className="pv-heading" data-part="type">
          Every frame is repaired for free, for as long as you own it.
        </div>
        <span className="pv-button on-band" data-part="corners">
          Read the promise
        </span>
      </div>
      <div className="pv-foot">
        <b>{brief.name}</b>
        <span>Open Tuesday to Saturday</span>
        <span>hello@example.com</span>
      </div>
    </>
  );
}
function Portfolio({ d, brief }: Props) {
  const work = [
    ["Night market", "Identity", "2026", 0, 6],
    ["Slow light", "Exhibition", "2025", 2, 2],
    ["Field notes", "Book", "2025", 3, 4],
    ["Harbor line", "Signage", "2024", 5, 7],
  ] as const;
  return (
    <>
      <div className="pv-nav">
        <b data-part="type">{brief.name}</b>
        <span>Work</span>
        <span>About</span>
        <span>Contact</span>
      </div>
      <div className="pv-statement" data-part="layout">
        <div className="pv-title" data-part="type">
          {brief.headline}
        </div>
        <div className="pv-lead" data-part="type">
          {brief.line}
        </div>
      </div>
      {d.image !== "none" && (
        <div className="pv-work" data-part="layout">
          {work.slice(0, 3).map(([name, kind, year, plate, shape]) => (
            <div key={name}>
              <Art d={d} plate={plate} shape={shape} />
              <div className="pv-between">
                <b>{name}</b>
                <span className="pv-muted">
                  {kind}, {year}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="pv-list" data-part="space">
        {work.map(([name, kind, year]) => (
          <div className="pv-between" key={name}>
            <span className="pv-sub" data-part="type">
              {name}
            </span>
            <span className="pv-muted">{kind}</span>
            <span className="pv-muted">{year}</span>
          </div>
        ))}
      </div>
      <div className="pv-contact" data-part="layout">
        <div className="pv-heading" data-part="type">
          Have something in mind?
        </div>
        <span className="pv-button" data-part="corners">
          Write to me
        </span>
      </div>
    </>
  );
}
function Dashboard({ brief }: Props) {
  const bars = [46, 62, 38, 71, 84, 58, 92, 66, 49, 77, 88, 100];
  const rows = [
    ["#1042", "Ines Duarte", "Spiral, framed", "Packing", "€260"],
    ["#1041", "Tomo Hale", "Bloom", "Sent", "€90"],
    ["#1040", "Ada Brandt", "Curve, pair", "Sent", "€480"],
    ["#1039", "Noor Aziz", "Spiral", "Waiting", "€180"],
  ];
  return (
    <div className="pv-app">
      <div className="pv-side" data-part="space">
        <b data-part="type">{brief.name}</b>
        {["Overview", "Orders", "Stock", "Customers", "Framing"].map((x, i) => (
          <span key={x} className={i ? "" : "on"} data-part="corners">
            {x}
          </span>
        ))}
      </div>
      <div className="pv-main">
        <div className="pv-between">
          <div className="pv-heading" data-part="type">
            Overview
          </div>
          <span className="pv-field" data-part="corners">
            Search orders
          </span>
          <span className="pv-button" data-part="corners">
            New order
          </span>
        </div>
        <div className="pv-stats" data-part="corners">
          {[
            ["Orders", "128", "+12 this week"],
            ["Revenue", "€38,240", "+8% this week"],
            ["Waiting", "9", "2 overdue"],
          ].map(([name, value, note]) => (
            <div className="pv-card" key={name}>
              <span className="pv-muted">{name}</span>
              <div className="pv-number" data-part="type">
                {value}
              </div>
              <span className="pv-small">{note}</span>
            </div>
          ))}
        </div>
        <div className="pv-panels" data-part="layout">
          <div className="pv-card" data-part="color">
            <div className="pv-between">
              <b>Orders by month</b>
              <span className="pv-key">
                <i /> This year <i className="two" /> Target
              </span>
            </div>
            <div className="pv-bars">
              {bars.map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
              <u />
            </div>
            <div className="pv-months">
              {"JFMAMJJASOND".split("").map((m, i) => (
                <span key={i}>{m}</span>
              ))}
            </div>
          </div>
          <div className="pv-card pv-table" data-part="space">
            <b>Latest orders</b>
            {rows.map(([id, who, what, state, total]) => (
              <div key={id}>
                <span className="pv-muted">{id}</span>
                <span>{who}</span>
                <span className="pv-muted">{what}</span>
                <span className={`pv-tag ${state.toLowerCase()}`}>{state}</span>
                <span className="pv-end">{total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
function Mobile({ d, brief }: Props) {
  const tabs = (on: number) => (
    <div className="pv-tabs" data-part="color">
      {["Shop", "Saved", "Basket"].map((x, i) => (
        <span key={x} className={i === on ? "on" : ""}>
          {x}
        </span>
      ))}
    </div>
  );
  return (
    <div className="pv-phones">
      <div className="pv-phone">
        <b data-part="type">{brief.name}</b>
        <div className="pv-heading" data-part="type">
          {brief.headline}
        </div>
        <Art d={d} plate={1} shape={1} className="wide" />
        <div className="pv-pair" data-part="space">
          {goods.slice(0, 2).map((g) => (
            <div className="pv-card" key={g.name} data-part="corners">
              <Art d={d} plate={g.plate} shape={g.shape} />
              <b>{g.name}</b>
              <span className="pv-muted">{g.price}</span>
            </div>
          ))}
        </div>
        {tabs(0)}
      </div>
      <div className="pv-phone">
        <span className="pv-link" data-part="color">
          Back
        </span>
        <Art d={d} plate={4} shape={0} className="tall" />
        <div className="pv-heading" data-part="type">
          Spiral
        </div>
        <div className="pv-muted" data-part="type">
          Printed to order on heavy cotton paper. Pick a frame, or go without.
        </div>
        <div className="pv-options" data-part="corners">
          <span className="on">Black</span>
          <span>Oak</span>
          <span>None</span>
        </div>
        <span className="pv-button" data-part="corners">
          Add to basket, €180
        </span>
      </div>
      <div className="pv-phone">
        <div className="pv-heading" data-part="type">
          Basket
        </div>
        <div className="pv-lines" data-part="space">
          {goods.map((g) => (
            <div key={g.name}>
              <Art d={d} plate={g.plate} shape={g.shape} />
              <span>
                <b>{g.name}</b>
                <span className="pv-muted">{g.note}</span>
              </span>
              <span>{g.price}</span>
            </div>
          ))}
        </div>
        <div className="pv-between pv-total">
          <b>Total</b>
          <b>€510</b>
        </div>
        <span className="pv-button" data-part="corners">
          Check out
        </span>
        {tabs(2)}
      </div>
    </div>
  );
}
const views = {
  landing: Landing,
  portfolio: Portfolio,
  dashboard: Dashboard,
  mobile: Mobile,
};

/** A page at its real width, shrunk to fit the space it has. */
export function Preview({
  design,
  project,
  brief,
  actual,
  label,
  onPart,
}: {
  design: Design;
  project: Project;
  brief: Brief;
  /** Shows the page at full size, to scroll around. */
  actual?: boolean;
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
  // Narrow screens get a narrower page, so the text never shrinks to dust.
  const width = room && room < 480 ? 760 : 1200;
  const View = views[project];
  return (
    <div
      ref={frame}
      className="pv-frame"
      role="img"
      aria-label={label}
      style={{ overflowX: actual ? "auto" : "hidden" }}
      onClick={(e) => {
        const part = (e.target as Element).closest<HTMLElement>("[data-part]");
        if (part) onPart?.(part.dataset.part as Group);
      }}
    >
      <div
        className={`pv pv-${project} ${design.align} ${design.arrange} ${design.surface} art-${design.image}${width < 1000 ? " narrow" : ""}`}
        style={
          {
            ...tokens(design),
            width,
            zoom: actual || !room ? 1 : room / width,
          } as CSSProperties
        }
      >
        <View d={design} brief={brief} />
      </div>
    </div>
  );
}
