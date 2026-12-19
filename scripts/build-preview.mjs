// Builds preview/index.html: the whole app, models included, in one file that opens without a server.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { build } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));

// A file: URL cannot fetch files next to it, so meshes (gzipped) and renders travel inside the page.
const models = {};
for (const folder of ["models", "builds"]) for (const name of readdirSync(path.join(root, "public/hardware", folder))) {
  const bytes = () => readFileSync(path.join(root, "public/hardware", folder, name));
  if (name.endsWith(".json")) models[name] = "data:application/gzip;base64," + gzipSync(bytes()).toString("base64");
  if (name.endsWith(".png")) models[name] = "data:image/png;base64," + bytes().toString("base64");
  if (name.endsWith(".webp")) models[name] = "data:image/webp;base64," + bytes().toString("base64");
}

// The few places where the app assumes a server. A patch that no longer matches fails the build.
const patches = {
  "src/lib/hardware/part-visuals.ts": [
    ['"/hardware/models/" + asset + ".json"', 'window.FORGE_MODELS[asset + ".json"]'],
    ['"/hardware/models/" + asset + ".png"', 'window.FORGE_MODELS[asset + ".png"]'],
  ],
  "src/components/hardware-mesh.tsx": [
    ["await response.json()", 'await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json()'],
  ],
  "src/components/home-view.tsx": [
    ['"/hardware/builds/" + template.id + ".webp"', 'window.FORGE_MODELS[template.id + ".webp"]'],
  ],
  "src/components/shopping-panel.tsx": [
    ["url.search = `?b=", "url.hash = `/bauen?b="],
  ],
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

const result = await build({
  root,
  configFile: false,
  logLevel: "warn",
  publicDir: false,
  resolve: { alias: { "@": path.join(root, "src") } },
  plugins: [standalone, tailwindcss(), viteReact()],
  build: {
    write: false,
    modulePreload: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 5000,
    rolldownOptions: {
      input: path.join(root, "preview/entry.jsx"),
      output: { codeSplitting: false },
    },
  },
});

const missed = Object.keys(patches).filter((file) => !patched.has(file));
if (missed.length) throw new Error(`build-preview: never patched ${missed.join(", ")}`);
const { output } = Array.isArray(result) ? result[0] : result;
const chunks = output.filter((item) => item.type === "chunk");
if (chunks.length !== 1) throw new Error(`build-preview: expected one script, got ${chunks.length}`);
const css = output.filter((item) => item.fileName.endsWith(".css")).map((item) => item.source).join("");
const note = ".forge-preview-note{padding:7px 16px;text-align:center;border-bottom:1px solid #30383f;background:#11181e;color:#a8b4bc;font:12px ui-monospace,monospace}";
const script = (code, type = "text/javascript") => `<script type="${type}">${code.replace(/<\/script/gi, "<\\/script")}</script>`;
const html =
  '<!doctype html><html lang="de"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Forge 2.0 – Feedback-Vorschau</title>' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Outfit:wght@400;500;600&display=swap">' +
  `<style>${css}${note}</style></head><body><div id="forge">Forge wird geladen …</div>` +
  script(`window.FORGE_MODELS=${JSON.stringify(models)}`) +
  script(chunks[0].code, "module") +
  "</body></html>";
writeFileSync(path.join(root, "preview/index.html"), html);
console.log(`preview/index.html: ${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB, ${Object.keys(models).length} model files`);
