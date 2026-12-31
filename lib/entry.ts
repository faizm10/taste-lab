import { key } from "./study";

/** Skips the start page. The mixed gallery has always used this address. */
export const studyHash = "#mixed";
/**
 * Marks a visit that goes straight to a study, before the first paint. The page is
 * prerendered with the start page, which would otherwise flash first.
 */
export const entryScript = `try{if(location.pathname==="/"&&(location.hash.length>1||localStorage.getItem("${key}")!==null))document.documentElement.dataset.resume=""}catch{}`;

/** Lines from the TASTE.md behind the example, and what they did to the page. */
export const proof: [says: string, does: string][] = [
  ["Headings: Caprasimo, weight 400", "The heavy, round headline"],
  ["#dfe8d2", "The sage background, instead of cream"],
  [
    "Each section is its own rounded block with a gap around it",
    "Panels that never touch",
  ],
  ["with a soft, uneven outline", "The red shape behind the mug"],
];
