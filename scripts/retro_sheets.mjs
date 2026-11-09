#!/usr/bin/env node
// Contact sheets do kit retro (rostos, texturas pixel art, transições) para escolher o que usar.
//   node scripts/retro_sheets.mjs <slug> [--out dir]    (slug = qualquer projeto retro/<slug>/web; padrão: o primeiro encontrado)
// Gera faces.png (60 expressões), poses.png (15 poses x 2 ângulos), textures.png e transitions.png (cada transição em t=0.25/0.5/0.75) em out/<slug>/sheets/.
process.emitWarning = () => {};
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { openBrowser } from "@remotion/renderer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const slug = process.argv[2] || fs.readdirSync(path.join(ROOT, "retro")).find((d) => fs.existsSync(path.join(ROOT, "retro", d, "web", "main.js")));
if (!slug) { console.error("Uso: node scripts/retro_sheets.mjs <slug>"); process.exit(1); }
const oi = process.argv.indexOf("--out");
const out = path.resolve(oi > 0 ? process.argv[oi + 1] : path.join(ROOT, "out", slug, "sheets"));
fs.mkdirSync(out, { recursive: true });
const web = path.join(ROOT, "retro", slug, "web");
const gl = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return "angle"; } })();
const srv = http.createServer((q, s) => {
  const p = path.join(web, decodeURIComponent(q.url.split("?")[0]));
  if (!p.startsWith(web) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": p.endsWith(".js") ? "text/javascript" : p.endsWith(".html") ? "text/html" : "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise((r) => srv.on("listening", r));
const browser = await openBrowser("chrome", { browserExecutable: null, chromiumOptions: { gl }, forceDeviceScaleFactor: 1, viewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, indent: false, logLevel: "error" });
const pg = await browser.newPage({ context: { getOriginalPosition: async () => null }, logLevel: "error", indent: false, pageIndex: 0 });
await pg.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await pg.goto({ url: `http://127.0.0.1:${srv.address().port}/index.html`, timeout: 120000 });
for (let t = 0; t < 600 && !(await pg.evaluate(() => !!(window.ready || window.err))); t++) await new Promise((r) => setTimeout(r, 100));
if (await pg.evaluate(() => window.err)) { console.error("Erro:", await pg.evaluate(() => window.err)); process.exit(2); }
const save = (name, d) => fs.writeFileSync(path.join(out, name), Buffer.from(d.split(",")[1], "base64"));
save("faces.png", await pg.evaluate(() => window.sheet("faces")));
save("textures.png", await pg.evaluate(() => window.sheet("tex")));
// poses: de frente e de 3/4 (confere braços, juntas e cruzamentos)
const POSES = ["idle", "walk", "run", "jump", "wave", "point", "cheer", "fall", "shock", "sleep", "dance", "punch", "hurt", "think", "sit"];
const pcells = [];
for (const yaw of [0, 40]) for (const p of POSES) pcells.push({ p, yaw, d: await pg.evaluate((p, y) => { window.previewPose(p, y, p === "shock" ? "shocked" : p === "think" ? "thinking" : "happy"); return document.getElementById("c").toDataURL("image/jpeg", 0.85); }, p, yaw) });
pcells.forEach((c, i) => save(`pose_${i}.jpg`, c.d));
fs.writeFileSync(path.join(out, "poses.json"), JSON.stringify(pcells.map((c) => `${c.p} ${c.yaw}`)));
const kinds = ["dither", "wipe", "diag", "blocks", "mosaic", "iris", "glitch", "tvoff", "blinds", "static", "scan", "rain"];
const cells = [];
await pg.evaluate(() => window.renderFrame(40));
for (const k of kinds) for (const t of [0.25, 0.5, 0.75]) cells.push(await pg.evaluate((k, t) => { window.drawTransition(k, t); return document.getElementById("c").toDataURL("image/jpeg", 0.8); }, k, t));
fs.writeFileSync(path.join(out, "transitions.json"), JSON.stringify({ kinds, ts: [0.25, 0.5, 0.75] }));
cells.forEach((d, i) => save(`tr_${kinds[Math.floor(i / 3)]}_${i % 3}.jpg`, d));
await browser.close(() => {}, console, false).catch(() => {});
srv.close();
spawnSync("python3", ["-c", `
from PIL import Image, ImageDraw
import json,os
o='${out}'; names=json.load(open(o+'/poses.json')); cols=15; w,h=108,192
s=Image.new('RGB',(w*cols,(h+14)*2),(18,18,24)); d=ImageDraw.Draw(s)
for i,n in enumerate(names):
    r,c=divmod(i,cols); f=f'{o}/pose_{i}.jpg'; im=Image.open(f).convert('RGB').crop((190,380,890,1520)).resize((w,h)); s.paste(im,(c*w,r*(h+14))); d.text((c*w+3,r*(h+14)+h+1),n,fill=(235,235,235)); os.remove(f)
s.save(o+'/poses.png'); os.remove(o+'/poses.json')`], { stdio: "inherit" });
// monta transitions.png com PIL (python)
spawnSync("python3", ["-c", `
from PIL import Image, ImageDraw
import json,os
o='${out}'; k=json.load(open(o+'/transitions.json'))['kinds']; w,h=162,288
s=Image.new('RGB',(w*3,(h+16)*len(k)),(18,18,24)); d=ImageDraw.Draw(s)
for r,n in enumerate(k):
    for c in range(3):
        f=f'{o}/tr_{n}_{c}.jpg'; s.paste(Image.open(f).convert('RGB').resize((w,h)),(c*w,r*(h+16))); os.remove(f)
    d.text((4,r*(h+16)+h+2),n,fill=(235,235,235))
s.save(o+'/transitions.png'); os.remove(o+'/transitions.json')`], { stdio: "inherit" });
console.log("sheets em", out);
