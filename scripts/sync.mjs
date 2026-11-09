#!/usr/bin/env node
// Junta bible/ + episodes/*/ + studio.config.json em src/generated/data.json (lido pelo Remotion).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJSON = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const exists = (p) => fs.existsSync(p);

const loadDir = (dir) => {
  const out = {};
  if (!exists(dir)) return out;
  for (const f of fs.readdirSync(dir).sort()) {
    if (!f.endsWith(".json") || f.startsWith("_")) continue;
    const j = readJSON(path.join(dir, f));
    out[j.id ?? path.basename(f, ".json")] = j;
  }
  return out;
};

const bible = {
  characters: loadDir(path.join(ROOT, "bible/characters")),
  scenarios: loadDir(path.join(ROOT, "bible/scenarios")),
  styles: loadDir(path.join(ROOT, "bible/styles")),
  looks: loadDir(path.join(ROOT, "bible/looks")),
};

const episodes = {};
const epDir = path.join(ROOT, "episodes");
if (exists(epDir)) {
  for (const slug of fs.readdirSync(epDir)) {
    const d = path.join(epDir, slug);
    if (!fs.statSync(d).isDirectory() || !exists(path.join(d, "episode.json"))) continue;
    const e = { episode: readJSON(path.join(d, "episode.json")) };
    if (e.episode.engine === "cartoon" || e.episode.engine === "retro" || e.episode.engine === "imported") continue;  // motores próprios: não entram no Remotion
    if (exists(path.join(d, "words.json"))) e.words = readJSON(path.join(d, "words.json"));
    if (exists(path.join(d, "assets.json"))) e.assets = readJSON(path.join(d, "assets.json"));
    if (exists(path.join(d, "timeline.json"))) e.timeline = readJSON(path.join(d, "timeline.json"));
    episodes[slug] = e;
  }
}

// Validação de referências: falha cedo, com mensagem clara, em vez de um erro dentro do renderer.
const problems = [];
const warnings = [];
for (const [slug, e] of Object.entries(episodes)) {
  const ep = e.episode;
  if (ep.engine === "explainer") {
    if (!ep.look || !bible.looks[ep.look]) problems.push(`${slug}: look "${ep.look}" não existe em bible/looks`);
    const known = new Set(Object.keys(e.assets ?? {}).concat(["placeholder"]));
    for (const s of ep.shots ?? []) for (const L of s.layers ?? []) if (L.src && !known.has(L.src)) warnings.push(`${slug}/${s.id}: imagem "${L.src}" sem arquivo (rode: python scripts/fetch_assets.py ${slug})`);
    continue;
  }
  if (ep.style && !bible.styles[ep.style]) problems.push(`${slug}: estilo "${ep.style}" não existe em bible/styles`);
  if (ep.scenario && !bible.scenarios[ep.scenario]) problems.push(`${slug}: cenário "${ep.scenario}" não existe em bible/scenarios`);
  const th = ep.thumbnail;
  if (th) {
    const base = th.shot ?? (ep.shots ?? []).find((x) => x.id === th.fromShot);
    if (!base) problems.push(`${slug}: thumbnail precisa de "shot" ou de "fromShot" com id existente`);
    else for (const a of base.actors ?? []) if (!bible.characters[a.char]) problems.push(`${slug}/thumbnail: personagem "${a.char}" não existe`);
    if (th.style && !bible.styles[th.style]) problems.push(`${slug}/thumbnail: estilo "${th.style}" não existe`);
  }
  // Modo misto: shots com engine "explainer" (cenas 2D) e overlays "photo" em shots 3D usam look + assets.json.
  const known = new Set(Object.keys(e.assets ?? {}).concat(["placeholder"]));
  const warnImg = (s, src) => { if (src && !known.has(src)) warnings.push(`${slug}/${s.id}: imagem "${src}" sem arquivo (rode: python scripts/fetch_assets.py ${slug})`); };
  const needsLook = (ep.shots ?? []).some((s) => s.engine === "explainer" || (s.overlays ?? []).some((o) => o.type === "photo" || o.type === "clip"));
  if (needsLook && ep.look && !bible.looks[ep.look]) problems.push(`${slug}: look "${ep.look}" não existe em bible/looks`);
  if (needsLook && !ep.look) warnings.push(`${slug}: tem cenas explicativas/fotos mas sem "look" no episódio (usando padrão)`);
  for (const s of ep.shots ?? []) {
    if (s.engine === "explainer") {
      for (const L of s.layers ?? []) warnImg(s, L.src);
      continue;
    }
    for (const o of s.overlays ?? []) if (o.type === "photo" || o.type === "clip") warnImg(s, o.src);
    if (s.style && !bible.styles[s.style]) problems.push(`${slug}/${s.id}: estilo "${s.style}" não existe`);
    if (s.scenario && !bible.scenarios[s.scenario]) problems.push(`${slug}/${s.id}: cenário "${s.scenario}" não existe`);
    for (const a of s.actors ?? []) if (!bible.characters[a.char]) problems.push(`${slug}/${s.id}: personagem "${a.char}" não existe em bible/characters`);
  }
}
warnings.forEach((w) => console.warn("aviso: " + w));
if (problems.length) { console.error("Referências quebradas:\n - " + problems.join("\n - ")); process.exit(1); }

const config = readJSON(path.join(ROOT, "studio.config.json"));
fs.mkdirSync(path.join(ROOT, "src/generated"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src/generated/data.json"), JSON.stringify({ bible, episodes, config }));
console.log(`sync ok: ${Object.keys(bible.characters).length} personagens, ${Object.keys(bible.scenarios).length} cenários, ${Object.keys(bible.styles).length} estilos, ${Object.keys(bible.looks).length} looks, ${Object.keys(episodes).length} episódios`);
