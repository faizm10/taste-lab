/** Replace every url(...) with none in one pass, so nothing in the CSS points anywhere. */
export function unlink(css: string) {
  const open = /url\(/gi;
  let out = "";
  let from = 0;
  for (let m = open.exec(css); m; m = open.exec(css)) {
    let at = open.lastIndex;
    while (/\s/.test(css[at] ?? "")) at++;
    const quote = css[at];
    const inner =
      quote === '"' || quote === "'" ? css.indexOf(quote, at + 1) : at;
    const end = inner < 0 ? -1 : css.indexOf(")", inner);
    out += css.slice(from, m.index) + "none";
    // An unfinished address runs to the end of the sheet.
    if (end < 0) return out;
    from = open.lastIndex = end + 1;
  }
  return out + css.slice(from);
}
