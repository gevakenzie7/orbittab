// Tiny static server for the OrbitTab web UI. No dependencies.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const root = new URL("../public/", import.meta.url).pathname;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const port = process.env.PORT ?? 4173;

createServer(async (req, res) => {
  const path = req.url === "/" ? "index.html" : req.url.slice(1);
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(port, () => console.log(`OrbitTab UI at http://localhost:${port}`));
