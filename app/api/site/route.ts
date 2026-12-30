import { allowedUrl, fetchSite } from "../../../lib/fetch-site";

export const maxDuration = 20;

// A light brake on repeated use. It lives in memory and resets with the server.
const recent = new Map<string, { n: number; until: number }>();
function tooMany(who: string) {
  const now = Date.now();
  if (recent.size > 5000)
    for (const [k, v] of recent) if (v.until < now) recent.delete(k);
  const seen = recent.get(who);
  if (!seen || seen.until < now) {
    recent.set(who, { n: 1, until: now + 60_000 });
    return false;
  }
  return ++seen.n > 20;
}
const reply = (error: string, status: number) =>
  Response.json(
    { error },
    { status, headers: { "cache-control": "no-store" } },
  );

// POST keeps the address out of request logs and caches.
export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin")
    return reply("Only for Taste Lab", 403);
  const who =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (tooMany(who)) return reply("Too many links. Try again in a minute.", 429);
  let url: URL;
  try {
    const text = await request.text();
    if (text.length > 2100) throw Error();
    url = new URL(text);
    if (!allowedUrl(url)) throw Error();
  } catch {
    return reply("Not a public website", 400);
  }
  try {
    const { html, logo } = await fetchSite(
      url.href,
      AbortSignal.timeout(10_000),
    );
    // Plain text, so a visited page can never run from this address. The first line is the logo.
    return new Response(`${logo ?? ""}\n${html}`, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "x-content-type-options": "nosniff",
        "cache-control": "no-store",
      },
    });
  } catch {
    return reply("That site couldn’t be read", 502);
  }
}
