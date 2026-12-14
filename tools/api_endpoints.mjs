import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "app/src/http/protocol.ts");
const OUT = path.join(ROOT, "build/endpoints.json");
const t = fs.readFileSync(SRC, "utf8");

const rx = /\/\*\*\s*\r?\n\s*\*\s*HTTP\s+([A-Z]+)\s+(\/\S+)\s*\r?\n\s*\*\s*Java method:\s*(\S+)\s*\r?\n\s*\*\/\s*\r?\n\s*([A-Za-z0-9_$]+)\(([\s\S]*?)\)\s*:\s*RestResponse<([\s\S]*?)>\s*\{\s*\r?\n\s*return/g;

const rows = [];
let m;
while ((m = rx.exec(t))) {
  const params = m[5].replace(/\s+/g, " ").trim();
  const q = /queryParams\?:\s*\{([\s\S]*?)\}\s*\)?$/.exec(params);
  const ctrlFull = m[3];
  const parts = ctrlFull.split(".");
  const javaMethod = parts.pop();
  const controller = parts.pop();
  rows.push({
    http: m[1],
    path: m[2],
    controller,
    javaMethod,
    javaClass: ctrlFull,
    fn: m[4],
    params,
    query: q ? q[1].replace(/\s+/g, " ").trim() : "",
    returns: m[6].replace(/\s+/g, " ").trim(),
  });
}
fs.writeFileSync(OUT, JSON.stringify(rows, null, 2));
console.log("ENDPOINTS", rows.length);
const groups = {};
for (const r of rows) (groups[r.controller] ||= []).push(r);
for (const [c, list] of Object.entries(groups)) {
  console.log("\n##", c, "(" + list.length + ")");
  for (const r of list) console.log(r.http.padEnd(5), r.path.replace(/\$\{(\w+)\}/g, ":$1"), "->", r.returns.slice(0, 70));
}
