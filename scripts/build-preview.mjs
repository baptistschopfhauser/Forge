// Builds preview/site: the app as plain files for GitHub Pages, without a server behind it. English at the top, German in de/.
// Every part and every template is a file of its own, so it has a real address. The app takes over once it has loaded.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { build, createServer } from "vite";
import { english } from "./translate.mjs";

// createServer would otherwise switch the whole process to development, and React with it.
process.env.NODE_ENV = "production";
const root = fileURLToPath(new URL("..", import.meta.url));
const out = path.join(root, "preview/site");
const URL_LIVE = "https://baptistschopfhauser.github.io/Forge/";

const ROOT = new URL(URL_LIVE).pathname;
const alias = { "@": path.join(root, "src") };

const standalone = {
  name: "forge-standalone",
  enforce: "pre",
  resolveId: (id) => (id === "@tanstack/react-start" ? "\0start" : null),
  load: (id) => (id === "\0start" ? "export const useServerFn = (fn) => fn;" : null),
  transform(code, id) {
    const file = path.relative(root, id).replaceAll("\\", "/");
    // No server search: the catalog falls back to its local fuzzy match on an empty result.
    if (file === "src/lib/hardware/search.ts") return "export const searchHardware = async () => [];";
    return null;
  },
};

// Pictures and models exist once, the German pages fetch them from the folder above.
const shared = { name: "forge-shared", enforce: "pre", transform: (code) => (code.includes("import.meta.env.BASE_URL") ? code.replaceAll("import.meta.env.BASE_URL", JSON.stringify(ROOT)) : null) };

const SITES = [
  { lang: "en", dir: "", plugins: [english], picture: "share.jpg" },
  { lang: "de", dir: "de/", plugins: [shared], picture: "share-de.jpg" },
];
const safe = (text) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);

/** Titles and texts of all pages, read from the app itself in the language of `plugins`. */
async function readPages(home, plugins) {
  const server = await createServer({ root, configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, ws: false }, resolve: { alias }, plugins });
  try {
    return (await server.ssrLoadModule("/src/lib/hardware/pages.ts")).staticPages(home);
  } finally {
    await server.close();
  }
}

const addresses = [];
for (const { lang, dir, plugins, picture } of SITES) {
  const home = ROOT + dir;
  const pages = await readPages(home, plugins);
  const { output } = await build({
    root,
    base: home,
    configFile: false,
    logLevel: "warn",
    publicDir: dir ? false : undefined,
    define: { "import.meta.env.VITE_LANG": JSON.stringify(lang), "import.meta.env.VITE_HOME": JSON.stringify(home) },
    resolve: { alias },
    plugins: [standalone, ...plugins, tailwindcss(), viteReact()],
    build: { outDir: path.join(out, dir), emptyOutDir: !dir, chunkSizeWarningLimit: 1500, rolldownOptions: { input: path.join(root, "preview/entry.jsx") } },
  });

  const entry = output.find((item) => item.type === "chunk" && item.isEntry);
  const asset = (test) => output.filter((item) => test.test(item.fileName)).map((item) => item.fileName);
  // The worker keeps a copy for offline use and is told about pictures that began to load before it was ready.
  const offline = `addEventListener("load",()=>{const w=navigator.serviceWorker;if(w){w.register("${home}sw.js").catch(()=>{});w.ready.then((r)=>new PerformanceObserver((l)=>r.active.postMessage(l.getEntries().map((e)=>e.name))).observe({type:"resource",buffered:true}))}})`;
  const assets = `${asset(/outfit.*\.woff2$/).map((file) => `<link rel="preload" href="${home}${file}" as="font" type="font/woff2" crossorigin>`).join("\n")}
${asset(/\.css$/).map((file) => `<link rel="stylesheet" href="${home}${file}">`).join("\n")}
${entry.imports.map((file) => `<link rel="modulepreload" href="${home}${file}">`).join("\n")}
<script type="module" src="${home}${entry.fileName}"></script>`;
  const live = new URL(URL_LIVE).origin;
  const other = lang === "en" ? "de" : "en";
  const html = ({ path: page, title, about, body }) => {
    const at = (language) => `${live}${ROOT}${language === "de" ? "de/" : ""}${page}`;
    // English unless the reader has switched before. Then shared links open in the language they chose.
    const choose = `try{if(localStorage.getItem("forge-lang")==="${other}")location.replace("${at(other).slice(live.length)}"+location.search+location.hash)}catch(e){}`;
    return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>${choose}</script>
<title>${safe(title)}</title>
<meta name="description" content="${safe(about)}">
<meta name="theme-color" content="#0d1013">
<link rel="canonical" href="${at(lang)}">
<link rel="alternate" hreflang="en" href="${at("en")}">
<link rel="alternate" hreflang="de" href="${at("de")}">
<meta property="og:type" content="website">
<meta property="og:url" content="${at(lang)}">
<meta property="og:title" content="${safe(title)}">
<meta property="og:description" content="${safe(about)}">
<meta property="og:image" content="${URL_LIVE}${picture}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${ROOT}favicon.svg">
<link rel="apple-touch-icon" href="${ROOT}icon-512.png">
<link rel="manifest" href="${home}forge.webmanifest">
<script>${offline}</script>
${assets}
</head>
<body><div id="forge">${body && `<main class="mx-auto max-w-5xl px-3 py-8 sm:px-5">${body}</main>`}</div></body>
</html>
`;
  };
  for (const folder of ["katalog", "bauen"]) mkdirSync(path.join(out, dir, folder), { recursive: true });
  for (const page of pages) {
    writeFileSync(path.join(out, dir, `${page.path || "index"}.html`), html(page));
    if (!page.hidden) addresses.push(`${URL_LIVE}${dir}${page.path}`);
  }
  // Addresses without a file: the app starts and says that there is nothing here, or opens what came after version 1.10.
  if (!dir) writeFileSync(path.join(out, "404.html"), html(pages[0]).replace(/<script>try.*?<\/script>|<link rel="(canonical|alternate)".*?>/g, "").replace("</title>", '</title>\n<meta name="robots" content="noindex">'));
  const about = pages[0].about;
  writeFileSync(path.join(out, dir, "forge.webmanifest"), JSON.stringify({
    name: "Forge", short_name: "Forge", description: about, lang, start_url: "./", scope: "./", display: "standalone", background_color: "#0d1013", theme_color: "#0d1013",
    icons: [{ src: `${ROOT}icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" }, { src: `${ROOT}icon-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" }],
  }));
  writeFileSync(path.join(out, dir, "sw.js"), readFileSync(path.join(root, "scripts/sw.js"), "utf8")
    .replace("__CACHE__", `forge-${lang}-${createHash("sha256").update(html(pages[0])).digest("hex").slice(0, 10)}`)
    .replace('["__FILES__"]', JSON.stringify(["./", ...output.map((item) => item.fileName)])));
  const first = [entry.fileName, ...entry.imports];
  const size = (items) => `${Math.round(items.reduce((sum, item) => sum + Buffer.byteLength(item.code ?? item.source), 0) / 1000)} kB`;
  console.log(`preview/site/${dir}: ${size(output.filter((item) => first.includes(item.fileName)))} of script up front, ${size(output.filter((item) => item.type === "chunk" && !first.includes(item.fileName)))} on demand, ${pages.length} pages`);
}
writeFileSync(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses.map((address) => `<url><loc>${address}</loc></url>`).join("\n")}\n</urlset>\n`);
