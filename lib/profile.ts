import {
  byBrief,
  formatNames,
  bits,
  dimensions,
  palette,
  type Vote,
} from "./gallery";
import { fit, dot } from "./model";
import { decisive, report, type Session } from "./study";
import {
  nameOf,
  sideOf,
  tasteFile,
  traitList,
  weigh,
  type Side,
  type Taste,
  type Trait,
} from "./taste";

export function winners(train: Vote[]) {
  return train.flatMap((v) =>
    decisive(v.choice) ? [{ id: v.id, value: v[v.choice] }] : [],
  );
}
export function profile(s: Session) {
  const picked = winners(s.train);
  const { weights, covariance } = fit(s.train, 2);
  const attributes = dimensions.map(([low, high], i) => {
    const w = weights[i],
      error = Math.sqrt(covariance[i][i]);
    const signal = Math.abs(w) / error;
    return {
      axis: [low, high],
      weight: Number(w.toFixed(4)),
      uncertainty: Number(error.toFixed(4)),
      prefer: w >= 0 ? high : low,
      less: w >= 0 ? low : high,
      strength:
        signal >= 1.5 ? "recurring" : signal >= 0.65 ? "tentative" : "unclear",
    };
  });
  const priorities = attributes
    .filter((a) => a.strength !== "unclear")
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
  // Answers given on the result change what we say, never the fit or the score.
  const traits = traitList.map(({ key }, i) => {
    const { strength, weight } = attributes[i];
    return weigh(
      key,
      s.confirmed?.[key],
      strength === "unclear" ? undefined : weight >= 0 ? 1 : 0,
      strength === "unclear"
        ? "my picks don’t say"
        : strength === "recurring"
          ? "likely, from my picks"
          : "maybe, from my picks",
    );
  });
  const name = nameOf(traits);
  const colors = picked.flatMap((p) => palette(p.id, p.value));
  const swatches = [...new Set(colors)]
    .sort(
      (a, b) =>
        colors.filter((c) => c === b).length -
        colors.filter((c) => c === a).length,
    )
    .slice(0, 6);
  const contrasts = dimensions.map(([low, high], i) => {
    const pairs = s.train.filter(
      (v) => decisive(v.choice) && bits(v.a)[i] !== bits(v.b)[i],
    );
    const highCount = pairs.filter(
      (v) => decisive(v.choice) && bits(v[v.choice])[i],
    ).length;
    return {
      axis: [low, high],
      counts: [pairs.length - highCount, highCount],
      total: pairs.length,
    };
  });
  const tokens = {
    type: weights[3] > 0 ? "Bodoni Moda Italic" : "Archivo Bold",
    spacing: weights[5] > 0 ? "Compact, 16px gutters" : "Airy, 40px gutters",
    composition: weights[4] > 0 ? "Centered axis" : "Offset grid",
  };
  return {
    schema: "taste-lab/1",
    edition: s.edition,
    name,
    observed: {
      comparisons: s.train.length,
      formats:
        s.edition === 1
          ? ["posters"]
          : [...new Set(s.train.map((v) => formatNames[byBrief[v.id]]))],
      decisive: picked.length,
      ties: s.train.filter((v) => v.choice === "tie").length,
      skips: s.train.filter((v) => v.choice === "skip").length,
      swatches,
      contrasts,
    },
    inferred: { attributes, priorities, suggestedTokens: tokens },
    traits: traits.map((t) => ({
      ...t,
      ends: traitList.find(({ key }) => key === t.key)!.ends,
    })),
    evaluation: report(s),
  };
}
export function representatives(s: Session) {
  const { weights } = fit(s.train, 2);
  return winners(s.train)
    .sort((a, b) => dot(bits(b.value), weights) - dot(bits(a.value), weights))
    .slice(0, 3);
}
export type Profile = ReturnType<typeof profile>;

/** Palettes from the picked designs that agree with the traits, or the nearest set. */
function pairsFor(s: Session, traits: Trait[]): Taste["pairs"] {
  const [hue, color, light] = (["hue", "color", "light"] as const).map((key) =>
    sideOf(traits, key),
  );
  const picked = winners(s.train);
  const sides: Side[] = light === null ? [0, 1] : [light];
  return sides.flatMap((side) => {
    const count = new Map<string, number>();
    for (const { id, value } of picked) {
      const [warm, loud, dark] = bits(value);
      if (
        dark !== side ||
        (hue !== null && warm !== hue) ||
        (color !== null && loud !== color)
      )
        continue;
      const pair = palette(id, value).join();
      count.set(pair, (count.get(pair) ?? 0) + 1);
    }
    const found = [...count]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([pair]) => pair.split(",") as [string, string]);
    // Families 0 to 2 hold the three palettes of each kind.
    const colors = found.length
      ? found
      : [0, 1, 2].map((id) =>
          palette(
            id,
            (side ? 4 : 0) |
              ((color ?? id % 2) ? 2 : 0) |
              ((hue ?? id % 2) ? 1 : 0),
          ),
        );
    return colors.map((pair) => ({ light: side, colors: pair }));
  });
}
export function tasteOf(s: Session, p = profile(s)): Taste {
  const { observed: o, evaluation } = p;
  const { final } = evaluation;
  return {
    from: "comparisons",
    name: p.name,
    traits: p.traits.map(({ ends: _, ...trait }) => trait),
    colors: o.swatches,
    pairs: pairsFor(s, p.traits),
    references: [],
    evidence: [
      `${o.comparisons} comparisons of ${o.formats.join(", ")}. I chose a favorite ${o.decisive} ${o.decisive === 1 ? "time" : "times"}, tied ${o.ties} and skipped ${o.skips}.`,
      `Picks where a trait differed. Other traits may have differed too: ${o.contrasts
        .filter((c) => c.total)
        .map(
          ({ axis, counts }) =>
            `${axis[0]} ${counts[0]}, ${axis[1]} ${counts[1]}`,
        )
        .join("; ")}.`,
      final
        ? `The guesses matched ${final.hits} of ${final.n} choices on designs held back for testing. Small sample, 95% Wilson interval ${final.interval.map((v) => Math.round(v * 100) + "%").join("–")}.`
        : "No decisive test picks, so the guesses are untested.",
    ],
  };
}
export const markdown = (s: Session) => tasteFile(tasteOf(s));
