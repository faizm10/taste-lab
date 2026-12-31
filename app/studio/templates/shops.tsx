import { useState } from "react";
import { Art, Button, Field, Tap, type Page } from "./bits";

export function House({ w }: Page) {
  const metals = [
    ["Silver", "€640"],
    ["Bronze", "€420"],
    ["Gold", "€2,900"],
  ];
  const facts = [
    ["Making", "Lost-wax cast in Lisbon, then left unpolished inside."],
    ["Size", "Ours to fix. Send it back within a year and we resize it."],
    ["Care", "Wear it to the beach. Salt is good for it."],
  ];
  const [metal, setMetal] = useState(0);
  const [open, setOpen] = useState(0);
  return (
    <div className="tp-house">
      <div className="hs-first" data-part="layout">
        <Art plate={4} shape={0} />
        <div className="hs-side">
          <div className="hs-nav pv-lab">
            <b className="pv-t4" data-part="type">
              {w.name}
            </b>
            <span>Objects</span>
            <span>House</span>
            <span>Bag (0)</span>
          </div>
          <div className="hs-buy pv-al">
            <span className="pv-t1" data-part="type">
              {w.headline}
            </span>
            <span className="pv-mut" data-part="type">
              {w.line}
            </span>
            <div className="hs-metals">
              {metals.map(([name], i) => (
                <Tap
                  key={name}
                  on={i === metal}
                  className="pv-lab"
                  onPress={() => setMetal(i)}
                >
                  {name}
                </Tap>
              ))}
            </div>
            <Button>Order for {metals[metal][1]}</Button>
          </div>
          <div className="hs-facts" data-part="space">
            {facts.map(([name, text], i) => (
              <Tap
                key={name}
                part="layout"
                on={i === open}
                onPress={() => setOpen(i)}
              >
                <b>{name}</b>
                {i === open && <span className="pv-mut">{text}</span>}
              </Tap>
            ))}
          </div>
        </div>
      </div>
      <div className="hs-look" data-part="layout">
        <div>
          <Art plate={3} shape={3} />
          <span className="pv-lab pv-mut">
            Worn by Lena, who won’t give it back
          </span>
        </div>
        <span className="pv-t2" data-part="type">
          Nothing here is new. The sea made the first one.
        </span>
        <Art plate={5} shape={5} />
      </div>
    </div>
  );
}
const goods = [
  ["Loud poppy", "€12", "Paper, 60 cm", 0, 6],
  ["Knot, heavy", "€38", "Holds down mail", 1, 1],
  ["Pocket summit", "€24", "Limestone", 2, 2],
  ["Soap dish, sincere", "€19", "Fits one bar", 4, 0],
  ["Bookend, municipal", "€31", "Sold singly", 5, 5],
  ["Shadow dancer", "€16", "For lamps", 3, 3],
] as const;
export function Market({ w }: Page) {
  const [bag, setBag] = useState<string[]>([]);
  const [filter, setFilter] = useState(0);
  return (
    <div className="tp-market">
      <div className="mk-top" data-part="layout">
        <b className="pv-t3" data-part="type">
          {w.name}
        </b>
        <Field>Find a present for someone difficult</Field>
        <span className="mk-bag pv-lab" data-part="color">
          Basket <i>{bag.length}</i>
        </span>
      </div>
      <div className="mk-body">
        <div className="mk-side" data-part="space">
          <b>Sort of thing</b>
          {["Everything", "Desk", "Bath", "Shelf", "No idea"].map((x, i) => (
            <Tap key={x} on={i === filter} onPress={() => setFilter(i)}>
              {x} <span className="pv-lab">{[48, 14, 9, 17, 8][i]}</span>
            </Tap>
          ))}
          <b>Under</b>
          <span className="mk-range" data-part="color">
            <i />
          </span>
          <span className="pv-lab pv-mut">€40</span>
        </div>
        <div className="mk-grid" data-part="space">
          <div className="mk-promo pv-block" data-part="color">
            <span className="pv-t2" data-part="type">
              {w.headline}
            </span>
            <span>{w.line}</span>
          </div>
          {goods.map(([name, price, note, plate, shape]) => {
            const has = bag.includes(name);
            return (
              <div className="pv-card mk-item" key={name} data-part="corners">
                <Art plate={plate} shape={shape} />
                <b>{name}</b>
                <span className="pv-mut">{note}</span>
                <span className="mk-price">
                  <span className="pv-t5" data-part="type">
                    {price}
                  </span>
                  <Tap
                    on={has}
                    className="mk-add"
                    label={`Add ${name}`}
                    onPress={() =>
                      setBag(
                        has ? bag.filter((x) => x !== name) : [...bag, name],
                      )
                    }
                  >
                    {has ? "✓" : "+"}
                  </Tap>
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mk-foot" data-part="layout">
        <span>Posted within a day</span>
        <span>Send it back, no questions, some teasing</span>
        <span>Open until 6 on Saturdays</span>
      </div>
    </div>
  );
}
