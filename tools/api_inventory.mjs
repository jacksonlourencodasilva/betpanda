import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "app/src");
const OUT = path.join(ROOT, "build/api-inventory.json");

function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = walk(SRC);
const calls = [];
const raw = [];
const rx = /request\(\s*\{\s*method:\s*"([A-Z]+)",\s*url:\s*uriEncoding`([^`]+)`([\s\S]{0,400}?)\}\s*\)/g;
const rxAny = /(?:url|path|endpoint)\s*:\s*uriEncoding`([^`]+)`/g;

for (const f of files) {
  const rel = path.relative(SRC, f).replace(/\\/g, "/");
  const t = fs.readFileSync(f, "utf8");
  let m;
  rx.lastIndex = 0;
  while ((m = rx.exec(t))) {
    const before = t.slice(Math.max(0, m.index - 400), m.index);
    const nameMatch = [...before.matchAll(/(?:public\s+|async\s+|private\s+|protected\s+)*([A-Za-z0-9_]+)\s*\([^()]*\)\s*:\s*[^{]*\{\s*$/gm)].pop();
    const extra = m[3] || "";
    calls.push({
      file: rel,
      method: m[1],
      url: m[2],
      fn: nameMatch ? nameMatch[1] : null,
      query: /params/.test(extra) ? (extra.match(/params[^,}]*/)?.[0] || "").slice(0, 200) : "",
      body: /(data|body|entity)\s*:/.test(extra) ? (extra.match(/(data|body|entity)\s*[^,}]*/)?.[0] || "").slice(0, 120) : "",
    });
  }
  const lines = t.split(/\r?\n/);
  lines.forEach((line, i) => {
    const s = /["'`](\/?(?:rest|strapi|cms|translations|user|api)\/[^"'`]*)/.exec(line);
    if (s) raw.push({ file: rel, line: i + 1, path: s[1] });
  });
}

const uniq = new Map();
for (const c of calls) uniq.set(c.method + " " + c.url + " " + c.fn, c);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ count: uniq.size, calls: [...uniq.values()] }, null, 2));
console.log("PROTOCOL CALLS", uniq.size);
for (const c of [...uniq.values()].sort((a, b) => a.url.localeCompare(b.url))) {
  console.log(c.method.padEnd(6), c.url, "|", c.fn || "-", "|", c.file);
}
console.log("\nRAW PATHS", raw.length);
