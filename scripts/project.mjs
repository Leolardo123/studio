#!/usr/bin/env node
// CLI do contrato do editor. Uso: node scripts/project.mjs load <slug> | cuts <slug> '<[fim1,fim2,...]>'   (imprime JSON)
import { loadProject, applyCuts } from "./lib/project.mjs";
const [cmd, slug, arg] = process.argv.slice(2);
try {
  const out = cmd === "load" ? await loadProject(slug) : cmd === "cuts" ? await applyCuts(slug, JSON.parse(arg || "[]")) : (() => { throw new Error("uso: project.mjs load|cuts <slug> [json]"); })();
  console.log(JSON.stringify(out));
} catch (e) { console.log(JSON.stringify({ error: String(e.message || e) })); process.exit(1); }
