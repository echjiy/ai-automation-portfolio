// Tiny static file server for local preview (no dependencies). In production, host the
// folder on any static host such as Vercel, Netlify or GitHub Pages — this file isn't needed there.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const PORT = Number(process.env.PORT) || 3004;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon" };

createServer(async (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const safe = normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const file = join(process.cwd(), safe === "/" || safe === "\\" ? "index.html" : safe);
  if (!file.startsWith(process.cwd()) || file.endsWith("server.js")) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
}).listen(PORT, () => console.log(`Café website at http://localhost:${PORT}`));
