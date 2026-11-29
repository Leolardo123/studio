#!/usr/bin/env node
// Fundo da miniatura renderizado pelo motor animacao-melhoria-continua (export const THUMB no story.js do episódio).
// Uso (a partir de studio/): node animacao-melhoria-continua/kit/tools/thumb.mjs <slug>
// Saída: library/images/thumb-<slug>-motor.png (1080×1920) e thumb-<slug>-motor-16x9.png (1920×1080); imprime JSON { portrait, landscape }.
// O Estúdio de Miniaturas (botão "Fundo do motor") chama este script e usa as duas imagens como fundo do 9:16 e do 16:9.
process.emitWarning = () => {};
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openBrowser } from "@remotion/renderer";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ENGINE_DIR = path.resolve(HERE, "../.."), STUDIO = path.resolve(ENGINE_DIR, "..");
const slug = process.argv[2];
if (!slug || !/^[\w-]+$/.test(slug)) { console.error("Uso: node animacao-melhoria-continua/kit/tools/thumb.mjs <slug>"); process.exit(1); }
const web = path.join(ENGINE_DIR, slug, "web");
if (!fs.existsSync(path.join(web, "story.js"))) { console.error("Sem " + web + "/story.js"); process.exit(1); }
if (!/export\s+const\s+THUMB\b/.test(fs.readFileSync(path.join(web, "story.js"), "utf8"))) { console.error("story.js sem `export const THUMB` (veja references/motor.md da skill)."); process.exit(2); }
const gl = process.env.REMOTION_GL || (() => { try { return JSON.parse(fs.readFileSync(path.join(STUDIO, "out/gl.json"), "utf8")).gl; } catch { return "angle"; } })();
const srv = http.createServer((q, s) => { const p = path.join(web, decodeURIComponent(q.url.split("?")[0])); if (!p.startsWith(web) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": p.endsWith(".js") ? "text/javascript" : p.endsWith(".html") ? "text/html" : "application/octet-stream" }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on("listening", r));
const browser = await openBrowser("chrome", { browserExecutable: null, chromiumOptions: { gl }, forceDeviceScaleFactor: 1, viewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, indent: false, logLevel: "error" });
const pg = await browser.newPage({ context: { getOriginalPosition: async () => null }, logLevel: "error", indent: false, pageIndex: 0 });
pg.on("pageerror", (e) => console.error("ERR", e.message || e));
await pg.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await pg.goto({ url: `http://127.0.0.1:${srv.address().port}/index.html`, timeout: 120000 });
for (let t = 0; t < 1800 && !(await pg.evaluate(() => !!(window.ready || window.err))); t++) await new Promise((r) => setTimeout(r, 100));
const err = await pg.evaluate(() => window.err);
if (err) { console.error("Erro no motor:", err); process.exit(3); }
const dir = path.join(STUDIO, "library", "images"); fs.mkdirSync(dir, { recursive: true });
const out = {};
for (const [orient, name] of [["portrait", `thumb-${slug}-motor.png`], ["landscape", `thumb-${slug}-motor-16x9.png`]]) {
  const d = await pg.evaluate((o) => { try { return window.renderThumb(o); } catch (e) { return "ERR:" + e.message; } }, orient);
  if (d.startsWith("ERR:")) { console.error(d); process.exit(4); }
  fs.writeFileSync(path.join(dir, name), Buffer.from(d.split(",")[1], "base64")); out[orient] = `library/images/${name}`;
}
console.log(JSON.stringify(out));
await browser.close(() => {}, console, false).catch(() => {});
srv.close(); process.exit(0);
