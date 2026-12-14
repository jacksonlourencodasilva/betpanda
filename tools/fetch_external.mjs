import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("bp-recovery/build/external");
const IN = path.join(OUT, "urls.json");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SKIP_HOSTS = new Set(["betpanda1.io", "www.betpanda1.io"]);
const MAX_FILES = 4000;

const urls = JSON.parse(fs.readFileSync(IN, "utf8"));
const queue = [];
const seen = new Set();
const saved = [];
const failed = [];
const manifest = [];

function safeName(u) {
  const url = new URL(u);
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith("/") || p === "") p += "index";
  let name = p.replace(/^\/+/, "").replace(/[<>:"|?*]/g, "_");
  if (url.search) {
    const q = url.search.slice(1).replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 50);
    name += "__" + q;
  }
  return path.join(OUT, url.host, name);
}

function push(u) {
  try {
    const url = new URL(u);
    if (!/^https?:$/.test(url.protocol)) return;
    if (SKIP_HOSTS.has(url.host)) return;
    const key = url.origin + url.pathname + url.search;
    if (seen.has(key)) return;
    seen.add(key);
    queue.push(key);
  } catch {}
}

for (const u of urls) push(u);

const TAIL = /\.(js|mjs|css|scss|sass|less|woff2?|ttf|otf|eot|png|jpe?g|gif|svg|webp|avif|ico|json|map)(\?|$)/i;
const rxCssUrl = /url\(\s*['"]?([^'")]+)/g;
const rxImport = /@import\s+(?:url\()?['"]?([^'")\s]+)/g;
const rxQuoted = /["'`]([^"'`\s]{2,400}?)["'`]/g;
const rxMap = /sourceMappingURL=([^\s*]+)/g;

async function parse(text, baseUrl) {
  const isCssUrl = baseUrl.pathname.endsWith(".css") || /text\/css/.test("");
  const refs = new Set();
  const scan = (re) => {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      const raw = m[1];
      if (!raw || raw.startsWith("data:") || raw.startsWith("blob:")) continue;
      if (TAIL.test(raw) || raw.includes("sourceMappingURL") || /^https?:\/\//.test(raw)) {
        try {
          refs.add(new URL(raw, baseUrl).href);
        } catch {}
      }
    }
  };
  scan(rxMap);
  scan(rxQuoted);
  if (isCssUrl) {
    scan(rxCssUrl);
    scan(rxImport);
  }
  return refs;
}

async function worker() {
  while (queue.length) {
    if (saved.length >= MAX_FILES) break;
    const url = queue.shift();
    if (!url) break;
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "*/*" } });
      const buf = Buffer.from(await res.arrayBuffer());
      if (!res.ok) {
        failed.push(url + " :: " + res.status);
        continue;
      }
      const dest = safeName(url);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
      saved.push(url);
      manifest.push({ url, file: path.relative(OUT, dest).replace(/\\/g, "/"), bytes: buf.length, type: res.headers.get("content-type") || "" });
      const ct = res.headers.get("content-type") || "";
      const isText = /javascript|ecmascript|json|css|xml|svg|text\/plain/.test(ct) || /\.(js|mjs|css|json|map|svg)(\?|$)/i.test(new URL(url).pathname);
      if (isText && buf.length < 8_000_000) {
        const text = buf.toString("utf8");
        for (const r of await parse(text, new URL(url))) push(r);
        if (/\.(js|mjs|css)(\?|$)/i.test(new URL(url).pathname)) {
          push(url.split("?")[0].replace(/#.*$/, "") + ".map");
        }
      }
    } catch (e) {
      failed.push(url + " :: " + e.message);
    }
  }
}

await Promise.all(Array.from({ length: 8 }, worker));

const byHost = {};
for (const s of saved) {
  const h = new URL(s).host;
  byHost[h] = (byHost[h] || 0) + 1;
}
fs.writeFileSync(path.join(OUT, "manifest-external.json"), JSON.stringify({ total: saved.length, failed, byHost, manifest }, null, 2));
console.log("SAVED", saved.length);
console.log("FAILED", failed.length);
console.log("BY HOST", JSON.stringify(byHost, null, 2));
console.log("FAIL SAMPLE");
for (const f of failed.slice(0, 30)) console.log(" ", f);
