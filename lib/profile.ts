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
  const name =
    priorities.length === 0
      ? "Open Palette"
      : [
          attributes[1].strength !== "unclear"
            ? weights[1] > 0
              ? "Electric"
              : "Soft"
            : weights[0] > 0
              ? "Solar"
              : "Glacial",
          attributes[6].strength !== "unclear"
            ? weights[6] > 0
              ? "Geometry"
              : "Poetry"
            : weights[3] > 0
              ? "Romanticism"
              : "Modernism",
        ].join(" ");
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
export function markdown(p: Profile) {
  const {
    observed: o,
    inferred: { attributes, suggestedTokens: t },
    evaluation: { final },
  } = p;
  return [
    "# TASTE.md — " + p.name,
    "",
    "## Observed choices",
    "",
    `Across ${o.comparisons} training pairs, I chose a favorite ${o.decisive} ${o.decisive === 1 ? "time" : "times"}, tied ${o.ties} and skipped ${o.skips}.`,
    "Design categories — " + o.formats.join(", "),
    "Colors from selected designs, ordered by frequency — " +
      o.swatches.join(", "),
    "",
    "Decisive comparisons where this attribute differed. Other attributes may have differed too.",
    ...o.contrasts.map(
      ({ axis, counts }) =>
        `- ${axis[0]} ${counts[0]} / ${axis[1]} ${counts[1]}`,
    ),
    "",
    "## Inferred direction",
    "",
    "Use these as starting points. Honor the current brief first. Weight signs favor the second (+) or first (−) end of each axis. Uncertainty is one approximate posterior standard deviation.",
    "",
    ...attributes.map(
      (a) =>
        `- ${a.axis.join(" / ")} — ${a.strength === "unclear" ? "no clear preference" : a.strength + ", favor " + a.prefer + " over " + a.less} (${a.weight} ± ${a.uncertainty})`,
    ),
    "",
    "## Suggested treatment",
    "",
    `${t.type} · ${t.spacing} · ${t.composition}. Treat unclear axes as open decisions.`,
    "",
    "## Held-out check",
    "",
    final
      ? `${final.hits}/${final.n} correct on decisive unseen choices. Small sample, 95% Wilson interval ${final.interval.map((v) => Math.round(v * 100) + "%").join("–")}.`
      : "No decisive test picks.",
    "",
  ].join("\n");
}
