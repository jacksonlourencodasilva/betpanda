import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("bp-recovery/build/external");
function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const files = walk(OUT).filter((f) => !f.endsWith(".json"));
const css = files.filter((f) => f.endsWith(".css"));
console.log("CSS FILES", css.length);
for (const f of css) console.log(" ", fs.statSync(f).size, path.relative(OUT, f).replace(/\\/g, "/"));

const maps = files.filter((f) => f.endsWith(".map"));
console.log("MAP FILES", maps.length);
for (const m of maps) {
  try {
    const j = JSON.parse(fs.readFileSync(m, "utf8"));
    const srcs = j.sources || [];
    const real = srcs.filter((s) => /\.(scss|sass|css|less)$/i.test(s));
    console.log(" ", path.relative(OUT, m).replace(/\\/g, "/"), "sources:", srcs.length, "content:", (j.sourcesContent || []).filter(Boolean).length, "styleSources:", real.length);
    for (const s of real.slice(0, 8)) console.log("     -", s);
  } catch (e) {
    console.log("  BAD", m, e.message);
  }
}
