import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const port = Number(process.env.FORGE_PORT ?? 4175);
const site = fileURLToPath(new URL("./site", import.meta.url));
const BASE = "/Forge/";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".webmanifest": "application/manifest+json", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".xml": "application/xml", ".wasm": "application/wasm" };
createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") return response.writeHead(405, { Allow: "GET, HEAD" }).end();
  const { pathname } = new URL(request.url, "http://localhost");
  if (!pathname.startsWith(BASE)) return response.writeHead(302, { Location: BASE }).end();
  // Like GitHub Pages: /katalog is katalog.html, and 404.html stands in for what does not exist.
  const name = pathname.slice(BASE.length - 1);
  let file = normalize(join(site, name.endsWith("/") ? `${name}index.html` : extname(name) in types ? name : `${name}.html`));
  let body = file.startsWith(site + sep) ? await readFile(file).catch(() => undefined) : undefined;
  const status = body ? 200 : 404;
  if (!body) body = await readFile((file = join(site, "404.html")));
  const type = types[extname(file)];
  // Packs text the way GitHub Pages does, so loading times compare.
  const pack = /text|json|svg/.test(type) && /gzip/.test(request.headers["accept-encoding"] ?? "");
  const bytes = pack ? gzipSync(body) : body;
  response.writeHead(status, { "Content-Type": type, "Content-Length": bytes.length, "Cache-Control": "no-store", ...(pack ? { "Content-Encoding": "gzip" } : {}) });
  response.end(request.method === "HEAD" ? undefined : bytes);
}).listen(port, "127.0.0.1", () => console.log(`Forge läuft auf http://127.0.0.1:${port}${BASE}`));
