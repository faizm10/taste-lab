export type Theme = "light" | "dark";
export const themeKey = "taste-lab-theme";
// Matches --paper in app/style.css, for the browser’s own bars.
export const themeColors = { light: "#faf9f6", dark: "#181611" };

/**
 * Applies a remembered choice before the first paint. Without one, the styles follow the
 * device. It runs again when another tab changes the choice or an old page is restored.
 */
export const themeScript = `(()=>{const f=()=>{try{const t=localStorage.getItem("${themeKey}"),d=document.documentElement;if(t==="light"||t==="dark")d.dataset.theme=t}catch{}};f();addEventListener("pageshow",e=>{if(e.persisted)f()});addEventListener("storage",e=>{if(e.key==="${themeKey}")f()})})()`;

export function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function chooseTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  // The offline challenge never stores anything.
  if (root.dataset.challenge) return;
  try {
    localStorage.setItem(themeKey, theme);
  } catch {
    // Storage is blocked, so the choice lasts for this page only.
  }
}
