#!/usr/bin/env node
// Empacota o editor de vídeo (src/editor/main.tsx) em out/editor/ com esbuild. Uso: node scripts/editor-build.mjs [--if-stale]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "out", "editor");

const newest = (dir) => {
  let m = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "generated") m = Math.max(m, newest(p)); }
    else m = Math.max(m, fs.statSync(p).mtimeMs);
  }
  return m;
};

if (process.argv.includes("--if-stale")) {
  try {
    const built = fs.statSync(path.join(OUT, "app.js")).mtimeMs;
    if (built > newest(path.join(ROOT, "src")) && built > fs.statSync(path.join(ROOT, "package.json")).mtimeMs) { console.log("editor: bundle em dia"); process.exit(0); }
  } catch {}
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
await esbuild.build({
  entryPoints: [path.join(ROOT, "src/editor/main.tsx")],
  bundle: true, outdir: OUT, entryNames: "app", assetNames: "assets/[name]-[hash]",
  format: "iife", jsx: "automatic", minify: true, target: "chrome120", logLevel: "warning",
  loader: { ".woff2": "file", ".woff": "file", ".ttf": "file" },
  define: { "process.env.NODE_ENV": '"production"' },
});
fs.writeFileSync(path.join(OUT, "index.html"), `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Editor · Lowpoly Studio</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="app.css">
<script>window.process={env:{NODE_ENV:"production"}};window.remotion_staticBase="/public";</script>
</head><body><div id="root"></div><script src="app.js"></script></body></html>
`);
console.log("editor: bundle gerado em out/editor");
