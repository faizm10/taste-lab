import { key } from "./study";

/** Skips the start page. The mixed gallery has always used this address. */
export const studyHash = "#mixed";
/**
 * Marks a visit that goes straight to a study, before the first paint. The page is
 * prerendered with the start page, which would otherwise flash first.
 */
export const entryScript = `try{if(location.pathname==="/"&&(location.hash.length>1||localStorage.getItem("${key}")!==null))document.documentElement.dataset.resume=""}catch{}`;
