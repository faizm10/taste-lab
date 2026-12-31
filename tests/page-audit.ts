// Finds text on a sample page that a person couldn’t read: cut off, covered by other text,
// too faint or too small. It runs in the browser, so it only uses what the page shows.
export type Fault = { kind: string; text: string; more: string };
export function auditPage(selector: string): Fault[] {
  const root = document.querySelector<HTMLElement>(selector)!;
  const zoom = root.getBoundingClientRect().width / root.offsetWidth || 1;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  const rgba = (css: string) => {
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = css;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = (top: number[], under: number[]) =>
    [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const light = (c: number[]) => {
    const [r, g, b] = c.slice(0, 3).map((v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: number[], b: number[]) => {
    const [x, y] = [light(a), light(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const faults: Fault[] = [];
  const seen: { text: string; box: DOMRect; el: Element }[] = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode.textContent!.trim();
    const el = walk.currentNode.parentElement!;
    // `data-loose` marks type that is cropped, turned or layered on purpose.
    if (!text || el.closest("[data-loose], svg, .sr")) continue;
    const css = getComputedStyle(el);
    if (css.visibility === "hidden" || css.display === "none") continue;
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    // Line boxes can be much taller than letters, so keep the band the letters fill.
    const upright = !css.writingMode.startsWith("vertical");
    const half = parseFloat(css.fontSize) * zoom * 0.37;
    const rects = [...range.getClientRects()]
      .filter((r) => r.width > 0.5)
      .map((r) => {
        const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
        return upright
          ? new DOMRect(r.left, y - half, r.width, half * 2)
          : new DOMRect(x - half, r.top, half * 2, r.height);
      });
    if (!rects.length) continue;
    const name = text.slice(0, 40);
    // Every box that hides what leaves it, up to the page itself.
    let faded = 1;
    let layers: number[][] = [];
    let picture = false;
    for (let e: HTMLElement | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      const box = e.getBoundingClientRect();
      if (
        e === root ||
        /hidden|clip|auto|scroll/.test(s.overflowX + s.overflowY)
      ) {
        const out = rects.some(
          (r) =>
            r.right > box.right + 2 * zoom ||
            r.left < box.left - 2 * zoom ||
            r.bottom > box.bottom + 2 * zoom ||
            r.top < box.top - 2 * zoom,
        );
        if (out && !faults.some((f) => f.kind === "cut off" && f.text === name))
          faults.push({ kind: "cut off", text: name, more: e.className });
        if (
          e !== root &&
          s.textOverflow === "ellipsis" &&
          e.scrollWidth > e.clientWidth + 1
        )
          faults.push({ kind: "shortened", text: name, more: e.className });
      }
      faded *= Number(s.opacity);
      const fill = rgba(s.backgroundColor);
      if (!layers.length || layers.at(-1)![3] < 1) layers.push(fill);
      if (e === root) break;
      if (s.position === "absolute" && e.parentElement?.closest(".pv-art"))
        picture = true;
    }
    layers = layers.reverse();
    const back = layers.reduce(
      (under, top) => over(top, under),
      [255, 255, 255, 1],
    );
    const ink = rgba(css.color);
    ink[3] *= faded;
    const size = parseFloat(css.fontSize);
    const large = size >= 24 || (size >= 18.6 && Number(css.fontWeight) >= 700);
    const found = ratio(over(ink, back), back);
    if (!picture && found < (large ? 3 : 4.5) - 0.02)
      faults.push({
        kind: "faint",
        text: name,
        more: `${found.toFixed(2)} ${el.className}`,
      });
    if (size < 10.9)
      faults.push({ kind: "tiny", text: name, more: `${size.toFixed(1)}px` });
    for (const box of rects) seen.push({ text: name, box, el });
  }
  for (let i = 0; i < seen.length; i++)
    for (let j = i + 1; j < seen.length; j++) {
      const [a, b] = [seen[i], seen[j]];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const wide =
        Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
      const tall =
        Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
      if (wide > 3 * zoom && tall > Math.min(a.box.height, b.box.height) * 0.2)
        faults.push({ kind: "overlap", text: a.text, more: b.text });
    }
  return faults;
}
