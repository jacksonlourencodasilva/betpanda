import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve("bp-recovery/app/src");
const exts = [".scss", ".css", ".sass", ".less"];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(SRC).filter((f) => /\.(tsx?|jsx?)$/.test(f));
const rx = /import\s+["']([^"']+\.(?:scss|css|sass|less))["']/g;
const created = [];
const seen = new Set();

for (const f of files) {
  const txt = fs.readFileSync(f, "utf8");
  let m;
  while ((m = rx.exec(txt))) {
    const spec = m[1];
    if (!spec.startsWith(".")) continue; // package css stays as is
    const target = path.resolve(path.dirname(f), spec);
    if (seen.has(target)) continue;
    seen.add(target);
    if (fs.existsSync(target)) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, "/* placeholder: style source was not in the source maps */\n");
    created.push(path.relative(SRC, target).replace(/\\/g, "/"));
  }
}

console.log("STYLE STUBS CREATED", created.length);
