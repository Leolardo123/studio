#!/usr/bin/env node
// Gera a foto (preview 3D) de cada modelo da bible: personagens, cenários e estilos.
// Salva em bible/previews/<tipo>-<id>.jpg. Só renderiza o que falta ou o que mudou depois da foto.
//
// Uso:
//   node scripts/preview.mjs                       # tudo que está faltando/desatualizado
//   node scripts/preview.mjs --force               # refaz tudo
//   node scripts/preview.mjs characters/raposa-guia scenarios/tundra-nevada   # só estes (sempre refaz)
// Rode depois de criar ou alterar qualquer arquivo em bible/ (o app e a skill fazem isso sozinhos).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cachedGl = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return null; } })();
const GL = process.env.REMOTION_GL || cachedGl || "angle";
const KINDS = ["characters", "scenarios", "styles", "looks"];
const OUT = path.join(ROOT, "bible", "previews");
const W = 800, H = 600;

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => a.includes("/"));

execFileSync(process.execPath, [path.join(ROOT, "scripts/sync.mjs")], { stdio: "ignore" });
const data = JSON.parse(fs.readFileSync(path.join(ROOT, "src/generated/data.json"), "utf8"));
const ids = (k) => Object.keys(data.bible[k] ?? {});
// Tamanho aproximado do personagem (soma das posições das juntas) para enquadrar a câmera.
const extent = (id) => {
  const j = data.bible.characters[id]?.joints ?? {};
  const world = {};
  const at = (n) => (world[n] ??= j[n].parent ? at(j[n].parent).map((v, i) => v + j[n].pos[i]) : [...j[n].pos]);
  let h = 0, w = 0;
  for (const n of Object.keys(j)) { const p = at(n); h = Math.max(h, p[1]); w = Math.max(w, Math.abs(p[0]), Math.abs(p[2])); }
  return { h: Math.max(h, 0.3), w: Math.max(w, 0.2) };
};
const pick = (k, pref) => (ids(k).includes(pref) ? pref : ids(k)[0]);

fs.mkdirSync(OUT, { recursive: true });
const jobs = [];
for (const kind of KINDS) {
  for (const id of ids(kind)) {
    const src = path.join(ROOT, "bible", kind, `${id}.json`);
    const out = path.join(OUT, `${kind}-${id}.jpg`);
    const wanted = only.length ? only.includes(`${kind}/${id}`)
      : force || !fs.existsSync(out) || (fs.existsSync(src) && fs.statSync(src).mtimeMs > fs.statSync(out).mtimeMs);
    if (!wanted) continue;
    const base = { scenario: pick("scenarios", "campina-ensolarada"), style: pick("styles", "lowpoly-dia"), chars: [], yaw: 35 };
    if (kind === "characters") {
      const { h, w } = extent(id);
      const size = Math.max(h * 1.15, w * 1.5);
      Object.assign(base, { chars: [id], dist: +(size * 2.3 + 1).toFixed(2), camY: +(h * 0.6).toFixed(2), lookY: +(h * 0.45).toFixed(2) });
    } else if (kind === "scenarios") Object.assign(base, { scenario: id, yaw: 0, dist: 16, camY: 3.2, lookY: 1.6 });
    else { const c = pick("characters", "raposa-guia"); const { h, w } = extent(c); const size = Math.max(h * 1.15, w * 1.5); Object.assign(base, { style: id, chars: [c], dist: +(size * 2.3 + 1).toFixed(2), camY: +(h * 0.6).toFixed(2), lookY: +(h * 0.45).toFixed(2) }); }
    jobs.push({ kind, id, out, props: kind === "looks" ? { look: id } : base, comp: kind === "looks" ? "LookPreview" : "Preview", frame: kind === "looks" ? 20 : 20 });
  }
}
if (!jobs.length) { console.log("previews: tudo em dia"); process.exit(0); }

console.log(`preview total ${jobs.length}`);
const bundled = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), webpackOverride: (c) => c });
const comps = {};
for (const c of new Set(jobs.map((j) => j.comp))) comps[c] = await selectComposition({ serveUrl: bundled, id: c, inputProps: jobs.find((j) => j.comp === c).props, chromiumOptions: { gl: GL } });
const comp = (j) => ({ ...comps[j.comp], width: W, height: H, props: j.props });
let failed = 0;
for (const j of jobs) {
  try {
    await renderStill({ composition: comp(j), serveUrl: bundled, output: j.out, frame: 20, inputProps: j.props, imageFormat: "jpeg", jpegQuality: 88, chromiumOptions: { gl: GL } });
    console.log(`preview ok ${j.kind}/${j.id}`);
  } catch (e) {
    failed++;
    console.log(`preview erro ${j.kind}/${j.id}: ${String(e.message || e).split("\n")[0]}`);
  }
}
process.exit(failed ? 1 : 0);
