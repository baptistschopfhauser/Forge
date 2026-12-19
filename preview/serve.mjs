import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const port = Number(process.env.FORGE_PORT ?? 4175);
const page = await readFile(new URL("./index.html", import.meta.url));
createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  if (new URL(request.url, "http://localhost").pathname !== "/") {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": page.length,
    "Cache-Control": "no-store",
  });
  response.end(request.method === "HEAD" ? undefined : page);
}).listen(port, "127.0.0.1", () => console.log(`Forge läuft auf http://127.0.0.1:${port}/`));
