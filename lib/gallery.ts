export const dimensions = [
  ["Cool hues", "Warm hues"],
  ["Muted palette", "Vivid palette"],
  ["Light field", "Dark field"],
  ["Sans serif", "Serif"],
  ["Asymmetric", "Centered"],
  ["Generous space", "Tight spacing"],
  ["Photography", "Geometry"],
] as const;
export const rounds = 24;
export type Pair = { id: number; a: number; b: number };
export type Choice = "a" | "b" | "tie" | "skip";
export type Vote = Pair & { choice: Choice };

// Family is the unit of sampling. All treatments of a brief stay in its split.
export const studio = [
  ["Forma", "Design Festival", "Milano, IT", "14–18 May", 0],
  ["Orbital", "Sound Works", "London, UK", "08–11 Jun", 1],
  ["Höhe", "Alpine Journal", "Bern, CH", "Volume 03", 2],
  ["Corps", "Dance Biennale", "Paris, FR", "12–15 Jul", 3],
  ["Tidal", "Ocean Archive", "Lisbon, PT", "Edition 08", 4],
  ["Angle", "Open Studios", "Oslo, NO", "21–26 Apr", 5],
  ["Iris", "Botanical Studies", "Kyoto, JP", "Series 12", 0],
  ["Phase", "New Sculpture", "Berlin, DE", "16–20 Aug", 1],
  ["North", "Field Notes", "Bergen, NO", "Issue 07", 2],
  ["Tempo", "Moving Image", "Seoul, KR", "04–09 Mar", 3],
  ["Echo", "Listening Room", "London, UK", "17 Sep", 4],
  ["Atrio", "Spatial Review", "Madrid, ES", "Issue 02", 5],
  ["Petal", "Floral Workshop", "Lyon, FR", "07 Apr", 0],
  ["Loop", "Object Fair", "Basel, CH", "18–21 Feb", 1],
  ["Alto", "Climbing Club", "Torino, IT", "23 Aug", 2],
  ["Flux", "Performance Art", "New York, US", "09–11 Jul", 3],
  ["Delta", "Natural Forms", "Athens, GR", "Plate 12", 4],
  ["Mono", "Architecture Week", "Tokyo, JP", "03–10 May", 5],
  ["Bloom", "Garden Club", "Paris, FR", "01 Jun", 0],
  ["Shift", "Digital Art", "Helsinki, FI", "02–05 Feb", 1],
  ["Range", "Outdoor Film", "Denver, US", "22 Oct", 2],
  ["Ritmo", "Summer Sessions", "Roma, IT", "10–14 Jun", 3],
  ["Nacre", "Coastal Journal", "Nice, FR", "Volume 05", 4],
  ["Block", "City Tours", "Chicago, US", "24 Aug", 5],
  ["Flora", "Spring Market", "Ghent, BE", "20 May", 0],
  ["Alloy", "Metal Works", "Malmö, SE", "12 Mar", 1],
  ["Ridge", "Expedition Log", "Banff, CA", "Book 04", 2],
  ["Still", "Ballet Season", "Wien, AT", "02–21 Sep", 3],
  ["Drift", "Marine Studies", "Sydney, AU", "Plate 16", 4],
  ["Plane", "Public Space", "Boston, US", "Forum 09", 5],
] as const;
export const unseen = [
  ["Ripe", "Fruit Market", "London, UK", "17 Jul", 6],
  ["Loom", "Textile Salon", "Lille, FR", "01–04 Jun", 7],
  ["Fête", "Harvest Table", "Bordeaux, FR", "13 Sep", 6],
  ["Weft", "Fiber Arts", "Kyoto, JP", "25–29 Apr", 7],
  ["Pulp", "Kitchen Notes", "New York, US", "Issue 12", 6],
  ["Drape", "Couture Show", "Paris, FR", "16 Feb", 7],
  ["Zest", "Taste Fair", "Austin, US", "08 Aug", 6],
  ["Fold", "Fabric Research", "Como, IT", "Volume 02", 7],
] as const;
// A second bank of reserved briefs keeps consecutive exams disjoint.
const alternate = [
  ["Pico", "Harvest Club", "Lima, PE", "17 Oct", 6],
  ["Bias", "Studio Journal", "Lyon, FR", "Volume 09", 7],
  ["Plum", "Orchard Days", "Osaka, JP", "06–08 Jun", 6],
  ["Satin", "Late Show", "Prague, CZ", "22 May", 7],
  ["Pit", "Summer Soul", "Berlin, DE", "03 Aug", 6],
  ["Silk", "Soft Forms", "Tokyo, JP", "Plate 08", 7],
  ["Duo", "Fruit Fair", "Turin, IT", "18 May", 6],
  ["Thread", "Atelier Notes", "Paris, FR", "Issue 03", 7],
] as const;
export const briefs = [...studio, ...unseen, ...alternate];
export const opening = { id: 0, a: 99, b: 24 };
export function bits(value: number) {
  return dimensions.map((_, i) => (value >> i) & 1);
}
export function difference({ a, b }: Pair) {
  const right = bits(b);
  return bits(a).map((v, i) => v - right[i]);
}
// Fixed seeded catalogue. Three treatments per training brief.
function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed >>> 25;
  };
}
const draw = random(4223);
export const pool = studio.flatMap((_, id) => {
  if (!id) return [opening];
  const a = draw(),
    b = draw(),
    c = draw();
  return [
    { id, a, b },
    { id, a: b, b: c },
    { id, a: c, b: a },
  ].filter((p) => difference(p).filter(Boolean).length >= 2);
});
const tests = [
  [77, 49],
  [34, 89],
  [11, 110],
  [123, 13],
  [58, 65],
  [81, 46],
  [39, 72],
  [18, 101],
];
export const exam = tests.map(([a, b], i) => ({ id: studio.length + i, a, b }));

// Indexed by temperature, saturation and polarity.
const palettes: [string, string][][] = [
  [
    ["#c4d3ff", "#13318a"],
    ["#d3e1d6", "#143933"],
    ["#e5e0f2", "#392c57"],
  ],
  [
    ["#f2e6ce", "#442516"],
    ["#f4d6d2", "#652831"],
    ["#ebdfc6", "#433717"],
  ],
  [
    ["#3750ea", "#ffffff"],
    ["#50dedc", "#05264c"],
    ["#b4a0ff", "#231950"],
  ],
  [
    ["#ff5024", "#141310"],
    ["#ffcc27", "#271a0c"],
    ["#fe849f", "#430c1d"],
  ],
  [
    ["#1c2534", "#d9e7fa"],
    ["#132f2b", "#b7dfd8"],
    ["#333048", "#e1daf7"],
  ],
  [
    ["#482626", "#f2dfca"],
    ["#332218", "#f4cdac"],
    ["#342f27", "#efebce"],
  ],
  [
    ["#14204f", "#7fedff"],
    ["#10122b", "#a7acff"],
    ["#172556", "#90fbdf"],
  ],
  [
    ["#201814", "#ff7846"],
    ["#38101d", "#ff91bc"],
    ["#2d1913", "#ffdb46"],
  ],
];
export function palette(id: number, value: number) {
  return palettes[value & 7][Math.floor((id * 7 + id / 3) % 3)];
}

// The original poster catalogue and held-out pairs remain reproducible for old saves.
export type Edition = 1 | 2;
export const formats = [
  "art",
  "site",
  "ticket",
  "record",
  "can",
  "journal",
] as const;
export type Format = (typeof formats)[number];
export const formatNames: Record<Format, string> = {
  art: "art prints",
  site: "websites",
  ticket: "event tickets",
  record: "record sleeves",
  can: "drink cans",
  journal: "magazine spreads",
};
export const byBrief: readonly Format[] = [
  "art",
  "record",
  "journal",
  "ticket",
  "record",
  "art",
  "can",
  "art",
  "journal",
  "art",
  "record",
  "journal",
  "site",
  "site",
  "ticket",
  "site",
  "can",
  "site",
  "can",
  "record",
  "ticket",
  "record",
  "can",
  "ticket",
  "site",
  "art",
  "journal",
  "ticket",
  "can",
  "journal",
  "can",
  "journal",
  "ticket",
  "site",
  "record",
  "art",
  "site",
  "journal",
  "can",
  "journal",
  "ticket",
  "site",
  "record",
  "art",
  "site",
  "journal",
];
// Artwork contains no type. For drinks and records, hold the typeface
// constant within each pair. These votes give zero evidence on serif preference.
function mixedPair(pair: Pair) {
  const { id, a, b } = pair;
  if (!["art", "can", "record"].includes(byBrief[id])) return pair;
  const type = byBrief[id] === "record" && id % 2 ? 8 : 0;
  return { id, a: (a & ~8) | type, b: (b & ~8) | type };
}
export const mixedPool = pool.map(mixedPair);

// Consecutive Gray codes (including wraparound) change one mask. Each mask
// changes the palette and separates all variants of every training family.
// Rotate by family so the entire gallery doesn't change in the same way.
export const deckCount = 64;
const masks = [114, 85, 65, 67, 35, 84];
function variant(pair: Pair, run: number): Pair {
  const gray = run ^ (run >> 1);
  const mask = masks.reduce(
    (m, _, i) =>
      gray & (1 << i) ? m ^ masks[(pair.id + i) % masks.length] : m,
    0,
  );
  return { id: pair.id, a: pair.a ^ mask, b: pair.b ^ mask };
}
export function trainingPool(edition: Edition, run = 0) {
  const base = edition === 1 ? pool : mixedPool;
  return run ? base.map((pair) => variant(pair, run)) : base;
}
export function heldOut(edition: Edition, run = 0, quick = false) {
  const bank = exam.map(({ id, a, b }) => {
    const pair = { id: id + (run % 2) * exam.length, a, b };
    return variant(edition === 1 ? pair : mixedPair(pair), run);
  });
  // Rotate the subset too. A short exam always covers four different media.
  const order = [0, 1, 2, 3, 4, 5, 6, 7];
  if (!quick && !run) return bank;
  const start = (run >> 1) % 4;
  const rotated = order.slice(start).concat(order.slice(0, start));
  if (!quick) return rotated.map((i) => bank[i]);
  const seen = new Set<Format>();
  return rotated
    .filter((i) => {
      const f = byBrief[bank[i].id];
      if (seen.has(f)) return false;
      seen.add(f);
      return true;
    })
    .slice(0, 4)
    .map((i) => bank[i]);
}
