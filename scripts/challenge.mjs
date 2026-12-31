// Compile the application alone. The file is produced before any session exists.
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const result = await build({
  stdin: {
    loader: "tsx",
    resolveDir: process.cwd(),
    contents: `
  import {createRoot} from 'react-dom/client'
  import './app/layout'
  import Home from './app/page'
  createRoot(document.getElementById('root')).render(<Home/>)
 `,
  },
  bundle: true,
  // The Studio needs the site, so its link is hidden in the offline copy.
  external: ["*/open-studio"],
  write: false,
  outfile: "challenge.js",
  minify: true,
  jsx: "automatic",
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.SITE_URL": "undefined",
    // Offline copies never send analytics.
    "process.env.NEXT_PUBLIC_POSTHOG_KEY": "undefined",
    "process.env.NEXT_PUBLIC_VERCEL_ANALYTICS": "undefined",
  },
  loader: { ".woff2": "dataurl", ".woff": "dataurl", ".png": "dataurl" },
  plugins: [
    {
      name: "paper",
      setup(builder) {
        builder.onResolve({ filter: /^\/paper\.png$/ }, () => ({
          path: resolve("public/paper.png"),
        }));
      },
    },
  ],
});
const output = (ext) =>
  result.outputFiles.find((f) => f.path.endsWith(ext)).text;
const images = await Promise.all(
  Array.from({ length: 9 }, async (_, i) => {
    const bytes = await readFile(`public/plate${i}.webp`);
    return `--plate${i}:url(data:image/webp;base64,${bytes.toString("base64")});`;
  }),
);
const notices = await Promise.all(
  [
    "react",
    "react-dom",
    "scheduler",
    "lucide-react",
    "@fontsource-variable/dm-sans",
    "@fontsource-variable/archivo",
    "@fontsource/bodoni-moda",
    "@fontsource-variable/inter",
    "@fontsource-variable/manrope",
  ].map(
    async (pkg) =>
      pkg + "\n" + (await readFile(`node_modules/${pkg}/LICENSE`, "utf8")),
  ),
);
const html = `<!doctype html><html lang="en" data-challenge="challenge-v2"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Taste Lab • Friend challenge</title>
<style>${output(".css")}:root{${images.join("")}}</style></head>
<body><div id="root"></div><script>${output(".js").replace(/<\/script/gi, "<\\/script")}</script>
<pre hidden>${notices.join("\n\n").replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</pre></body></html>`;
await writeFile("public/taste-challenge.html", html);
console.log("Built offline challenge", Buffer.byteLength(html), "bytes");
