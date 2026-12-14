import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "build", "external");
const CAP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "build", "capture");
const PORT = 8787;

function safeJoin(rel) {
  const clean = String(rel || "").replace(/^\/+/, "").replace(/\.\./g, "_");
  return path.join(ROOT, clean);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }

  // append NDJSON from the page capture hook
  if (req.method === "POST" && url.pathname === "/cap") {
    const file = url.searchParams.get("f") || "log";
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8").trim();
        if (!raw) {
          res.writeHead(200);
          res.end("empty");
          return;
        }
        fs.mkdirSync(CAP_DIR, { recursive: true });
        fs.appendFileSync(path.join(CAP_DIR, file.replace(/[^\w.-]/g, "_") + ".ndjson"), raw + "\n");
        res.writeHead(200, { "content-type": "text/plain" });
        res.end("ok " + raw.length);
      } catch (e) {
        console.error("ERR", e.message);
        res.writeHead(500, { "content-type": "text/plain" });
        res.end("error: " + e.message);
      }
    });
    return;
  }

  if (req.method === "POST" && (url.pathname === "/save" || url.pathname === "/saveb64")) {
    const rel = url.searchParams.get("p");
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks);
        const data = url.pathname === "/saveb64"
          ? Buffer.from(raw.toString("utf8"), "base64")
          : raw;
        const dest = safeJoin(rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, data);
        console.log("SAVED", rel, data.length);
        res.writeHead(200, { "content-type": "text/plain" });
        res.end("saved " + data.length);
      } catch (e) {
        console.error("ERR", e.message);
        res.writeHead(500, { "content-type": "text/plain" });
        res.end("error: " + e.message);
      }
    });
    return;
  }

  // serve files from build/external (used to inject capture.js)
  if (req.method === "GET") {
    const dest = safeJoin(decodeURIComponent(url.pathname));
    if (fs.existsSync(dest) && fs.statSync(dest).isFile()) {
      const ext = path.extname(dest);
      const types = { ".js": "text/javascript", ".json": "application/json", ".css": "text/css" };
      res.writeHead(200, { "content-type": types[ext] || "application/octet-stream" });
      res.end(fs.readFileSync(dest));
      return;
    }
  }

  res.writeHead(404);
  res.end("no");
});

server.listen(PORT, "127.0.0.1", () => console.log("listening on", PORT, "root", ROOT, "cap", CAP_DIR));
