import { test, expect } from "@playwright/test";

test("indexable home contains useful text and only public metadata", async ({
  request,
}) => {
  const home = await (await request.get("/")).text();
  expect(home).toContain("Visual Taste Test");
  const about = await (await request.get("/about")).text();
  expect(about).toContain("Taste Lab shows you pairs of art prints");
  const drop = await (await request.get("/drop")).text();
  expect(drop).toContain("things you love");
  expect(home).toContain('property="og:title"');
  expect(home).toContain('name="twitter:card"');
  const schema = JSON.parse(
    home.match(/<script type="application\/ld\+json">(.+?)<\/script>/)![1],
  );
  expect(schema["@type"]).toBe("WebApplication");
  expect(schema.description).toContain("private design profile");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("challenge");
  if (process.env.SITE_URL) {
    const url = new URL(process.env.SITE_URL);
    expect(new URL(home.match(/rel="canonical" href="([^"]+)"/)![1]).href).toBe(
      url.href,
    );
    expect(home).toContain(
      'property="og:image" content="' + url.href + 'gallery.jpg"',
    );
    expect(sitemap).toContain("<loc>" + url.href + "</loc>");
    expect(robots).toContain("Sitemap: " + url.href + "sitemap.xml");
  }
  expect((await request.get("/gallery.jpg")).ok()).toBe(true);
  expect(await (await request.get("/taste-challenge.html")).text()).toContain(
    'content="noindex,nofollow"',
  );
});
