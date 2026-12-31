import { useState } from "react";
import { Art, Tap, type Page } from "./bits";

export function Front({ w }: Page) {
  return (
    <div className="tp-front">
      <div className="fr-date pv-lab" data-part="type">
        <span>Tuesday 14 October</span>
        <span>Late edition</span>
        <span>Rain after nine</span>
      </div>
      <div className="fr-mast pv-t1" data-part="type">
        {w.name}
      </div>
      <div className="fr-nav pv-lab" data-part="layout">
        {["Town", "World", "Money", "Science", "Table", "Letters"].map((x) => (
          <span key={x}>{x}</span>
        ))}
      </div>
      <div className="fr-page pv-cells" data-part="layout">
        <div className="fr-briefs" data-part="space">
          <b className="pv-lab">In short</b>
          {[
            ["18:40", "Ferry back in service after a week, with a new horn"],
            ["17:15", "Council finds missing bench, will not say where"],
            ["15:02", "Bakers win right to sleep until five"],
            ["12:30", "A quiet day on the markets, then a loud one"],
          ].map(([time, text]) => (
            <div key={time}>
              <span className="pv-lab pv-mut">{time}</span>
              <span>{text}</span>
            </div>
          ))}
        </div>
        <div className="fr-lead pv-hero">
          <Art of="street" shape={2} />
          <div className="pv-al">
            <span className="pv-t2" data-part="type">
              {w.headline}
            </span>
            <span className="pv-lead" data-part="type">
              {w.line}
            </span>
            <span className="pv-lab pv-mut">By Tomo Hale. 14 minutes</span>
          </div>
        </div>
        <div className="fr-views" data-part="space">
          <b className="pv-lab">Views</b>
          <div>
            <span className="pv-t4" data-part="type">
              Nobody needs a faster kettle
            </span>
            <span className="pv-mut">Ada Brandt</span>
          </div>
          <Art of="dancer" shape={3} />
          <div>
            <span className="pv-t4" data-part="type">
              The ballet is not too long. You are too busy
            </span>
            <span className="pv-mut">Ines Duarte</span>
          </div>
        </div>
      </div>
      <div className="fr-most" data-part="layout">
        {[
          "How to leave a party without a speech",
          "The last lift operator in Bern",
          "Soup, ranked by a tired parent",
          "Why the shell sounds like that",
        ].map((x, i) => (
          <div key={x}>
            <span className="pv-t1" data-part="color">
              {i + 1}
            </span>
            <span>{x}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Essay({ w }: Page) {
  const [note, setNote] = useState(true);
  return (
    <div className="tp-essay">
      <div className="es-bar" data-part="color">
        <i />
      </div>
      <div className="es-open pv-hero" data-part="layout">
        <div className="pv-al">
          <span className="pv-lab pv-mut">{w.name}, part two</span>
          <span className="pv-t1" data-part="type">
            {w.headline}
          </span>
          <span className="pv-lead" data-part="type">
            {w.line}
          </span>
        </div>
        <Art of="glacier" shape={2} />
      </div>
      <div className="es-body">
        <div className="es-list pv-lab" data-part="type">
          <span className="on">The ice</span>
          <span>The village</span>
          <span>The count</span>
          <span>What is left</span>
        </div>
        <div className="es-text" data-part="type">
          <p className="es-first">
            Every August for sixty-one years, someone from the Hale family has
            walked up to the ice with a tin of red paint and marked the place
            where it ends. The first mark is now a two-hour walk from the last.
          </p>
          <p>
            Nobody asked them to do it. The grandfather was a surveyor who
            disliked arguments, and a line on a rock seemed to him the shortest
            way to finish one.
            <Tap
              className="es-mark"
              label="Show the note"
              on={note}
              onPress={() => setNote(!note)}
            >
              1
            </Tap>{" "}
            His notes are kept in{" "}
            <span className="pv-link" data-part="parts">
              the village school
            </span>
            , between the atlases and the lost gloves.
          </p>
        </div>
        <div className="es-note" data-part="type" data-off={!note || undefined}>
          <span className="pv-lab">1</span>
          <span className="pv-mut">
            It didn’t. The neighbors argued about the paint until 1974.
          </span>
        </div>
      </div>
      <div className="es-quote pv-block" data-part="color">
        <span className="pv-t2" data-part="type">
          “You don’t hear it melt. You hear the river get older.”
        </span>
      </div>
      <div className="es-body">
        <div />
        <div className="es-text">
          <p>
            This year the walk took them past the hut, past the lake that was
            not on the map, and onto bare rock the color of a wet dog. They
            painted the line anyway. Then they sat down and had lunch.
          </p>
        </div>
        <div className="es-note">
          <Art of="vault" shape={5} />
          <span className="pv-lab pv-mut">
            The school, which also keeps skis
          </span>
        </div>
      </div>
    </div>
  );
}
