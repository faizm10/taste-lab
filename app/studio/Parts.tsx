// Every small piece on one sheet, drawn with the same variables as the pages.
import { useState } from "react";
import { Art, Button, Field, Tap } from "./templates/bits";

function Shelf({
  name,
  children,
  className = "",
}: {
  name: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`pa-shelf ${className}`}>
      <span className="pv-lab pv-mut">{name}</span>
      <div>{children}</div>
    </section>
  );
}
export function Parts() {
  const [tab, setTab] = useState(0);
  const [size, setSize] = useState(1);
  const [ticks, setTicks] = useState([0]);
  const [on, setOn] = useState(true);
  return (
    <div className="pa">
      <Shelf name="Type" className="wide">
        <div className="pa-type" data-part="type">
          <span className="pv-t1">Quick foxes</span>
          <span className="pv-t2">Jump over the lazy dog</span>
          <span className="pv-t4">Then sit down and read about it</span>
          <span className="pa-text">
            Body text runs to a set length and no further.{" "}
            <span className="pv-link" data-part="parts">
              Links look like this
            </span>{" "}
            in the middle of a sentence, and still read as words.
          </span>
          <span className="pv-lab pv-mut">Label, 14 October</span>
        </div>
      </Shelf>
      <Shelf name="Buttons">
        <div className="pa-row">
          <Button>Save changes</Button>
          <Button second>Not now</Button>
          <Tap className="pv-link">Learn more</Tap>
        </div>
        <div className="pa-row">
          {["hover", "pressed", "focus", "off"].map((x) => (
            <span key={x} className="pa-state">
              <Button className={`is-${x}`}>Save</Button>
              <span className="pv-lab pv-mut">{x}</span>
            </span>
          ))}
        </div>
      </Shelf>
      <Shelf name="Navigation">
        <div className="pa-nav pv-nav" data-part="layout">
          <b className="pv-t5">Annex</b>
          <span>Rooms</span>
          <span>Visit</span>
          <Button>Book</Button>
        </div>
        <div className="pa-tabs" data-part="layout">
          {["Overview", "Details", "History"].map((x, i) => (
            <Tap key={x} part="layout" on={i === tab} onPress={() => setTab(i)}>
              {x}
            </Tap>
          ))}
        </div>
        <div className="pa-row pv-lab">
          <span className="pv-link" data-part="parts">
            Shop
          </span>
          <span className="pv-mut">/</span>
          <span className="pv-link" data-part="parts">
            Desk
          </span>
          <span className="pv-mut">/</span>
          <span>Knot, heavy</span>
        </div>
      </Shelf>
      <Shelf name="Form">
        <div className="pa-form" data-part="parts">
          <span className="pa-label">Name</span>
          <Field>Noor Aziz</Field>
          <span className="pa-label">Email</span>
          <span className="pv-field bad" data-part="parts">
            noor@example
          </span>
          <span className="pa-error">
            Add the part after the dot, like .com
          </span>
          <Button>Send it</Button>
        </div>
      </Shelf>
      <Shelf name="Choices">
        {["Post me a copy", "Tell me about Thursdays"].map((x, i) => (
          <Tap
            key={x}
            className="pa-tick"
            on={ticks.includes(i)}
            onPress={() =>
              setTicks(
                ticks.includes(i)
                  ? ticks.filter((n) => n !== i)
                  : [...ticks, i],
              )
            }
          >
            <i className="pv-check" /> {x}
          </Tap>
        ))}
        <div className="pa-row">
          <div className="pv-segment">
            {["Small", "Medium", "Large"].map((x, i) => (
              <Tap key={x} on={i === size} onPress={() => setSize(i)}>
                {x}
              </Tap>
            ))}
          </div>
          <Tap
            className="pv-switch"
            on={on}
            label="Switch"
            onPress={() => setOn(!on)}
          />
        </div>
        <span className="mk-range" data-part="color">
          <i />
        </span>
      </Shelf>
      <Shelf name="Cards" className="wide">
        <div className="pa-cards" data-part="corners">
          <div className="pv-card">
            <Art of="quilt" shape={1} />
            <b className="pv-t4" data-part="type">
              Knot, heavy
            </b>
            <span className="pv-mut">Holds down mail</span>
          </div>
          <div className="pv-card pa-words">
            <span className="pv-lab pv-mut">Notes</span>
            <b className="pv-t3" data-part="type">
              Nobody needs a faster kettle
            </b>
            <span className="pv-mut">6 minutes</span>
          </div>
          <div className="pa-words pv-block" data-part="color">
            <b className="pv-t1" data-part="type">
              38
            </b>
            <span>parcels waiting by the door</span>
          </div>
        </div>
      </Shelf>
      <Shelf name="Table">
        <div className="pa-table" data-part="layout">
          {[
            ["Item", "State", "Total"],
            ["Loud poppy", "Packing", "€12"],
            ["Pocket summit", "Sent", "€24"],
            ["Soap dish", "Sent", "€19"],
          ].map((row, i) => (
            <div key={row[0]} className={i ? "" : "pv-lab pv-mut"}>
              <span>{row[0]}</span>
              <span className={i ? `pv-tag ${row[1].toLowerCase()}` : ""}>
                {row[1]}
              </span>
              <span>{row[2]}</span>
            </div>
          ))}
        </div>
      </Shelf>
      <Shelf name="Messages">
        <div className="pa-note" data-part="color">
          <b>Saved</b>
          <span>You can close the page.</span>
        </div>
        <div className="pv-card pa-dialog" data-part="corners">
          <b className="pv-t4" data-part="type">
            Throw it away?
          </b>
          <span className="pv-mut">You can’t get the draft back.</span>
          <div className="pa-row">
            <Button>Throw away</Button>
            <Button second>Keep it</Button>
          </div>
        </div>
        <div className="pa-progress" data-part="color">
          <i />
        </div>
      </Shelf>
    </div>
  );
}
