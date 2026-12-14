import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("bp-recovery/site");

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(ROOT);
const byExt = {};
for (const f of files) {
  const ext = path.extname(f).toLowerCase() || "(none)";
  byExt[ext] = (byExt[ext] || 0) + 1;
}
console.log("TOTAL", files.length);
console.log("BY EXT", JSON.stringify(byExt, null, 0));

const maps = files.filter((f) => f.endsWith(".map"));
let totalSources = 0;
const allSources = [];
const noContent = [];
for (const m of maps) {
  try {
    const j = JSON.parse(fs.readFileSync(m, "utf8"));
    const srcs = j.sources || [];
    totalSources += srcs.length;
    for (const s of srcs) allSources.push(s);
    const missing = srcs.filter((_, i) => !(j.sourcesContent && j.sourcesContent[i]));
    if (missing.length) noContent.push({ map: path.basename(m), missing: missing.length, of: srcs.length });
  } catch (e) {
    console.log("BAD MAP", path.basename(m), e.message);
  }
}
console.log("MAPS", maps.length, "SOURCES", totalSources);
console.log("MAPS WITH EMPTY CONTENT", noContent.length);
console.log(JSON.stringify(noContent.slice(0, 10), null, 2));
console.log("SAMPLE SOURCES");
for (const s of allSources.slice(0, 60)) console.log("  ", s);
