// Builds preview/site: the app as plain files for GitHub Pages, without a server behind it. English at the top, German in de/.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { build } from "vite";
import { english } from "./translate.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = path.join(root, "preview/site");
const URL_LIVE = "https://baptistschopfhauser.github.io/Forge/";

// The one place where the app assumes real paths. A patch that no longer matches fails the build.
const patches = {
  "src/lib/hardware/share.ts": [["new URL(page + query", 'new URL("#" + page + query']],
};
const patched = new Set();

const standalone = {
  name: "forge-standalone",
  enforce: "pre",
  resolveId: (id) => (id === "@tanstack/react-start" ? "\0start" : null),
  load: (id) => (id === "\0start" ? "export const useServerFn = (fn) => fn;" : null),
  transform(code, id) {
    const file = path.relative(root, id).replaceAll("\\", "/");
    // No server search: the catalog falls back to its local fuzzy match on an empty result.
    if (file === "src/lib/hardware/search.ts") return "export const searchHardware = async () => [];";
    if (!patches[file]) return null;
    for (const [find, replace] of patches[file]) {
      if (!code.includes(find)) throw new Error(`build-preview: "${find}" not found in ${file}`);
      code = code.replace(find, () => replace);
    }
    patched.add(file);
    return code;
  },
};

// Pictures and models exist once, the German pages fetch them from the folder above.
const shared = { name: "forge-shared", enforce: "pre", transform: (code) => (code.includes("import.meta.env.BASE_URL") ? code.replaceAll("import.meta.env.BASE_URL", '"../"') : null) };

const SITES = [
  { lang: "en", dir: "", up: "", other: "de/", plugins: [english], picture: "share.jpg", title: "Forge: build and check a PC, NAS or rack", about: "Put together a gaming PC, NAS, server or a whole rack. Forge checks that everything fits and shows it in 3D." },
  { lang: "de", dir: "de/", up: "../", other: "../", plugins: [shared], picture: "share-de.jpg", title: "Forge: PC, NAS und Rack zusammenstellen und prüfen", about: "Stell Gaming-PC, NAS, Server oder ein ganzes Rack zusammen. Forge prüft, ob alles passt, und zeigt es in 3D." },
];

for (const { lang, dir, up, other, plugins, picture, title, about } of SITES) {
  patched.clear();
  const { output } = await build({
    root,
    base: "./",
    configFile: false,
    logLevel: "warn",
    publicDir: dir ? false : undefined,
    define: { "import.meta.env.VITE_LANG": JSON.stringify(lang) },
    resolve: { alias: { "@": path.join(root, "src") } },
    plugins: [standalone, ...plugins, tailwindcss(), viteReact()],
    build: { outDir: path.join(out, dir), emptyOutDir: !dir, chunkSizeWarningLimit: 1500, rolldownOptions: { input: path.join(root, "preview/entry.jsx") } },
  });

  const missed = Object.keys(patches).filter((file) => !patched.has(file));
  if (missed.length) throw new Error(`build-preview: never patched ${missed.join(", ")}`);

  const entry = output.find((item) => item.type === "chunk" && item.isEntry);
  const asset = (test) => output.filter((item) => test.test(item.fileName)).map((item) => item.fileName);
  // English unless the reader has switched before. Then shared links open in the language they chose.
  const choose = `try{if(localStorage.getItem("forge-lang")==="${lang === "en" ? "de" : "en"}")location.replace("${other}"+location.hash)}catch(e){}`;
  // The worker keeps a copy for offline use and is told about pictures that began to load before it was ready.
  const offline = `addEventListener("load",()=>{const w=navigator.serviceWorker;if(w){w.register("sw.js").catch(()=>{});w.ready.then((r)=>new PerformanceObserver((l)=>r.active.postMessage(l.getEntries().map((e)=>e.name))).observe({type:"resource",buffered:true}))}})`;
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>${choose}</script>
<title>${title}</title>
<meta name="description" content="${about}">
<meta name="theme-color" content="#0d1013">
<link rel="canonical" href="${URL_LIVE}${dir}">
<link rel="alternate" hreflang="en" href="${URL_LIVE}">
<link rel="alternate" hreflang="de" href="${URL_LIVE}de/">
<meta property="og:type" content="website">
<meta property="og:url" content="${URL_LIVE}${dir}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${URL_LIVE}${picture}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${up}favicon.svg">
<link rel="apple-touch-icon" href="${up}icon-512.png">
<link rel="manifest" href="forge.webmanifest">
<script>${offline}</script>
${asset(/outfit.*\.woff2$/).map((file) => `<link rel="preload" href="${file}" as="font" type="font/woff2" crossorigin>`).join("\n")}
${asset(/\.css$/).map((file) => `<link rel="stylesheet" href="${file}">`).join("\n")}
${entry.imports.map((file) => `<link rel="modulepreload" href="${file}">`).join("\n")}
<script type="module" src="${entry.fileName}"></script>
</head>
<body><div id="forge"></div></body>
</html>
`;
  writeFileSync(path.join(out, dir, "index.html"), html);
  writeFileSync(path.join(out, dir, "forge.webmanifest"), JSON.stringify({
    name: "Forge", short_name: "Forge", description: about, lang, start_url: "./", scope: "./", display: "standalone", background_color: "#0d1013", theme_color: "#0d1013",
    icons: [{ src: `${up}icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" }, { src: `${up}icon-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" }],
  }));
  writeFileSync(path.join(out, dir, "sw.js"), readFileSync(path.join(root, "scripts/sw.js"), "utf8")
    .replace("__CACHE__", `forge-${lang}-${createHash("sha256").update(html).digest("hex").slice(0, 10)}`)
    .replace('["__FILES__"]', JSON.stringify(["./", ...output.map((item) => item.fileName)])));
  const first = [entry.fileName, ...entry.imports];
  const size = (items) => `${Math.round(items.reduce((sum, item) => sum + Buffer.byteLength(item.code ?? item.source), 0) / 1000)} kB`;
  console.log(`preview/site/${dir}: ${size(output.filter((item) => first.includes(item.fileName)))} of script up front, ${size(output.filter((item) => item.type === "chunk" && !first.includes(item.fileName)))} on demand`);
}
