#!/usr/bin/env node
// Renderiza as thumbnails do episódio: out/<slug>/thumb.jpg (9:16) e thumb-16x9.jpg (1280x720).
// Uso: node scripts/sync.mjs && node scripts/thumb.mjs <slug>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const slug = process.argv[2];
if (!slug) { console.error("Uso: node scripts/thumb.mjs <slug>"); process.exit(1); }
const cachedGl = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return null; } })();
const GL = process.env.REMOTION_GL || cachedGl || "angle";

if (fs.existsSync(path.join(ROOT, "episodes", slug, "thumbnail.json"))) {  // Estúdio de Miniaturas (camadas): vale para qualquer skill
  const { spawnSync } = await import("node:child_process");
  process.exit(spawnSync("node", [path.join(ROOT, "scripts/thumb_studio.mjs"), slug], { stdio: "inherit" }).status ?? 1);
}
const epJson = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "episodes", slug, "episode.json"), "utf8")); } catch { return {}; } })();
if (epJson.engine === "imported") {  // vídeo avulso: quadro em thumbnail.frame (30 fps; padrão ~1 s) do próprio vídeo
  const { spawnSync } = await import("node:child_process");
  const dir = path.join(ROOT, "out", slug), vid = path.join(dir, `${slug}-final.mp4`);
  const t = ((epJson.thumbnail?.frame ?? epJson.imported?.thumbFrame ?? 30) / 30).toFixed(2);
  const run = (a) => spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { stdio: "inherit" });
  let r = run(["-ss", t, "-i", vid, "-frames:v", "1", "-q:v", "2", path.join(dir, "thumb.jpg")]);
  if (!r.status) r = run(["-i", path.join(dir, "thumb.jpg"), "-filter_complex", "[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=30:5[b];[0:v]scale=-2:720[f];[b][f]overlay=(W-w)/2:0", "-q:v", "3", path.join(dir, "thumb-16x9.jpg")]);
  console.log(`thumb.jpg e thumb-16x9.jpg gerados do vídeo (${t}s)`);
  process.exit(r.status ?? 0);
}
if (epJson.engine === "cartoon" || epJson.engine === "retro") {  // cartoon: o frame da miniatura (thumbnail.frame, padrão o 1º shot) vira 9:16; o 16:9 usa o mesmo quadro sobre fundo desfocado
  const { spawnSync } = await import("node:child_process");
  const dir = path.join(ROOT, "out", slug), tmp = path.join(dir, "thumb-src");
  fs.mkdirSync(dir, { recursive: true });
  const frame = String(epJson.thumbnail?.frame ?? 24);
  let r = spawnSync("node", [path.join(ROOT, "scripts/cartoon_render.mjs"), slug, "list", frame, "--out", tmp, "--q", "0.95"], { stdio: "inherit", cwd: ROOT });
  if (r.status) process.exit(r.status);
  const src = path.join(tmp, `f${frame.padStart(5, "0")}.jpg`);
  fs.copyFileSync(src, path.join(dir, "thumb.jpg"));
  r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", src, "-filter_complex", "[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=30:5[b];[0:v]scale=-2:720[f];[b][f]overlay=(W-w)/2:0", "-q:v", "3", path.join(dir, "thumb-16x9.jpg")], { stdio: "inherit" });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("thumb.jpg (1080x1920) e thumb-16x9.jpg (1280x720) gerados a partir do quadro " + frame);
  process.exit(r.status ?? 0);
}
const data = JSON.parse(fs.readFileSync(path.join(ROOT, "src/generated/data.json"), "utf8"));
if (!data.episodes[slug]?.episode?.thumbnail) { console.error(`Episódio sem campo "thumbnail" em episode.json (veja references/thumbnail.md)`); process.exit(1); }
const outDir = path.join(ROOT, "out", slug);
fs.mkdirSync(outDir, { recursive: true });

const bundled = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), webpackOverride: (c) => c });
for (const [id, file, landscape] of [[`${slug}-thumb`, "thumb.jpg", false], [`${slug}-thumb-16x9`, "thumb-16x9.jpg", true]]) {
  const inputProps = { slug, landscape };
  const comp = await selectComposition({ serveUrl: bundled, id, inputProps, chromiumOptions: { gl: GL } });
  const output = path.join(outDir, file);
  await renderStill({ composition: comp, serveUrl: bundled, output, frame: 0, inputProps, imageFormat: "jpeg", jpegQuality: 92, chromiumOptions: { gl: GL } });
  const kb = Math.round(fs.statSync(output).size / 1024);
  console.log(`thumb ${file} (${comp.width}x${comp.height}, ${kb} KB)`);
  if (landscape && kb > 2000) console.warn("  ! acima de 2 MB: o YouTube recusa miniaturas maiores que isso. Reduza o jpegQuality.");
}
