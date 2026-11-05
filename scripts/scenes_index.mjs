#!/usr/bin/env node
// Gera episodes/<slug>/scenes.json (cenas do episódio, qualquer motor). Uso: node scripts/scenes_index.mjs <slug> [--json]
import { writeIndex } from "./lib/scenes.mjs";
const slug = process.argv[2];
if (!slug) { console.error("Uso: node scripts/scenes_index.mjs <slug> [--json]"); process.exit(1); }
const d = await writeIndex(slug);
if (process.argv.includes("--json")) console.log(JSON.stringify(d));
else { console.log(`${d.scenes.length} cenas (${d.engine}, ${d.total} quadros)${d.valid ? "" : " — PROBLEMAS:\n - " + d.errors.join("\n - ")}`); for (const s of d.scenes) console.log(`  ${s.id.padEnd(14)} f${s.a}-${s.b}  ${s.status}  ${s.line.slice(0, 50)}`); }
