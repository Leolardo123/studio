#!/usr/bin/env node
// Renderiza um frame-chave por shot (storyboard). Uso: node scripts/stills.mjs <slug> [S1 S3 ...] [--frames 120 240]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Modo WebGL: REMOTION_GL > cache de scripts/gpu.py (out/gl.json) > "angle"
const cachedGl = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return null; } })();
const GL = process.env.REMOTION_GL || cachedGl || "angle";
const args = process.argv.slice(2);
const slug = args[0];
if (!slug) { console.error("Uso: node scripts/stills.mjs <slug> [shotIds...] [--frames N N]"); process.exit(1); }
const fi = args.indexOf("--frames");
const frames = fi >= 0 ? args.slice(fi + 1).map(Number) : [];
const ids = args.slice(1, fi >= 0 ? fi : undefined);

const epJson = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "episodes", slug, "episode.json"), "utf8")); } catch { return {}; } })();
if (epJson.engine === "cartoon" || epJson.engine === "retro") {  // motor de cartoon: um still por shot de cartoon/<slug>/web/story.js
  const { spawnSync } = await import("node:child_process");
  const outDir = path.join(ROOT, "out", slug, "board");  // não apaga o board: stills de outras cenas são preservados
  const a = frames.length ? ["list", frames.join(",")] : ["shots", ...(ids.length ? ["--only", ids.join(",")] : [])];
  const r = spawnSync("node", [path.join(ROOT, "scripts/cartoon_render.mjs"), slug, ...a, "--out", outDir, "--q", "0.85"], { stdio: "inherit", cwd: ROOT });
  if (!r.status) spawnSync("node", [path.join(ROOT, "scripts/scenes_index.mjs"), slug], { stdio: "ignore", cwd: ROOT });
  if (!r.status && epJson.engine === "retro") spawnSync("node", [path.join(ROOT, "scripts/retro_bible.mjs"), "save", slug], { stdio: "inherit", cwd: ROOT });   // modelos do episódio -> aba Assets
  if (!r.status && epJson.engine === "retro") spawnSync("node", [path.join(ROOT, "scripts/retro_lint.mjs"), slug], { stdio: "inherit", cwd: ROOT });   // avisos de cena rasa (não bloqueia)
  process.exit(r.status ?? 1);
}
const data = JSON.parse(fs.readFileSync(path.join(ROOT, "src/generated/data.json"), "utf8"));
const ep = data.episodes[slug];
if (!ep?.timeline) { console.error("Sem timeline: rode voice.py e plan.py, depois node scripts/sync.mjs"); process.exit(1); }
const outDir = path.join(ROOT, "out", slug, "board");
fs.mkdirSync(outDir, { recursive: true });

const bundled = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), webpackOverride: (c) => c });
const comp = await selectComposition({ serveUrl: bundled, id: slug, inputProps: { slug }, chromiumOptions: { gl: GL } });
const jobs = frames.length
  ? frames.map((f) => ({ name: `f${String(f).padStart(5, "0")}`, frame: f }))
  : ep.timeline.shots.filter((s) => !ids.length || ids.includes(s.id)).map((s) => {
      const def = ep.episode.shots.find((x) => x.id === s.id);
      const key = Math.min(s.dur - 1, def?.key ?? Math.floor(s.dur * 0.6));
      return { name: s.id, frame: s.from + key };
    });
for (const j of jobs) {
  await renderStill({ composition: comp, serveUrl: bundled, output: path.join(outDir, `${j.name}.jpg`), frame: j.frame, inputProps: { slug }, imageFormat: "jpeg", jpegQuality: 85, chromiumOptions: { gl: GL } });
  console.log("still", j.name, "frame", j.frame);
}
