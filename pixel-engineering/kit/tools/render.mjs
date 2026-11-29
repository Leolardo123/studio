#!/usr/bin/env node
// Render de uma cena do motor pixel-engineering para MP4 mudo + cues.json (+ stills/check). Usa o Chromium do Remotion (sem Playwright).
// uso: node <kit>/tools/render.mjs <scene.js> <outdir> [--from s] [--to s] [--stills t1,t2] [--check] [--crf 18]
// Códigos de saída: 0 ok · 2 incoerência mecânica (check.json) · 1 erro.
process.emitWarning = () => {};
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openBrowser } from "@remotion/renderer";

const args = process.argv.slice(2);
if (args.length < 2) { console.error("uso: render.mjs scene.js outdir [--stills 1,2] [--from s --to s] [--check]"); process.exit(1); }
const scene = path.resolve(args[0]), outdir = path.resolve(args[1]); fs.mkdirSync(outdir, { recursive: true });
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const engineDir = path.join(kit, "engine");
const gl = process.env.REMOTION_GL || "angle";
const MIME = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" };
// serve engine/ em / e a cena em /scene.js (a cena pode estar em qualquer pasta)
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  const p = u === "/scene.js" ? scene : path.join(engineDir, u);
  if ((u !== "/scene.js" && !p.startsWith(engineDir)) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-store" }); fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise((r) => srv.on("listening", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const browser = await openBrowser("chrome", { browserExecutable: null, chromiumOptions: { gl }, forceDeviceScaleFactor: 1, viewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, indent: false, logLevel: "error" });
const page = await browser.newPage({ context: { getOriginalPosition: async () => null }, logLevel: "error", indent: false, pageIndex: 0 });
const logs = [];
page.on("console", (m) => logs.push(String(typeof m?.text === "function" ? m.text() : m?.text ?? m)));
page.on("pageerror", (e) => console.error("PAGE ERROR", e.message || e));
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto({ url: base + "/engine.html", timeout: 120000 });
const info = await page.evaluate((u) => window.loadScene(u), base + "/scene.js");
const fps = info.fps, N = Math.round(info.duration * fps);
const frame = (i, fmt, q) => page.evaluate((i, fmt, q) => window.renderFrame(i, fmt, q), i, fmt, q);
const done = async (code = 0) => { if (logs.length) fs.writeFileSync(path.join(outdir, "console.log"), logs.join("\n")); await browser.close(() => {}, console, false).catch(() => {}); srv.close(); process.exit(code); };
const report = async () => {
  const r = await page.evaluate(() => window.getCheck()); fs.writeFileSync(path.join(outdir, "check.json"), JSON.stringify(r, null, 1));
  if (!r.rules.length) { console.log("MECH CHECK: no rules declared"); return r; }
  console.log(`MECH CHECK (${r.frames} frames): ` + (r.ok ? "ALL OK" : "VIOLATIONS"));
  for (const x of r.rules) console.log(`  ${x.ok ? "ok  " : "FAIL"} ${x.rule}  worst=${x.worst} @${x.at}s  badFrames=${x.badFrames}`);
  return r;
};
if (args.includes("--check")) { for (let i = 0; i < N; i++) await frame(i, "image/jpeg", 0.05); const r = await report(); await done(r.ok ? 0 : 2); }
const stills = opt("stills", null);
if (stills) {
  for (const ts of stills.split(",")) {
    const t = parseFloat(ts), target = Math.round(t * fps);
    for (let i = 0; i < target; i++) await frame(i, "image/jpeg", 0.1);   // cenas com estado: renderiza em sequência até o quadro pedido
    const url = await frame(target, "image/png");
    fs.writeFileSync(path.join(outdir, `still_${t.toFixed(2)}.png`), Buffer.from(url.split(",")[1], "base64"));
  }
  console.log("stills done"); await done(0);
}
const f0 = Math.round(parseFloat(opt("from", "0")) * fps), f1 = Math.min(N, Math.round(parseFloat(opt("to", String(info.duration))) * fps));
const outMp4 = path.join(outdir, "video_silent.mp4");
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", opt("crf", "18"), "-pix_fmt", "yuv420p", "-movflags", "+faststart", outMp4], { stdio: ["pipe", "inherit", "inherit"] });
const t0 = Date.now();
for (let i = 0; i < f1; i++) {
  const url = await frame(i, "image/jpeg", 0.94);
  if (i >= f0) { const buf = Buffer.from(url.split(",")[1], "base64"); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r)); }
  if (i % 30 === 0 || i === f1 - 1) console.log(`Rendered ${i + 1 - f0}/${f1 - f0}, time remaining: ${Math.round(((Date.now() - t0) / (i + 1)) * (f1 - i - 1) / 1000)}s`);
}
ff.stdin.end(); await new Promise((r) => ff.on("close", r));
const cues = await page.evaluate(() => window.getCues()), tracks = await page.evaluate(() => window.getTracks());
fs.writeFileSync(path.join(outdir, "cues.json"), JSON.stringify({ info, cues, tracks, from: f0 / fps }, null, 0));
const r = await report();
console.log("done", outMp4);
await done(r.ok === false ? 2 : 0);
