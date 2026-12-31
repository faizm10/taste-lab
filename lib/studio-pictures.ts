// The stand-in pictures on the sample pages. `plate` ones were made for Taste Lab. The rest
// are public domain, from the Cleveland Museum of Art's open collection (see NOTICE.md).
type Picture = { src: string; plate?: true; at?: string };
const plate = (n: number): Picture => ({ src: `/plate${n}.webp`, plate: true });
const open = (name: string, at?: string): Picture => ({
  src: `/studio/${name}.webp`,
  at,
});
/** Plates 6 and 7 belong to the study’s held-back test designs, so they stay out. */
export const pictures = {
  poppy: plate(0),
  knot: plate(1),
  peak: plate(2),
  leap: plate(3),
  shell: plate(4),
  vault: plate(5),
  teapot: open("teapot"),
  chair: open("chair"),
  lamp: open("lamp", "50% 58%"),
  bird: open("bird"),
  clock: open("clock", "50% 60%"),
  shoes: open("shoes"),
  plate: open("plate"),
  ring: open("ring"),
  sea: open("sea"),
  street: open("street", "50% 35%"),
  glacier: open("glacier", "40% 50%"),
  hills: open("hills", "50% 30%"),
  moon: open("moon"),
  fern: open("fern"),
  quilt: open("quilt"),
  advert: open("advert", "50% 60%"),
  dancer: open("dancer", "50% 18%"),
  bouquet: open("bouquet", "50% 55%"),
  amaryllis: open("amaryllis", "50% 22%"),
  rain: open("rain", "50% 90%"),
  window: open("window"),
} satisfies Record<string, Picture>;
export type PictureId = keyof typeof pictures;
