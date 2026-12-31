// A style on one small card: the same bird, words and button every time, so what differs
// between two cards is the design.
import { memo, useMemo, type CSSProperties } from "react";
import { tokens, type Design } from "../../lib/studio";
import { structure } from "./Preview";
import { Art, fitOf, Mode } from "./templates/bits";

export const Specimen = memo(function Specimen({ design }: { design: Design }) {
  const mode = useMemo(
    () => ({ image: design.image, chart: design.chart, live: false }),
    [design],
  );
  return (
    <span className="sp" aria-hidden>
      <span
        className={`pv ${structure(design)}`}
        style={{ ...tokens(design), "--fit": fitOf(design) } as CSSProperties}
      >
        <Mode.Provider value={mode}>
          <span className="sp-nav">
            <b>Perch</b>
            <i>Birds</i>
            <i>Visit</i>
          </span>
          <span className="sp-main">
            <span className="sp-say">
              <span className="sp-head">Odd birds</span>
              <span className="pv-button">Adopt</span>
            </span>
            <Art of="bird" shape={0} />
          </span>
          <span className="sp-foot">
            <i />
            <i />
            <i />
          </span>
        </Mode.Provider>
      </span>
    </span>
  );
});
