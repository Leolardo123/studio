#!/usr/bin/env node
// Foto (800x600) de cada modelo da bible retro: bible/previews/retro-<kind>-<id>.jpg (a aba Assets mostra).
//   node scripts/retro_preview.mjs [--force] [characters/id props/id scenarios/id ...]
// Só refaz o que falta ou o que mudou depois da foto. Imprime "preview total N" / "preview ok <id>" como o preview.mjs (o app lê isso).
process.emitWarning = () => {};
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openBrowser } from "@remotion/renderer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIRS = { characters: "retro-characters", props: "retro-props", scenarios: "retro-scenarios" };
const OUT = path.join(ROOT, "bible", "previews");
const force = process.argv.includes("--force"), only = process.argv.slice(2).filter((a) => a.includes("/"));
const gl = process.env.REMOTION_GL || (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return "angle"; } })();

spawnSync(process.execPath, [path.join(ROOT, "scripts/retro_bible.mjs"), "builtins"], { stdio: "ignore" });   // props/cenários do kit sempre cadastrados
const jobs = [];
for (const [kind, dir] of Object.entries(DIRS)) {
  const d = path.join(ROOT, "bible", dir); let files = []; try { files = fs.readdirSync(d).filter((f) => f.endsWith(".json") && !f.startsWith("_")); } catch {}
  for (const f of files) {
    const id = path.basename(f, ".json"), src = path.join(d, f), out = path.join(OUT, `${dir}-${id}.jpg`);
    const wanted = only.length ? only.includes(`${kind}/${id}`) : force || !fs.existsSync(out) || fs.statSync(src).mtimeMs > fs.statSync(out).mtimeMs;
    if (wanted) jobs.push({ kind, id, out });
  }
}
// --build-only <dir>: só monta a página (a janela de prévia do app usa para girar os modelos ao vivo) e sai
const bo = process.argv.indexOf("--build-only"), buildOnly = bo > 0 ? path.resolve(process.argv[bo + 1] || path.join(ROOT, "out", ".retro-viewer", "web")) : "";
if (!buildOnly) console.log(`preview total ${jobs.length}`);
if (!buildOnly && !jobs.length) process.exit(0);
if (!buildOnly) fs.mkdirSync(OUT, { recursive: true });

// projeto temporário só para a página de foto: motor do kit + bible completa + um story.js mínimo
const tmp = buildOnly || path.join(ROOT, "out", ".retro-preview", "web");
fs.rmSync(buildOnly || path.join(ROOT, "out", ".retro-preview"), { recursive: true, force: true }); fs.mkdirSync(path.join(tmp, "lib"), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, "retro/kit/engine"))) fs.copyFileSync(path.join(ROOT, "retro/kit/engine", f), path.join(tmp, f));
fs.copyFileSync(path.join(ROOT, "retro/kit/vendor/three.module.js"), path.join(tmp, "lib/three.module.js"));
fs.writeFileSync(path.join(tmp, "story.js"), `export const FPS=30, TOTAL=30, PIX=3; export const SHOTS=[{id:'p',a:0,b:29,env:'meadow'}]; export const camAt=()=>({pos:[0,2,8],look:[0,1,0],fov:40}); export const actorsAt=()=>[]; export const CHARS={};`);
spawnSync(process.execPath, [path.join(ROOT, "scripts/retro_bible.mjs"), "build"], { stdio: "ignore" });
const bj = spawnSync(process.execPath, ["-e", `import('${path.join(ROOT, "scripts/retro_bible.mjs").replace(/\\/g, "/")}').then(m=>m.writeBibleJs(${JSON.stringify(tmp)}))`], { stdio: "inherit" });
if (bj.status) process.exit(1);
if (buildOnly) { console.log("retro viewer ok " + tmp); process.exit(0); }

const srv = http.createServer((q, s) => {
  const p = path.join(tmp, decodeURIComponent(q.url.split("?")[0]));
  if (!p.startsWith(tmp) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": p.endsWith(".js") ? "text/javascript" : p.endsWith(".html") ? "text/html" : "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise((r) => srv.on("listening", r));
const browser = await openBrowser("chrome", { browserExecutable: null, chromiumOptions: { gl }, forceDeviceScaleFactor: 1, viewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, indent: false, logLevel: "error" });
const pg = await browser.newPage({ context: { getOriginalPosition: async () => null }, logLevel: "error", indent: false, pageIndex: 0 });
pg.on("pageerror", (e) => console.error("ERR", e.message || e));
await pg.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await pg.goto({ url: `http://127.0.0.1:${srv.address().port}/index.html`, timeout: 120000 });
for (let t = 0; t < 600 && !(await pg.evaluate(() => !!(window.ready || window.err))); t++) await new Promise((r) => setTimeout(r, 100));
if (await pg.evaluate(() => window.err)) { console.error("preview erro:", await pg.evaluate(() => window.err)); process.exit(2); }
for (const j of jobs) {
  try {
    const ok = await pg.evaluate((k, i) => window.previewModel(k, i), j.kind, j.id);
    if (!ok) throw new Error("modelo desconhecido");
    const d = await pg.evaluate(() => document.getElementById("c").toDataURL("image/png"));
    const full = path.join(OUT, `.tmp-${process.pid}.png`); fs.writeFileSync(full, Buffer.from(d.split(",")[1], "base64"));
    const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", full, "-vf", "crop=1080:810:0:555,scale=800:600:flags=neighbor", "-q:v", "3", j.out]);
    fs.rmSync(full, { force: true });
    if (r.status) throw new Error("ffmpeg falhou");
    console.log(`preview ok retro-${j.kind}/${j.id}`);
  } catch (e) { console.log(`preview erro retro-${j.kind}/${j.id}: ${e.message}`); }
}
await browser.close(() => {}, console, false).catch(() => {});
srv.close();
fs.rmSync(path.join(ROOT, "out", ".retro-preview"), { recursive: true, force: true });
