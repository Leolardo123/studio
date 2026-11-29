#!/usr/bin/env node
// Driver de render de motores próprios (<engine>/<slug>/web, three.js) no Chromium do Remotion. Um driver, um motor por chamada; nada compartilhado entre motores.
//   node scripts/engine_render.mjs <engine> <slug> frames "0-591" --out <dir> [--q 0.95]   (imprime "Rendered N/T, time remaining: ..." como o Remotion)
//   node scripts/engine_render.mjs <engine> <slug> list "5,40,90" --out <dir>
//   node scripts/engine_render.mjs <engine> <slug> shots --out <dir> [--only S1,S2]        (um still por shot de story.js, para o storyboard)
// Modo GL: REMOTION_GL > out/gl.json > "angle". Concorrência: REMOTION_CONCURRENCY.
process.emitWarning = () => {};
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { openBrowser } from "@remotion/renderer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [engine, slug, mode = "frames", spec = ""] = process.argv.slice(2);
const opt = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
if (!engine || !slug || !/^[a-z0-9-]+$/.test(engine)) { console.error("Uso: node scripts/engine_render.mjs <engine> <slug> frames|list|shots [spec] --out <dir>"); process.exit(1); }
const web = path.join(ROOT, engine, slug, "web");
if (!fs.existsSync(path.join(web, "story.js"))) { console.error(`Sem ${web}/story.js: rode python scripts/engine_new.py ${engine} ${slug}`); process.exit(1); }
const out = path.resolve(opt("out", path.join(ROOT, "out", slug, "frames")));
const quality = +opt("q", "0.95");
const gl = process.env.REMOTION_GL || (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return "angle"; } })();
const conc = Math.max(1, +(process.env.REMOTION_CONCURRENCY || 1));
fs.mkdirSync(out, { recursive: true });
const name = (f) => path.join(out, `f${String(f).padStart(5, "0")}.jpg`);

let frames = [], names = null;
if (mode === "shots") {
  const st = await import(pathToFileURL(path.join(web, "story.js")).href + "?t=" + Date.now());
  const idx = st.SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, frame: Math.min(s.b, s.a + Math.floor((s.b - s.a) * (s.key ?? 0.55))) }));
  const only = opt("only", "") ? new Set(opt("only", "").split(",")) : null;
  const sel = idx.filter((s) => !only || only.has(s.id));
  frames = sel.map((s) => s.frame); names = Object.fromEntries(sel.map((s) => [s.frame, path.join(out, `${s.id}.jpg`)]));
  fs.writeFileSync(path.join(out, "index.json"), JSON.stringify({ fps: st.FPS || 30, total: st.TOTAL, shots: idx }, null, 1));
} else for (const part of spec.split(",")) {
  if (part.includes("-")) { const [a, b] = part.split("-").map(Number); for (let f = a; f <= b; f++) frames.push(f); } else if (part) frames.push(+part);
}
if (process.env.RESUME && !names) frames = frames.filter((f) => !fs.existsSync(name(f)));
if (!frames.length) { console.log("Rendered 0/0"); process.exit(0); }

const srv = http.createServer((q, s) => {
  const p = path.join(web, decodeURIComponent(q.url.split("?")[0]));
  if (!p.startsWith(web) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": p.endsWith(".js") ? "text/javascript" : p.endsWith(".html") ? "text/html" : "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise((r) => srv.on("listening", r));
const url = `http://127.0.0.1:${srv.address().port}/index.html${process.env.NOCAP ? "?nocap=1" : ""}`;

const browser = await openBrowser("chrome", { browserExecutable: null, chromiumOptions: { gl }, forceDeviceScaleFactor: 1, viewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, indent: false, logLevel: "error" });
const pages = [];
for (let i = 0; i < Math.min(conc, frames.length); i++) {
  const pg = await browser.newPage({ context: { getOriginalPosition: async () => null }, logLevel: "error", indent: false, pageIndex: i });
  pg.on("console", (m) => { const t = String(typeof m?.text === "function" ? m.text() : m?.text ?? m); if (/error|ERR/i.test(t)) console.log("PAGE", t); });
  pg.on("pageerror", (e) => console.log("ERR", e.message || e));
  await pg.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await pg.goto({ url, timeout: 120000 });
  for (let t = 0; t < 1800 && !(await pg.evaluate(() => !!(window.ready || window.err))); t++) await new Promise((r) => setTimeout(r, 100));
  if (await pg.evaluate(() => window.err)) { console.error("Erro na página do motor:", await pg.evaluate(() => window.err)); process.exit(2); }
  pages.push(pg);
}
const total = frames.length, t0 = Date.now();
let done = 0, next = 0, lastLog = 0;
await Promise.all(pages.map(async (pg) => {
  while (next < frames.length) {
    const f = frames[next++];
    const d = await pg.evaluate((f, q) => { window.renderFrame(f); return document.getElementById("c").toDataURL("image/jpeg", q); }, f, quality);
    fs.writeFileSync(names ? names[f] : name(f), Buffer.from(d.split(",")[1], "base64"));
    done++;
    if (Date.now() - lastLog > 700 || done === total) {
      lastLog = Date.now();
      const rem = Math.round(((Date.now() - t0) / done) * (total - done) / 1000);
      console.log(`Rendered ${done}/${total}, time remaining: ${Math.floor(rem / 60)}m${String(rem % 60).padStart(2, "0")}s`);
    }
  }
}));
console.log(`done ${total} frames, ${((Date.now() - t0) / total / 1000).toFixed(2)} s/frame (gl=${gl}, páginas=${pages.length})`);
await browser.close(() => {}, console, false).catch(() => {});
srv.close();
process.exit(0);
