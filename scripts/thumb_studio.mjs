#!/usr/bin/env node
// Gera as miniaturas a partir de episodes/<slug>/thumbnail.json (Estúdio de Miniaturas, qualquer skill):
//   out/<slug>/thumb.jpg (1080x1920) e out/<slug>/thumb-16x9.jpg (1280x720, <= 2 MB).
// Uso: node scripts/thumb_studio.mjs <slug> [--spec arquivo.json]
// O fundo "frame" sai do vídeo final (ou do rascunho) via ffmpeg no instante `at` (s).
process.emitWarning = () => {};
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openBrowser } from "@remotion/renderer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const slug = process.argv[2];
if (!slug) { console.error("Uso: node scripts/thumb_studio.mjs <slug> [--spec arquivo.json]"); process.exit(1); }
const si = process.argv.indexOf("--spec");
const specFile = si > 0 ? path.resolve(process.argv[si + 1]) : path.join(ROOT, "episodes", slug, "thumbnail.json");
if (!fs.existsSync(specFile)) { console.error("Sem thumbnail.json: abra o Estúdio de Miniaturas no app."); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specFile, "utf8"));
const out = path.join(ROOT, "out", slug), cache = path.join(out, "thumb-cache");
fs.mkdirSync(cache, { recursive: true });

// --- fundo
const bg = spec.background || {};
let bgUrl = null;
if (bg.type === "frame") {
  const vid = [`${slug}-final.mp4`, "draft.mp4"].map((f) => path.join(out, f)).find((f) => fs.existsSync(f));
  if (!vid) { console.error("O fundo é um quadro do vídeo, mas não há vídeo final nem rascunho. Renderize antes ou use uma imagem."); process.exit(1); }
  const at = Math.max(0, Number(bg.at) || 0), f = path.join(cache, `bg-nc-${path.basename(vid, ".mp4")}-${at.toFixed(2)}.jpg`);
  // Preferência: quadro renderizado SEM legendas; se falhar, cai no ffmpeg (legenda já gravada no MP4).
  if (!fs.existsSync(f)) { try { spawnSync(process.execPath, [path.join(ROOT, "scripts/frame_nocap.mjs"), slug, String(at), f], { cwd: ROOT, timeout: 180000 }); } catch {} }
  if (!fs.existsSync(f)) { const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(at), "-i", vid, "-frames:v", "1", "-q:v", "2", f]); if (r.status || !fs.existsSync(f)) { console.error("ffmpeg não conseguiu extrair o quadro."); process.exit(1); } }
  bgUrl = "/out/" + slug + "/thumb-cache/" + path.basename(f);
} else if (bg.type === "image" && bg.src) {
  if (!fs.existsSync(path.join(ROOT, bg.src))) { console.error(`Imagem de fundo não encontrada: ${bg.src}`); process.exit(1); }
  bgUrl = "/" + bg.src.split(path.sep).join("/");
}
const srcL = spec.variants?.landscape?.background?.src;   // imagem própria do 16:9 (opcional)
const bgUrlL = srcL && !path.isAbsolute(srcL) && !srcL.includes("..") && fs.existsSync(path.join(ROOT, srcL)) ? "/" + srcL.split(path.sep).join("/") : null;
const images = Object.fromEntries((spec.layers || []).filter((l) => l.type === "image" && l.src && fs.existsSync(path.join(ROOT, l.src))).map((l) => [l.src, "/" + l.src.split(path.sep).join("/")]));

// --- fontes (as do @fontsource instalado + library/fonts)
const FS = [["Archivo Black", "archivo-black", [400]], ["Inter", "inter", [400, 700, 800, 900]], ["Playfair Display", "playfair-display", [400, 700, 800, 900]], ["Space Grotesk", "space-grotesk", [400, 700]]];
const fonts = [];
for (const [name, pkg, ws] of FS) for (const w of ws) { const rel = `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`; if (fs.existsSync(path.join(ROOT, rel))) fonts.push({ name, weight: w, url: "/" + rel }); }
const ud = path.join(ROOT, "library", "fonts");
if (fs.existsSync(ud)) for (const f of fs.readdirSync(ud)) if (/\.(ttf|otf|woff2?)$/i.test(f)) fonts.push({ name: path.basename(f, path.extname(f)), weight: /bold/i.test(f) ? 700 : 400, url: "/library/fonts/" + encodeURIComponent(f) });

// --- servidor restrito
const ALLOW = [path.join(ROOT, "thumbs"), path.join(ROOT, "out", slug), path.join(ROOT, "library"), path.join(ROOT, "public"), path.join(ROOT, "node_modules", "@fontsource")];
const srv = http.createServer((q, s) => {
  const rel = decodeURIComponent(q.url.split("?")[0]);
  const p = rel === "/" ? path.join(ROOT, "thumbs", "render.html") : rel === "/compose.js" ? path.join(ROOT, "thumbs", "compose.js") : path.join(ROOT, rel);
  if (!ALLOW.some((a) => path.resolve(p).startsWith(a + path.sep)) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  const ext = path.extname(p).toLowerCase();
  s.writeHead(200, { "Content-Type": { ".html": "text/html", ".js": "text/javascript", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf" }[ext] || "application/octet-stream" });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise((r) => srv.on("listening", r));

const gl = process.env.REMOTION_GL || (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return "angle"; } })();
const browser = await openBrowser("chrome", { browserExecutable: null, chromiumOptions: { gl }, forceDeviceScaleFactor: 1, viewport: { width: 1280, height: 720, deviceScaleFactor: 1 }, indent: false, logLevel: "error" });
const pg = await browser.newPage({ context: { getOriginalPosition: async () => null }, logLevel: "error", indent: false, pageIndex: 0 });
await pg.goto({ url: `http://127.0.0.1:${srv.address().port}/`, timeout: 60000 });
const err = await pg.evaluate((init) => window.setup(init).then(() => "", (e) => String(e.message || e)), { spec, fonts, bg: bgUrl, bgL: bgUrlL, images });
if (err) { console.error("Falha ao preparar a miniatura:", err); process.exit(2); }
let code = 0;
for (const [orient, file] of [["portrait", "thumb.jpg"], ["landscape", "thumb-16x9.jpg"]]) {
  let q = 0.93, res, buf;
  for (;;) {
    res = await pg.evaluate((o, qq) => window.renderThumb(o, qq), orient, q);
    buf = Buffer.from(res.data.split(",")[1], "base64");
    if (orient === "portrait" || buf.length <= 1.9 * 1024 * 1024 || q < 0.5) break;
    q -= 0.08;
  }
  fs.writeFileSync(path.join(out, file), buf);
  console.log(`thumb ${file} (${orient === "portrait" ? "1080x1920" : "1280x720"}, ${Math.round(buf.length / 1024)} KB)`);
  for (const w of res.warnings || []) console.log("  ! " + w);
}
await browser.close(() => {}, console, false).catch(() => {});
srv.close();
process.exit(code);
