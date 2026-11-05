#!/usr/bin/env node
// Valida as cenas do episódio (sai com 1 se houver problema). Uso: node scripts/scenes_validate.mjs <slug>
import { buildScenes, validateScenes } from "./lib/scenes.mjs";
const slug = process.argv[2];
if (!slug) { console.error("Uso: node scripts/scenes_validate.mjs <slug>"); process.exit(1); }
const errs = validateScenes(await buildScenes(slug));
if (errs.length) { console.error("Cenas inválidas:\n - " + errs.join("\n - ")); process.exit(1); }
console.log("cenas ok");
