// Local preview without the Vercel CLI (Node 18+):
//   $env:GITHUB_REPO = "dein-name/redline-website"; node dev/server.mjs   → http://127.0.0.1:3000
// On Vercel the repository is detected automatically; locally it has to be given via GITHUB_REPO.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT || 3000);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
// same as vercel.json (rewrites + cleanUrls)
const REWRITES = { "/download/latest": "/latest.html", "/download/chatbot/latest": "/latest.html", "/download": "/", "/chatbot": "/chatbot.html", "/admin": "/admin.html" };

createServer(async (req, res) => {
  const path = REWRITES[new URL(req.url, "http://localhost").pathname] || new URL(req.url, "http://localhost").pathname;
  try {
    if (/^\/api\/[\w-]+$/.test(path)) {
      const mod = await import(pathToFileURL(join(ROOT, path + ".js")).href);
      return await mod.default(req, res);
    }
    const file = normalize(join(ROOT, path === "/" ? "index.html" : path));
    if (!file.startsWith(ROOT) || file.startsWith(join(ROOT, "api"))) throw new Error("forbidden");
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    if (!res.headersSent) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
    }
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Redline download site: http://127.0.0.1:${PORT}`));
