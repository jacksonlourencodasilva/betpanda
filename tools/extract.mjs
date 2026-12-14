import fs from "node:fs";
import path from "node:path";

const SITE = path.resolve("bp-recovery/site");
const OUT = path.resolve("bp-recovery/restored");

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function norm(src) {
  let s = String(src).split("?")[0].split("#")[0].replace(/\\/g, "/");
  s = s.replace(/^webpack:\/\/[^/]*\//, "");
  const parts = s.split("/").filter((p) => p && p !== "." && p !== "..");
  if (!parts.length) return null;
  // keep known roots, prefix unknown with src/
  if (parts[0] === "src" || parts[0] === "node_modules") return parts.join("/");
  return parts.join("/");
}

const files = walk(SITE);
const maps = files.filter((f) => f.endsWith(".map"));
const written = new Map(); // rel -> {bytes, from}
const conflicts = [];
const manifest = [];

for (const m of maps) {
  let j;
  try {
    j = JSON.parse(fs.readFileSync(m, "utf8"));
  } catch {
    continue;
  }
  const srcs = j.sources || [];
  const content = j.sourcesContent || [];
  let count = 0;
  for (let i = 0; i < srcs.length; i++) {
    const code = content[i];
    if (typeof code !== "string") continue;
    const rel = norm(srcs[i]);
    if (!rel) continue;
    const prev = written.get(rel);
    if (prev) {
      if (prev.bytes !== code.length) conflicts.push(rel);
      if (code.length > prev.bytes) {
        fs.writeFileSync(path.join(OUT, rel), code);
        written.set(rel, { bytes: code.length, from: path.basename(m) });
      }
      count++;
      continue;
    }
    const dest = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, code);
    written.set(rel, { bytes: code.length, from: path.basename(m) });
    count++;
  }
  manifest.push({ map: path.relative(SITE, m).replace(/\\/g, "/"), sources: srcs.length, written: count });
}

const byTop = {};
for (const [rel, info] of written) {
  const top = rel.startsWith("node_modules/") ? "node_modules/" + rel.split("/")[1] : rel.split("/")[0];
  byTop[top] = byTop[top] || { files: 0, bytes: 0 };
  byTop[top].files++;
  byTop[top].bytes += info.bytes;
}

console.log("FILES WRITTEN", written.size);
console.log("CONFLICTS", conflicts.length, conflicts.slice(0, 10));
console.log("BY TOP DIR", JSON.stringify(byTop, null, 2));
fs.writeFileSync(path.resolve("bp-recovery/manifest.json"), JSON.stringify({ generated: new Date().toISOString(), maps: manifest, topDirs: byTop }, null, 2));
