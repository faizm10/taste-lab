// What each sample page is, in words. The pages themselves are in app/studio/templates.
import type { StyleId } from "./studio-styles";
import { projects, type Brief, type Project } from "./studio";

export type Template = {
  project: Project;
  name: string;
  /** What a coding agent is told when this layout is kept. */
  layout: string;
  /** The starting style that shows it best. */
  style: StyleId;
  words: Brief;
};
const template = (
  project: Project,
  name: string,
  style: StyleId,
  words: [string, string, string],
  layout: string,
): Template => ({
  project,
  name,
  style,
  layout,
  words: { name: words[0], headline: words[1], line: words[2] },
});
export const templates = {
  terminal: template(
    "landing",
    "Working terminal",
    "futuristic",
    [
      "Pylon",
      "Ship on Friday. Sleep on Friday.",
      "Every push gets its own copy of production. Roll back in one word.",
    ],
    "Open with the product doing its job in a live terminal, then number the features in a plain table with one figure each. No icons or feature cards.",
  ),
  bento: template(
    "landing",
    "Uneven tiles",
    "organic",
    [
      "Tandem",
      "One calendar for people who share a life",
      "School runs, night shifts and dinner, in one place you both keep.",
    ],
    "Explain the product in one grid of unevenly sized tiles. Each tile holds a small working piece of the interface instead of an icon and a paragraph.",
  ),
  index: template(
    "portfolio",
    "Type index",
    "minimalist",
    [
      "Ines Okafor",
      "I draw identities for places people walk into",
      "Independent designer in Porto. Booking from March.",
    ],
    "Make the list of projects the whole page, set large. Show one picture beside it that follows the row under the pointer. No header menu.",
  ),
  agency: template(
    "portfolio",
    "Loud wordmark",
    "swiss",
    [
      "Loud Room",
      "We make small companies hard to ignore",
      "Naming, identity and campaigns by six people in one room.",
    ],
    "Set the studio’s name across the full width, run the services along a moving strip, and step the work down two uneven columns.",
  ),
  house: template(
    "shop",
    "One object",
    "editorial",
    [
      "Orle",
      "The Tide ring",
      "One gold band, turned the way water leaves. Forty made each year.",
    ],
    "Give one product the full height of the screen beside a narrow column with its name, materials and price. Keep the menu small and quiet.",
  ),
  market: template(
    "shop",
    "Busy shelf",
    "playful",
    [
      "Odds",
      "Useful things with strange manners",
      "New oddities every Thursday. Gone when they’re gone.",
    ],
    "Fill the first screen with products in a tight grid beside plain filters, and break the rhythm with one wide promotional tile. Adding to the basket happens in place.",
  ),
  front: template(
    "editorial",
    "Front page",
    "editorial",
    [
      "The Evening Desk",
      "The town that voted to switch off its lights",
      "Two winters without streetlamps changed how a valley sleeps, drives and looks up.",
    ],
    "Build a newspaper front page: a centered masthead, three uneven columns split by rules, one clear lead story and a numbered row of the most read.",
  ),
  essay: template(
    "editorial",
    "Long read",
    "minimalist",
    [
      "Slow Water",
      "What the mountain keeps",
      "A glacier is a kind of memory. Ours is running out of room.",
    ],
    "Set one narrow column for reading, with contents on one side and notes in the margin on the other. Break it with a pull quote across the page.",
  ),
  meter: template(
    "dashboard",
    "One big number",
    "swiss",
    [
      "Meter",
      "Energy used this month",
      "4% under plan. Heating did most of the work.",
    ],
    "Lead with one large number written as a sentence and a chart across the page. Put breakdowns below as bars and a grid of hours, not a row of equal cards.",
  ),
  planner: template(
    "dashboard",
    "Week in lanes",
    "playful",
    ["Weekday", "Good morning, Noor", "Five things today. Two can move."],
    "Show the week as lanes with bars that span days, next to a short list for today. Navigate from a slim bar at the top, without a sidebar.",
  ),
  listen: template(
    "mobile",
    "Listening room",
    "futuristic",
    ["Hum", "Songs for the walk home", "Forty minutes, picked by the hour."],
    "Use type as the way around: a tall list of names instead of cover tiles. Give the player one large image, a drawn waveform and thumb-sized controls.",
  ),
  trail: template(
    "mobile",
    "Map and sheet",
    "organic",
    ["Wander", "Ridge loop", "9.4 km, mostly shade. Back before dark."],
    "Keep the map on screen and put everything else in a sheet over it. Show progress as a drawn height profile and collected stamps, not lists.",
  ),
  poster: template(
    "experimental",
    "Poster wall",
    "brutalist",
    [
      "Noise Fair",
      "Bring earplugs and a friend",
      "Three nights in an empty car park. 9 to 11 October.",
    ],
    "Treat the page as a poster. Turn, crop and overlap very large type, slice the picture into strips and run the details as one block of text.",
  ),
  rooms: template(
    "experimental",
    "Five doors",
    "retro",
    [
      "Annex",
      "A museum you enter sideways",
      "Five rooms, one screen. Open any door.",
    ],
    "Divide the whole screen into tall doors with sideways titles. Opening one squeezes the rest. That is the only navigation.",
  ),
} satisfies Record<string, Template>;
export type TemplateId = keyof typeof templates;
export const templateIds = Object.keys(templates) as TemplateId[];
export const isTemplate = (v: unknown): v is TemplateId =>
  typeof v === "string" && Object.hasOwn(templates, v);
export const templatesFor = (project: Project) =>
  templateIds.filter((id) => templates[id].project === project);
/** The page’s own words, except where the person wrote theirs. */
export const wordsFor = (id: TemplateId, brief: Brief): Brief => ({
  name: brief.name || templates[id].words.name,
  headline: brief.headline || templates[id].words.headline,
  line: brief.line || templates[id].words.line,
});
/** Layouts the person decided to keep, one for each kind of project at most. */
export type Layouts = Partial<Record<Project, TemplateId>>;
export const cleanLayouts = (value: unknown): Layouts =>
  Object.fromEntries(
    projects.flatMap((x) => {
      const id = (value as Layouts | null | undefined)?.[x];
      return isTemplate(id) && templates[id].project === x ? [[x, id]] : [];
    }),
  );
