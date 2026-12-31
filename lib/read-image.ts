import { measure } from "./measure";

const canvas = (image: HTMLImageElement, size: number) => {
  const scale = Math.min(
    1,
    size / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(image.naturalWidth * scale));
  c.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const g = c.getContext("2d", { willReadFrequently: size < 400 })!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(image, 0, 0, c.width, c.height);
  return { c, g };
};
/** Measure an image and keep a fresh copy, which leaves location and camera details behind. */
export async function readImage(file: Blob) {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const small = canvas(image, 192);
    const measured = measure(
      small.g.getImageData(0, 0, small.c.width, small.c.height),
    );
    const blob = await new Promise<Blob>((done, fail) =>
      canvas(image, 1600).c.toBlob(
        (b) => (b ? done(b) : fail(Error())),
        "image/jpeg",
        0.86,
      ),
    );
    const ratio = image.naturalWidth / image.naturalHeight;
    return { measured, image: { blob, url: URL.createObjectURL(blob), ratio } };
  } finally {
    URL.revokeObjectURL(source);
  }
}
/** The three pictures offered as an example. */
export const exampleFiles = () =>
  Promise.all(
    [1, 2, 3].map(async (i) => {
      const res = await fetch(`/drop/example${i}.jpg`);
      if (!res.ok) throw Error();
      return new File([await res.blob()], "example.jpg");
    }),
  );
