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
