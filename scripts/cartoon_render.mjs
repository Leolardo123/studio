#!/usr/bin/env node
// Renderiza quadros do motor de cartoon (cartoon/<slug>/web, three.js) no Chromium do Remotion (mesmo modo --gl do gpu.py).
//   node scripts/cartoon_render.mjs <slug> frames "0-591" --out <dir> [--q 0.95] [--scale 1]   (imprime "Rendered N/T, time remaining: ..." como o Remotion)
//   node scripts/cartoon_render.mjs <slug> list "5,40,90" --out <dir>
//   node scripts/cartoon_render.mjs <slug> shots --out <dir> [--only id1,id2]   (um still por shot de story.js + index.json, para o storyboard)
//   node scripts/cartoon_render.mjs <slug> delta --out <framesdir> [--scenes id1,id2] [--full]   (compara 5 quadros por cena com manifest.json e imprime PLAN {dirty,ranges,frames}; só renderiza o que mudou)
// Concorrência: REMOTION_CONCURRENCY (páginas em paralelo, padrão 1). Modo GL: REMOTION_GL > out/gl.json > "angle".
process.emitWarning = () => {};
import fs from "node:fs";
import crypto from "node:crypto";
import http from "node:http";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { openBrowser } from "@remotion/renderer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [slug, mode = "frames", spec = ""] = process.argv.slice(2);
const opt = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
if (!slug) { console.error("Uso: node scripts/cartoon_render.mjs <slug> frames|list|shots [spec] --out <dir>"); process.exit(1); }
const web = path.join(ROOT, fs.existsSync(path.join(ROOT, "retro", slug, "web")) ? "retro" : "cartoon", slug, "web");
if (!fs.existsSync(path.join(web, "story.js"))) { console.error(`Sem ${web}/story.js: rode python scripts/cartoon_new.py ${slug}`); process.exit(1); }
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
  const unknown = [...(only || [])].filter((id) => !idx.some((s) => s.id === id));
  if (unknown.length) { console.error(`Cena(s) inexistente(s): ${unknown.join(", ")}. Existentes: ${idx.map((s) => s.id).join(", ")}`); process.exit(1); }
  const sel = idx.filter((s) => !only || only.has(s.id));
  frames = sel.map((s) => s.frame); names = Object.fromEntries(sel.map((s) => [s.frame, path.join(out, `${s.id}.jpg`)]));
  fs.writeFileSync(path.join(out, "index.json"), JSON.stringify({ fps: st.FPS || 30, total: st.TOTAL, shots: idx }, null, 1));
} else if (mode === "delta") {
  const st = await import(pathToFileURL(path.join(web, "story.js")).href + "?t=" + Date.now());
  const forced = new Set((opt("scenes", "") || "").split(",").filter(Boolean));
  const man = (() => { try { return JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8")); } catch { return { scenes: {} }; } })();
  const hint = (() => { try { return new Set(JSON.parse(fs.readFileSync(path.join(web, "..", "work", "dirty.json"), "utf8"))); } catch { return new Set(); } })();
  const sc = st.SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, samples: [0, 1, 2, 3, 4].map((k) => s.a + Math.round(((s.b - s.a) * k) / 4)) }));
  for (const f of fs.readdirSync(out)) { const m = f.match(/^f(\d+)\.jpg$/); if (m && +m[1] >= st.TOTAL) fs.rmSync(path.join(out, f)); }  // sobras de um vídeo mais longo
  const all = [...new Set(sc.flatMap((s) => s.samples))];
  var deltaScenes = sc, deltaMan = man, deltaForced = forced, deltaHint = hint, deltaFull = process.argv.includes("--full"), deltaTotal = st.TOTAL;
  frames = all; var fpMode = true;
} else {
  for (const part of spec.split(",")) {
    if (part.includes("-")) { const [a, b] = part.split("-").map(Number); for (let f = a; f <= b; f++) frames.push(f); } else if (part) frames.push(+part);
  }
}
if (process.env.RESUME && !names && !fpMode) frames = frames.filter((f) => !fs.existsSync(name(f)));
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
const fp = {};
let done = 0, next = 0, lastLog = 0;
await Promise.all(pages.map(async (pg) => {
  while (next < frames.length) {
    const f = frames[next++];
    const d = await pg.evaluate((f, q) => { window.renderFrame(f); return document.getElementById("c").toDataURL("image/jpeg", q); }, f, fpMode ? 0.5 : quality);
    const buf = Buffer.from(d.split(",")[1], "base64");
    if (fpMode) fp[f] = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 16);
    else fs.writeFileSync(names ? names[f] : name(f), buf);
    done++;
    if (Date.now() - lastLog > 700 || done === total) {
      lastLog = Date.now();
      const rem = Math.round(((Date.now() - t0) / done) * (total - done) / 1000);
      console.log(`Rendered ${done}/${total}, time remaining: ${Math.floor(rem / 60)}m${String(rem % 60).padStart(2, "0")}s`);
    }
  }
}));
if (fpMode) {  // decide quais cenas mudaram e grava manifest.next.json (o master.py o promove após o render)
  const next = { total: deltaTotal, scenes: {} }, dirty = [];
  for (const s of deltaScenes) {
    const prints = s.samples.map((f) => fp[f]), old = deltaMan.scenes?.[s.id];
    next.scenes[s.id] = { a: s.a, b: s.b, fp: prints };
    let missing = false;
    for (let f = s.a; f <= s.b && !missing; f++) if (!fs.existsSync(name(f))) missing = true;
    const why = deltaFull ? "completo" : deltaForced.has(s.id) ? "pedido" : deltaHint.has(s.id) ? "corrigida" : !old ? "nova" : old.a !== s.a || old.b !== s.b ? "tempo" : missing ? "quadros ausentes" : old.fp.join() !== prints.join() ? "mudou" : "";
    if (why) dirty.push({ id: s.id, a: s.a, b: s.b, why });
  }
  fs.writeFileSync(path.join(out, "manifest.next.json"), JSON.stringify(next));
  console.log("PLAN " + JSON.stringify({ dirty: dirty.map((d) => d.id), why: Object.fromEntries(dirty.map((d) => [d.id, d.why])), ranges: dirty.map((d) => `${d.a}-${d.b}`).join(","), frames: dirty.reduce((n, d) => n + d.b - d.a + 1, 0), total: deltaTotal }));
}
console.log(`done ${total} frames, ${((Date.now() - t0) / total / 1000).toFixed(2)} s/frame (gl=${gl}, páginas=${pages.length})`);
await browser.close(() => {}, console, false).catch(() => {});
srv.close();
process.exit(0);
