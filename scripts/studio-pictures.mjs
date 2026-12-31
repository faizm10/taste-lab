// Prepares the public-domain pictures on the Studio's sample pages. The originals come from
// the Cleveland Museum of Art's open collection. Run it again only to add or recrop one:
//   node scripts/studio-pictures.mjs <folder with the museum's files, named by record number>
import sharp from "sharp";
/** File name, record number, and how much to trim from the left, top, right and bottom. */
const pictures = [
  ["teapot", 447764, [0, 0, 0, 0]],
  ["chair", 150985, [0, 0, 0, 0]],
  ["lamp", 93165, [0, 0, 0, 0]],
  ["bird", 126239, [0, 0, 0, 0]],
  ["clock", 142772, [0, 0, 0, 0]],
  ["shoes", 113697, [0, 0, 0, 0]],
  ["plate", 152699, [0, 0, 0, 0]],
  ["ring", 95256, [0, 0, 0, 0]],
  ["sea", 153753, [0.01, 0.01, 0.01, 0.01]],
  ["street", 152229, [0.02, 0.02, 0.02, 0.02]],
  ["glacier", 152859, [0.01, 0.01, 0.01, 0.02]],
  ["hills", 313227, [0.01, 0.01, 0.01, 0.01]],
  ["moon", 169297, [0.16, 0.16, 0.16, 0.16]],
  ["fern", 159058, [0.02, 0.02, 0.02, 0.02]],
  ["quilt", 161699, [0.13, 0.13, 0.13, 0.13]],
  ["advert", 455642, [0.02, 0.02, 0.02, 0.02]],
  ["dancer", 325407, [0.05, 0.04, 0.05, 0.05]],
  ["bouquet", 128484, [0.03, 0.03, 0.03, 0.08]],
  ["amaryllis", 172894, [0.03, 0.03, 0.03, 0.03]],
  ["rain", 103244, [0.05, 0.04, 0.05, 0.04]],
  ["window", 153747, [0.03, 0.03, 0.03, 0.03]],
];
const from = process.argv[2];
let total = 0;
for (const [name, id, [l, t, r, b]] of pictures) {
  const file = sharp(`${from}/${id}.jpg`);
  const { width, height } = await file.metadata();
  const left = Math.round(width * l);
  const top = Math.round(height * t);
  const { size } = await file
    .extract({
      left,
      top,
      width: Math.round(width * (1 - r)) - left,
      height: Math.round(height * (1 - b)) - top,
    })
    .resize({
      width: 760,
      height: 760,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 70 })
    .toFile(`public/studio/${name}.webp`);
  total += size;
  console.log(name, Math.round(size / 1024), "KB");
}
console.log("total", Math.round(total / 1024), "KB");
