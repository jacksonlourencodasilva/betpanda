import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("bp-recovery/restored");
const SRC = path.join(ROOT, "src");
const exts = [".ts", ".tsx", ".js", ".jsx", ".json", ".d.ts", "/index.ts", "/index.tsx", "/index.js"];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const exists = (base) => exts.some((x) => fs.existsSync(base + x)) || fs.existsSync(base);

const files = walk(ROOT);
const code = files.filter((f) => /\.(tsx?|jsx?)$/.test(f));
const missing = new Map();
const relRe = /(?:from\s+|require\(\s*)["']([^"']+)["']/g;

for (const f of code) {
  const txt = fs.readFileSync(f, "utf8");
  let m;
  while ((m = relRe.exec(txt))) {
    const spec = m[1];
    let base;
    if (spec.startsWith(".")) base = path.resolve(path.dirname(f), spec);
    else if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
    else if (spec.startsWith("@utils/")) base = path.join(SRC, "utils", spec.slice(7));
    else continue;
    if (!exists(base)) {
      const key = path.relative(ROOT, base).replace(/\\/g, "/");
      missing.set(key, (missing.get(key) || 0) + 1);
    }
  }
}

console.log("CODE FILES", code.length);
console.log("MISSING TARGETS", missing.size);
const list = [...missing.entries()].sort((a, b) => b[1] - a[1]);
for (const [k, n] of list.slice(0, 80)) console.log(n, k);
