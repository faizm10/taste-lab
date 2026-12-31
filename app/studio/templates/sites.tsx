import { useState } from "react";
import { Art, Button, fit, Tap, type Page } from "./bits";

const runs = {
  deploy: [
    ["$ pylon push", ""],
    ["Copying production", "0.8s"],
    ["Running 214 tests", "6.1s"],
    ["Live at pr-482.pylon.test", "ready"],
  ],
  logs: [
    ["$ pylon logs --since 5m", ""],
    ["GET /checkout 200", "38ms"],
    ["GET /cart 200", "41ms"],
    ["POST /pay 502, retried, 200", "212ms"],
  ],
  undo: [
    ["$ pylon undo", ""],
    ["Going back to Thursday, 16:04", "0.3s"],
    ["Traffic moved", "0.9s"],
    ["Nobody noticed", "ready"],
  ],
};
export function Terminal({ w }: Page) {
  const [run, setRun] = useState<keyof typeof runs>("deploy");
  return (
    <div className="tp-terminal pv-sided">
      <div className="pv-lab tm-nav pv-nav" data-part="type">
        <b className="pv-t5">{w.name}</b>
        <span>Docs</span>
        <span>Changes</span>
        <span>Pricing</span>
        <span className="tm-ok">All systems normal</span>
        <Tap className="pv-link">Sign in</Tap>
      </div>
      <div
        className="tm-hero pv-sec pv-hero"
        data-label="Pylon 4"
        data-part="layout"
      >
        <div className="pv-al">
          <div className="pv-t1" data-part="type">
            {w.headline}
          </div>
          <div className="pv-lead" data-part="type">
            {w.line}
          </div>
          <div className="pv-row">
            <Button>Start free</Button>
            <span className="pv-lab tm-copy" data-part="corners">
              npm i -g pylon
            </span>
          </div>
        </div>
        <div className="tm-screen" data-part="corners">
          <div className="pv-lab">
            {(Object.keys(runs) as (keyof typeof runs)[]).map((x) => (
              <Tap key={x} on={x === run} onPress={() => setRun(x)}>
                {x}
              </Tap>
            ))}
          </div>
          {runs[run].map(([text, time], i) => (
            <p key={run + i} style={{ animationDelay: `${i * 160}ms` }}>
              <span>{text}</span>
              <i>{time}</i>
            </p>
          ))}
          <p className="tm-cursor">$ </p>
        </div>
      </div>
      <div
        className="tm-table pv-sec"
        data-label="What it does"
        data-part="space"
      >
        {[
          [
            "Copies",
            "A full, private copy of your app for every branch.",
            "0.8s",
            "to make one",
          ],
          [
            "Undo",
            "One word puts everything back, database included.",
            "0.9s",
            "to go back",
          ],
          [
            "Watch",
            "Errors arrive with the line that caused them.",
            "38ms",
            "typical request",
          ],
          [
            "Limits",
            "Spending stops at the number you set. Always.",
            "€0",
            "surprise bills",
          ],
        ].map(([name, text, figure, unit], i) => (
          <div key={name}>
            <span className="pv-lab pv-mut">0{i + 1}</span>
            <span className="pv-t4" data-part="type">
              {name}
            </span>
            <span className="pv-mut">{text}</span>
            <span className="tm-figure">
              <b className="pv-t3" data-part="type">
                {figure}
              </b>
              <span className="pv-lab pv-mut">{unit}</span>
            </span>
          </div>
        ))}
      </div>
      <div
        className="tm-price pv-sec pv-block"
        data-label="Price"
        data-part="color"
      >
        <div className="pv-t2" data-part="type">
          Free until people use it.
        </div>
        <div>
          <b>€0</b>
          <span>For side projects. Three copies at once.</span>
        </div>
        <div>
          <b>€18</b>
          <span>For teams, each month, however many of you there are.</span>
        </div>
      </div>
    </div>
  );
}
const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export function Bento({ w }: Page) {
  const [shared, setShared] = useState(true);
  const [who, setWho] = useState(1);
  return (
    <div className="tp-bento pv-sided">
      <div className="bn-nav pv-nav" data-part="layout">
        <b className="pv-t5" data-part="type">
          {w.name}
        </b>
        <span className="pv-lab">How it works</span>
        <span className="pv-lab">Families</span>
        <Button>Try it together</Button>
      </div>
      <div
        className="bn-hero pv-sec pv-hero pv-al"
        data-label="For two"
        data-part="layout"
      >
        <div className="pv-t1" data-part="type">
          {w.headline}
        </div>
        <div className="pv-lead" data-part="type">
          {w.line}
        </div>
      </div>
      <div
        className="bn-grid pv-sec pv-cells"
        data-label="Inside"
        data-part="space"
      >
        <div className="pv-card bn-week" data-part="corners">
          <div className="pv-between">
            <b className="pv-t4">This week</b>
            <span className="pv-lab pv-mut">12 to 16 May</span>
          </div>
          <div className="bn-days">
            {days.map((d, i) => (
              <div key={d}>
                <span className="pv-lab pv-mut">{d}</span>
                {[
                  ["Early shift", "Dentist"],
                  ["School run"],
                  ["Early shift", "Dinner at Bo’s"],
                  ["School run", "Swimming"],
                  ["Nothing"],
                ][i].map((x, j) => (
                  <span
                    key={x}
                    className={`bn-event ${(i + j) % 2 ? "b" : "a"} ${x === "Nothing" ? "none" : ""}`}
                    data-part="color"
                  >
                    {x}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="pv-block bn-big" data-part="color">
          <span className="bn-number" data-part="type">
            3h
          </span>
          <span>a week you stop spending on “who’s picking up?”</span>
        </div>
        <Art of="amaryllis" shape={3} className="bn-art" />
        <div className="pv-card bn-swap" data-part="corners">
          <b className="pv-t4">Swap a day</b>
          <div>
            {["Tomo", "You", "Gran"].map((x, i) => (
              <Tap
                key={x}
                className="bn-face"
                part="color"
                on={i === who}
                label={x}
                onPress={() => setWho(i)}
              >
                {x[0]}
              </Tap>
            ))}
          </div>
          <span className="pv-mut">
            {
              [
                "Tomo has Thursday.",
                "You have Thursday.",
                "Gran has Thursday.",
              ][who]
            }
          </span>
        </div>
        <div className="pv-card bn-share" data-part="corners">
          <div className="pv-between">
            <b className="pv-t4">Share with work</b>
            <Tap
              className="pv-switch"
              on={shared}
              label="Share with work"
              onPress={() => setShared(!shared)}
            />
          </div>
          <span className="pv-mut">
            {shared
              ? "They see that you’re busy, never why."
              : "Only the two of you can see it."}
          </span>
        </div>
        <div className="bn-quote" data-part="type">
          <span className="pv-t3">
            “We stopped texting each other the shopping.”
          </span>
          <span className="pv-lab pv-mut">Ada and Noor, Leeds</span>
        </div>
      </div>
    </div>
  );
}
const work = [
  ["Night Market", "Identity", "2026", "street", 6],
  ["Hotel Alba", "Signs", "2026", "clock", 5],
  ["Second Breath", "Identity", "2025", "dancer", 3],
  ["Salt Library", "Book", "2025", "plate", 0],
  ["North Face Bakery", "Packaging", "2024", "glacier", 2],
  ["Museum of Knots", "Exhibition", "2024", "knot", 1],
] as const;
export function Index({ w }: Page) {
  const [at, setAt] = useState(0);
  return (
    <div className="tp-index">
      <div className="ix-top" data-part="layout">
        <b data-part="type">{w.name}</b>
        <span className="pv-mut">{w.line}</span>
        <span className="ix-links">
          <span className="pv-link" data-part="parts">
            Email
          </span>{" "}
          <span className="pv-link" data-part="parts">
            Notes
          </span>
        </span>
      </div>
      <div className="ix-body">
        <div className="ix-list" data-part="type">
          {work.map(([name, kind, year], i) => (
            <Tap
              key={name}
              part="type"
              on={i === at}
              onPress={() => setAt(i)}
              className="ix-row"
            >
              <span onPointerEnter={() => setAt(i)}>
                <span className="pv-t2">{name}</span>
                <span className="pv-lab">{kind}</span>
                <span className="pv-lab">{year}</span>
              </span>
            </Tap>
          ))}
        </div>
        <div className="ix-show">
          <Art key={at} of={work[at][3]} shape={work[at][4]} />
          <span className="pv-lab pv-mut">
            {at + 1} of {work.length}
          </span>
        </div>
      </div>
      <div className="ix-end pv-sec" data-label="About" data-part="space">
        <span className="pv-t3" data-part="type">
          {w.headline}
        </span>
        <span className="pv-mut">
          Before this I painted shopfronts for nine years. It taught me that a
          sign has one job and about two seconds.
        </span>
      </div>
    </div>
  );
}
export function Agency({ w }: Page) {
  const services = [
    "Naming",
    "Identity",
    "Campaigns",
    "Packaging",
    "Film",
    "Rows with clients",
  ];
  const pieces = [
    ["Burnt Toast Radio", "A station that apologizes for nothing", "advert", 1],
    ["Peak Dental", "Fear of heights, cured", "hills", 2],
    ["Corps & Co.", "A gym that dances", "leap", 3],
    ["Bloom Bank", "Money, watered weekly", "bouquet", 6],
  ] as const;
  return (
    <div className="tp-agency pv-sided">
      <div className="ag-top pv-nav pv-lab" data-part="layout">
        <span>Work</span>
        <span>People</span>
        <span>Say hello</span>
      </div>
      <div className="ag-word" data-part="type" style={fit(w.name, 93, 34)}>
        {w.name}
      </div>
      <div className="ag-say" data-part="layout">
        <span className="pv-lab pv-mut">Porto, since 2019</span>
        <span className="pv-t2" data-part="type">
          {w.headline}
        </span>
        <span>{w.line}</span>
      </div>
      <div data-loose className="ag-strip pv-block" data-part="motion">
        <div>
          {[0, 1].map((n) => (
            <span key={n} className="pv-t3">
              {services.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </span>
          ))}
        </div>
      </div>
      <div className="ag-work pv-cells" data-part="layout">
        {pieces.map(([name, text, of, shape]) => (
          <div key={name}>
            <Art of={of} shape={shape} />
            <b className="pv-t4" data-part="type">
              {name}
            </b>
            <span className="pv-mut">{text}</span>
          </div>
        ))}
      </div>
      <div className="ag-end" data-part="space">
        <span className="pv-lab">New business</span>
        <span className="pv-t1" data-part="type">
          Tell us what nobody has noticed yet.
        </span>
        <Button>Start a row</Button>
      </div>
    </div>
  );
}
