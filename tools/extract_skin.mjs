import fs from "node:fs";
import path from "node:path";

const EXT = path.resolve("bp-recovery/build/external");
const APP = path.resolve("bp-recovery/app");
const mapFile = path.join(EXT, "nano-skins.s3.eu-west-1.amazonaws.com/betpanda/betpanda-v3.css.map");
const j = JSON.parse(fs.readFileSync(mapFile, "utf8"));

let n = 0;
const outDir = path.join(APP, "src/styles/skin");
for (let i = 0; i < (j.sources || []).length; i++) {
  const code = j.sourcesContent?.[i];
  if (typeof code !== "string") continue;
  let rel = String(j.sources[i]).replace(/^webpack:\/\/[^/]*\//, "").replace(/^\.\//, "");
  rel = rel.split("/").filter((p) => p && p !== ".." && p !== ".").join("/");
  if (!rel.endsWith(".scss") && !rel.endsWith(".css")) rel += ".scss";
  const dest = path.join(outDir, path.basename(rel));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, code);
  console.log("SKIN SOURCE", path.relative(APP, dest).replace(/\\/g, "/"), code.length);
  n++;
}

// Inline <style> blocks captured from the live page.
const inlineFile = path.join(EXT, "inline-styles.json");
if (fs.existsSync(inlineFile)) {
  const blocks = JSON.parse(fs.readFileSync(inlineFile, "utf8"));
  const css = blocks.map((b, i) => `/* inline style block ${i + 1} */\n${b}`).join("\n\n");
  const dest = path.join(APP, "public/styles/inline-styles.css");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, css);
  console.log("INLINE CSS", blocks.length, "blocks,", css.length, "bytes");
}
console.log("SKIN FILES", n);
