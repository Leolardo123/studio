#!/usr/bin/env node
// Renderiza UM quadro do episódio SEM legendas (para fundo de miniatura). Uso: node scripts/frame_nocap.mjs <slug> <segundos> <saida.jpg>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cachedGl = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return null; } })();
const GL = process.env.REMOTION_GL || cachedGl || "angle";
const [slug, sec, out] = process.argv.slice(2);
if (!slug || !out) { console.error("Uso: node scripts/frame_nocap.mjs <slug> <segundos> <saida.jpg>"); process.exit(1); }
const bundled = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), webpackOverride: (c) => c });
const props = { slug, noCaptions: true };
const comp = await selectComposition({ serveUrl: bundled, id: slug, inputProps: props, chromiumOptions: { gl: GL } });
const frame = Math.max(0, Math.min(comp.durationInFrames - 1, Math.round((Number(sec) || 0) * comp.fps)));
fs.mkdirSync(path.dirname(out), { recursive: true });
await renderStill({ composition: comp, serveUrl: bundled, output: out, frame, inputProps: props, imageFormat: "jpeg", jpegQuality: 90, chromiumOptions: { gl: GL } });
console.log("frame", frame, "->", out);
