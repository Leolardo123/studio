#!/usr/bin/env node
// Verificação do motor animacao-melhoria-continua (v2): abre o story.js do episódio no Chromium e imprime
//   COLISÃO  — sólidos que se interpenetram (boneco × veículo, veículo × veículo, veículo × ilha…), pé fora do chão, câmera dentro de sólido
//   AVISO    — boneco de costas em plano fechado, shot sem nada se movendo, texto fora da área segura
//   QA       — cabeça cortada, legenda/HUD sobre o rosto, rosto escondido atrás de sólido, veículo teleportando ou com salto de suspensão
// Uso (a partir de studio/): node animacao-melhoria-continua/kit/tools/lint.mjs <slug> [--step 3] [--only S1,S2] [--json]
// Sai com código 0 sempre (não bloqueia o render); o SKILL.md exige zerar as colisões antes do render final.
process.emitWarning = () => {};
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openBrowser } from "@remotion/renderer";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ENGINE_DIR = path.resolve(HERE, "../.."), STUDIO = path.resolve(ENGINE_DIR, "..");
const slug = process.argv[2];
const opt = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
if (!slug) { console.error("Uso: node animacao-melhoria-continua/kit/tools/lint.mjs <slug> [--step 3] [--only S1,S2] [--json]"); process.exit(1); }
const web = path.join(ENGINE_DIR, slug, "web");
if (!fs.existsSync(path.join(web, "story.js"))) { console.error("Sem " + web + "/story.js"); process.exit(0); }
const gl = process.env.REMOTION_GL || (() => { try { return JSON.parse(fs.readFileSync(path.join(STUDIO, "out/gl.json"), "utf8")).gl; } catch { return "angle"; } })();
const srv = http.createServer((q, s) => { const p = path.join(web, decodeURIComponent(q.url.split("?")[0])); if (!p.startsWith(web) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": p.endsWith(".js") ? "text/javascript" : p.endsWith(".html") ? "text/html" : "application/octet-stream" }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on("listening", r));
const browser = await openBrowser("chrome", { browserExecutable: null, chromiumOptions: { gl }, forceDeviceScaleFactor: 1, viewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, indent: false, logLevel: "error" });
const pg = await browser.newPage({ context: { getOriginalPosition: async () => null }, logLevel: "error", indent: false, pageIndex: 0 });
pg.on("pageerror", (e) => console.log("ERR", e.message || e));
await pg.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await pg.goto({ url: `http://127.0.0.1:${srv.address().port}/index.html`, timeout: 120000 });
for (let t = 0; t < 1800 && !(await pg.evaluate(() => !!(window.ready || window.err))); t++) await new Promise((r) => setTimeout(r, 100));
const err = await pg.evaluate(() => window.err);
if (err) { console.log("Erro no motor:", err); process.exit(0); }
const has = await pg.evaluate(() => typeof window.collisionReport === "function");
if (!has) { console.log("motor sem collisionReport (story antigo: rode engine_new.py --update-engine)"); process.exit(0); }
const step = +opt("step", "3"), only = opt("only", "") ? opt("only", "").split(",") : null;
const col = await pg.evaluate((s, o) => window.collisionReport(s, o), step, only);
const lint = await pg.evaluate(() => window.lintReport());
const qa = await pg.evaluate((s, o) => (window.qaReport ? window.qaReport(s, o) : []), step, only);
if (process.argv.includes("--json")) console.log(JSON.stringify({ collisions: col, warnings: lint, qa }, null, 1));
else {
  for (const c of col) console.log(`COLISÃO ${c.shot} q${c.f0}-${c.f1}: ${c.kind} ${c.a} × ${c.b} (${c.depth} m)`);
  for (const w of lint) console.log(`AVISO ${w.shot}: ${w.msg}`);
  for (const q of qa) console.log(`QA ${q.shot} q${q.f0}-${q.f1}: ${q.kind} — ${q.what}: ${q.msg}`);
  console.log(`verificação: ${col.length} colisões, ${lint.length} avisos, ${qa.length} problemas de QA`);
}
await browser.close(() => {}, console, false).catch(() => {});
srv.close(); process.exit(0);
