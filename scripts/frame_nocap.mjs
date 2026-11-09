#!/usr/bin/env node
// Renderiza UM quadro do episódio SEM legendas (para fundo de miniatura). Uso: node scripts/frame_nocap.mjs <slug> <segundos> <saida.jpg>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const pathToFileURL0 = (p) => pathToFileURL(p).href;
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cachedGl = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return null; } })();
const GL = process.env.REMOTION_GL || cachedGl || "angle";
const [slug, sec, out] = process.argv.slice(2);
if (!slug || !out) { console.error("Uso: node scripts/frame_nocap.mjs <slug> <segundos> <saida.jpg>"); process.exit(1); }
// motores próprios (retro/cartoon): sem Remotion. Renderiza o quadro pelo motor (retro sem legenda via ?nocap=1) em segundos, não minutos.
{
  const { spawnSync } = await import("node:child_process");
  const ep = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "episodes", slug, "episode.json"), "utf8")); } catch { return {}; } })();
  if (ep.engine === "retro" || ep.engine === "cartoon") {
    const st = await import(pathToFileURL0(path.join(ROOT, ep.engine, slug, "web", "story.js")));
    const fps = st.FPS || 30, f = Math.max(0, Math.min((st.TOTAL || 1) - 1, Math.round((Number(sec) || 0) * fps)));
    const tmp = path.join(path.dirname(out), `.nc-${process.pid}`); fs.mkdirSync(tmp, { recursive: true });
    const r = spawnSync(process.execPath, [path.join(ROOT, "scripts/cartoon_render.mjs"), slug, "list", String(f), "--out", tmp, "--q", "0.92"], { cwd: ROOT, env: { ...process.env, NOCAP: "1" }, timeout: 120000 });
    const src = path.join(tmp, `f${String(f).padStart(5, "0")}.jpg`);
    if (r.status !== 0 || !fs.existsSync(src)) { fs.rmSync(tmp, { recursive: true, force: true }); console.error("falha ao renderizar o quadro pelo motor"); process.exit(1); }
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.copyFileSync(src, out); fs.rmSync(tmp, { recursive: true, force: true });
    console.log("frame", f, "->", out); process.exit(0);
  }
}
const bundled = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), webpackOverride: (c) => c });
const props = { slug, noCaptions: true };
const comp = await selectComposition({ serveUrl: bundled, id: slug, inputProps: props, chromiumOptions: { gl: GL } });
const frame = Math.max(0, Math.min(comp.durationInFrames - 1, Math.round((Number(sec) || 0) * comp.fps)));
fs.mkdirSync(path.dirname(out), { recursive: true });
await renderStill({ composition: comp, serveUrl: bundled, output: out, frame, inputProps: props, imageFormat: "jpeg", jpegQuality: 90, chromiumOptions: { gl: GL } });
console.log("frame", frame, "->", out);
