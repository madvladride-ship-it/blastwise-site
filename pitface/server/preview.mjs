import http from "node:http";
import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 8000);
const mime = {
  ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8",
  ".js":"text/javascript; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg",
  ".mp4":"video/mp4", ".woff2":"font/woff2", ".txt":"text/plain; charset=utf-8"
};

http.createServer(async (req, res) => {
  const fail = code => { res.writeHead(code); res.end(); };
  if (!["GET", "HEAD"].includes(req.method)) return fail(405);
  let name;
  try { name = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
  catch { return fail(400); }
  if (name === "/") name = "/index.html";
  if (name !== "/index.html" && !/^\/(assets|css|js)\/[a-zA-Z0-9_./-]+$/.test(name)) return fail(404);
  try {
    const file = await fs.realpath(path.join(root, name));
    if (!file.startsWith(root + path.sep)) return fail(404);
    const stat = await fs.stat(file);
    if (!stat.isFile() || !mime[path.extname(file)]) return fail(404);
    res.writeHead(200, {
      "Content-Type": mime[path.extname(file)], "Content-Length": stat.size,
      "Cache-Control":"no-cache", "X-Content-Type-Options":"nosniff"
    });
    if (req.method === "HEAD") return res.end();
    createReadStream(file).on("error", () => res.destroy()).pipe(res);
  } catch { if (!res.headersSent) fail(404); else res.destroy(); }
}).listen(port, "127.0.0.1", () => {
  console.log("PitFace preview http://127.0.0.1:" + port + "/");
});
