import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const port = Number(process.env.FORGE_PORT ?? 4175);
const site = fileURLToPath(new URL("./site", import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".webmanifest": "application/manifest+json", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".wasm": "application/wasm" };
createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") return response.writeHead(405, { Allow: "GET, HEAD" }).end();
  const { pathname } = new URL(request.url, "http://localhost");
  const file = normalize(join(site, pathname.endsWith("/") ? `${pathname}index.html` : pathname));
  const type = types[extname(file)];
  const body = file.startsWith(site + sep) && type ? await readFile(file).catch(() => undefined) : undefined;
  if (!body) return response.writeHead(404).end();
  // Packs text the way GitHub Pages does, so loading times compare.
  const pack = /text|json|svg/.test(type) && /gzip/.test(request.headers["accept-encoding"] ?? "");
  const bytes = pack ? gzipSync(body) : body;
  response.writeHead(200, { "Content-Type": type, "Content-Length": bytes.length, "Cache-Control": "no-store", ...(pack ? { "Content-Encoding": "gzip" } : {}) });
  response.end(request.method === "HEAD" ? undefined : bytes);
}).listen(port, "127.0.0.1", () => console.log(`Forge läuft auf http://127.0.0.1:${port}/`));
