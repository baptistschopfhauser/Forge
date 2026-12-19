// Rendert die Vorlagen der Startseite nach public/hardware/builds/<id>.webp.
// Nach Änderungen an Vorlagen oder 3D-Modellen neu ausführen: node scripts/render-builds.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const target = path.join(root, "public/hardware/builds");
const page = "virtual:render-builds";
const server = await createServer({
  root,
  configFile: false,
  // Eigener Zwischenspeicher, sonst bricht ein laufender Entwicklungsserver.
  cacheDir: path.join(root, "node_modules/.vite-render"),
  logLevel: "error",
  resolve: { alias: { "@": path.join(root, "src") } },
  plugins: [{
    name: "render-builds",
    configureServer: ({ middlewares }) => void middlewares.use("/render", (_, response) => response.setHeader("content-type", "text/html").end(`<!doctype html><script type="module" src="/@id/__x00__${page}"></script>`)),
    resolveId: (id) => (id === page ? `\0${page}` : null),
    load: (id) => (id === `\0${page}` ? `
      import { TEMPLATES } from "@/lib/hardware/templates";
      import { RACK_TEMPLATES } from "@/lib/hardware/racks";
      import { renderBuild, renderRack } from "@/lib/models/thumbnail";
      window.shots = [
        ...TEMPLATES.map((template) => [template.id, renderBuild({ ...template, updatedAt: 0 }, 640, 400)]),
        ...RACK_TEMPLATES.map((template) => ["rack-" + template.id, renderRack(template, 640, 400)]),
      ].map(([id, image]) => [id, image?.toDataURL("image/webp", 0.86)]);` : null),
  }],
  server: { port: 0 },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const tab = await browser.newPage();
  tab.on("pageerror", (error) => console.error(error));
  await tab.goto(`${server.resolvedUrls.local[0]}render`);
  await tab.waitForFunction(() => window.shots, null, { timeout: 120_000 });
  mkdirSync(target, { recursive: true });
  for (const [id, url] of await tab.evaluate(() => window.shots)) {
    if (!url) throw new Error(`Kein Bild für ${id}, WebGL fehlt.`);
    writeFileSync(path.join(target, `${id}.webp`), Buffer.from(url.split(",")[1], "base64"));
  }
  console.log(`Fertig: ${target}`);
} finally {
  await browser.close();
  await server.close();
}
