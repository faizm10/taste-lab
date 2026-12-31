// Studio profiles live in this browser's IndexedDB, which can hold pictures. Nothing here
// touches the saves of a study.
import { cleanSources } from "./studio-styles";
import { cleanLayouts } from "./studio-templates";
import {
  boardLimit,
  cleanBrief,
  cleanName,
  cleanPart,
  complete,
  fields,
  isOrigin,
  projects,
  takes,
  type BoardItem,
  type Origins,
  type Profile,
} from "./studio";

export const database = "taste-lab-studio";
const table = "profiles";

let opening: Promise<IDBDatabase> | null = null;
const open = () =>
  (opening ??= new Promise<IDBDatabase>((done, fail) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(table, { keyPath: "id" });
    request.onsuccess = () => {
      // Let a newer version of the page upgrade it.
      request.result.onversionchange = () => {
        request.result.close();
        opening = null;
      };
      done(request.result);
    };
    request.onerror = () => fail(request.error);
    request.onblocked = () => fail(Error("Blocked"));
  }).catch((error) => {
    opening = null;
    throw error;
  }));

/** Object URLs end with the page, so only the picture itself is kept. */
const pack = (p: Profile) => ({
  ...p,
  board: p.board.map(({ image, ...r }) => ({
    ...r,
    ...(image ? { image: { blob: image.blob, ratio: image.ratio } } : {}),
  })),
});
function unpack(raw: unknown): Profile | null {
  const p = raw as Profile;
  if (
    p?.version !== 1 ||
    typeof p.id !== "string" ||
    typeof p.rev !== "number" ||
    !Array.isArray(p.board) ||
    (p.taste !== null && !Array.isArray(p.taste?.traits))
  )
    return null;
  try {
    const { from, lent, ...rest } = p;
    const read = {
      ...rest,
      name: cleanName(p.name),
      design: complete(p.design),
      origins: Object.fromEntries(
        fields.flatMap((f) => {
          const o = p.origins?.[f];
          return isOrigin(o) ? [[f, o]] : [];
        }),
      ) as Origins,
      projects: Object.fromEntries(
        projects.flatMap((x) => {
          const own = cleanPart(p.projects?.[x]);
          return Object.keys(own).length ? [[x, own]] : [];
        }),
      ),
      brief: cleanBrief(p.brief),
      layouts: cleanLayouts(p.layouts),
      board: p.board.slice(0, boardLimit).map((r): BoardItem => ({
        ...r,
        take: takes.filter((t) => r.take?.includes(t)),
        note: typeof r.note === "string" ? r.note : "",
        image: r.image && {
          ...r.image,
          url: URL.createObjectURL(r.image.blob),
        },
      })),
    };
    return { ...read, ...cleanSources(read, from, lent) };
  } catch {
    return null;
  }
}
const finish = (t: IDBTransaction) =>
  new Promise<void>((done, fail) => {
    t.oncomplete = () => done();
    t.onerror = t.onabort = () => fail(t.error);
  });

export type Summary = Pick<
  Profile,
  "id" | "name" | "updated" | "source" | "design"
>;
let last: Promise<unknown> = Promise.resolve();
/** Newest first. A record this version can’t read is counted and left alone. */
export async function list() {
  // Include a save that is still on its way.
  for (let seen; seen !== last;) await (seen = last).catch(() => {});
  const db = await open();
  const all = await new Promise<Profile[]>((done, fail) => {
    const r = db.transaction(table).objectStore(table).getAll();
    r.onsuccess = () => done(r.result);
    r.onerror = () => fail(r.error);
  });
  const good = all.filter((p) => p?.version === 1);
  return {
    unread: all.length - good.length,
    profiles: good
      .map(({ id, name, updated, source, design }): Summary => ({
        id,
        name: cleanName(name),
        updated,
        source,
        design: complete(design),
      }))
      .sort((a, b) => b.updated - a.updated),
  };
}
export async function load(id: string) {
  const db = await open();
  return new Promise<Profile | null>((done, fail) => {
    const r = db.transaction(table).objectStore(table).get(id);
    r.onsuccess = () => done(r.result ? unpack(r.result) : null);
    r.onerror = () => fail(r.error);
  });
}
export class Conflict extends Error {}
/** Saves only over the version this page last saw. Returns the new version number. */
export const save = (p: Profile, rev: number) => {
  const saving = write(p, rev);
  last = saving;
  return saving;
};
async function write(p: Profile, rev: number) {
  const db = await open();
  const t = db.transaction(table, "readwrite");
  const store = t.objectStore(table);
  let clash = false;
  const r = store.get(p.id);
  r.onsuccess = () => {
    clash = (r.result?.rev ?? 0) !== rev;
    if (!clash) store.put({ ...pack(p), rev: rev + 1 });
  };
  await finish(t);
  if (clash) throw new Conflict();
  return rev + 1;
}
export async function remove(id: string) {
  const db = await open();
  const t = db.transaction(table, "readwrite");
  t.objectStore(table).delete(id);
  await finish(t);
}
