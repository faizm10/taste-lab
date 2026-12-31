// The way from a Simple Mode result into Taste Studio. The address only names a record in
// this browser, so it carries nothing about the person.
import { newProfile } from "./studio";
import { list, save } from "./studio-store";
import type { Reference } from "./reference";
import type { Taste } from "./taste";

export async function openStudio(
  name: string,
  taste: Taste,
  board: Reference[] = [],
) {
  const made = newProfile(
    name,
    taste,
    board.map((r) => ({ ...r, take: [], note: "" })),
  );
  // Opening the same result again returns to the work already done on it.
  const known = (await list()).profiles.find((p) => p.source === made.source);
  if (!known) await save(made, 0);
  location.assign(`/studio#${known?.id ?? made.id}`);
}
